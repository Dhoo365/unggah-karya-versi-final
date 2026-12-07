-- Formulir karya menyesuaikan jenis lomba.
-- Setiap bidang lomba punya:
--   jenis_peserta : 'perorangan' | 'tim'
--   jenis_karya   : subset {dokumen, gambar, video}  (dokumen = PDF, gambar = JPG/PNG, video = tautan YouTube/Drive)
-- Plus pengecekan kelayakan (jenjang sekolah & kuota) dan syarat karya di database.

alter table public."Bidang_Lomba"
  add column if not exists jenis_peserta varchar,
  add column if not exists jenis_karya text[];

-- Tebakan awal dari nama lomba + bidang (admin bisa mengubahnya kapan saja).
create or replace function public.tebak_jenis_karya(p_nama text)
returns text[]
language sql
immutable
set search_path to ''
as $$
  select case
    when lower(p_nama) ~ '(tari|nyanyi|vokal|paduan|choir|film|video|musik|teater|drama|pidato|baca puisi|monolog|band|akustik|dongeng|stand ?up)'
      then array['video']
    when lower(p_nama) ~ '(poster|lukis|desain|infografis|komik|foto|kriya|karikatur|ilustrasi|batik|kaligrafi|gambar)'
      then array['gambar']
    else array['dokumen']
  end
$$;

create or replace function public.tebak_jenis_peserta(p_nama text)
returns text
language sql
immutable
set search_path to ''
as $$
  select case
    when lower(p_nama) ~ '(paduan|choir|band|ansambel|kelompok|beregu|tim|teater|drama|tari|film)' then 'tim'
    else 'perorangan'
  end
$$;

-- Isi data lama.
update public."Bidang_Lomba" b
   set jenis_karya = public.tebak_jenis_karya(l.nama_lomba || ' ' || coalesce(b.nama_bidang, '')),
       jenis_peserta = public.tebak_jenis_peserta(l.nama_lomba || ' ' || coalesce(b.nama_bidang, ''))
  from public."Lomba" l
 where l.id = b.id_lomba
   and (b.jenis_karya is null or b.jenis_peserta is null);

-- Bidang baru tanpa pengaturan: tebak otomatis dari namanya.
create or replace function public.isi_jenis_bidang()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare v_nama text;
begin
  select coalesce(l.nama_lomba, '') || ' ' || coalesce(new.nama_bidang, '') into v_nama
    from public."Lomba" l where l.id = new.id_lomba;
  if new.jenis_karya is null or cardinality(new.jenis_karya) = 0 then
    new.jenis_karya := public.tebak_jenis_karya(coalesce(v_nama, new.nama_bidang));
  end if;
  if new.jenis_peserta is null then
    new.jenis_peserta := public.tebak_jenis_peserta(coalesce(v_nama, new.nama_bidang));
  end if;
  return new;
end $$;

create or replace trigger isi_jenis_bidang
  before insert or update on public."Bidang_Lomba"
  for each row execute function public.isi_jenis_bidang();

