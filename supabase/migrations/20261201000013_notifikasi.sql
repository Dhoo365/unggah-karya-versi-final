-- =====================================================================
-- NOTIFIKASI untuk semua peran.
-- Baris dibuat otomatis oleh trigger saat ada peristiwa penting; klien hanya
-- membaca, menandai dibaca, dan menghapus notifikasinya sendiri (RLS).
-- =====================================================================

create table if not exists public."Notifikasi" (
  id bigint generated always as identity primary key,
  id_profil bigint not null references public."Profil_Pengguna"(id) on delete cascade,
  judul varchar(150) not null,
  pesan varchar(500),
  jenis varchar(20) not null default 'info' check (jenis in ('info', 'sukses', 'peringatan', 'bahaya')),
  tautan varchar(200),
  dibaca_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);

create index if not exists notifikasi_profil_idx on public."Notifikasi" (id_profil, dibuat_pada desc);
create index if not exists notifikasi_belum_dibaca_idx on public."Notifikasi" (id_profil) where dibaca_pada is null;

alter table public."Notifikasi" enable row level security;

create policy "baca_sendiri" on public."Notifikasi" for select to authenticated
  using (id_profil = public.profil_saya_id());

create policy "hapus_sendiri" on public."Notifikasi" for delete to authenticated
  using (id_profil = public.profil_saya_id());

-- Tidak ada policy insert/update: notifikasi hanya dibuat oleh trigger, ditandai lewat RPC.
grant select, delete on public."Notifikasi" to authenticated;

-- Kirim pembaruan realtime (tetap dibatasi RLS).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'Notifikasi'
  ) then
    alter publication supabase_realtime add table public."Notifikasi";
  end if;
end $$;

-- ---------------------------------------------------------------------
-- RPC klien
-- ---------------------------------------------------------------------

-- Tandai satu notifikasi (p_id) atau semua (p_id null) sebagai dibaca. Mengembalikan jumlah baris.
create or replace function public.tandai_notifikasi_dibaca(p_id bigint default null)
returns int language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  update public."Notifikasi" set dibaca_pada = now()
   where id_profil = public.profil_saya_id() and dibaca_pada is null and (p_id is null or id = p_id);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke execute on function public.tandai_notifikasi_dibaca(bigint) from public, anon;
grant execute on function public.tandai_notifikasi_dibaca(bigint) to authenticated;

-- ---------------------------------------------------------------------
-- Pembantu internal (tidak bisa dipanggil klien)
-- ---------------------------------------------------------------------

create or replace function public.kirim_notifikasi(
  p_profil bigint, p_judul text, p_pesan text, p_jenis text default 'info', p_tautan text default null
) returns void language sql security definer set search_path = '' as $$
  insert into public."Notifikasi" (id_profil, judul, pesan, jenis, tautan)
  select p_profil, left(p_judul, 150), left(p_pesan, 500), p_jenis, left(p_tautan, 200)
   where p_profil is not null;
$$;

-- Kirim ke banyak profil sekaligus.
create or replace function public.kirim_notifikasi_massal(
  p_profil bigint[], p_judul text, p_pesan text, p_jenis text default 'info', p_tautan text default null
) returns void language sql security definer set search_path = '' as $$
  insert into public."Notifikasi" (id_profil, judul, pesan, jenis, tautan)
  select distinct x, left(p_judul, 150), left(p_pesan, 500), p_jenis, left(p_tautan, 200)
    from unnest(p_profil) as x where x is not null;
$$;

create or replace function public.profil_admin_aktif() returns bigint[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(id), '{}') from public."Profil_Pengguna" where peran = 'admin' and status_aktif;
$$;

