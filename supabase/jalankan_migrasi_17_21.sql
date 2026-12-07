-- GABUNGAN MIGRASI 17-21 (jalankan sekali di Supabase SQL Editor, proyek gnzbow...)
-- Isi persis sama dengan file di supabase/migrations/, disusun berurutan.


-- ################ 20261202000017_juri_penilaian_anonim.sql ################
-- Penilaian anonim (blind review): juri tidak boleh mengetahui identitas peserta.
-- antrean_juri() dan riwayat_juri() tidak lagi mengembalikan nama siswa, nama tim, dan sekolah.
-- Tipe kembalian berubah, jadi fungsi harus di-drop dulu.

drop function if exists public.antrean_juri();
create function public.antrean_juri()
returns table (
  id_karya bigint, id_bidang bigint, id_lomba bigint, lomba text, bidang text, kategori text,
  judul text, deskripsi text,
  lokasi_berkas text, lokasi_poster text, berkas_pendukung jsonb, tautan_video text,
  diunggah_pada timestamptz, batas_penilaian timestamptz, rubrik_terkunci boolean,
  nilai jsonb, catatan text, final boolean, diserahkan_pada timestamptz
)
language sql stable security definer set search_path = '' as $$
  select kl.id, b.id, l.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text,
         kl.judul::text, kl.deskripsi::text,
         kl.lokasi_berkas::text, kl.lokasi_poster::text, kl.berkas_pendukung, kl.tautan_video::text,
         kl.diunggah_pada, l.tanggal_pengumuman, b.rubrik_terkunci,
         coalesce((select jsonb_object_agg(pn.id_kriteria_penilaian::text, pn.nilai)
                     from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), '{}'::jsonb),
         (select max(pn.umpan_balik) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id())::text,
         coalesce((select bool_and(pn.diserahkan_pada is not null) from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), false),
         (select max(pn.diserahkan_pada) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id())
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where b.id in (select public.bidang_juri_saya())
     and kl.status_validasi_berkass = 'valid'
   order by kl.diunggah_pada, kl.id
$$;
revoke execute on function public.antrean_juri() from public, anon;
grant execute on function public.antrean_juri() to authenticated;


drop function if exists public.riwayat_juri();
create function public.riwayat_juri()
returns table (
  id_karya bigint, lomba text, bidang text, kategori text, judul text,
  skor numeric, catatan text, diserahkan_pada timestamptz, rincian jsonb
)
language sql stable security definer set search_path = '' as $$
  select kl.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text, kl.judul::text,
         round(sum(pn.nilai * kp.bobot) / nullif(sum(kp.bobot), 0), 2),
         max(pn.umpan_balik)::text, max(pn.diserahkan_pada),
         jsonb_agg(jsonb_build_object('nama', kp.nama_kriteria, 'bobot', kp.bobot, 'nilai', pn.nilai) order by kp.urutan, kp.id)
    from public."Penilaian" pn
    join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
    join public."Karya_Lomba" kl on kl.id = pn.id_karya_lomba
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where pn.id_juri = public.juri_saya_id() and pn.diserahkan_pada is not null
   group by kl.id, l.nama_lomba, b.nama_bidang, l.kategori, kl.judul
   order by max(pn.diserahkan_pada) desc
$$;
revoke execute on function public.riwayat_juri() from public, anon;
grant execute on function public.riwayat_juri() to authenticated;



-- ################ 20261206000018_lomba_lengkap.sql ################
-- =====================================================================
-- Pengaturan lomba lengkap (catatan dosen, Fase 1)
--
-- 1. Tahapan baku dengan tanggal sendiri:
--      Pendaftaran      : tanggal_mulai      → batas_pendaftaran
--      Unggah karya     : mulai_unggah       → batas_pengumpulan (23.59 WITA)
--      Verifikasi berkas: mulai_verifikasi   → selesai_verifikasi
--      Penjurian        : mulai_penjurian    → selesai_penjurian
--      Pengumuman       : tanggal_pengumuman
-- 2. Kuota total peserta (kuota_total) selain kuota per sekolah per bidang (kuota_maks).
-- 3. Poster lomba (lokasi_poster) dan persyaratan umum (syarat, satu baris = satu syarat).
-- 4. Aturan perubahan data setelah lomba dipublikasikan (ditegakkan di database).
-- 5. Notifikasi ke peserta & guru saat jadwal / juknis / kuota berubah.
-- =====================================================================

alter table public."Lomba"
  add column if not exists batas_pendaftaran date,
  add column if not exists mulai_unggah date,
  add column if not exists mulai_verifikasi date,
  add column if not exists selesai_verifikasi date,
  add column if not exists mulai_penjurian date,
  add column if not exists selesai_penjurian date,
  add column if not exists kuota_total int,
  add column if not exists lokasi_poster varchar,
  add column if not exists syarat text;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'lomba_kuota_total_cek') then
    alter table public."Lomba" add constraint lomba_kuota_total_cek check (kuota_total is null or kuota_total > 0);
  end if;
end $$;

-- Data lama: pendaftaran & unggah karya mengikuti jadwal lama (satu periode).
update public."Lomba"
   set batas_pendaftaran = coalesce(batas_pendaftaran, (batas_pengumpulan at time zone 'Asia/Makassar')::date, tanggal_selesai),
       mulai_unggah      = coalesce(mulai_unggah, tanggal_mulai)
 where batas_pendaftaran is null or mulai_unggah is null;


-- ---------------------------------------------------------------------
-- Pendaftaran (baris baru Keikutsertaan): status 'dibuka' & dalam periode pendaftaran.
-- ---------------------------------------------------------------------
create or replace function public.cek_jadwal_pendaftaran()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v record;
  v_hari_ini date := (now() at time zone 'Asia/Makassar')::date;
begin
  select l.status, l.tanggal_mulai, l.batas_pendaftaran, l.batas_pengumpulan into v
    from public."Bidang_Lomba" b join public."Lomba" l on l.id = b.id_lomba
   where b.id = new.id_bidang_lomba;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;

  if v.status is distinct from 'dibuka' then
    raise exception 'Lomba tidak sedang dibuka';
  end if;
  if v.tanggal_mulai is not null and v.tanggal_mulai > v_hari_ini then
    raise exception 'Pendaftaran belum dibuka';
  end if;
  if v.batas_pendaftaran is not null and v.batas_pendaftaran < v_hari_ini then
    raise exception 'Pendaftaran sudah ditutup';
  end if;
  if v.batas_pengumpulan is not null and v.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;
  return new;
end $$;


-- ---------------------------------------------------------------------
-- Unggah karya baru hanya dalam periode unggah karya.
-- (Unggah ulang hasil revisi memakai batas_revisi dan tidak diperiksa di sini.)
-- ---------------------------------------------------------------------
create or replace function public.cek_jadwal_unggah()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v record;
  v_hari_ini date := (now() at time zone 'Asia/Makassar')::date;
begin
  select l.status, coalesce(l.mulai_unggah, l.tanggal_mulai) as mulai, l.batas_pengumpulan into v
    from public."Keikutsertaan" k
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where k.id = new.id_keikutsertaan;
  if not found then return new; end if;

  if v.status is distinct from 'dibuka' then
    raise exception 'Lomba tidak sedang dibuka';
  end if;
  if v.mulai is not null and v.mulai > v_hari_ini then
    raise exception 'Unggah karya belum dibuka';
  end if;
  if v.batas_pengumpulan is not null and v.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;
  return new;
end $$;
revoke execute on function public.cek_jadwal_unggah() from public, anon, authenticated;

drop trigger if exists cek_jadwal_unggah on public."Karya_Lomba";
create trigger cek_jadwal_unggah
  before insert on public."Karya_Lomba"
  for each row execute function public.cek_jadwal_unggah();


-- ---------------------------------------------------------------------
-- Juri baru bisa menilai mulai tanggal penjurian (hari H).
-- ---------------------------------------------------------------------
create or replace function public.cek_jadwal_penjurian()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_mulai date;
begin
  select l.mulai_penjurian into v_mulai
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where kl.id = new.id_karya_lomba;
  if v_mulai is not null and v_mulai > (now() at time zone 'Asia/Makassar')::date then
    raise exception 'Penjurian belum dimulai (mulai %)', to_char(v_mulai, 'DD-MM-YYYY');
  end if;
  return new;
