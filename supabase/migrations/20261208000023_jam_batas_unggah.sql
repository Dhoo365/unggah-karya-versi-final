-- Jam batas unggah karya kini ditentukan admin (sebelumnya selalu 23.59 WITA).
-- Kolom batas_pengumpulan (timestamptz) sudah menyimpan jam, jadi tidak ada kolom baru.
-- Yang diperbarui: ringkasan email lomba ke sekolah memakai jam sebenarnya,
-- dan penjurian satu hari ditulis satu tanggal saja.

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
