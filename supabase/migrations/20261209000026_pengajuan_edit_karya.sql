-- Pengajuan perubahan data karya oleh siswa.
--   Siswa mengajukan koreksi (judul, deskripsi, tautan, nama tim, anggota tim, guru pembimbing) beserta alasannya.
--   Admin menyetujui (data karya langsung diperbarui) atau menolak dengan catatan.
--   Pengajuan hanya bisa dibuat sebelum hasil lomba diumumkan, dan hanya satu yang menunggu per karya.

create table if not exists public."Pengajuan_Edit_Karya" (
  id bigint generated always as identity primary key,
  id_karya bigint not null references public."Karya_Lomba"(id) on delete cascade,
  id_siswa bigint not null references public."Siswa"(id) on delete cascade,
  data_lama jsonb not null default '{}'::jsonb,
  data_baru jsonb not null default '{}'::jsonb,
  alasan text not null,
  status text not null default 'menunggu' check (status in ('menunggu', 'disetujui', 'ditolak')),
  catatan_admin text,
  diputuskan_oleh bigint references public."Profil_Pengguna"(id) on delete set null,
  diputuskan_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);

create unique index if not exists pengajuan_edit_satu_menunggu
  on public."Pengajuan_Edit_Karya"(id_karya) where status = 'menunggu';
create index if not exists pengajuan_edit_status on public."Pengajuan_Edit_Karya"(status, dibuat_pada desc);

alter table public."Pengajuan_Edit_Karya" enable row level security;

drop policy if exists pengajuan_edit_baca on public."Pengajuan_Edit_Karya";
create policy pengajuan_edit_baca on public."Pengajuan_Edit_Karya" for select to authenticated
  using (public.adalah_admin() or id_siswa = public.siswa_saya_id());

grant select on public."Pengajuan_Edit_Karya" to authenticated;

-- ---------------------------------------------------------------------------
-- Siswa mengajukan perubahan. Parameter NULL = kolom itu tidak diubah.
create or replace function public.ajukan_edit_karya(
  p_id_karya bigint,
  p_alasan text,
  p_judul text default null,
  p_deskripsi text default null,
  p_tautan text default null,
  p_nama_tim text default null,
  p_anggota text[] default null,
  p_id_guru bigint default null)
returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_siswa bigint := public.siswa_saya_id();
  v_k record;
  v_guru record;
  v_lama jsonb;
  v_baru jsonb := '{}'::jsonb;
  v_anggota text[];
  v_jumlah int;
  v_id bigint;
begin
  if v_siswa is null then raise exception 'Bukan akun siswa'; end if;
  if coalesce(length(trim(p_alasan)), 0) < 5 then raise exception 'Alasan pengajuan wajib diisi'; end if;

  select kl.*, s.id_sekolah, bl.jenis_peserta, bl.min_anggota, bl.maks_anggota into v_k
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Siswa" s on s.id = k.id_siswa
    join public."Bidang_Lomba" bl on bl.id = k.id_bidang_lomba
   where kl.id = p_id_karya and k.id_siswa = v_siswa;
  if not found then raise exception 'Karya tidak ditemukan'; end if;

  if exists (
    select 1 from public."Hasil_Lomba" h
     where h.id_keikutsertaan = v_k.id_keikutsertaan and h.status_pengumuman = 'diumumkan'
  ) then
    raise exception 'Hasil lomba sudah diumumkan';
  end if;
  if exists (select 1 from public."Pengajuan_Edit_Karya" where id_karya = p_id_karya and status = 'menunggu') then
    raise exception 'Masih ada pengajuan yang menunggu';
  end if;

  v_lama := jsonb_build_object(
    'judul', v_k.judul,
    'deskripsi', v_k.deskripsi,
    'tautan_video', v_k.tautan_video,
    'nama_tim', v_k.nama_tim,
    'anggota_tim', to_jsonb(coalesce(v_k.anggota_tim, '{}'::text[])),
    'nama_guru', v_k.nama_guru_pembimbing,
    'nip_guru', v_k.nip_pembimbing
  );

  if p_judul is not null and trim(p_judul) <> '' and trim(p_judul) is distinct from v_k.judul then
    v_baru := v_baru || jsonb_build_object('judul', left(trim(p_judul), 255));
  end if;
  if p_deskripsi is not null and trim(p_deskripsi) is distinct from coalesce(v_k.deskripsi, '') then
    v_baru := v_baru || jsonb_build_object('deskripsi', left(trim(p_deskripsi), 5000));
  end if;
  if p_tautan is not null and trim(p_tautan) is distinct from coalesce(v_k.tautan_video, '') then
    if trim(p_tautan) <> '' and trim(p_tautan) !~* '^https?://' then raise exception 'Tautan tidak valid'; end if;
    v_baru := v_baru || jsonb_build_object('tautan_video', left(trim(p_tautan), 500));
  end if;

  if v_k.jenis_peserta = 'tim' then
    if p_nama_tim is not null and trim(p_nama_tim) <> '' and trim(p_nama_tim) is distinct from coalesce(v_k.nama_tim, '') then
      v_baru := v_baru || jsonb_build_object('nama_tim', left(trim(p_nama_tim), 100));
    end if;
    if p_anggota is not null then
      select coalesce(array_agg(left(trim(x), 100)), '{}') into v_anggota
        from unnest(p_anggota) x where trim(x) <> '';
      if v_anggota is distinct from coalesce(v_k.anggota_tim, '{}'::text[]) then
        v_jumlah := 1 + cardinality(v_anggota);
        if v_k.min_anggota is not null and v_jumlah < v_k.min_anggota then raise exception 'Jumlah anggota tim kurang'; end if;
        if v_k.maks_anggota is not null and v_jumlah > v_k.maks_anggota then raise exception 'Jumlah anggota tim melebihi batas'; end if;
        v_baru := v_baru || jsonb_build_object('anggota_tim', to_jsonb(v_anggota));
      end if;
    end if;
  end if;

  if p_id_guru is not null then
    select p.nama_lengkap, coalesce(nullif(g.nip, ''), g.nuptk) as nomor into v_guru
      from public."Guru" g join public."Profil_Pengguna" p on p.id = g.id_profil
     where g.id = p_id_guru and g.id_sekolah = v_k.id_sekolah and g.status_akun = 'aktif';
    if not found then raise exception 'Guru pembimbing tidak valid'; end if;
    if v_guru.nama_lengkap is distinct from v_k.nama_guru_pembimbing then
      v_baru := v_baru || jsonb_build_object('nama_guru', left(v_guru.nama_lengkap, 100), 'nip_guru', left(v_guru.nomor, 30));
    end if;
  end if;

  if v_baru = '{}'::jsonb then raise exception 'Tidak ada perubahan'; end if;

  insert into public."Pengajuan_Edit_Karya" (id_karya, id_siswa, data_lama, data_baru, alasan)
  values (p_id_karya, v_siswa, v_lama, v_baru, left(trim(p_alasan), 1000))
  returning id into v_id;

  perform public.kirim_notifikasi_massal(
    public.profil_admin_aktif(),
    'Pengajuan perubahan data karya',
    'Siswa mengajukan perubahan data karya "' || coalesce(v_k.judul, '-') || '". Periksa di Verifikasi Data.',
    'info',
    '/adminverifikasi'
  );
  return v_id;