end $$;
revoke execute on function public.cek_jadwal_penjurian() from public, anon, authenticated;

drop trigger if exists cek_jadwal_penjurian on public."Penilaian";
create trigger cek_jadwal_penjurian
  before insert or update on public."Penilaian"
  for each row execute function public.cek_jadwal_penjurian();


-- ---------------------------------------------------------------------
-- Kelayakan: jenjang, kuota per sekolah per bidang, dan kuota total lomba.
-- ---------------------------------------------------------------------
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
  v_baru boolean;
begin
  select sk.jenjang, s.id_sekolah into v_jenjang, v_sekolah
    from public."Siswa" s left join public."Sekolah" sk on sk.id = s.id_sekolah
   where s.id = p_id_siswa;

  select l.id, l.jenjang, l.kuota_maks, l.kuota_total into v_lomba
    from public."Bidang_Lomba" b join public."Lomba" l on l.id = b.id_lomba
   where b.id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;

  if v_jenjang is not null and v_lomba.jenjang is not null and cardinality(v_lomba.jenjang) > 0
     and not (v_jenjang = any (v_lomba.jenjang::text[])) then
    raise exception 'Jenjang tidak sesuai';
  end if;

  -- Kuota hanya berlaku untuk pendaftar baru.
  v_baru := not exists (
    select 1 from public."Keikutsertaan" k where k.id_siswa = p_id_siswa and k.id_bidang_lomba = p_id_bidang);
  if not v_baru then return; end if;

  -- Maksimal peserta per sekolah untuk setiap bidang.
  if v_lomba.kuota_maks is not null then
    select count(*) into v_terisi
      from public."Keikutsertaan" k join public."Siswa" s on s.id = k.id_siswa
     where k.id_bidang_lomba = p_id_bidang and s.id_sekolah = v_sekolah;
    if v_terisi >= v_lomba.kuota_maks then raise exception 'Kuota lomba sudah penuh'; end if;
  end if;

  -- Maksimal peserta keseluruhan lomba (semua sekolah, semua bidang).
  if v_lomba.kuota_total is not null then
    select count(*) into v_terisi
      from public."Keikutsertaan" k join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
     where b.id_lomba = v_lomba.id;
    if v_terisi >= v_lomba.kuota_total then raise exception 'Kuota total lomba sudah penuh'; end if;
  end if;
end $$;


-- ---------------------------------------------------------------------
-- Aturan perubahan data lomba
--   Draf                         : semua boleh diubah.
--   Dipublikasikan (≠ draf)      : tidak bisa kembali ke draf bila sudah ada peserta.
--     + sudah ada peserta        : jenjang hanya boleh ditambah; kuota hanya boleh dinaikkan/dibebaskan;
--                                  tanggal boleh diundur, tidak boleh dimajukan ke masa lalu, tidak boleh dikosongkan.
--   Selesai                      : hanya deskripsi, poster, SK pemenang yang boleh diubah.
--   Mempublikasikan (draf → dibuka) wajib: bidang, juknis, jadwal pendaftaran, unggah, dan pengumuman.
-- ---------------------------------------------------------------------
create or replace function public.jaga_perubahan_lomba()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_hari_ini date := (now() at time zone 'Asia/Makassar')::date;
  v_ada_peserta boolean;
  v_batas date;
  v_umum date;
begin
  v_batas := (new.batas_pengumpulan at time zone 'Asia/Makassar')::date;
  v_umum := (new.tanggal_pengumuman at time zone 'Asia/Makassar')::date;

  -- Urutan tanggal tahapan.
  if new.tanggal_mulai is not null and new.batas_pendaftaran is not null and new.batas_pendaftaran < new.tanggal_mulai then
    raise exception 'Batas pendaftaran tidak boleh sebelum pendaftaran dibuka';
  end if;
  if new.mulai_unggah is not null and new.tanggal_mulai is not null and new.mulai_unggah < new.tanggal_mulai then
    raise exception 'Unggah karya tidak boleh dimulai sebelum pendaftaran dibuka';
  end if;
  if new.mulai_unggah is not null and v_batas is not null and v_batas < new.mulai_unggah then
    raise exception 'Batas unggah karya tidak boleh sebelum unggah karya dibuka';
  end if;
  if new.batas_pendaftaran is not null and v_batas is not null and v_batas < new.batas_pendaftaran then
    raise exception 'Batas unggah karya tidak boleh sebelum batas pendaftaran';
  end if;
  if new.mulai_verifikasi is not null and new.selesai_verifikasi is not null and new.selesai_verifikasi < new.mulai_verifikasi then
    raise exception 'Selesai verifikasi tidak boleh sebelum mulai verifikasi';
  end if;
  if new.mulai_verifikasi is not null and new.mulai_unggah is not null and new.mulai_verifikasi < new.mulai_unggah then
    raise exception 'Verifikasi berkas tidak boleh dimulai sebelum unggah karya dibuka';
  end if;
  if new.mulai_penjurian is not null and v_batas is not null and new.mulai_penjurian < v_batas then
    raise exception 'Penjurian dimulai setelah batas unggah karya';
  end if;
  if new.mulai_penjurian is not null and new.selesai_penjurian is not null and new.selesai_penjurian < new.mulai_penjurian then
    raise exception 'Selesai penjurian tidak boleh sebelum mulai penjurian';
  end if;
  if v_umum is not null and coalesce(new.selesai_penjurian, new.mulai_penjurian, v_batas) is not null
     and v_umum < coalesce(new.selesai_penjurian, new.mulai_penjurian, v_batas) then
    raise exception 'Tanggal pengumuman harus setelah penjurian selesai';
  end if;

  if tg_op = 'INSERT' then return new; end if;

  -- Mempublikasikan lomba: data wajib lengkap.
  if old.status = 'draf' and new.status <> 'draf' then
    if not exists (select 1 from public."Bidang_Lomba" b where b.id_lomba = new.id) then
      raise exception 'Lomba belum bisa dipublikasikan: tambahkan minimal satu bidang lomba';
    end if;
    if new.lokasi_juknis is null then
      raise exception 'Lomba belum bisa dipublikasikan: unggah juknis terlebih dahulu';
    end if;
    if new.tanggal_mulai is null or new.batas_pendaftaran is null or new.batas_pengumpulan is null or new.tanggal_pengumuman is null then
      raise exception 'Lomba belum bisa dipublikasikan: lengkapi tanggal pendaftaran, unggah karya, dan pengumuman';
    end if;
  end if;

  if old.status = 'draf' then return new; end if;

  v_ada_peserta := exists (
    select 1 from public."Keikutsertaan" k join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
     where b.id_lomba = new.id);

  -- Lomba selesai: data inti dikunci.
  if old.status = 'selesai' and new.status = 'selesai' then
    if new.nama_lomba is distinct from old.nama_lomba or new.jenjang is distinct from old.jenjang
       or new.kategori is distinct from old.kategori or new.kuota_maks is distinct from old.kuota_maks
       or new.kuota_total is distinct from old.kuota_total or new.lokasi_juknis is distinct from old.lokasi_juknis
       or new.syarat is distinct from old.syarat
       or new.tanggal_mulai is distinct from old.tanggal_mulai or new.batas_pendaftaran is distinct from old.batas_pendaftaran
       or new.mulai_unggah is distinct from old.mulai_unggah or new.batas_pengumpulan is distinct from old.batas_pengumpulan
       or new.mulai_verifikasi is distinct from old.mulai_verifikasi or new.selesai_verifikasi is distinct from old.selesai_verifikasi
       or new.mulai_penjurian is distinct from old.mulai_penjurian or new.selesai_penjurian is distinct from old.selesai_penjurian
       or new.tanggal_pengumuman is distinct from old.tanggal_pengumuman then
      raise exception 'Lomba sudah selesai: hanya deskripsi, poster, dan SK pemenang yang bisa diubah';
    end if;
    return new;
  end if;

  if not v_ada_peserta then return new; end if;

  if new.status = 'draf' then
    raise exception 'Lomba yang sudah memiliki peserta tidak bisa dikembalikan ke draf';
  end if;

  if not (coalesce(new.jenjang, '{}') @> coalesce(old.jenjang, '{}')) then
    raise exception 'Jenjang lomba yang sudah memiliki peserta hanya boleh ditambah, tidak boleh dikurangi';
  end if;

  if old.kuota_maks is not null and new.kuota_maks is not null and new.kuota_maks < old.kuota_maks then
    raise exception 'Kuota per sekolah tidak boleh dikurangi setelah ada peserta';
  end if;
  if old.kuota_total is not null and new.kuota_total is not null and new.kuota_total < old.kuota_total then
    raise exception 'Kuota total tidak boleh dikurangi setelah ada peserta';
  end if;

  -- Tanggal: tidak boleh dikosongkan, dan tidak boleh dimajukan ke masa lalu.
  if (old.tanggal_mulai is not null and new.tanggal_mulai is null)
     or (old.batas_pendaftaran is not null and new.batas_pendaftaran is null)
     or (old.mulai_unggah is not null and new.mulai_unggah is null)
     or (old.batas_pengumpulan is not null and new.batas_pengumpulan is null)
     or (old.mulai_verifikasi is not null and new.mulai_verifikasi is null)
     or (old.selesai_verifikasi is not null and new.selesai_verifikasi is null)
     or (old.mulai_penjurian is not null and new.mulai_penjurian is null)
     or (old.selesai_penjurian is not null and new.selesai_penjurian is null)
     or (old.tanggal_pengumuman is not null and new.tanggal_pengumuman is null) then
    raise exception 'Tanggal tahapan tidak boleh dikosongkan setelah ada peserta';
  end if;
  if (new.tanggal_mulai is distinct from old.tanggal_mulai and new.tanggal_mulai < least(old.tanggal_mulai, v_hari_ini))
     or (new.batas_pendaftaran is distinct from old.batas_pendaftaran and new.batas_pendaftaran < least(old.batas_pendaftaran, v_hari_ini))
     or (new.mulai_unggah is distinct from old.mulai_unggah and new.mulai_unggah < least(old.mulai_unggah, v_hari_ini))
     or (new.batas_pengumpulan is distinct from old.batas_pengumpulan and new.batas_pengumpulan < least(old.batas_pengumpulan, now()))
     or (new.mulai_verifikasi is distinct from old.mulai_verifikasi and new.mulai_verifikasi < least(old.mulai_verifikasi, v_hari_ini))
     or (new.selesai_verifikasi is distinct from old.selesai_verifikasi and new.selesai_verifikasi < least(old.selesai_verifikasi, v_hari_ini))
     or (new.mulai_penjurian is distinct from old.mulai_penjurian and new.mulai_penjurian < least(old.mulai_penjurian, v_hari_ini))
     or (new.selesai_penjurian is distinct from old.selesai_penjurian and new.selesai_penjurian < least(old.selesai_penjurian, v_hari_ini))
     or (new.tanggal_pengumuman is distinct from old.tanggal_pengumuman and new.tanggal_pengumuman < least(old.tanggal_pengumuman, now())) then
    raise exception 'Tanggal tahapan tidak boleh dimajukan ke tanggal yang sudah lewat';
  end if;

  return new;