alter table public."Bidang_Lomba"
  alter column jenis_peserta set default 'perorangan',
  alter column jenis_peserta set not null,
  alter column jenis_karya set not null;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bidang_jenis_peserta_cek') then
    alter table public."Bidang_Lomba" add constraint bidang_jenis_peserta_cek
      check (jenis_peserta in ('perorangan', 'tim'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'bidang_jenis_karya_cek') then
    alter table public."Bidang_Lomba" add constraint bidang_jenis_karya_cek
      check (cardinality(jenis_karya) > 0 and jenis_karya <@ array['dokumen', 'gambar', 'video']);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Kelayakan siswa untuk sebuah bidang: jenjang sekolah cocok & kuota per sekolah per bidang belum penuh.
create or replace function public.cek_kelayakan_lomba(p_id_siswa bigint, p_id_bidang bigint)
returns void
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  v_jenjang text;
  v_sekolah bigint;
  v_lomba record;
  v_terisi int;
begin
  select sk.jenjang, s.id_sekolah into v_jenjang, v_sekolah
    from public."Siswa" s left join public."Sekolah" sk on sk.id = s.id_sekolah
   where s.id = p_id_siswa;

  select l.id, l.jenjang, l.kuota_maks into v_lomba
    from public."Bidang_Lomba" b join public."Lomba" l on l.id = b.id_lomba
   where b.id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;

  if v_jenjang is not null and v_lomba.jenjang is not null and cardinality(v_lomba.jenjang) > 0
     and not (v_jenjang = any (v_lomba.jenjang::text[])) then
    raise exception 'Jenjang tidak sesuai';
  end if;

  -- Kuota = maksimal peserta per sekolah untuk setiap bidang; hanya berlaku untuk pendaftar baru.
  if v_lomba.kuota_maks is not null and not exists (
       select 1 from public."Keikutsertaan" k where k.id_siswa = p_id_siswa and k.id_bidang_lomba = p_id_bidang) then
    select count(*) into v_terisi
      from public."Keikutsertaan" k join public."Siswa" s on s.id = k.id_siswa
     where k.id_bidang_lomba = p_id_bidang and s.id_sekolah = v_sekolah;
    if v_terisi >= v_lomba.kuota_maks then raise exception 'Kuota lomba sudah penuh'; end if;
  end if;
end $$;

-- Syarat karya sesuai pengaturan bidang.
create or replace function public.cek_syarat_karya(
  p_id_bidang bigint, p_tautan text, p_lokasi_berkas text, p_jenis_berkas text, p_nama_tim text, p_cek_tim boolean)
returns void
language plpgsql
stable
security definer
set search_path to ''
as $$
declare v record;
begin
  select jenis_karya, jenis_peserta into v from public."Bidang_Lomba" where id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;

  if ('dokumen' = any (v.jenis_karya) or 'gambar' = any (v.jenis_karya)) and coalesce(p_lokasi_berkas, '') = '' then
    raise exception 'Berkas karya wajib diunggah';
  end if;
  if coalesce(p_lokasi_berkas, '') <> '' then
    if coalesce(p_jenis_berkas, '') = 'application/pdf' and not ('dokumen' = any (v.jenis_karya)) then
      raise exception 'Format berkas tidak sesuai';
    end if;
    if coalesce(p_jenis_berkas, '') like 'image/%' and not ('gambar' = any (v.jenis_karya)) then
      raise exception 'Format berkas tidak sesuai';
    end if;
  end if;
  if 'video' = any (v.jenis_karya) and coalesce(p_tautan, '') !~ '^https://\S+$' then
    raise exception 'Tautan video wajib diisi';
  end if;
  if p_cek_tim and v.jenis_peserta = 'tim' and length(trim(coalesce(p_nama_tim, ''))) < 3 then
    raise exception 'Nama tim wajib diisi';
  end if;
end $$;

revoke all on function public.cek_kelayakan_lomba(bigint, bigint) from public, anon, authenticated;
revoke all on function public.cek_syarat_karya(bigint, text, text, text, text, boolean) from public, anon, authenticated;

-- Daftar guru pembimbing aktif di sekolah siswa (untuk dipilih di formulir karya).
create or replace function public.guru_pembimbing_saya()
returns table (id bigint, nama text, mapel text)
language sql
stable
security definer
set search_path to ''
as $$
  select g.id, p.nama_lengkap::text, coalesce(g.mapel, '')::text
    from public."Siswa" s
    join public."Guru" g on g.id_sekolah = s.id_sekolah and g.status_akun = 'aktif'
    join public."Profil_Pengguna" p on p.id = g.id_profil
   where s.id = public.siswa_saya_id()
   order by p.nama_lengkap
$$;
revoke all on function public.guru_pembimbing_saya() from public, anon;
grant execute on function public.guru_pembimbing_saya() to authenticated;

-- ---------------------------------------------------------------------------
-- Kirim karya oleh siswa (menggantikan kirim_karya lama).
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
  p_berkas jsonb)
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

  select l.status, l.batas_pengumpulan, bl.jenis_peserta into v_lomba
    from public."Bidang_Lomba" bl join public."Lomba" l on l.id = bl.id_lomba
   where bl.id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;
  if v_lomba.status <> 'dibuka' then raise exception 'Lomba tidak sedang dibuka'; end if;
  if v_lomba.batas_pengumpulan is not null and v_lomba.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;

  perform public.cek_kelayakan_lomba(v_siswa, p_id_bidang);
  perform public.cek_syarat_karya(p_id_bidang, p_tautan_video, p_lokasi_berkas, p_jenis_berkas, p_nama_tim, true);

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
    id_keikutsertaan, diunggah_oleh, jenis_pengunggah, judul, deskripsi, nama_tim,
    nama_guru_pembimbing, nip_pembimbing, tautan_video,
    lokasi_berkas, jenis_berkas, ukuran_berkas_byte, berkas_pendukung, status_validasi_berkass
  ) values (
    v_ikut, v_profil, 'siswa', left(p_judul, 255), p_sinopsis, v_tim,
    left(v_guru.nama_lengkap, 100), left(v_guru.nomor, 30), nullif(left(coalesce(p_tautan_video, ''), 500), ''),
    nullif(p_lokasi_berkas, ''), left(p_jenis_berkas, 100), p_ukuran, coalesce(p_berkas, '[]'::jsonb), 'menunggu'
  ) returning id into v_karya;

  return v_karya;
end $$;

revoke all on function public.kirim_karya_siswa(bigint, text, text, text, bigint, text, text, text, bigint, jsonb) from public, anon;
grant execute on function public.kirim_karya_siswa(bigint, text, text, text, bigint, text, text, text, bigint, jsonb) to authenticated;

-- Fungsi lama tidak dipakai lagi oleh aplikasi.
revoke execute on function public.kirim_karya(bigint, text, text, text, text, text, text, text, jsonb) from authenticated;

