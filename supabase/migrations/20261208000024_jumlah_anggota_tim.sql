-- Jumlah anggota tim per bidang lomba.
--   Bidang_Lomba.min_anggota / maks_anggota : jumlah orang per kelompok (termasuk ketua/pengirim),
--                                              hanya untuk bidang jenis_peserta = 'tim'. NULL = bebas.
--   Karya_Lomba.anggota_tim                 : nama anggota selain ketua (siswa pengirim).
-- kirim_karya_siswa diganti agar menerima daftar anggota dan memeriksa jumlahnya.

alter table public."Bidang_Lomba"
  add column if not exists min_anggota smallint,
  add column if not exists maks_anggota smallint;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bidang_jumlah_anggota_cek') then
    alter table public."Bidang_Lomba" add constraint bidang_jumlah_anggota_cek check (
      (min_anggota is null or min_anggota between 2 and 50)
      and (maks_anggota is null or maks_anggota between 2 and 50)
      and (min_anggota is null or maks_anggota is null or min_anggota <= maks_anggota)
    );
  end if;
end $$;

alter table public."Karya_Lomba"
  add column if not exists anggota_tim text[] not null default '{}';

-- ---------------------------------------------------------------------------
-- Kirim karya oleh siswa: kini dengan daftar anggota tim.
drop function if exists public.kirim_karya_siswa(bigint, text, text, text, bigint, text, text, text, bigint, jsonb);

create or replace function public.kirim_karya_siswa(
  p_id_bidang bigint,
  p_judul text,
  p_sinopsis text,
  p_nama_tim text,
  p_id_guru bigint,
  p_tautan_video text,
  p_lokasi_berkas text,
  p_jenis_berkas text,
  p_ukuran bigint,
  p_berkas jsonb,
  p_anggota text[] default '{}')
returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_siswa bigint := public.siswa_saya_id();
  v_profil bigint := public.profil_saya_id();
  v_status text;
  v_status_siswa text;
  v_sekolah bigint;
  v_lomba record;
  v_guru record;
  v_tim text;
  v_anggota text[] := '{}';
  v_jumlah int;
  v_ikut bigint;
  v_karya bigint;
  v_prefix text := auth.uid()::text || '/';
  b jsonb;
begin
  if v_siswa is null then raise exception 'Bukan akun siswa'; end if;

  select status_akun, status_siswa, id_sekolah into v_status, v_status_siswa, v_sekolah
    from public."Siswa" where id = v_siswa;
  if v_status <> 'aktif' then raise exception 'Akun siswa belum aktif'; end if;
  if v_status_siswa <> 'aktif' then raise exception 'Status siswa tidak aktif'; end if;

  select l.status, l.batas_pengumpulan, bl.jenis_peserta, bl.min_anggota, bl.maks_anggota into v_lomba
    from public."Bidang_Lomba" bl join public."Lomba" l on l.id = bl.id_lomba
   where bl.id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;
  if v_lomba.status <> 'dibuka' then raise exception 'Lomba tidak sedang dibuka'; end if;
  if v_lomba.batas_pengumpulan is not null and v_lomba.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;

  perform public.cek_kelayakan_lomba(v_siswa, p_id_bidang);
  perform public.cek_syarat_karya(p_id_bidang, p_tautan_video, p_lokasi_berkas, p_jenis_berkas, p_nama_tim, true);

  if v_lomba.jenis_peserta = 'tim' then
    select coalesce(array_agg(left(trim(x), 100)), '{}') into v_anggota
      from unnest(coalesce(p_anggota, '{}')) x where trim(x) <> '';
    v_jumlah := 1 + cardinality(v_anggota);
    if v_lomba.min_anggota is not null and v_jumlah < v_lomba.min_anggota then
      raise exception 'Jumlah anggota tim kurang';
    end if;
    if v_lomba.maks_anggota is not null and v_jumlah > v_lomba.maks_anggota then
      raise exception 'Jumlah anggota tim melebihi batas';
    end if;
  end if;

  select p.nama_lengkap, coalesce(nullif(g.nip, ''), g.nuptk) as nomor into v_guru
    from public."Guru" g join public."Profil_Pengguna" p on p.id = g.id_profil
   where g.id = p_id_guru and g.id_sekolah = v_sekolah and g.status_akun = 'aktif';
  if not found then raise exception 'Guru pembimbing tidak valid'; end if;

  if coalesce(p_lokasi_berkas, '') <> '' and left(p_lokasi_berkas, length(v_prefix)) <> v_prefix then
    raise exception 'Lokasi berkas tidak valid';
  end if;
  for b in select * from jsonb_array_elements(coalesce(p_berkas, '[]'::jsonb)) loop
    if left(b->>'path', length(v_prefix)) <> v_prefix then raise exception 'Lokasi berkas tidak valid'; end if;
  end loop;

  v_tim := case when v_lomba.jenis_peserta = 'tim' then left(trim(p_nama_tim), 100) else null end;

  insert into public."Keikutsertaan" (id_siswa, id_bidang_lomba, tanggal_pendaftaran, status)
  values (v_siswa, p_id_bidang, now(), 'terdaftar')
  on conflict (id_siswa, id_bidang_lomba) do update set diperbarui_pada = now()
  returning id into v_ikut;

  if exists (select 1 from public."Karya_Lomba" where id_keikutsertaan = v_ikut) then
    raise exception 'Karya untuk lomba ini sudah dikirim';
  end if;

  insert into public."Karya_Lomba" (
    id_keikutsertaan, diunggah_oleh, jenis_pengunggah, judul, deskripsi, nama_tim, anggota_tim,
    nama_guru_pembimbing, nip_pembimbing, tautan_video,
    lokasi_berkas, jenis_berkas, ukuran_berkas_byte, berkas_pendukung, status_validasi_berkass
  ) values (
    v_ikut, v_profil, 'siswa', left(p_judul, 255), p_sinopsis, v_tim, v_anggota,
    left(v_guru.nama_lengkap, 100), left(v_guru.nomor, 30), nullif(left(coalesce(p_tautan_video, ''), 500), ''),
    nullif(p_lokasi_berkas, ''), left(p_jenis_berkas, 100), p_ukuran, coalesce(p_berkas, '[]'::jsonb), 'menunggu'
  ) returning id into v_karya;

  return v_karya;