end $$;
revoke execute on function public.jaga_perubahan_lomba() from public, anon, authenticated;

drop trigger if exists jaga_perubahan_lomba on public."Lomba";
create trigger jaga_perubahan_lomba
  before insert or update on public."Lomba"
  for each row execute function public.jaga_perubahan_lomba();


-- ---------------------------------------------------------------------
-- Aturan bidang lomba
--   Lomba ditutup / selesai : bidang tidak bisa ditambah atau dihapus.
--   Bidang yang sudah memiliki peserta: tidak bisa dihapus; bentuk karya & jenis peserta dikunci.
-- ---------------------------------------------------------------------
create or replace function public.jaga_bidang_lomba()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
  v_ada_peserta boolean;
begin
  select l.status into v_status from public."Lomba" l
   where l.id = (case when tg_op = 'DELETE' then old.id_lomba else new.id_lomba end);

  if tg_op = 'INSERT' then
    if v_status in ('ditutup', 'selesai') then
      raise exception 'Bidang tidak bisa ditambah: lomba sudah masuk tahap penjurian atau selesai';
    end if;
    return new;
  end if;

  v_ada_peserta := exists (select 1 from public."Keikutsertaan" k where k.id_bidang_lomba = old.id);

  if tg_op = 'DELETE' then
    if v_ada_peserta then
      raise exception 'Bidang ini sudah memiliki peserta, tidak bisa dihapus';
    end if;
    if v_status in ('ditutup', 'selesai') then
      raise exception 'Bidang tidak bisa dihapus: lomba sudah masuk tahap penjurian atau selesai';
    end if;
    return old;
  end if;

  if v_ada_peserta and (new.jenis_karya is distinct from old.jenis_karya or new.jenis_peserta is distinct from old.jenis_peserta) then
    raise exception 'Bentuk karya dan jenis peserta tidak bisa diubah karena bidang sudah memiliki peserta';
  end if;
  return new;
end $$;
revoke execute on function public.jaga_bidang_lomba() from public, anon, authenticated;

drop trigger if exists jaga_bidang_lomba on public."Bidang_Lomba";
create trigger jaga_bidang_lomba
  before insert or update or delete on public."Bidang_Lomba"
  for each row execute function public.jaga_bidang_lomba();


-- ---------------------------------------------------------------------
-- Notifikasi perubahan jadwal / juknis / kuota ke peserta & guru pembimbing.
-- ---------------------------------------------------------------------
create or replace function public.notif_perubahan_lomba()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_apa text[] := '{}';
  v_penerima bigint[];
begin
  if new.status = 'draf' or old.status = 'draf' then return new; end if;

  if new.tanggal_mulai is distinct from old.tanggal_mulai or new.batas_pendaftaran is distinct from old.batas_pendaftaran
     or new.mulai_unggah is distinct from old.mulai_unggah or new.batas_pengumpulan is distinct from old.batas_pengumpulan
     or new.mulai_verifikasi is distinct from old.mulai_verifikasi or new.selesai_verifikasi is distinct from old.selesai_verifikasi
     or new.mulai_penjurian is distinct from old.mulai_penjurian or new.selesai_penjurian is distinct from old.selesai_penjurian
     or new.tanggal_pengumuman is distinct from old.tanggal_pengumuman then
    v_apa := v_apa || 'jadwal tahapan';
  end if;
  if new.lokasi_juknis is distinct from old.lokasi_juknis then v_apa := v_apa || 'juknis'; end if;
  if new.syarat is distinct from old.syarat then v_apa := v_apa || 'persyaratan'; end if;
  if new.kuota_maks is distinct from old.kuota_maks or new.kuota_total is distinct from old.kuota_total then
    v_apa := v_apa || 'kuota peserta';
  end if;
  if cardinality(v_apa) = 0 then return new; end if;

  -- Siswa peserta lomba ini + semua guru aktif di sekolah peserta.
  select coalesce(array_agg(x), '{}') into v_penerima from (
    select s.id_profil as x
      from public."Keikutsertaan" k
      join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
      join public."Siswa" s on s.id = k.id_siswa
     where b.id_lomba = new.id
    union
    select g.id_profil
      from public."Guru" g
     where g.status_akun = 'aktif'
       and g.id_sekolah in (
         select s.id_sekolah from public."Keikutsertaan" k
           join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
           join public."Siswa" s on s.id = k.id_siswa
          where b.id_lomba = new.id)
  ) t;

  perform public.kirim_notifikasi_massal(v_penerima,
    'Perubahan lomba: ' || new.nama_lomba,
    'Panitia memperbarui ' || array_to_string(v_apa, ', ') || '. Buka detail lomba untuk melihat ketentuan terbaru.',
    'peringatan', '/berandasiswa');
  return new;
end $$;
revoke execute on function public.notif_perubahan_lomba() from public, anon, authenticated;

drop trigger if exists notif_perubahan_lomba on public."Lomba";
create trigger notif_perubahan_lomba
  after update on public."Lomba"
  for each row execute function public.notif_perubahan_lomba();



-- ################ 20261206000019_kesediaan_dan_monitor_juri.sql ################
-- =====================================================================
-- Fase 2 (catatan dosen): alur juri
--   1. Permintaan menjadi juri lewat sistem + pernyataan kesediaan (bukan lewat WA).
--      Penugasan_Juri.status: 'menunggu' → 'diterima' / 'ditolak'.
--      Hanya penugasan 'diterima' yang memberi akses antrean & ikut dihitung dalam nilai akhir.
--   2. Antrean juri membawa jadwal penjurian (mulai/selesai).
--   3. Admin memantau penilaian per bidang & per juri, melihat hasil/peringkat per bidang,
--      dan baru bisa mengumumkan setelah SEMUA karya valid selesai dinilai.
-- =====================================================================

