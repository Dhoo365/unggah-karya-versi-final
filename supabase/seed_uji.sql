-- =====================================================================
-- DATA UJI SIKARYA (untuk testing manual, BUKAN untuk produksi)
-- Jalankan sekali di SQL Editor. Jika data uji sudah ada, skrip berhenti
-- tanpa mengubah apa pun.
--
-- Semua akun uji di bawah memakai kata sandi:  Uji12345!
-- Email akun uji memakai domain .test (tidak bisa menerima email);
-- login memakai NISN / NUPTK / ID, jadi email tidak diperlukan.
-- =====================================================================

create or replace function pg_temp.akun_uji(p_email text, p_nama text) returns uuid
language plpgsql as $$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change,
    email_change_token_current, reauthentication_token, phone_change, phone_change_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('Uji12345!', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('nama', p_nama), now(), now(),
    '', '', '', '', '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, 'email',
    jsonb_build_object('sub', v_id::text, 'email', p_email, 'email_verified', true), now(), now(), now());
  return v_id;
end $$;

-- Profil + Siswa. Mengembalikan id Siswa.
create or replace function pg_temp.siswa_uji(p_nisn text, p_nama text, p_sekolah bigint, p_jenjang text, p_kelas text,
  p_status text, p_catatan text default null) returns bigint
language plpgsql as $$
declare v_auth uuid; v_profil bigint; v_siswa bigint;
begin
  v_auth := pg_temp.akun_uji('siswa' || p_nisn || '@sikarya.test', p_nama);
  insert into public."Profil_Pengguna" (id_auth, nama_lengkap, email, peran, no_wa, status_aktif)
  values (v_auth, p_nama, 'siswa' || p_nisn || '@sikarya.test', 'siswa', '0812' || right(p_nisn, 8), p_status = 'aktif')
  returning id into v_profil;
  insert into public."Siswa" (id_profil, id_sekolah, nisn, jenjang, kelas, cabdin, status_akun, status_siswa,
    catatan_verifikasi, batas_perbaikan, diverifikasi_pada)
  values (v_profil, p_sekolah, p_nisn, p_jenjang, p_kelas, 'Cabang Dinas Wilayah Kota Manado', p_status, 'aktif',
    p_catatan, case when p_status = 'perbaikan' then now() + interval '3 days' end,
    case when p_status <> 'menunggu' then now() - interval '2 days' end)
  returning id into v_siswa;
  return v_siswa;
end $$;

-- Profil + Guru.
create or replace function pg_temp.guru_uji(p_nuptk text, p_nama text, p_sekolah bigint, p_mapel text,
  p_status text, p_catatan text default null) returns bigint
language plpgsql as $$
declare v_auth uuid; v_profil bigint; v_guru bigint;
begin
  v_auth := pg_temp.akun_uji('guru' || right(p_nuptk, 4) || '@sikarya.test', p_nama);
  insert into public."Profil_Pengguna" (id_auth, nama_lengkap, email, peran, no_wa, status_aktif)
  values (v_auth, p_nama, 'guru' || right(p_nuptk, 4) || '@sikarya.test', 'guru', '0813' || right(p_nuptk, 8), p_status = 'aktif')
  returning id into v_profil;
  insert into public."Guru" (id_profil, id_sekolah, nuptk, nik, mapel, cabdin, status_akun, catatan_verifikasi,
    batas_perbaikan, nomor_sk, diverifikasi_pada)
  values (v_profil, p_sekolah, p_nuptk, '7171' || right(p_nuptk, 12), p_mapel, 'Cabang Dinas Wilayah Kota Manado', p_status,
    p_catatan, case when p_status = 'perbaikan' then now() + interval '3 days' end,
    'SK/' || right(p_nuptk, 4) || '/2026', case when p_status <> 'menunggu' then now() - interval '3 days' end)
  returning id into v_guru;
  return v_guru;
end $$;

-- Profil + Juri.
create or replace function pg_temp.juri_uji(p_nomor text, p_nama text, p_keahlian text, p_instansi text,
  p_peran text, p_pakta boolean) returns bigint
