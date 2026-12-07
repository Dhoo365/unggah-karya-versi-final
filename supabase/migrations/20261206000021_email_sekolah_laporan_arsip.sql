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

