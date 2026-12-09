-- =====================================================================
-- Notifikasi karya valid hanya ke juri yang benar-benar bertugas.
-- Sebelumnya notif_karya mengirim ke semua juri di Penugasan_Juri bidang itu,
-- termasuk yang masih "menunggu" atau "ditolak" — padahal antrean_juri hanya
-- menampilkan karya untuk penugasan berstatus 'diterima'. Sekarang penerima
-- sama persis dengan bidang_juri_saya(): juri aktif + penugasan 'diterima'.
-- Tautan notifikasi langsung membuka antrean yang tersaring ke lomba itu.
-- Join ke siswa memakai LEFT JOIN agar data bidang/lomba tetap terbaca
-- walaupun profil siswa tidak ditemukan.
-- =====================================================================

create or replace function public.notif_karya() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record; v_juri bigint[];
begin
  select s.id_profil as profil_siswa, p.nama_lengkap as nama_siswa, b.id as id_bidang,
         b.nama_bidang, l.id as id_lomba, l.nama_lomba
    into v
    from public."Keikutsertaan" k
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
    left join public."Siswa" s on s.id = k.id_siswa
    left join public."Profil_Pengguna" p on p.id = s.id_profil
   where k.id = new.id_keikutsertaan;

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

      -- Hanya juri aktif yang sudah menyatakan bersedia di bidang ini.
      select coalesce(array_agg(j.id_profil), '{}') into v_juri
        from public."Penugasan_Juri" pj join public."Juri" j on j.id = pj.id_juri
       where pj.id_bidang_lomba = v.id_bidang and pj.status = 'diterima' and j.status = 'aktif';
      perform public.kirim_notifikasi_massal(v_juri, 'Karya baru di antrean penilaian',
        '"' || coalesce(new.judul, '') || '" — ' || coalesce(v.nama_lomba, '') || ' (' || coalesce(v.nama_bidang, '') || ').',
        'info', '/antreanjuri' || coalesce('?lomba=' || v.id_lomba, ''));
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