-- ---------------------------------------------------------------------------
-- Guru: pendaftaran & pengiriman karya ikut memeriksa jenjang, kuota, dan syarat karya.
create or replace function public.daftarkan_siswa_lomba(p_id_siswa bigint, p_id_bidang bigint)
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_ok boolean;
begin
  if public.sekolah_guru_aktif() is null then raise exception 'Akun guru belum aktif'; end if;
  select (s.status_akun = 'aktif' and s.status_siswa = 'aktif') into v_ok
    from public."Siswa" s where s.id = p_id_siswa and s.id_sekolah = public.sekolah_guru_aktif();
  if not found then raise exception 'Siswa tidak ditemukan'; end if;
  if not v_ok then raise exception 'Siswa tidak aktif'; end if;
  if not exists (select 1 from public."Bidang_Lomba" bl join public."Lomba" l on l.id = bl.id_lomba
                 where bl.id = p_id_bidang and l.status = 'dibuka') then
    raise exception 'Lomba tidak sedang dibuka';
  end if;
  perform public.cek_kelayakan_lomba(p_id_siswa, p_id_bidang);
  insert into public."Keikutsertaan" (id_siswa, id_bidang_lomba, tanggal_pendaftaran, status)
  values (p_id_siswa, p_id_bidang, now(), 'terdaftar')
  on conflict (id_siswa, id_bidang_lomba) do nothing;
  if not found then raise exception 'Siswa sudah terdaftar'; end if;
end $$;

create or replace function public.kirim_karya_guru(
  p_id_siswa bigint, p_id_bidang bigint, p_judul text, p_deskripsi text, p_tautan text,
  p_lokasi_berkas text, p_jenis_berkas text, p_ukuran bigint, p_berkas jsonb)
returns bigint
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_sekolah bigint := public.sekolah_guru_aktif();
  v_profil bigint := public.profil_saya_id();
  v_guru record;
  v_siswa record;
  v_lomba record;
  v_ikut bigint;
  v_karya bigint;
  v_prefix text := auth.uid()::text || '/';
  b jsonb;
begin
  if v_sekolah is null then raise exception 'Akun guru belum aktif'; end if;

  select status_akun, status_siswa into v_siswa from public."Siswa" where id = p_id_siswa and id_sekolah = v_sekolah;
  if not found then raise exception 'Siswa tidak ditemukan'; end if;
  if v_siswa.status_akun <> 'aktif' or v_siswa.status_siswa <> 'aktif' then raise exception 'Siswa tidak aktif'; end if;

  select l.status, l.batas_pengumpulan into v_lomba
  from public."Bidang_Lomba" bl join public."Lomba" l on l.id = bl.id_lomba where bl.id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;
  if v_lomba.status <> 'dibuka' then raise exception 'Lomba tidak sedang dibuka'; end if;
  if v_lomba.batas_pengumpulan is not null and v_lomba.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;

  perform public.cek_kelayakan_lomba(p_id_siswa, p_id_bidang);
  perform public.cek_syarat_karya(p_id_bidang, p_tautan, p_lokasi_berkas, p_jenis_berkas, null, false);

  if coalesce(p_lokasi_berkas, '') <> '' and left(p_lokasi_berkas, length(v_prefix)) <> v_prefix then
    raise exception 'Lokasi berkas tidak valid';
  end if;
  for b in select * from jsonb_array_elements(coalesce(p_berkas, '[]'::jsonb)) loop
    if left(b->>'path', length(v_prefix)) <> v_prefix then raise exception 'Lokasi berkas tidak valid'; end if;
  end loop;

  select p.nama_lengkap, coalesce(nullif(g.nip, ''), g.nuptk) as nomor into v_guru
  from public."Guru" g join public."Profil_Pengguna" p on p.id = g.id_profil where g.id = public.guru_saya_id();

  insert into public."Keikutsertaan" (id_siswa, id_bidang_lomba, tanggal_pendaftaran, status)
  values (p_id_siswa, p_id_bidang, now(), 'terdaftar')
  on conflict (id_siswa, id_bidang_lomba) do update set diperbarui_pada = now()
  returning id into v_ikut;

  if exists (select 1 from public."Karya_Lomba" where id_keikutsertaan = v_ikut) then
    raise exception 'Karya untuk lomba ini sudah dikirim';
  end if;

  insert into public."Karya_Lomba" (
    id_keikutsertaan, diunggah_oleh, jenis_pengunggah, judul, deskripsi, tautan_video,
    lokasi_berkas, jenis_berkas, ukuran_berkas_byte, berkas_pendukung,
    nama_guru_pembimbing, nip_pembimbing, status_validasi_berkass
  ) values (
    v_ikut, v_profil, 'guru', left(p_judul, 255), p_deskripsi, nullif(left(coalesce(p_tautan, ''), 500), ''),
    nullif(p_lokasi_berkas, ''), left(p_jenis_berkas, 100), p_ukuran, coalesce(p_berkas, '[]'::jsonb),
    left(v_guru.nama_lengkap, 100), left(v_guru.nomor, 30), 'menunggu'
  ) returning id into v_karya;
  return v_karya;
end $$;
