-- =====================================================================
-- SIKARYA: akun guru, daftar sekolah baku, verifikasi akun siswa oleh guru
-- =====================================================================

-- ---------- 1. Sekolah baku (diisi admin), boleh dibaca tanpa login untuk form daftar ----------
alter table public."Sekolah"
  add column jenjang varchar(10),
  add column cabdin varchar(100);

create policy "baca_publik" on public."Sekolah" for select to anon using (true);

-- ---------- 2. Guru: data akun & verifikasi ----------
alter table public."Guru"
  add column nuptk varchar(16),
  add column nik varchar(16),
  add column mapel varchar(100),
  add column cabdin varchar(100),
  add column status_akun varchar(20) not null default 'menunggu',
  add column catatan_verifikasi varchar(500),
  add column catatan_guru varchar(500),
  add column nomor_sk varchar(100),
  add column lokasi_sk varchar(300),
  add column diverifikasi_oleh bigint references public."Profil_Pengguna"(id),
  add column diverifikasi_pada timestamptz,
  add column batas_perbaikan timestamptz;

alter table public."Guru"
  add constraint guru_status_akun_valid check (status_akun in ('menunggu','aktif','perbaikan','ditolak')),
  add constraint guru_nuptk_unik unique (nuptk);

-- ---------- 3. Siswa: pisahkan tanggapan siswa dari catatan verifikator ----------
alter table public."Siswa" add column catatan_siswa varchar(500);