language plpgsql as $$
declare v_auth uuid; v_profil bigint; v_juri bigint; v_email text := lower(replace(p_nomor, '-', '')) || '@sikarya.test';
begin
  v_auth := pg_temp.akun_uji(v_email, p_nama);
  insert into public."Profil_Pengguna" (id_auth, nama_lengkap, email, peran, nomor_induk, unit_kerja, status_aktif)
  values (v_auth, p_nama, v_email, 'juri', p_nomor, 'Dewan Juri SIKARYA', true)
  returning id into v_profil;
  insert into public."Juri" (id_profil, bidang_keahlian, instansi, kategori, peran_juri, status, nomor_sk, pakta_disetujui_pada)
  values (v_profil, p_keahlian, p_instansi, 'Praktisi', p_peran, 'aktif', 'SK/JURI/' || right(p_nomor, 2) || '/2026',
    case when p_pakta then now() - interval '5 days' end)
  returning id into v_juri;
  return v_juri;
end $$;

-- Daftarkan siswa ke bidang + karya. Mengembalikan id Karya_Lomba.
create or replace function pg_temp.karya_uji(p_siswa bigint, p_bidang bigint, p_judul text, p_desc text,
  p_status text, p_catatan text default null) returns bigint
language plpgsql as $$
declare v_ikut bigint; v_karya bigint; v_profil bigint;
begin
  select id_profil into v_profil from public."Siswa" where id = p_siswa;
  insert into public."Keikutsertaan" (id_siswa, id_bidang_lomba, tanggal_pendaftaran, status)
  values (p_siswa, p_bidang, now() - interval '10 days', 'terdaftar') returning id into v_ikut;
  insert into public."Karya_Lomba" (id_keikutsertaan, diunggah_oleh, jenis_pengunggah, judul, deskripsi, tautan_video,
    status_validasi_berkass, catatan_validasi, batas_revisi, diunggah_pada)
  values (v_ikut, v_profil, 'siswa', p_judul, p_desc, 'https://example.com/video/' || v_ikut,
    p_status, p_catatan, case when p_status = 'revisi' then now() + interval '3 days' end, now() - interval '9 days')
  returning id into v_karya;
  return v_karya;
end $$;

-- Nilai final satu juri untuk satu karya: nilai dasar ± variasi per kriteria.
create or replace function pg_temp.nilai_uji(p_juri bigint, p_karya bigint, p_dasar numeric, p_catatan text, p_final boolean default true)
returns void language plpgsql as $$
declare k record; i int := 0;
begin
  for k in select kp.id from public."Kriteria_Penilaian" kp
             join public."Bidang_Lomba" b on b.id = kp.id_bidang_lomba
             join public."Keikutsertaan" ke on ke.id_bidang_lomba = b.id
             join public."Karya_Lomba" kl on kl.id_keikutsertaan = ke.id
            where kl.id = p_karya order by kp.urutan loop
    i := i + 1;
    insert into public."Penilaian" (id_juri, id_karya_lomba, id_kriteria_penilaian, nilai, umpan_balik, diserahkan_pada, dibuat_pada, diperbarui_pada)
    values (p_juri, p_karya, k.id, least(100, greatest(0, p_dasar + (i % 3) * 2 - 2)), p_catatan,
      case when p_final then now() - interval '2 days' end, now() - interval '3 days', now() - interval '2 days');
  end loop;
end $$;

-- Rubrik 3 kriteria + kunci.
create or replace function pg_temp.rubrik_uji(p_bidang bigint, a text, b text, c text) returns void
language plpgsql as $$
begin
  insert into public."Kriteria_Penilaian" (id_bidang_lomba, nama_kriteria, nama_singkat, deskripsi, bobot, nilai_minimum, nilai_maksimum, urutan)
  values (p_bidang, a, split_part(a, ' ', 1), 'Indikator penilaian ' || lower(a) || '.', 40, 70, 100, 1),
         (p_bidang, b, split_part(b, ' ', 1), 'Indikator penilaian ' || lower(b) || '.', 30, 70, 100, 2),
         (p_bidang, c, split_part(c, ' ', 1), 'Indikator penilaian ' || lower(c) || '.', 30, 70, 100, 3);
  update public."Bidang_Lomba" set rubrik_terkunci = true where id = p_bidang;
