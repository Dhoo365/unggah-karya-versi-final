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
