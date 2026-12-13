-- Detail prestasi satu siswa untuk halaman Prestasi pimpinan (dan admin):
-- profil singkat, riwayat setiap lomba yang diikuti (karya, pembimbing, nilai, peringkat, sertifikat),
-- sertifikat prestasi yang diunggah siswa, dan status kurasi. Baca-saja.

create or replace function public.detail_talenta(p_id_siswa bigint)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when public.adalah_admin() or public.adalah_pimpinan() then (
    select jsonb_build_object(
      'nama', p.nama_lengkap,
      'nisn', s.nisn,
      'kelas', s.kelas,
      'jenjang', s.jenjang,
      'jenis_kelamin', s.jenis_kelamin,
      'sekolah', sk.nama_sekolah,
      'lomba', coalesce((
        select jsonb_agg(x order by x.urut, x.tanggal desc nulls last)
          from (
            select l.nama_lomba as lomba, b.nama_bidang as bidang, l.kategori, l.status as status_lomba,
                   k.tanggal_pendaftaran as tanggal,
                   kl.judul, kl.status_validasi_berkass as status_karya, kl.nama_guru_pembimbing as pembimbing, kl.nama_tim as tim,
                   h.nilai_akhir as nilai, h.peringkat, h.status_pengumuman, h.diumumkan_pada,
                   sp.nomor_sertifikat, sp.jenis as jenis_sertifikat,
                   case when h.status_pengumuman = 'diumumkan' and h.peringkat between 1 and 3 then 0
                        when h.nilai_akhir is not null then 1 else 2 end as urut
              from public."Keikutsertaan" k
              join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
              join public."Lomba" l on l.id = b.id_lomba
              left join lateral (
                select * from public."Karya_Lomba" kl2 where kl2.id_keikutsertaan = k.id order by kl2.diunggah_pada desc limit 1
              ) kl on true
              left join public."Hasil_Lomba" h on h.id_keikutsertaan = k.id
              left join lateral (
                select * from public."Sertifikat_Pemenang" sp2 where sp2.id_hasil_lomba = h.id order by sp2.dibuat_pada desc limit 1
              ) sp on true
             where k.id_siswa = s.id
          ) x
      ), '[]'::jsonb),
      'sertifikat', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'judul', sp.judul, 'lomba', sp.nama_lomba, 'tingkat', sp.tingkat_prestasi, 'peringkat', sp.peringkat,
                 'tanggal', sp.tanggal_prestasi, 'penyelenggara', sp.penyelenggara, 'status', sp.status_validasi)
                 order by sp.tanggal_prestasi desc nulls last)
          from public."Sertifikat_Prestasi" sp
         where sp.id_siswa = s.id
      ), '[]'::jsonb),
      'kurasi', (
        select jsonb_build_object('status', ks.status_keputusan, 'catatan', ks.catatan,
                                  'sistem', ks.direkomendasikan_sistem, 'final_pada', ks.difinalisasi_pada)
          from public."Kurasi_Siswa" ks where ks.id_siswa = s.id
      )
    )
      from public."Siswa" s
      join public."Profil_Pengguna" p on p.id = s.id_profil
      left join public."Sekolah" sk on sk.id = s.id_sekolah
     where s.id = p_id_siswa
  ) end
$$;

revoke execute on function public.detail_talenta(bigint) from public, anon;
grant execute on function public.detail_talenta(bigint) to authenticated;
