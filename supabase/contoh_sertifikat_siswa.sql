-- =====================================================================
-- DATA CONTOH: e-sertifikat juara untuk satu siswa (untuk demo, BUKAN produksi)
--
-- Membuat satu lomba contoh yang sudah SELESAI, lengkap dengan:
--   bidang, karya siswa (valid), hasil diumumkan (Juara 1), e-sertifikat,
--   template sertifikat juara (gambar /contoh/template-sertifikat-juara.png
--   yang disimpan di folder public aplikasi web & mobile), dan notifikasi.
--
-- Cara pakai: ganti NISN di bawah bila perlu, lalu Run di Supabase SQL Editor.
-- Aman dijalankan ulang: bila lomba contoh sudah ada, skrip tidak membuat ulang.
-- Tidak mengirim email / notifikasi massal (trigger dimatikan sementara
-- di dalam transaksi ini saja, lalu dinyalakan kembali).
-- =====================================================================

do $$
declare
  c_nisn      constant text := '1234567890';   -- NISN siswa penerima sertifikat contoh
  c_nama      constant text := 'Lomba Cipta Puisi Pelajar Manado 2026 (Contoh)';
  v_siswa     bigint;
  v_profil    bigint;
  v_admin     bigint;
  v_lomba     bigint;
  v_bidang    bigint;
  v_ikut      bigint;
  v_karya     bigint;
  v_hasil     bigint;
  v_sert      bigint;