end $$;

do $$
declare
  v_admin bigint := (select id from public."Profil_Pengguna" where nomor_induk = 'ADM-MDO-01');
  sk7 bigint := (select id from public."Sekolah" where nama_sekolah = 'SMA NEGERI 7 MANADO');
  sk1 bigint; sk2 bigint; skslb bigint; skrex bigint;
  j1 bigint := (select j.id from public."Juri" j join public."Profil_Pengguna" p on p.id = j.id_profil where p.nomor_induk = 'JUR-MDO-01');
  j2 bigint; j3 bigint;
  s_grace bigint; s_kevin bigint; s_nadia bigint; s_rizky bigint; s_angel bigint; s_brian bigint; s_dewi bigint; s_tirza bigint;
  s_farisa bigint := (select id from public."Siswa" where nisn = '1234567890');
  l1_seni bigint := 1;
  l2 bigint; l2_poster bigint; l2_info bigint;
  l3 bigint; l3_puisi bigint;
  l4 bigint;
  k bigint; kb bigint; kd bigint; kp1 bigint; kp2 bigint; kp3 bigint; kp4 bigint;
  sp bigint;
begin
  if exists (select 1 from public."Siswa" where nisn = '2000000001') then
    raise notice 'Data uji sudah ada, tidak ada yang diubah.';
    return;
  end if;

  -- ---------- Sekolah ----------
  insert into public."Sekolah" (nama_sekolah, jenjang, alamat, cabdin) values
    ('SMA NEGERI 1 MANADO', 'SMA', 'Jl. Sam Ratulangi No. 1, Manado', 'Cabang Dinas Wilayah Kota Manado') returning id into sk1;
  insert into public."Sekolah" (nama_sekolah, jenjang, alamat, cabdin) values
    ('SMK NEGERI 2 MANADO', 'SMK', 'Jl. Pramuka No. 10, Manado', 'Cabang Dinas Wilayah Kota Manado') returning id into sk2;
  insert into public."Sekolah" (nama_sekolah, jenjang, alamat, cabdin) values
    ('SLB NEGERI MANADO', 'SLB', 'Jl. Bethesda No. 5, Manado', 'Cabang Dinas Wilayah Kota Manado') returning id into skslb;
  insert into public."Sekolah" (nama_sekolah, jenjang, alamat, cabdin) values
    ('SMA KATOLIK REX MUNDI MANADO', 'SMA', 'Jl. Lumimuut No. 3, Manado', 'Cabang Dinas Wilayah Kota Manado') returning id into skrex;

  -- ---------- Guru ----------
  perform pg_temp.guru_uji('2000000000000001', 'Maria Lumenta, S.Pd.', sk1, 'Seni Budaya', 'aktif');
  perform pg_temp.guru_uji('2000000000000002', 'Johny Rumengan, S.Kom.', sk2, 'Desain Komunikasi Visual', 'menunggu');
  perform pg_temp.guru_uji('2000000000000003', 'Sintya Pangemanan, S.Pd.', skrex, 'Bahasa Indonesia', 'perbaikan',
    'SK penugasan buram, mohon unggah ulang dengan resolusi lebih jelas.');

  -- ---------- Siswa ----------
  s_grace := pg_temp.siswa_uji('2000000001', 'Grace Tumbelaka', sk7, 'SMA', 'XI IPA 1', 'aktif');
  s_kevin := pg_temp.siswa_uji('2000000002', 'Kevin Mamahit', sk7, 'SMA', 'XII IPS 2', 'aktif');
  s_nadia := pg_temp.siswa_uji('2000000003', 'Nadia Sumampouw', sk7, 'SMA', 'X-3', 'menunggu');
  s_rizky := pg_temp.siswa_uji('2000000004', 'Rizky Lasut', sk7, 'SMA', 'XI IPA 2', 'perbaikan',
    'Foto kartu pelajar terpotong, unggah ulang kartu pelajar yang utuh.');
  s_angel := pg_temp.siswa_uji('2000000005', 'Angel Wowor', sk1, 'SMA', 'XII IPA 1', 'aktif');
  s_brian := pg_temp.siswa_uji('2000000006', 'Brian Kaunang', sk1, 'SMA', 'XI IPS 1', 'aktif');
  s_dewi  := pg_temp.siswa_uji('2000000007', 'Dewi Rondonuwu', sk2, 'SMK', 'XII DKV 1', 'aktif');
  s_tirza := pg_temp.siswa_uji('2000000008', 'Tirza Manoppo', skslb, 'SLB', 'XI', 'aktif');

  -- ---------- Juri ----------
  j2 := pg_temp.juri_uji('JUR-MDO-02', 'Dr. Benny Pinontoan, M.Sn.', 'Seni Rupa & Desain', 'Universitas Negeri Manado', 'Ketua Juri', true);
  j3 := pg_temp.juri_uji('JUR-MDO-03', 'Vivi Kalangi, M.Pd.', 'Sastra & Bahasa', 'Balai Bahasa Sulawesi Utara', 'Anggota Juri', true);

  -- ---------- Lomba 1 (sudah ada: "tarian" / bidang seni) ----------
  -- Karya tambahan: 2 valid (siap dinilai juri JUR-MDO-01), 1 revisi.
  perform pg_temp.karya_uji(s_grace, l1_seni, 'Tari Kabasaran Pelajar', 'Tari perang tradisional Minahasa yang ditata ulang untuk panggung pelajar.', 'valid');
  perform pg_temp.karya_uji(s_angel, l1_seni, 'Tari Lenso Bersatu', 'Tari pergaulan Minahasa dengan formasi kelompok yang dinamis.', 'valid');
  perform pg_temp.karya_uji(s_kevin, l1_seni, 'Tari Tumatenden', 'Kisah legenda Tumatenden dalam gerak tari kreasi.', 'revisi',
    'Durasi video melebihi 7 menit. Mohon potong sesuai juknis (maks. 5 menit).');

  -- ---------- Lomba 2: Poster (dibuka, penilaian berjalan) ----------
  insert into public."Lomba" (nama_lomba, deskripsi, kategori, jenjang, status, batas_pengumpulan, tanggal_pengumuman, kuota_maks, dibuat_oleh, tanggal_mulai, tanggal_selesai)
  values ('Lomba Poster Digital Hari Guru 2026', 'Poster digital bertema "Guru Hebat, Indonesia Kuat".', 'Seni Rupa',
    array['SMA','SMK'], 'dibuka', now() + interval '20 days', now() + interval '30 days', 3, v_admin, current_date - 10, current_date + 20)
  returning id into l2;
  insert into public."Bidang_Lomba" (id_lomba, nama_bidang, deskripsi) values (l2, 'Poster Digital', 'Poster ukuran A3, format PNG/JPG.') returning id into l2_poster;
  insert into public."Bidang_Lomba" (id_lomba, nama_bidang, deskripsi) values (l2, 'Desain Infografis', 'Infografis edukatif, rubrik belum disusun.') returning id into l2_info;
  perform pg_temp.rubrik_uji(l2_poster, 'Kesesuaian Tema', 'Komposisi Visual', 'Orisinalitas Karya');
  insert into public."Penugasan_Juri" (id_juri, id_bidang_lomba) values (j2, l2_poster), (j3, l2_poster);

  kb := pg_temp.karya_uji(s_brian, l2_poster, 'Pelita Tanpa Lelah', 'Poster guru sebagai cahaya di ruang kelas.', 'valid');
  kd := pg_temp.karya_uji(s_dewi, l2_poster, 'Guru Digital Nusantara', 'Ilustrasi guru dan teknologi pembelajaran.', 'valid');
  k  := pg_temp.karya_uji(s_grace, l2_poster, 'Terima Kasih Guruku', 'Poster tipografi ucapan terima kasih.', 'valid');
  perform pg_temp.karya_uji(s_angel, l2_poster, 'Jejak Ilmu', 'Poster siluet guru dan murid.', 'menunggu');
  perform pg_temp.karya_uji(s_tirza, l2_poster, 'Guruku Pahlawanku', 'Poster karya siswa SLB.', 'ditolak',
    'Jenjang SLB tidak termasuk peserta lomba ini.');
  -- Brian: dinilai 2 juri (final) -> hasil draf. Dewi: baru 1 juri.
  perform pg_temp.nilai_uji(j2, kb, 86, 'Komposisi kuat, pesan jelas.');
  perform pg_temp.nilai_uji(j3, kb, 82, 'Tipografi bisa lebih rapi.');
  perform pg_temp.nilai_uji(j2, kd, 79, 'Ilustrasi menarik, warna perlu diseimbangkan.');
  perform public.hitung_hasil_karya(kb);
  perform public.hitung_hasil_karya(kd);

  -- ---------- Lomba 3: Puisi (selesai, hasil diumumkan) ----------
  insert into public."Lomba" (nama_lomba, deskripsi, kategori, jenjang, status, batas_pengumpulan, tanggal_pengumuman, kuota_maks, dibuat_oleh, tanggal_mulai, tanggal_selesai)
  values ('Lomba Cipta Puisi Pelajar 2026', 'Cipta dan baca puisi bertema "Bumi Nyiur Melambai".', 'Sastra',
    array['SMA','SMK','SLB'], 'dibuka', now() - interval '25 days', now() - interval '5 days', 4, v_admin, current_date - 45, current_date - 25)
  returning id into l3;
  insert into public."Bidang_Lomba" (id_lomba, nama_bidang, deskripsi) values (l3, 'Cipta Puisi', 'Puisi orisinal maks. 3 halaman.') returning id into l3_puisi;
  perform pg_temp.rubrik_uji(l3_puisi, 'Diksi dan Gaya Bahasa', 'Kedalaman Makna', 'Penampilan Baca');
  insert into public."Penugasan_Juri" (id_juri, id_bidang_lomba) values (j3, l3_puisi);

  kp1 := pg_temp.karya_uji(s_grace, l3_puisi, 'Nyiur di Ujung Senja', 'Puisi tentang pesisir Manado.', 'valid');
  kp2 := pg_temp.karya_uji(s_angel, l3_puisi, 'Doa dari Lokon', 'Puisi tentang gunung dan harapan.', 'valid');
  kp3 := pg_temp.karya_uji(s_tirza, l3_puisi, 'Suara dalam Sunyi', 'Puisi karya siswa SLB tentang keberanian.', 'valid');
  kp4 := pg_temp.karya_uji(s_kevin, l3_puisi, 'Pasar Bersehati', 'Puisi tentang riuh pasar tradisional.', 'valid');
  perform pg_temp.nilai_uji(j3, kp1, 93, 'Diksi sangat kuat dan menyentuh.');
  perform pg_temp.nilai_uji(j3, kp2, 88, 'Makna dalam, penampilan percaya diri.');
  perform pg_temp.nilai_uji(j3, kp3, 85, 'Ekspresi jujur dan berani.');
  perform pg_temp.nilai_uji(j3, kp4, 76, 'Tema menarik, rima perlu diperhalus.');
  perform public.hitung_hasil_karya(kp1); perform public.hitung_hasil_karya(kp2);
  perform public.hitung_hasil_karya(kp3); perform public.hitung_hasil_karya(kp4);
  update public."Hasil_Lomba" h set status_pengumuman = 'diumumkan', diumumkan_pada = now() - interval '5 days'
    from public."Keikutsertaan" ke where ke.id = h.id_keikutsertaan and ke.id_bidang_lomba = l3_puisi;
  update public."Lomba" set status = 'selesai' where id = l3;

  -- ---------- Lomba 4: draf (belum dibuka) ----------
  insert into public."Lomba" (nama_lomba, deskripsi, kategori, jenjang, status, batas_pengumpulan, kuota_maks, dibuat_oleh)
  values ('Festival Film Pendek Pelajar 2027', 'Film pendek bertema budaya Sulawesi Utara.', 'Film',
    array['SMA','SMK'], 'draf', now() + interval '60 days', 2, v_admin)
  returning id into l4;
  insert into public."Bidang_Lomba" (id_lomba, nama_bidang, deskripsi) values (l4, 'Film Fiksi', 'Durasi 5-10 menit.');

  -- ---------- Sertifikat prestasi ----------
  insert into public."Sertifikat_Prestasi" (id_siswa, judul, nama_lomba, tingkat_prestasi, peringkat, penyelenggara, tanggal_prestasi, status_validasi, diunggah_pada)
  values (s_grace, 'Juara 1 Lomba Baca Puisi', 'Pekan Sastra Sulut 2026', 'Provinsi', 'Juara 1', 'Balai Bahasa Sulut', current_date - 60, 'valid', now() - interval '20 days')
  returning id into sp;
  insert into public."Pemeriksaan_Sertifikat" (id_sertifikat_prestasi, id_pemeriksa, status, catatan, diperiksa_pada)
  values (sp, v_admin, 'valid', 'Sertifikat sah.', now() - interval '18 days');
  insert into public."Arsip_Prestasi" (id_sertifikat_prestasi, diarsipkan_pada) values (sp, now() - interval '18 days');
  insert into public."Sertifikat_Prestasi" (id_siswa, judul, nama_lomba, tingkat_prestasi, peringkat, penyelenggara, tanggal_prestasi, status_validasi, diunggah_pada) values
    (s_angel, 'Juara 2 Olimpiade Seni', 'O2SN Kota Manado 2026', 'Kota', 'Juara 2', 'Disdikbud Kota Manado', current_date - 40, 'menunggu', now() - interval '3 days'),
    (s_tirza, 'Juara Harapan 1 Melukis', 'FLS2N SLB Sulut 2026', 'Provinsi', 'Harapan 1', 'Dikda Prov. Sulut', current_date - 30, 'menunggu', now() - interval '2 days'),
    (s_kevin, 'Peserta Debat Bahasa Inggris', 'NSDC Kota Manado', 'Kota', 'Peserta', 'Disdikbud Kota Manado', current_date - 50, 'perbaikan', now() - interval '6 days'),
    (s_farisa, 'Juara 3 Tari Kreasi', 'Festival Budaya Minahasa 2026', 'Kabupaten', 'Juara 3', 'Dinas Kebudayaan', current_date - 25, 'menunggu', now() - interval '1 day');

  -- ---------- Kurasi talenta ----------
  insert into public."Kurasi_Siswa" (id_siswa, direkomendasikan_sistem, status_keputusan, diputuskan_oleh, catatan, dibuat_pada)
  values (s_grace, true, 'direkomendasikan', v_admin, 'Konsisten juara di bidang sastra & seni.', now() - interval '2 days'),
         (s_tirza, true, 'kandidat', null, null, now() - interval '2 days');

  -- ---------- Pengumuman ----------
  insert into public."Pengumuman" (judul, ringkasan, isi, status, dibuat_oleh, dibuat_pada, diterbitkan_pada) values
    ('Hasil Lomba Cipta Puisi Pelajar 2026', 'Selamat kepada para juara! Hasil lengkap dapat dilihat di menu Karya Saya.',
     'Selamat kepada para juara Lomba Cipta Puisi Pelajar 2026.', 'terbit', v_admin, now() - interval '5 days', now() - interval '5 days'),
    ('Perpanjangan Batas Unggah Lomba Tari', 'Batas pengumpulan karya lomba tari diperpanjang hingga 15 Desember 2026.',
     'Batas pengumpulan diperpanjang.', 'terbit', v_admin, now() - interval '1 day', now() - interval '1 day'),
    ('Rapat Teknis Juri Lomba Poster', 'Draf undangan rapat teknis juri.', 'Draf.', 'draf', v_admin, now(), null);

  raise notice 'Data uji berhasil dibuat.';
end $$;