revoke execute on function public.kirim_notifikasi(bigint, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.kirim_notifikasi_massal(bigint[], text, text, text, text) from public, anon, authenticated;
revoke execute on function public.profil_admin_aktif() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. Akun siswa
-- ---------------------------------------------------------------------
create or replace function public.notif_siswa() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_nama text; v_guru bigint[];
begin
  select nama_lengkap into v_nama from public."Profil_Pengguna" where id = new.id_profil;

  -- Pendaftar baru / kirim perbaikan -> guru aktif di sekolahnya.
  if new.status_akun = 'menunggu' and (tg_op = 'INSERT' or old.status_akun is distinct from 'menunggu') then
    select coalesce(array_agg(g.id_profil), '{}') into v_guru
      from public."Guru" g where g.id_sekolah = new.id_sekolah and g.status_akun = 'aktif';
    perform public.kirim_notifikasi_massal(v_guru,
      case when tg_op = 'INSERT' then 'Pendaftar siswa baru' else 'Perbaikan data siswa masuk' end,
      coalesce(v_nama, 'Siswa') || ' (NISN ' || coalesce(new.nisn, '-') || ') menunggu verifikasi Anda.',
      'info', '/guruverifikasisiswa');
  end if;

  if tg_op = 'UPDATE' and new.status_akun is distinct from old.status_akun then
    if new.status_akun = 'aktif' then
      perform public.kirim_notifikasi(new.id_profil, 'Akun Anda sudah aktif 🎉',
        'Akun SIKARYA Anda telah diverifikasi. Sekarang Anda bisa mendaftar lomba.', 'sukses', '/berandasiswa');
    elsif new.status_akun = 'perbaikan' then
      perform public.kirim_notifikasi(new.id_profil, 'Data akun perlu diperbaiki',
        coalesce(new.catatan_verifikasi, 'Periksa catatan dari verifikator.'), 'peringatan', '/siswastatusperbaikan');
    elsif new.status_akun = 'ditolak' then
      perform public.kirim_notifikasi(new.id_profil, 'Pendaftaran akun ditolak',
        coalesce(new.catatan_verifikasi, 'Hubungi guru atau operator sekolah Anda.'), 'bahaya', '/siswastatusakunditolak');
    end if;
  end if;
  return new;
end $$;

create trigger notif_siswa after insert or update of status_akun on public."Siswa"
  for each row execute function public.notif_siswa();

-- ---------------------------------------------------------------------
-- 2. Akun guru
-- ---------------------------------------------------------------------
create or replace function public.notif_guru() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_nama text;
begin
  select nama_lengkap into v_nama from public."Profil_Pengguna" where id = new.id_profil;

  if new.status_akun = 'menunggu' and (tg_op = 'INSERT' or old.status_akun is distinct from 'menunggu') then
    perform public.kirim_notifikasi_massal(public.profil_admin_aktif(),
      case when tg_op = 'INSERT' then 'Pengajuan akun guru baru' else 'Perbaikan data guru masuk' end,
      coalesce(v_nama, 'Guru') || ' menunggu verifikasi akun.', 'info', '/adminverifikasi');
  end if;

  if tg_op = 'UPDATE' and new.status_akun is distinct from old.status_akun then
    if new.status_akun = 'aktif' then
      perform public.kirim_notifikasi(new.id_profil, 'Akun guru disetujui 🎉',
        'Anda sekarang bisa memverifikasi siswa dan mendaftarkan karya.', 'sukses', '/berandaguru');
    elsif new.status_akun = 'perbaikan' then
      perform public.kirim_notifikasi(new.id_profil, 'Data akun guru perlu diperbaiki',
        coalesce(new.catatan_verifikasi, 'Periksa catatan dari admin.'), 'peringatan', '/gurustatusperbaikan');
    elsif new.status_akun = 'ditolak' then
      perform public.kirim_notifikasi(new.id_profil, 'Pengajuan akun guru ditolak',
        coalesce(new.catatan_verifikasi, 'Hubungi admin SIKARYA.'), 'bahaya', '/guruditolak');
    end if;
  end if;
  return new;
end $$;

create trigger notif_guru after insert or update of status_akun on public."Guru"
  for each row execute function public.notif_guru();

-- ---------------------------------------------------------------------
-- 3. Karya lomba
-- ---------------------------------------------------------------------
create or replace function public.notif_karya() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record; v_juri bigint[];
begin
  select s.id_profil as profil_siswa, p.nama_lengkap as nama_siswa, b.id as id_bidang,
         b.nama_bidang, l.nama_lomba
    into v
    from public."Keikutsertaan" k
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" p on p.id = s.id_profil
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where k.id = new.id_keikutsertaan;

  -- Karya baru / kirim revisi -> admin.
  if new.status_validasi_berkass = 'menunggu'
     and (tg_op = 'INSERT' or old.status_validasi_berkass is distinct from 'menunggu') then
    perform public.kirim_notifikasi_massal(public.profil_admin_aktif(),
      case when tg_op = 'INSERT' then 'Karya baru menunggu validasi' else 'Revisi karya masuk' end,
      '"' || coalesce(new.judul, 'Tanpa judul') || '" oleh ' || coalesce(v.nama_siswa, 'siswa') || ' — '
        || coalesce(v.nama_lomba, '') || ' (' || coalesce(v.nama_bidang, '') || ').',
      'info', '/adminverifikasi');
  end if;

  if tg_op = 'UPDATE' and new.status_validasi_berkass is distinct from old.status_validasi_berkass then
    if new.status_validasi_berkass = 'valid' then
      perform public.kirim_notifikasi(v.profil_siswa, 'Karya lolos validasi ✅',
        '"' || coalesce(new.judul, '') || '" sudah valid dan masuk tahap penilaian juri.', 'sukses', '/siswahasil');
      -- Juri yang ditugaskan di bidang ini mendapat karya baru di antreannya.
      select coalesce(array_agg(j.id_profil), '{}') into v_juri
        from public."Penugasan_Juri" pj join public."Juri" j on j.id = pj.id_juri
       where pj.id_bidang_lomba = v.id_bidang and j.status = 'aktif';
      perform public.kirim_notifikasi_massal(v_juri, 'Karya baru di antrean penilaian',
        '"' || coalesce(new.judul, '') || '" — ' || coalesce(v.nama_lomba, '') || ' (' || coalesce(v.nama_bidang, '') || ').',
        'info', '/antreanjuri');
    elsif new.status_validasi_berkass = 'revisi' then
      perform public.kirim_notifikasi(v.profil_siswa, 'Karya perlu direvisi',
        coalesce(new.catatan_validasi, 'Periksa catatan validasi dari admin.'), 'peringatan', '/siswahasil');
    elsif new.status_validasi_berkass = 'ditolak' then
      perform public.kirim_notifikasi(v.profil_siswa, 'Karya tidak lolos validasi',
        coalesce(new.catatan_validasi, 'Hubungi admin untuk informasi lebih lanjut.'), 'bahaya', '/siswahasil');
    end if;
  end if;
  return new;
end $$;

create trigger notif_karya after insert or update of status_validasi_berkass on public."Karya_Lomba"
  for each row execute function public.notif_karya();

-- ---------------------------------------------------------------------
-- 4. Hasil lomba diumumkan -> siswa
-- ---------------------------------------------------------------------
create or replace function public.notif_hasil() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  if new.status_pengumuman = 'diumumkan' and old.status_pengumuman is distinct from 'diumumkan' then
    select s.id_profil, l.nama_lomba, b.nama_bidang into v
      from public."Keikutsertaan" k
      join public."Siswa" s on s.id = k.id_siswa
      join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
      join public."Lomba" l on l.id = b.id_lomba
     where k.id = new.id_keikutsertaan;
    perform public.kirim_notifikasi(v.id_profil,
      case when new.peringkat between 1 and 3 then 'Selamat! Anda Juara ' || new.peringkat || ' 🏆'
           else 'Hasil lomba sudah diumumkan' end,
      coalesce(v.nama_lomba, '') || ' — ' || coalesce(v.nama_bidang, '') || '. Nilai akhir: '
        || coalesce(to_char(new.nilai_akhir, 'FM990.00'), '-') || '.',
      case when new.peringkat between 1 and 3 then 'sukses' else 'info' end, '/siswahasil');
  end if;
  return new;
end $$;

create trigger notif_hasil after update of status_pengumuman on public."Hasil_Lomba"
  for each row execute function public.notif_hasil();

-- ---------------------------------------------------------------------
-- 5. Lomba dibuka (siswa & guru sesuai jenjang) / selesai (pimpinan)
-- ---------------------------------------------------------------------
create or replace function public.notif_lomba() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_penerima bigint[];
begin
  if new.status = 'dibuka' and (tg_op = 'INSERT' or old.status is distinct from 'dibuka') then
    select coalesce(array_agg(x), '{}') into v_penerima from (
      select s.id_profil as x from public."Siswa" s
       where s.status_akun = 'aktif' and s.status_siswa = 'aktif'
         and (coalesce(array_length(new.jenjang, 1), 0) = 0 or s.jenjang = any (new.jenjang))
      union
      select g.id_profil from public."Guru" g where g.status_akun = 'aktif'
    ) t;
    perform public.kirim_notifikasi_massal(v_penerima, 'Lomba baru dibuka: ' || new.nama_lomba,
      'Pendaftaran dibuka' || coalesce(' sampai ' || to_char(new.batas_pengumpulan at time zone 'Asia/Makassar', 'DD-MM-YYYY'), '')
        || '. Lihat bidang & persyaratannya.', 'info', '/berandasiswa');
  end if;

  if tg_op = 'UPDATE' and new.status = 'selesai' and old.status is distinct from 'selesai' then
    select coalesce(array_agg(id), '{}') into v_penerima
      from public."Profil_Pengguna" where peran = 'pimpinan' and status_aktif;
    perform public.kirim_notifikasi_massal(v_penerima, 'Hasil lomba diumumkan',
      new.nama_lomba || ' telah selesai dan hasilnya diumumkan.', 'sukses', '/pantaulomba');
  end if;
  return new;
end $$;

create trigger notif_lomba after insert or update of status on public."Lomba"
  for each row execute function public.notif_lomba();

-- ---------------------------------------------------------------------
-- 6. Sertifikat prestasi
-- ---------------------------------------------------------------------
create or replace function public.notif_sertifikat() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_profil bigint; v_nama text;
begin
  select s.id_profil, p.nama_lengkap into v_profil, v_nama
    from public."Siswa" s join public."Profil_Pengguna" p on p.id = s.id_profil where s.id = new.id_siswa;

  if new.status_validasi = 'menunggu' and (tg_op = 'INSERT' or old.status_validasi is distinct from 'menunggu') then
    perform public.kirim_notifikasi_massal(public.profil_admin_aktif(), 'Sertifikat prestasi menunggu validasi',
      coalesce(v_nama, 'Siswa') || ': ' || coalesce(new.judul, new.nama_lomba, 'sertifikat') || '.', 'info', '/peserta');
  end if;

  if tg_op = 'UPDATE' and new.status_validasi is distinct from old.status_validasi then
    if new.status_validasi = 'valid' then
      perform public.kirim_notifikasi(v_profil, 'Sertifikat prestasi divalidasi ✅',
        coalesce(new.judul, 'Sertifikat Anda') || ' sudah masuk arsip prestasi.', 'sukses', '/validasisertifikat');
    elsif new.status_validasi = 'perbaikan' then
      perform public.kirim_notifikasi(v_profil, 'Sertifikat perlu diperbaiki',
        coalesce(new.judul, 'Sertifikat Anda') || ' perlu diunggah ulang.', 'peringatan', '/validasisertifikat');
    elsif new.status_validasi = 'ditolak' then
      perform public.kirim_notifikasi(v_profil, 'Sertifikat ditolak',
        coalesce(new.judul, 'Sertifikat Anda') || ' tidak dapat divalidasi.', 'bahaya', '/validasisertifikat');
    end if;
  end if;
  return new;
end $$;

create trigger notif_sertifikat after insert or update of status_validasi on public."Sertifikat_Prestasi"
  for each row execute function public.notif_sertifikat();

-- ---------------------------------------------------------------------
-- 7. Penugasan juri
-- ---------------------------------------------------------------------
create or replace function public.notif_penugasan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select j.id_profil, b.nama_bidang, l.nama_lomba into v
    from public."Juri" j, public."Bidang_Lomba" b join public."Lomba" l on l.id = b.id_lomba
   where j.id = new.id_juri and b.id = new.id_bidang_lomba;
  perform public.kirim_notifikasi(v.id_profil, 'Penugasan juri baru',
    'Anda ditugaskan menilai ' || coalesce(v.nama_bidang, '') || ' — ' || coalesce(v.nama_lomba, '') || '.',
    'info', '/berandajuri');
  return new;
end $$;

create trigger notif_penugasan after insert on public."Penugasan_Juri"
  for each row execute function public.notif_penugasan();

-- ---------------------------------------------------------------------
-- 8. Pengumuman admin terbit -> siswa & guru aktif
-- ---------------------------------------------------------------------
create or replace function public.notif_pengumuman() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_siswa bigint[]; v_guru bigint[];
begin
  if new.status = 'terbit' and (tg_op = 'INSERT' or old.status is distinct from 'terbit') then
    select coalesce(array_agg(id_profil), '{}') into v_siswa from public."Siswa" where status_akun = 'aktif';
    select coalesce(array_agg(id_profil), '{}') into v_guru from public."Guru" where status_akun = 'aktif';
    perform public.kirim_notifikasi_massal(v_siswa, 'Pengumuman: ' || new.judul, coalesce(new.ringkasan, ''), 'info', '/berandasiswa');
    perform public.kirim_notifikasi_massal(v_guru, 'Pengumuman: ' || new.judul, coalesce(new.ringkasan, ''), 'info', '/gurupengumuman');
  end if;
  return new;
end $$;

create trigger notif_pengumuman after insert or update of status on public."Pengumuman"
  for each row execute function public.notif_pengumuman();

-- Fungsi trigger tidak boleh dipanggil langsung lewat API.
revoke execute on function public.notif_siswa() from public, anon, authenticated;
revoke execute on function public.notif_guru() from public, anon, authenticated;
revoke execute on function public.notif_karya() from public, anon, authenticated;
revoke execute on function public.notif_hasil() from public, anon, authenticated;
revoke execute on function public.notif_lomba() from public, anon, authenticated;
revoke execute on function public.notif_sertifikat() from public, anon, authenticated;
revoke execute on function public.notif_penugasan() from public, anon, authenticated;
revoke execute on function public.notif_pengumuman() from public, anon, authenticated;