begin
  select s.id, s.id_profil into v_siswa, v_profil from public."Siswa" s where s.nisn = c_nisn;
  if v_siswa is null then
    raise exception 'Siswa dengan NISN % tidak ditemukan. Ganti c_nisn di baris atas skrip.', c_nisn;
  end if;

  if exists (select 1 from public."Lomba" where nama_lomba = c_nama) then
    raise notice 'Lomba contoh sudah ada, tidak ada yang diubah.';
    return;
  end if;

  select id into v_admin from public."Profil_Pengguna" where peran = 'admin' order by id limit 1;

  -- Matikan trigger jadwal/notifikasi/email sementara (hanya dalam transaksi ini; dinyalakan lagi di bawah).
  -- Trigger Bidang_Lomba tetap aktif supaya jenis karya bidang terisi otomatis.
  alter table public."Lomba" disable trigger user;
  alter table public."Keikutsertaan" disable trigger user;
  alter table public."Karya_Lomba" disable trigger user;
  alter table public."Hasil_Lomba" disable trigger user;

  -- 1. Lomba (draf dulu supaya bidang boleh ditambahkan, lalu diubah ke selesai)
  insert into public."Lomba" (
    nama_lomba, deskripsi, kategori, jenjang, status, kuota_maks, dibuat_oleh,
    tanggal_mulai, batas_pendaftaran, mulai_unggah, batas_pengumpulan,
    mulai_verifikasi, selesai_verifikasi, mulai_penjurian, selesai_penjurian, tanggal_pengumuman,
    lokasi_juknis
  ) values (
    c_nama, 'Lomba contoh untuk demo e-sertifikat. Cipta puisi bertema "Bumi Nyiur Melambai".', 'Sastra',
    array['SMA', 'SMK', 'SLB'], 'draf', 3, v_admin,
    current_date - 60, current_date - 40, current_date - 60, (current_date - 35) + time '23:59',
    current_date - 34, current_date - 32, current_date - 30, current_date - 25, (current_date - 20) + time '10:00',
    'contoh/juknis-contoh.pdf'
  ) returning id into v_lomba;

  insert into public."Bidang_Lomba" (id_lomba, nama_bidang, deskripsi)
  values (v_lomba, 'Cipta Puisi', 'Puisi orisinal maks. 3 halaman.')
  returning id into v_bidang;

  -- 3. Peserta + karya valid
  insert into public."Keikutsertaan" (id_siswa, id_bidang_lomba, tanggal_pendaftaran, status)
  values (v_siswa, v_bidang, now() - interval '50 days', 'terdaftar')
  returning id into v_ikut;

  insert into public."Karya_Lomba" (id_keikutsertaan, diunggah_oleh, jenis_pengunggah, judul, deskripsi, tautan_video,
    status_validasi_berkass, diunggah_pada, nama_guru_pembimbing)
  values (v_ikut, v_profil, 'siswa', 'Senja di Teluk Manado',
    'Puisi tentang senja di pesisir Manado dan harapan generasi muda Sulawesi Utara.',
    'https://youtu.be/NN74G1yindQ', 'valid', now() - interval '45 days', 'Ibu Maria Lumowa, S.Pd.')
  returning id into v_karya;

  -- 4. Hasil diumumkan: Juara 1
  insert into public."Hasil_Lomba" (id_keikutsertaan, nilai_akhir, peringkat, catatan_juri, status_pengumuman, diumumkan_pada, diperbarui_pada)
  values (v_ikut, 92.50, 1, 'Diksi kuat dan menyentuh, penampilan baca sangat percaya diri.', 'diumumkan',
    now() - interval '20 days', now() - interval '20 days')
  returning id into v_hasil;

  -- 5. E-sertifikat juara
  insert into public."Sertifikat_Pemenang" (id_hasil_lomba, jenis, nomor_sertifikat)
  values (v_hasil, 'juara', format('%s/JR/SIKARYA-MDO/%s', lpad(v_hasil::text, 4, '0'), extract(year from now())::int))
  on conflict (id_hasil_lomba) do update set jenis = excluded.jenis, nomor_sertifikat = excluded.nomor_sertifikat
  returning id into v_sert;

  -- 6. Lomba selesai
  update public."Lomba" set status = 'selesai' where id = v_lomba;

  alter table public."Lomba" enable trigger user;
  alter table public."Keikutsertaan" enable trigger user;
  alter table public."Karya_Lomba" enable trigger user;
  alter table public."Hasil_Lomba" enable trigger user;

  -- 7. Template sertifikat juara (gambar ada di folder public aplikasi)
  insert into public."Template_Sertifikat" (id_lomba, jenis, lokasi_berkas, lebar, tinggi, tata_letak)
  values (v_lomba, 'juara', '/contoh/template-sertifikat-juara.png', 3508, 2480, jsonb_build_object(
    'nama',     jsonb_build_object('aktif', true,  'x', 50, 'y', 44,   'ukuran', 4.2, 'warna', '#0f172a', 'tebal', true),
    'sekolah',  jsonb_build_object('aktif', true,  'x', 50, 'y', 53.5, 'ukuran', 1.9, 'warna', '#334155', 'tebal', false),
    'predikat', jsonb_build_object('aktif', true,  'x', 50, 'y', 59.5, 'ukuran', 2.6, 'warna', '#7a5400', 'tebal', true),
    'bidang',   jsonb_build_object('aktif', true,  'x', 50, 'y', 65,   'ukuran', 1.7, 'warna', '#0f172a', 'tebal', false),
    'lomba',    jsonb_build_object('aktif', false, 'x', 50, 'y', 71,   'ukuran', 1.8, 'warna', '#0f172a', 'tebal', false),
    'karya',    jsonb_build_object('aktif', false, 'x', 50, 'y', 76,   'ukuran', 1.6, 'warna', '#0f172a', 'tebal', false),
    'nomor',    jsonb_build_object('aktif', true,  'x', 50, 'y', 11,   'ukuran', 1.2, 'warna', '#475569', 'tebal', false),
    'tanggal',  jsonb_build_object('aktif', false, 'x', 50, 'y', 84,   'ukuran', 1.5, 'warna', '#0f172a', 'tebal', false)
  ))
  on conflict (id_lomba, jenis) do nothing;

  -- 8. Notifikasi untuk siswa
  perform public.kirim_notifikasi(v_profil, 'Selamat! Anda Juara 1 🏆',
    c_nama || ' — Cipta Puisi. E-sertifikat sudah bisa diunduh di Karya Saya.', 'sukses', '/siswahasil');

  raise notice 'Selesai: lomba %, e-sertifikat % untuk siswa NISN %.', v_lomba, v_sert, c_nisn;
end $$;