end $$;

revoke all on function public.kirim_karya_siswa(bigint, text, text, text, bigint, text, text, text, bigint, jsonb, text[]) from public, anon;
grant execute on function public.kirim_karya_siswa(bigint, text, text, text, bigint, text, text, text, bigint, jsonb, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Email lomba ke sekolah: bidang kelompok menyebut jumlah anggota.
create or replace function public.ringkasan_lomba_email(p_id bigint) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(l.deskripsi || E'\n\n', '')
    || 'Kategori: ' || coalesce(nullif(l.kategori, ''), '-') || E'\n'
    || 'Jenjang: ' || coalesce(array_to_string(l.jenjang, ', '), 'Semua jenjang') || E'\n'
    || 'Bidang lomba: ' || coalesce((select string_agg(b.nama_bidang
         || case
              when b.jenis_peserta <> 'tim' then ' (perorangan)'
              when b.min_anggota is not null and b.maks_anggota is not null and b.min_anggota = b.maks_anggota
                then ' (kelompok ' || b.min_anggota || ' orang)'
              when b.min_anggota is not null and b.maks_anggota is not null
                then ' (kelompok ' || b.min_anggota || '–' || b.maks_anggota || ' orang)'
              when b.maks_anggota is not null then ' (kelompok maks. ' || b.maks_anggota || ' orang)'
              when b.min_anggota is not null then ' (kelompok min. ' || b.min_anggota || ' orang)'
              else ' (kelompok)'
            end, ', ' order by b.id)
         from public."Bidang_Lomba" b where b.id_lomba = l.id), '-') || E'\n\n'
    || E'Tahapan:\n'
    || '• Pendaftaran: ' || coalesce(to_char(l.tanggal_mulai, 'DD-MM-YYYY'), '-') || ' s.d. ' || coalesce(to_char(l.batas_pendaftaran, 'DD-MM-YYYY'), '-') || E'\n'
    || '• Unggah karya: ' || coalesce(to_char(l.mulai_unggah, 'DD-MM-YYYY'), '-') || ' s.d. ' || coalesce(public.tgl_wita(l.batas_pengumpulan), '-')
       || coalesce(' pukul ' || to_char(l.batas_pengumpulan at time zone 'Asia/Makassar', 'HH24.MI') || ' WITA', '') || E'\n'
    || case when l.mulai_verifikasi is not null then '• Verifikasi berkas: ' || to_char(l.mulai_verifikasi, 'DD-MM-YYYY') || ' s.d. ' || coalesce(to_char(l.selesai_verifikasi, 'DD-MM-YYYY'), '-') || E'\n' else '' end
    || case
         when l.mulai_penjurian is null then ''
         when l.selesai_penjurian is null or l.selesai_penjurian = l.mulai_penjurian
           then '• Penjurian: ' || to_char(l.mulai_penjurian, 'DD-MM-YYYY') || E' (1 hari)\n'
         else '• Penjurian: ' || to_char(l.mulai_penjurian, 'DD-MM-YYYY') || ' s.d. ' || to_char(l.selesai_penjurian, 'DD-MM-YYYY') || E'\n'
       end
    || '• Pengumuman hasil: ' || coalesce(public.tgl_wita(l.tanggal_pengumuman), '-') || E'\n'
    || case when l.kuota_maks is not null then E'\nKuota: maksimal ' || l.kuota_maks || ' peserta per sekolah untuk setiap bidang.' else '' end
    || case when l.kuota_total is not null then E'\nKuota total lomba: ' || l.kuota_total || ' peserta.' else '' end
  from public."Lomba" l where l.id = p_id
$$;