-- ---------- 1. Status kesediaan ----------
alter table public."Penugasan_Juri"
  add column if not exists status varchar not null default 'menunggu',
  add column if not exists ditanggapi_pada timestamptz,
  add column if not exists alasan_tolak varchar;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'penugasan_status_cek') then
    alter table public."Penugasan_Juri" add constraint penugasan_status_cek
      check (status in ('menunggu', 'diterima', 'ditolak'));
  end if;
end $$;

-- Penugasan lama dianggap sudah bersedia (sudah berjalan sebelum fitur ini ada).
update public."Penugasan_Juri" set status = 'diterima', ditanggapi_pada = coalesce(ditugaskan_pada, now())
 where status = 'menunggu' and ditanggapi_pada is null;

-- Hanya bidang yang sudah disetujui juri.
create or replace function public.bidang_juri_saya() returns setof bigint
language sql stable security definer set search_path = '' as $$
  select pj.id_bidang_lomba from public."Penugasan_Juri" pj
   where pj.id_juri = public.juri_saya_id() and pj.status = 'diterima'
$$;

-- Juri menanggapi permintaan.
create or replace function public.tanggapi_penugasan(p_id bigint, p_bersedia boolean, p_alasan text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v record;
  v_status text := case when p_bersedia then 'diterima' else 'ditolak' end;
begin
  select pj.id, pj.status, pj.id_juri, b.nama_bidang, l.nama_lomba, pp.nama_lengkap into v
    from public."Penugasan_Juri" pj
    join public."Bidang_Lomba" b on b.id = pj.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
    join public."Juri" j on j.id = pj.id_juri
    join public."Profil_Pengguna" pp on pp.id = j.id_profil
   where pj.id = p_id and pj.id_juri = public.juri_saya_id();
  if not found then raise exception 'Permintaan tidak ditemukan'; end if;
  if v.status <> 'menunggu' then raise exception 'Permintaan ini sudah ditanggapi'; end if;
  if not p_bersedia and length(trim(coalesce(p_alasan, ''))) < 5 then
    raise exception 'Tuliskan alasan penolakan (minimal 5 karakter)';
  end if;

  update public."Penugasan_Juri"
     set status = v_status, ditanggapi_pada = now(),
         alasan_tolak = case when p_bersedia then null else left(trim(p_alasan), 300) end
   where id = p_id;

  perform public.kirim_notifikasi_massal(public.profil_admin_aktif(),
    case when p_bersedia then 'Juri bersedia menilai' else 'Juri menolak permintaan' end,
    coalesce(v.nama_lengkap, 'Juri') || (case when p_bersedia then ' bersedia menilai ' else ' tidak bersedia menilai ' end)
      || coalesce(v.nama_bidang, '') || ' — ' || coalesce(v.nama_lomba, '')
      || (case when p_bersedia then '.' else '. Alasan: ' || left(trim(p_alasan), 200) end),
    case when p_bersedia then 'sukses' else 'peringatan' end, '/juri');
  return v_status;
end $$;
revoke execute on function public.tanggapi_penugasan(bigint, boolean, text) from public, anon;
grant execute on function public.tanggapi_penugasan(bigint, boolean, text) to authenticated;

-- Notifikasi permintaan ke juri.
create or replace function public.notif_penugasan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select j.id_profil, b.nama_bidang, l.nama_lomba, l.mulai_penjurian, l.selesai_penjurian into v
    from public."Juri" j, public."Bidang_Lomba" b join public."Lomba" l on l.id = b.id_lomba
   where j.id = new.id_juri and b.id = new.id_bidang_lomba;
  if new.status = 'menunggu' then
    perform public.kirim_notifikasi(v.id_profil, 'Permintaan menjadi juri',
      'Anda diminta menilai ' || coalesce(v.nama_bidang, '') || ' — ' || coalesce(v.nama_lomba, '')
        || coalesce(' (penjurian ' || to_char(v.mulai_penjurian, 'DD-MM-YYYY')
                    || coalesce(' s.d. ' || to_char(v.selesai_penjurian, 'DD-MM-YYYY'), '') || ')', '')
        || '. Nyatakan kesediaan Anda di beranda juri.',
      'peringatan', '/berandajuri');
  end if;
  return new;
end $$;

-- Nilai akhir hanya menunggu juri yang sudah bersedia.
create or replace function public.hitung_hasil_karya(p_id_karya bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_kk bigint; v_bidang bigint; v_juri_total int; v_juri_final int; v_nilai numeric;
begin
  select k.id, k.id_bidang_lomba into v_kk, v_bidang
    from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan where kl.id = p_id_karya;
  select count(*) into v_juri_total from public."Penugasan_Juri" pj join public."Juri" j on j.id = pj.id_juri
   where pj.id_bidang_lomba = v_bidang and j.status = 'aktif' and pj.status = 'diterima';
  select count(distinct pn.id_juri) into v_juri_final from public."Penilaian" pn
   where pn.id_karya_lomba = p_id_karya and pn.diserahkan_pada is not null;
  if v_juri_final = 0 or v_juri_final < v_juri_total then return; end if;

  select round(avg(skor), 2) into v_nilai from (
    select sum(pn.nilai * kp.bobot) / nullif(sum(kp.bobot), 0) as skor
      from public."Penilaian" pn join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
     where pn.id_karya_lomba = p_id_karya and pn.diserahkan_pada is not null
     group by pn.id_juri
  ) t;

  insert into public."Hasil_Lomba" (id_keikutsertaan, nilai_akhir, status_pengumuman, diperbarui_pada)
  values (v_kk, v_nilai, 'draf', now())
  on conflict (id_keikutsertaan) do update set nilai_akhir = excluded.nilai_akhir, diperbarui_pada = now();

  update public."Hasil_Lomba" h set peringkat = r.rk, diperbarui_pada = now()
    from (
      select h2.id, rank() over (order by h2.nilai_akhir desc) as rk
        from public."Hasil_Lomba" h2 join public."Keikutsertaan" k2 on k2.id = h2.id_keikutsertaan
       where k2.id_bidang_lomba = v_bidang and h2.nilai_akhir is not null
    ) r
   where h.id = r.id;

  update public."Hasil_Lomba" set catatan_juri = (
    select left(string_agg(distinct pn.umpan_balik, ' | '), 1000) from public."Penilaian" pn
     where pn.id_karya_lomba = p_id_karya and pn.umpan_balik is not null
  ) where id_keikutsertaan = v_kk;
end $$;
revoke execute on function public.hitung_hasil_karya(bigint) from public, anon, authenticated;


-- ---------- 2. Antrean juri + jadwal penjurian ----------
drop function if exists public.antrean_juri();
create function public.antrean_juri()
returns table (
  id_karya bigint, id_bidang bigint, id_lomba bigint, lomba text, bidang text, kategori text,
  judul text, deskripsi text,
  lokasi_berkas text, lokasi_poster text, berkas_pendukung jsonb, tautan_video text,
  diunggah_pada timestamptz, batas_penilaian timestamptz, rubrik_terkunci boolean,
  nilai jsonb, catatan text, final boolean, diserahkan_pada timestamptz,
  mulai_penjurian date, selesai_penjurian date, nomor_urut int
)
language sql stable security definer set search_path = '' as $$
  select kl.id, b.id, l.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text,
         kl.judul::text, kl.deskripsi::text,
         kl.lokasi_berkas::text, kl.lokasi_poster::text, kl.berkas_pendukung, kl.tautan_video::text,
         kl.diunggah_pada, l.tanggal_pengumuman, b.rubrik_terkunci,
         coalesce((select jsonb_object_agg(pn.id_kriteria_penilaian::text, pn.nilai)
                     from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), '{}'::jsonb),
         (select max(pn.umpan_balik) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id())::text,
         coalesce((select bool_and(pn.diserahkan_pada is not null) from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), false),
         (select max(pn.diserahkan_pada) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()),
         l.mulai_penjurian, l.selesai_penjurian,
         -- Nomor urut tetap per bidang (urutan unggah), tidak berubah setelah karya dinilai.
         (row_number() over (partition by b.id order by kl.diunggah_pada, kl.id))::int
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where b.id in (select public.bidang_juri_saya())
     and kl.status_validasi_berkass = 'valid'
   order by b.id, kl.diunggah_pada, kl.id
$$;
revoke execute on function public.antrean_juri() from public, anon;
grant execute on function public.antrean_juri() to authenticated;


-- ---------- 3. Pemantauan admin ----------
-- Satu baris per bidang lomba, dengan daftar juri & progresnya (jsonb).
create or replace function public.monitor_penilaian(p_id_lomba bigint)
returns table (
  id_bidang bigint, bidang text, rubrik_terkunci boolean,
  karya_valid int, karya_menunggu_validasi int, karya_dinilai int, hasil_diumumkan int,
  juri jsonb
)
language sql stable security definer set search_path = '' as $$
  select b.id, b.nama_bidang::text, b.rubrik_terkunci,
    (select count(*) from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
      where k.id_bidang_lomba = b.id and kl.status_validasi_berkass = 'valid')::int,
    (select count(*) from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
      where k.id_bidang_lomba = b.id and coalesce(kl.status_validasi_berkass, 'menunggu') not in ('valid', 'ditolak'))::int,
    (select count(*) from public."Hasil_Lomba" h join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
      join public."Karya_Lomba" kl on kl.id_keikutsertaan = k.id
      where k.id_bidang_lomba = b.id and h.nilai_akhir is not null and kl.status_validasi_berkass = 'valid')::int,
    (select count(*) from public."Hasil_Lomba" h join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
      where k.id_bidang_lomba = b.id and h.status_pengumuman = 'diumumkan')::int,
    coalesce((
      select jsonb_agg(jsonb_build_object(
               'id_penugasan', pj.id, 'id_juri', j.id, 'nama', pp.nama_lengkap, 'keahlian', j.bidang_keahlian,
               'status', pj.status, 'alasan', pj.alasan_tolak, 'aktif', j.status = 'aktif',
               'final', (select count(distinct pn.id_karya_lomba) from public."Penilaian" pn
                          join public."Karya_Lomba" kl on kl.id = pn.id_karya_lomba
                          join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
                         where pn.id_juri = j.id and k.id_bidang_lomba = b.id and pn.diserahkan_pada is not null
                           and kl.status_validasi_berkass = 'valid'),
               'draf', (select count(distinct pn.id_karya_lomba) from public."Penilaian" pn
                          join public."Karya_Lomba" kl on kl.id = pn.id_karya_lomba
                          join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
                         where pn.id_juri = j.id and k.id_bidang_lomba = b.id and pn.diserahkan_pada is null
                           and kl.status_validasi_berkass = 'valid')
             ) order by pp.nama_lengkap)
        from public."Penugasan_Juri" pj
        join public."Juri" j on j.id = pj.id_juri
        join public."Profil_Pengguna" pp on pp.id = j.id_profil
       where pj.id_bidang_lomba = b.id
    ), '[]'::jsonb)
  from public."Bidang_Lomba" b
  where b.id_lomba = p_id_lomba and public.adalah_admin()
  order by b.id
$$;
revoke execute on function public.monitor_penilaian(bigint) from public, anon;
grant execute on function public.monitor_penilaian(bigint) to authenticated;

-- Hasil & peringkat per bidang (admin melihat identitas peserta; juri tidak).
create or replace function public.hasil_bidang(p_id_bidang bigint)
returns table (
  id_karya bigint, judul text, nama_siswa text, nama_tim text, sekolah text,
  nilai_akhir numeric, peringkat bigint, status_pengumuman text, juri_final int
)
language sql stable security definer set search_path = '' as $$
  select kl.id, kl.judul::text, pp.nama_lengkap::text, kl.nama_tim::text, sk.nama_sekolah::text,
         h.nilai_akhir, h.peringkat, coalesce(h.status_pengumuman, 'belum')::text,
         (select count(distinct pn.id_juri) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.diserahkan_pada is not null)::int
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pp on pp.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
    left join public."Hasil_Lomba" h on h.id_keikutsertaan = k.id
   where k.id_bidang_lomba = p_id_bidang and kl.status_validasi_berkass = 'valid' and public.adalah_admin()
   order by h.peringkat nulls last, kl.judul
$$;
revoke execute on function public.hasil_bidang(bigint) from public, anon;
grant execute on function public.hasil_bidang(bigint) to authenticated;


-- ---------- 4. Umumkan hanya bila semua karya valid sudah punya nilai akhir ----------
create or replace function public.umumkan_hasil(p_id_lomba bigint)
returns int language plpgsql security definer set search_path = '' as $$
declare v_jumlah int; v_belum int; v_menunggu int;
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;

  select count(*) into v_menunggu
    from public."Penugasan_Juri" pj join public."Bidang_Lomba" b on b.id = pj.id_bidang_lomba
   where b.id_lomba = p_id_lomba and pj.status = 'menunggu';
  if v_menunggu > 0 then
    raise exception 'Masih ada % permintaan juri yang belum dijawab', v_menunggu;
  end if;

  select count(*) into v_belum
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    left join public."Hasil_Lomba" h on h.id_keikutsertaan = k.id
   where b.id_lomba = p_id_lomba and kl.status_validasi_berkass = 'valid' and h.nilai_akhir is null;
  if v_belum > 0 then
    raise exception 'Masih ada % karya yang belum selesai dinilai semua juri', v_belum;
  end if;

  update public."Hasil_Lomba" h set status_pengumuman = 'diumumkan', diumumkan_pada = now(), diperbarui_pada = now()
    from public."Keikutsertaan" k join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
   where k.id = h.id_keikutsertaan and b.id_lomba = p_id_lomba and h.status_pengumuman is distinct from 'diumumkan';
  get diagnostics v_jumlah = row_count;
  if v_jumlah = 0 then raise exception 'Belum ada hasil penilaian final untuk diumumkan'; end if;
  update public."Lomba" set status = 'selesai', diperbarui_pada = now() where id = p_id_lomba;
  return v_jumlah;
end $$;


-- ---------- 5. Progres penilaian di portal guru: hanya juri yang sudah bersedia ----------
create or replace function public.progres_penilaian_sekolah()
returns table (id_karya bigint, juri_selesai bigint, juri_total bigint, skor_rata numeric)
language sql stable security definer set search_path = '' as $$
  select kl.id,
         (select count(distinct p.id_juri) from public."Penilaian" p
           where p.id_karya_lomba = kl.id and p.diserahkan_pada is not null),
         (select count(*) from public."Penugasan_Juri" pj
           where pj.id_bidang_lomba = k.id_bidang_lomba and pj.status = 'diterima'),
         (select round(avg(p.nilai), 1) from public."Penilaian" p where p.id_karya_lomba = kl.id)
  from public."Karya_Lomba" kl
  join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
  join public."Siswa" s on s.id = k.id_siswa
  where s.id_sekolah = public.sekolah_guru_aktif()
$$;



-- ################ 20261206000020_lapor_kesalahan_sertifikat.sql ################
-- =====================================================================
-- Fase 3 (catatan dosen): e-sertifikat langsung diunduh, tidak perlu diajukan.
-- Pengajuan hanya bila ada kesalahan data pada sertifikat → laporan ke admin.
-- =====================================================================

create or replace function public.lapor_kesalahan_sertifikat(p_id_sertifikat bigint, p_pesan text)
returns void language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  if length(trim(coalesce(p_pesan, ''))) < 10 then
    raise exception 'Jelaskan kesalahannya (minimal 10 karakter)';
  end if;

  select sp.nomor_sertifikat, pp.nama_lengkap, s.nisn, l.nama_lomba, b.nama_bidang into v
    from public."Sertifikat_Pemenang" sp
    join public."Hasil_Lomba" h on h.id = sp.id_hasil_lomba
    join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pp on pp.id = s.id_profil
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where sp.id = p_id_sertifikat and s.id = public.siswa_saya_id();
  if not found then raise exception 'Sertifikat tidak ditemukan'; end if;

  perform public.kirim_notifikasi_massal(public.profil_admin_aktif(),
    'Laporan kesalahan sertifikat',
    coalesce(v.nama_lengkap, 'Siswa') || ' (NISN ' || coalesce(v.nisn, '-') || ') — ' || coalesce(v.nama_lomba, '')
      || ' / ' || coalesce(v.nama_bidang, '') || ', sertifikat ' || coalesce(v.nomor_sertifikat, '#' || p_id_sertifikat)
      || ': ' || left(trim(p_pesan), 300),
    'peringatan', '/peserta');
end $$;
revoke execute on function public.lapor_kesalahan_sertifikat(bigint, text) from public, anon;
grant execute on function public.lapor_kesalahan_sertifikat(bigint, text) to authenticated;



-- ################ 20261206000021_email_sekolah_laporan_arsip.sql ################
-- =====================================================================
-- Fase 4 (catatan dosen):
--   1. Email sekolah + email otomatis (lomba dibuka, jadwal berubah, hasil diumumkan,
--      pengumuman terbit). Email masuk antrean lalu dikirim Edge Function `kirim-email`.
--   2. Laporan prestasi: sekolah berprestasi, juara per sekolah, tren peserta per tahun.
--   3. Masa tampil pengumuman (tampil_sampai) → setelah lewat masuk arsip.
--   4. dasbor_pimpinan hanya menghitung juri yang sudah menyatakan bersedia.
-- Jalankan SETELAH migrasi 17–20.
-- =====================================================================

/* ---------- 1a. Email sekolah ----------
   Disimpan terpisah dari "Sekolah" karena tabel Sekolah dibaca semua pengguna
   (form pendaftaran), sedangkan email sekolah hanya untuk admin. */
create table if not exists public."Kontak_Sekolah" (
  id_sekolah bigint primary key references public."Sekolah"(id) on delete cascade,
  email varchar(120) not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  aktif boolean not null default true,
  diperbarui_pada timestamptz not null default now()
);
alter table public."Kontak_Sekolah" enable row level security;
drop policy if exists "admin_semua" on public."Kontak_Sekolah";
create policy "admin_semua" on public."Kontak_Sekolah" for all to authenticated
  using (public.adalah_admin()) with check (public.adalah_admin());

/* ---------- 1b. Antrean email ---------- */
create table if not exists public."Antrean_Email" (
  id bigint generated always as identity primary key,
  id_sekolah bigint references public."Sekolah"(id) on delete set null,
  ke varchar(120) not null,
  subjek varchar(200) not null,
  isi text not null,
  tautan varchar(200),
  jenis varchar(30) not null default 'info',
  status varchar(10) not null default 'menunggu' check (status in ('menunggu', 'proses', 'terkirim', 'gagal')),
  percobaan int not null default 0,
  galat varchar(300),
  dibuat_pada timestamptz not null default now(),
  diklaim_pada timestamptz,
  terkirim_pada timestamptz
);
create index if not exists antrean_email_status_idx on public."Antrean_Email" (status, id);
alter table public."Antrean_Email" enable row level security;
drop policy if exists "admin_baca" on public."Antrean_Email";
create policy "admin_baca" on public."Antrean_Email" for select to authenticated using (public.adalah_admin());
drop policy if exists "admin_ubah" on public."Antrean_Email";
create policy "admin_ubah" on public."Antrean_Email" for update to authenticated
  using (public.adalah_admin()) with check (public.adalah_admin());

/** Masukkan email ke antrean untuk sekolah tertentu (null = semua sekolah yang punya email). */
create or replace function public.antre_email_sekolah(
  p_sekolah bigint[], p_subjek text, p_isi text, p_tautan text default null, p_jenis text default 'info')
returns int language sql security definer set search_path = '' as $$
  with ins as (
    insert into public."Antrean_Email" (id_sekolah, ke, subjek, isi, tautan, jenis)
    select k.id_sekolah, k.email, left(p_subjek, 200), p_isi, left(p_tautan, 200), p_jenis
      from public."Kontak_Sekolah" k
     where k.aktif and (p_sekolah is null or k.id_sekolah = any (p_sekolah))
    returning 1)
  select count(*)::int from ins;
$$;
revoke execute on function public.antre_email_sekolah(bigint[], text, text, text, text) from public, anon, authenticated;

/** Dipakai Edge Function (service role): ambil sebagian antrean dengan aman (tidak terkirim dua kali). */
create or replace function public.klaim_antrean_email(p_batas int default 40)
returns setof public."Antrean_Email" language sql security definer set search_path = '' as $$
  update public."Antrean_Email" a
     set status = 'proses', percobaan = a.percobaan + 1, diklaim_pada = now()
   where a.id in (
     select id from public."Antrean_Email"
      where (status = 'menunggu' or (status = 'proses' and diklaim_pada < now() - interval '10 minutes'))
        and percobaan < 5
      order by id limit greatest(1, least(p_batas, 100))
      for update skip locked)
  returning a.*;
$$;
revoke execute on function public.klaim_antrean_email(int) from public, anon, authenticated;
grant execute on function public.klaim_antrean_email(int) to service_role;

/** Admin: kirim email uji ke satu sekolah. */
create or replace function public.uji_email_sekolah(p_id_sekolah bigint)
returns int language plpgsql security definer set search_path = '' as $$
declare v_nama text; v_n int;
begin
  if not public.adalah_admin() then raise exception 'Hanya admin'; end if;
  select nama_sekolah into v_nama from public."Sekolah" where id = p_id_sekolah;
  v_n := public.antre_email_sekolah(array[p_id_sekolah], 'Uji email SIKARYA Dikda Sulut',
    'Yth. Kepala ' || coalesce(v_nama, 'Sekolah') || E',\n\nIni email uji dari SIKARYA Dikda Sulut. '
    || E'Jika email ini diterima, informasi lomba, perubahan jadwal, dan hasil lomba akan dikirim otomatis ke alamat ini.\n\nTerima kasih.',
    null, 'uji');
  if v_n = 0 then raise exception 'Sekolah ini belum memiliki email aktif'; end if;
  return v_n;
end $$;
revoke execute on function public.uji_email_sekolah(bigint) from public, anon;
grant execute on function public.uji_email_sekolah(bigint) to authenticated;

/* ---------- 1c. Pemicu email ---------- */

create or replace function public.tgl_wita(p timestamptz) returns text
language sql immutable set search_path = '' as $$
  select to_char(p at time zone 'Asia/Makassar', 'DD-MM-YYYY')
$$;

/** Ringkasan jadwal & bidang lomba untuk badan email. */
create or replace function public.ringkasan_lomba_email(p_id bigint) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(l.deskripsi || E'\n\n', '')
    || 'Kategori: ' || coalesce(nullif(l.kategori, ''), '-') || E'\n'
    || 'Jenjang: ' || coalesce(array_to_string(l.jenjang, ', '), 'Semua jenjang') || E'\n'
    || 'Bidang lomba: ' || coalesce((select string_agg(b.nama_bidang
         || case when b.jenis_peserta = 'tim' then ' (kelompok)' else ' (perorangan)' end, ', ' order by b.id)
         from public."Bidang_Lomba" b where b.id_lomba = l.id), '-') || E'\n\n'
    || E'Tahapan:\n'
    || '• Pendaftaran: ' || coalesce(to_char(l.tanggal_mulai, 'DD-MM-YYYY'), '-') || ' s.d. ' || coalesce(to_char(l.batas_pendaftaran, 'DD-MM-YYYY'), '-') || E'\n'
    || '• Unggah karya: ' || coalesce(to_char(l.mulai_unggah, 'DD-MM-YYYY'), '-') || ' s.d. ' || coalesce(public.tgl_wita(l.batas_pengumpulan), '-') || E' pukul 23.59 WITA\n'
    || case when l.mulai_verifikasi is not null then '• Verifikasi berkas: ' || to_char(l.mulai_verifikasi, 'DD-MM-YYYY') || ' s.d. ' || coalesce(to_char(l.selesai_verifikasi, 'DD-MM-YYYY'), '-') || E'\n' else '' end
    || case when l.mulai_penjurian is not null then '• Penjurian: ' || to_char(l.mulai_penjurian, 'DD-MM-YYYY') || ' s.d. ' || coalesce(to_char(l.selesai_penjurian, 'DD-MM-YYYY'), '-') || E'\n' else '' end
    || '• Pengumuman hasil: ' || coalesce(public.tgl_wita(l.tanggal_pengumuman), '-') || E'\n'
    || case when l.kuota_maks is not null then E'\nKuota: maksimal ' || l.kuota_maks || ' peserta per sekolah untuk setiap bidang.' else '' end
    || case when l.kuota_total is not null then E'\nKuota total lomba: ' || l.kuota_total || ' peserta.' else '' end
  from public."Lomba" l where l.id = p_id
$$;

/** Sekolah sasaran lomba: sesuai jenjang lomba (sekolah tanpa jenjang tetap dikirimi). */
create or replace function public.sekolah_sasaran_lomba(p_jenjang text[]) returns bigint[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(s.id), '{}') from public."Sekolah" s
   where coalesce(array_length(p_jenjang, 1), 0) = 0 or s.jenjang is null or s.jenjang = any (p_jenjang)
$$;

create or replace function public.email_lomba() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record; v_juara text;
begin
  -- Lomba dibuka → semua sekolah sasaran.
  if new.status = 'dibuka' and (tg_op = 'INSERT' or old.status is distinct from 'dibuka') then
    perform public.antre_email_sekolah(public.sekolah_sasaran_lomba(new.jenjang),
      'Lomba baru dibuka: ' || new.nama_lomba,
      E'Yth. Kepala Sekolah,\n\nDinas Pendidikan Daerah membuka lomba "' || new.nama_lomba || E'".\n\n'
        || public.ringkasan_lomba_email(new.id)
        || E'\n\nJuknis lengkap dan pendaftaran tersedia di aplikasi SIKARYA. Mohon diteruskan kepada guru pembimbing dan siswa.',
      '/masuk', 'lomba_dibuka');
  end if;

  -- Jadwal berubah saat lomba berjalan → sekolah sasaran.
  if tg_op = 'UPDATE' and new.status in ('dibuka', 'ditutup') and old.status = new.status and (
       new.tanggal_mulai is distinct from old.tanggal_mulai or new.batas_pendaftaran is distinct from old.batas_pendaftaran
    or new.mulai_unggah is distinct from old.mulai_unggah or new.batas_pengumpulan is distinct from old.batas_pengumpulan
    or new.mulai_penjurian is distinct from old.mulai_penjurian or new.selesai_penjurian is distinct from old.selesai_penjurian
    or new.tanggal_pengumuman is distinct from old.tanggal_pengumuman) then
    perform public.antre_email_sekolah(public.sekolah_sasaran_lomba(new.jenjang),
      'Perubahan jadwal: ' || new.nama_lomba,
      E'Yth. Kepala Sekolah,\n\nTerdapat perubahan jadwal lomba "' || new.nama_lomba || E'". Jadwal terbaru:\n\n'
        || public.ringkasan_lomba_email(new.id),
      '/masuk', 'jadwal_berubah');
  end if;

  -- Hasil diumumkan → sekolah yang mengirim peserta, berisi daftar juara dari sekolah tsb.
  if tg_op = 'UPDATE' and new.status = 'selesai' and old.status is distinct from 'selesai' then
    for r in
      select s.id_sekolah, sk.nama_sekolah from public."Keikutsertaan" k
        join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba and b.id_lomba = new.id
        join public."Siswa" s on s.id = k.id_siswa
        join public."Sekolah" sk on sk.id = s.id_sekolah
       group by s.id_sekolah, sk.nama_sekolah
    loop
      select string_agg('• Juara ' || h.peringkat || ' ' || b.nama_bidang || ': ' || p.nama_lengkap, E'\n' order by b.nama_bidang, h.peringkat)
        into v_juara
        from public."Hasil_Lomba" h
        join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
        join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba and b.id_lomba = new.id
        join public."Siswa" s on s.id = k.id_siswa and s.id_sekolah = r.id_sekolah
        join public."Profil_Pengguna" p on p.id = s.id_profil
       where h.peringkat between 1 and 3;
      perform public.antre_email_sekolah(array[r.id_sekolah],
        'Hasil lomba diumumkan: ' || new.nama_lomba,
        E'Yth. Kepala ' || r.nama_sekolah || E',\n\nHasil lomba "' || new.nama_lomba || E'" telah diumumkan.\n\n'
          || coalesce(E'Selamat! Siswa Anda meraih:\n' || v_juara || E'\n\n', E'Terima kasih atas partisipasi siswa sekolah Anda.\n\n')
          || 'Nilai, SK pemenang, dan e-sertifikat seluruh peserta dapat diunduh langsung di aplikasi SIKARYA.',
        '/masuk', 'hasil_lomba');
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists email_lomba on public."Lomba";
create trigger email_lomba after insert or update on public."Lomba"
  for each row execute function public.email_lomba();

/* ---------- 3. Masa tampil pengumuman ---------- */
alter table public."Pengumuman" add column if not exists tampil_sampai date;
comment on column public."Pengumuman".tampil_sampai is
  'Tanggal terakhir pengumuman tampil di daftar utama; setelahnya masuk arsip (tetap bisa dibuka). Null = tidak kedaluwarsa.';

create or replace function public.email_pengumuman() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'terbit' and (tg_op = 'INSERT' or old.status is distinct from 'terbit') then
    perform public.antre_email_sekolah(null, 'Pengumuman SIKARYA: ' || new.judul,
      E'Yth. Kepala Sekolah,\n\n' || coalesce(nullif(new.isi, ''), new.ringkasan, new.judul)
        || coalesce(E'\n\nTautan rapat daring: ' || new.tautan_rapat, '')
        || coalesce(E'\n\nPengumuman ini berlaku sampai ' || to_char(new.tampil_sampai, 'DD-MM-YYYY') || '.', ''),
      '/masuk', 'pengumuman');
  end if;
  return new;
end $$;
drop trigger if exists email_pengumuman on public."Pengumuman";
create trigger email_pengumuman after insert or update on public."Pengumuman"
  for each row execute function public.email_pengumuman();

/* ---------- 2. Laporan prestasi (admin & pimpinan) ---------- */
create or replace function public.laporan_prestasi(p_tahun int default null, p_kategori text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  with base as (
    select k.id as id_kk, s.id_sekolah, sk.nama_sekolah, sk.jenjang as jenjang_sekolah,
           l.id as id_lomba, l.nama_lomba, coalesce(nullif(trim(l.kategori), ''), 'Lainnya') as kategori,
           b.nama_bidang, extract(year from coalesce(l.tanggal_mulai, l.dibuat_pada::date))::int as tahun,
           p.nama_lengkap as siswa, h.peringkat, h.nilai_akhir,
           coalesce(h.status_pengumuman = 'diumumkan', false) as diumumkan
      from public."Keikutsertaan" k
      join public."Siswa" s on s.id = k.id_siswa
      join public."Profil_Pengguna" p on p.id = s.id_profil
      left join public."Sekolah" sk on sk.id = s.id_sekolah
      join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
      join public."Lomba" l on l.id = b.id_lomba and l.status <> 'draf'
      left join public."Hasil_Lomba" h on h.id_keikutsertaan = k.id
  ),
  f as (select * from base where (p_tahun is null or tahun = p_tahun) and (p_kategori is null or kategori = p_kategori)),
  fk as (select * from base where p_kategori is null or kategori = p_kategori)
  select case when public.adalah_admin() or public.adalah_pimpinan() then jsonb_build_object(
    'pilihan_tahun', coalesce((select jsonb_agg(distinct tahun order by tahun desc) from base), '[]'::jsonb),
    'pilihan_kategori', coalesce((select jsonb_agg(distinct kategori order by kategori) from base), '[]'::jsonb),
    'ringkasan', (select jsonb_build_object(
        'peserta', count(*), 'siswa', count(distinct siswa), 'sekolah', count(distinct id_sekolah),
        'lomba', count(distinct id_lomba),
        'juara', count(*) filter (where diumumkan and peringkat between 1 and 3)) from f),
    'sekolah', coalesce((select jsonb_agg(x order by x.juara desc, x.emas desc, x.perak desc, x.peserta desc, x.nama) from (
        select id_sekolah as id, nama_sekolah as nama, jenjang_sekolah as jenjang, count(*) as peserta,
               count(*) filter (where diumumkan and peringkat = 1) as emas,
               count(*) filter (where diumumkan and peringkat = 2) as perak,
               count(*) filter (where diumumkan and peringkat = 3) as perunggu,
               count(*) filter (where diumumkan and peringkat between 1 and 3) as juara,
               coalesce(jsonb_agg(distinct kategori) filter (where diumumkan and peringkat between 1 and 3), '[]'::jsonb) as kategori_juara
          from f where id_sekolah is not null group by id_sekolah, nama_sekolah, jenjang_sekolah) x), '[]'::jsonb),
    'juara', coalesce((select jsonb_agg(x order by x.tahun desc, x.lomba, x.bidang, x.peringkat) from (
        select id_sekolah, nama_sekolah as sekolah, siswa, nama_lomba as lomba, nama_bidang as bidang, kategori,
               peringkat, nilai_akhir as nilai, tahun
          from f where diumumkan and peringkat between 1 and 3) x), '[]'::jsonb),
    'tren_kategori', coalesce((select jsonb_agg(x order by x.tahun, x.nama) from (
        select tahun, kategori as nama, count(*) as peserta, count(distinct id_sekolah) as sekolah
          from fk group by tahun, kategori) x), '[]'::jsonb),
    'tren_bidang', coalesce((select jsonb_agg(x order by x.tahun, x.nama) from (
        select tahun, nama_bidang as nama, count(*) as peserta, count(distinct id_sekolah) as sekolah
          from fk group by tahun, nama_bidang) x), '[]'::jsonb)
  ) end
$$;
revoke execute on function public.laporan_prestasi(int, text) from public, anon;
grant execute on function public.laporan_prestasi(int, text) to authenticated;

/* ---------- 4. dasbor_pimpinan: hanya juri yang bersedia ---------- */
create or replace function public.dasbor_pimpinan()
returns jsonb language sql stable security definer set search_path = '' as $$
  with
  karya as (
    select kl.id, kl.status_validasi_berkass as status, k.id as id_kk, k.id_bidang_lomba as id_bidang,
           b.id_lomba, s.id_sekolah
      from public."Karya_Lomba" kl
      join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
      join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
      join public."Siswa" s on s.id = k.id_siswa
  ),
  hasil as (
    select h.*, k.id_bidang_lomba as id_bidang, b.id_lomba, s.id_sekolah
      from public."Hasil_Lomba" h
      join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
      join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
      join public."Siswa" s on s.id = k.id_siswa
     where h.nilai_akhir is not null
  ),
  peserta as (
    select k.id, b.id_lomba from public."Keikutsertaan" k join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
  ),
  juri_lomba as (
    select b.id_lomba, j.id as id_juri, p.nama_lengkap as nama,
           (select count(*) from karya kr where kr.id_bidang = pj.id_bidang_lomba and kr.status = 'valid') as total,
           (select count(distinct pn.id_karya_lomba) from public."Penilaian" pn
              join karya kr on kr.id = pn.id_karya_lomba
             where pn.id_juri = j.id and kr.id_bidang = pj.id_bidang_lomba and pn.diserahkan_pada is not null) as selesai
      from public."Penugasan_Juri" pj
      join public."Juri" j on j.id = pj.id_juri and j.status = 'aktif'
      join public."Profil_Pengguna" p on p.id = j.id_profil
      join public."Bidang_Lomba" b on b.id = pj.id_bidang_lomba
     where pj.status = 'diterima'
  )
  select case when public.adalah_admin() or public.adalah_pimpinan() then jsonb_build_object(
    'lomba_total', (select count(*) from public."Lomba"),
    'lomba_aktif', (select count(*) from public."Lomba" where status in ('dibuka', 'ditutup')),
    'karya_total', (select count(*) from karya),
    'karya_valid', (select count(*) from karya where status = 'valid'),
    'karya_menunggu', (select count(*) from karya where status = 'menunggu'),
    'karya_dinilai', (select count(*) from hasil),
    'talenta_rekomendasi', (select count(*) from public."Kurasi_Siswa" where status_keputusan = 'direkomendasikan'),
    'sertifikat_valid', (select count(*) from public."Sertifikat_Prestasi" where status_validasi = 'valid'),
    'sertifikat_pemenang', (select count(*) from public."Sertifikat_Pemenang"),
    'sekolah_total', (select count(*) from public."Sekolah"),
    'medali', jsonb_build_object(
      'emas', (select count(*) from hasil where status_pengumuman = 'diumumkan' and peringkat = 1),
      'perak', (select count(*) from hasil where status_pengumuman = 'diumumkan' and peringkat = 2),
      'perunggu', (select count(*) from hasil where status_pengumuman = 'diumumkan' and peringkat = 3),
      'harapan', (select count(*) from hasil where status_pengumuman = 'diumumkan' and peringkat between 4 and 6)
    ),
    'sekolah', coalesce((
      select jsonb_agg(x order by x.rata desc nulls last, x.karya desc, x.nama)
        from (
          select sk.nama_sekolah as nama, sk.jenjang,
                 (sk.nama_sekolah ~* '(negeri|^(sma|smk|slb|smp|sd)n\s)') as negeri,
                 (select count(*) from karya kr where kr.id_sekolah = sk.id) as karya,
                 (select count(*) from karya kr where kr.id_sekolah = sk.id and kr.status = 'valid') as karya_valid,
                 (select count(*) from hasil h where h.id_sekolah = sk.id and h.status_pengumuman = 'diumumkan' and h.peringkat between 1 and 3) as juara,
                 (select count(*) from hasil h where h.id_sekolah = sk.id and h.status_pengumuman = 'diumumkan' and h.peringkat = 1) as emas,
                 (select round(avg(h.nilai_akhir), 1) from hasil h where h.id_sekolah = sk.id) as rata
            from public."Sekolah" sk
        ) x
    ), '[]'::jsonb),
    'lomba', coalesce((
      select jsonb_agg(x order by x.urut, x.batas nulls last)
        from (
          select l.id, l.nama_lomba as nama, l.kategori, l.jenjang, l.status, l.batas_pengumpulan as batas,
                 l.tanggal_pengumuman as pengumuman,
                 case l.status when 'ditutup' then 0 when 'dibuka' then 1 when 'draf' then 2 else 3 end as urut,
                 (select string_agg(b.nama_bidang, ', ' order by b.id) from public."Bidang_Lomba" b where b.id_lomba = l.id) as bidang,
                 (select count(*) from peserta pe where pe.id_lomba = l.id) as peserta,
                 (select count(*) from karya kr where kr.id_lomba = l.id) as karya,
                 (select count(*) from karya kr where kr.id_lomba = l.id and kr.status = 'valid') as valid,
                 (select count(*) from karya kr where kr.id_lomba = l.id and kr.status = 'menunggu') as menunggu,
                 (select count(*) from karya kr where kr.id_lomba = l.id and kr.status in ('revisi', 'ditolak')) as bermasalah,
                 (select count(*) from hasil h where h.id_lomba = l.id) as dinilai,
                 (select count(*) from hasil h where h.id_lomba = l.id and h.status_pengumuman = 'diumumkan') as diumumkan,
                 (select count(*) from hasil h where h.id_lomba = l.id and h.peringkat between 1 and 3) as juara,
                 (select round(avg(h.nilai_akhir), 1) from hasil h where h.id_lomba = l.id) as rata,
                 (select count(distinct kr.id_sekolah) from karya kr where kr.id_lomba = l.id) as sekolah,
                 coalesce((select jsonb_agg(jsonb_build_object('nama', jl.nama, 'selesai', jl.selesai, 'total', jl.total) order by jl.nama)
                             from (select id_juri, min(nama) as nama, sum(selesai) as selesai, sum(total) as total
                                     from juri_lomba where id_lomba = l.id group by id_juri) jl), '[]'::jsonb) as juri
            from public."Lomba" l
        ) x
    ), '[]'::jsonb)
  ) end
$$;

-- ---------- (Opsional) kirim email otomatis tiap 5 menit tanpa menunggu admin membuka aplikasi ----------
-- Aktifkan ekstensi pg_cron & pg_net (Database -> Extensions), lalu jalankan TERPISAH (ganti <PROJECT_REF>
-- dan <SERVICE_ROLE_KEY> dari Project Settings -> API, lalu hapus tanda -- di depan tiap baris):
--
--   select cron.schedule('kirim-email-sekolah', '*/5 * * * *', $$
--     select net.http_post(
--       url := 'https://<PROJECT_REF>.supabase.co/functions/v1/kirim-email',
--       headers := jsonb_build_object('Authorization', 'Bearer <SERVICE_ROLE_KEY>', 'Content-Type', 'application/json'),
--       body := '{}'::jsonb)
--   $$);