end $$;

revoke all on function public.ajukan_edit_karya(bigint, text, text, text, text, text, text[], bigint) from public, anon;
grant execute on function public.ajukan_edit_karya(bigint, text, text, text, text, text, text[], bigint) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin menyetujui / menolak pengajuan. Disetujui = data karya langsung diperbarui.
create or replace function public.putuskan_edit_karya(p_id bigint, p_setuju boolean, p_catatan text default '')
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_p record;
  v_b jsonb;
  v_profil_siswa bigint;
  v_judul text;
begin
  if not public.adalah_admin() then raise exception 'Hanya admin'; end if;

  select * into v_p from public."Pengajuan_Edit_Karya" where id = p_id for update;
  if not found then raise exception 'Pengajuan tidak ditemukan'; end if;
  if v_p.status <> 'menunggu' then raise exception 'Pengajuan sudah diputuskan'; end if;
  if not p_setuju and coalesce(length(trim(p_catatan)), 0) < 3 then raise exception 'Alasan penolakan wajib diisi'; end if;

  v_b := v_p.data_baru;
  if p_setuju then
    update public."Karya_Lomba" set
      judul = case when v_b ? 'judul' then v_b->>'judul' else judul end,
      deskripsi = case when v_b ? 'deskripsi' then v_b->>'deskripsi' else deskripsi end,
      tautan_video = case when v_b ? 'tautan_video' then nullif(v_b->>'tautan_video', '') else tautan_video end,
      nama_tim = case when v_b ? 'nama_tim' then v_b->>'nama_tim' else nama_tim end,
      anggota_tim = case when v_b ? 'anggota_tim'
                      then coalesce((select array_agg(x) from jsonb_array_elements_text(v_b->'anggota_tim') x), '{}')
                      else anggota_tim end,
      nama_guru_pembimbing = case when v_b ? 'nama_guru' then v_b->>'nama_guru' else nama_guru_pembimbing end,
      nip_pembimbing = case when v_b ? 'nip_guru' then v_b->>'nip_guru' else nip_pembimbing end,
      diperbarui_pada = now()
    where id = v_p.id_karya
    returning judul into v_judul;
  else
    select judul into v_judul from public."Karya_Lomba" where id = v_p.id_karya;
  end if;

  update public."Pengajuan_Edit_Karya" set
    status = case when p_setuju then 'disetujui' else 'ditolak' end,
    catatan_admin = nullif(left(trim(coalesce(p_catatan, '')), 500), ''),
    diputuskan_oleh = public.profil_saya_id(),
    diputuskan_pada = now()
  where id = p_id;

  select id_profil into v_profil_siswa from public."Siswa" where id = v_p.id_siswa;
  perform public.kirim_notifikasi(
    v_profil_siswa,
    case when p_setuju then 'Perubahan data karya disetujui' else 'Perubahan data karya ditolak' end,
    case when p_setuju
      then 'Data karya "' || coalesce(v_judul, '-') || '" sudah diperbarui sesuai pengajuan Anda.'
      else 'Pengajuan perubahan karya "' || coalesce(v_judul, '-') || '" ditolak: ' || trim(p_catatan)
    end,
    case when p_setuju then 'sukses' else 'peringatan' end,
    '/siswahasil'
  );
end $$;

revoke all on function public.putuskan_edit_karya(bigint, boolean, text) from public, anon;
grant execute on function public.putuskan_edit_karya(bigint, boolean, text) to authenticated;