create or replace function public.kirim_perbaikan_akun(p_kelas text, p_lokasi_kartu text, p_catatan text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public."Siswa"
     set kelas = coalesce(nullif(left(p_kelas, 50), ''), kelas),
         lokasi_kartu_pelajar = coalesce(nullif(p_lokasi_kartu, ''), lokasi_kartu_pelajar),
         catatan_siswa = left(p_catatan, 500),
         status_akun = 'menunggu',
         diperbarui_data = now()
   where id = public.siswa_saya_id() and status_akun = 'perbaikan';
  if not found then
    raise exception 'Akun tidak dalam status perbaikan';
  end if;
end $$;

-- ---------- 4. Fungsi bantu guru ----------
create or replace function public.guru_saya_id() returns bigint
language sql stable security definer set search_path = '' as $$
  select g.id from public."Guru" g
  join public."Profil_Pengguna" p on p.id = g.id_profil
  where p.id_auth = auth.uid()
$$;

-- Sekolah guru yang login, HANYA jika akun guru sudah aktif.
create or replace function public.sekolah_guru_aktif() returns bigint
language sql stable security definer set search_path = '' as $$
  select g.id_sekolah from public."Guru" g
  join public."Profil_Pengguna" p on p.id = g.id_profil
  where p.id_auth = auth.uid() and g.status_akun = 'aktif'
$$;

revoke execute on function public.guru_saya_id(), public.sekolah_guru_aktif() from public, anon;
grant execute on function public.guru_saya_id(), public.sekolah_guru_aktif() to authenticated;

-- ---------- 5. Trigger pendaftaran: siswa & guru, sekolah wajib dari daftar baku ----------
create or replace function public.tangani_pengguna_baru() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := new.raw_user_meta_data;
  v_peran text := coalesce(m->>'peran', '');
  v_profil bigint;
  v_sekolah bigint;
begin
  if v_peran not in ('siswa', 'guru') then
    return new; -- peran lain dibuat oleh admin
  end if;

  select id into v_sekolah from public."Sekolah" where id = nullif(m->>'id_sekolah', '')::bigint;
  if v_sekolah is null then
    raise exception 'Sekolah tidak valid';
  end if;

  insert into public."Profil_Pengguna" (id_auth, nama_lengkap, email, peran, no_wa, status_aktif)
  values (new.id, left(m->>'nama', 50), new.email, v_peran, left(m->>'wa', 20), false)
  returning id into v_profil;

  if v_peran = 'siswa' then
    insert into public."Siswa" (id_profil, id_sekolah, nisn, jenjang, kelas, cabdin, status_akun)
    values (v_profil, v_sekolah, m->>'nisn', left(m->>'jenjang', 10), left(m->>'kelas', 50), left(m->>'cabdin', 50), 'menunggu');
  else
    insert into public."Guru" (id_profil, id_sekolah, nuptk, nik, mapel, cabdin, status_akun)
    values (v_profil, v_sekolah, left(m->>'nuptk', 16), left(m->>'nik', 16), left(m->>'mapel', 100), left(m->>'cabdin', 100), 'menunggu');
  end if;

  return new;
end $$;

-- ---------- 6. RLS ----------
create policy "baca_sendiri" on public."Guru" for select to authenticated using (id = public.guru_saya_id());

-- Guru aktif membaca siswa & profil siswa di sekolahnya.
create policy "guru_baca_sekolah" on public."Siswa" for select to authenticated
  using (id_sekolah = public.sekolah_guru_aktif());
create policy "guru_baca_siswa_sekolah" on public."Profil_Pengguna" for select to authenticated
  using (id in (select id_profil from public."Siswa" where id_sekolah = public.sekolah_guru_aktif()));

-- Guru aktif membaca berkas (mis. kartu pelajar) milik siswa di sekolahnya.
create policy "guru_baca_berkas_siswa_sekolah" on storage.objects for select to authenticated
  using (
    bucket_id = 'berkas-siswa'
    and exists (
      select 1 from public."Siswa" s join public."Profil_Pengguna" p on p.id = s.id_profil
      where s.id_sekolah = public.sekolah_guru_aktif() and p.id_auth::text = (storage.foldername(name))[1]
    )
  );

-- ---------- 7. RPC: guru memverifikasi akun siswa ----------
create or replace function public.verifikasi_akun_siswa(
  p_id_siswa bigint, p_keputusan text, p_catatan text, p_batas_hari int default 3
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_sekolah bigint := public.sekolah_guru_aktif();
begin
  if v_sekolah is null then raise exception 'Akun guru belum aktif'; end if;
  if p_keputusan not in ('aktif', 'perbaikan', 'ditolak') then raise exception 'Keputusan tidak valid'; end if;
  if p_keputusan <> 'aktif' and length(trim(coalesce(p_catatan, ''))) < 5 then
    raise exception 'Catatan wajib diisi';
  end if;

  update public."Siswa"
     set status_akun = p_keputusan,
         catatan_verifikasi = nullif(left(trim(coalesce(p_catatan, '')), 500), ''),
         diverifikasi_oleh = public.profil_saya_id(),
         diverifikasi_pada = now(),
         batas_perbaikan = case when p_keputusan = 'perbaikan' then now() + make_interval(days => greatest(p_batas_hari, 1)) end,
         diperbarui_data = now()
   where id = p_id_siswa and id_sekolah = v_sekolah and status_akun = 'menunggu';
  if not found then raise exception 'Siswa tidak ditemukan atau tidak sedang menunggu verifikasi'; end if;

  update public."Profil_Pengguna" p set status_aktif = (p_keputusan = 'aktif'), diperbarui_pada = now()
    from public."Siswa" s where s.id = p_id_siswa and p.id = s.id_profil;
end $$;
revoke execute on function public.verifikasi_akun_siswa(bigint, text, text, int) from public, anon;
grant execute on function public.verifikasi_akun_siswa(bigint, text, text, int) to authenticated;

-- ---------- 8. RPC: status akun guru (dengan posisi antrean) ----------
create or replace function public.status_akun_guru_saya()
returns table (status text, antrean bigint, catatan text, verifikator text, diverifikasi_pada timestamptz, batas_perbaikan timestamptz)
language sql stable security definer set search_path = '' as $$
  select g.status_akun,
         (select count(*) from public."Guru" x where x.status_akun = 'menunggu' and x.dibuat_pada <= g.dibuat_pada),
         g.catatan_verifikasi,
         (select nama_lengkap from public."Profil_Pengguna" where id = g.diverifikasi_oleh),
         g.diverifikasi_pada,
         g.batas_perbaikan
  from public."Guru" g where g.id = public.guru_saya_id()
$$;
revoke execute on function public.status_akun_guru_saya() from public, anon;
grant execute on function public.status_akun_guru_saya() to authenticated;

-- ---------- 9. RPC: guru mengirim koreksi berkas (status perbaikan) ----------
create or replace function public.kirim_koreksi_guru(p_nomor_sk text, p_lokasi_sk text, p_catatan text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_lokasi_sk is not null and left(p_lokasi_sk, 37) <> auth.uid()::text || '/' then
    raise exception 'Lokasi berkas tidak valid';
  end if;
  update public."Guru"
     set nomor_sk = coalesce(nullif(left(p_nomor_sk, 100), ''), nomor_sk),
         lokasi_sk = coalesce(p_lokasi_sk, lokasi_sk),
         catatan_guru = left(p_catatan, 500),
         status_akun = 'menunggu',
         diperbarui_pada = now()
   where id = public.guru_saya_id() and status_akun = 'perbaikan';
  if not found then raise exception 'Akun tidak dalam status perbaikan'; end if;
end $$;
revoke execute on function public.kirim_koreksi_guru(text, text, text) from public, anon;
grant execute on function public.kirim_koreksi_guru(text, text, text) to authenticated;
