-- =====================================================================
-- SIKARYA Pimpinan (Kepala Dinas / Kepala Balai): akses baca-saja untuk pemantauan
-- =====================================================================

create or replace function public.adalah_pimpinan() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select peran = 'pimpinan' and status_aktif from public."Profil_Pengguna" where id_auth = auth.uid()), false)
$$;
revoke execute on function public.adalah_pimpinan() from public, anon;
grant execute on function public.adalah_pimpinan() to authenticated;

-- Profil pimpinan yang sedang login.
create or replace function public.akun_pimpinan_saya()
returns table (nama text, nomor text, email text, unit_kerja text, jabatan text, no_wa text)
language sql stable security definer set search_path = '' as $$
  select p.nama_lengkap::text, p.nomor_induk::text, p.email::text, p.unit_kerja::text,
         (select kb.jabatan from public."Kepala_Balai" kb where kb.id_profil = p.id limit 1)::text, p.no_wa::text
    from public."Profil_Pengguna" p
   where p.id_auth = auth.uid() and p.peran = 'pimpinan'
$$;
revoke execute on function public.akun_pimpinan_saya() from public, anon;
grant execute on function public.akun_pimpinan_saya() to authenticated;

-- Seluruh angka pemantauan dalam satu panggilan (hanya admin & pimpinan).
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
revoke execute on function public.dasbor_pimpinan() from public, anon;
grant execute on function public.dasbor_pimpinan() to authenticated;

-- Bank talenta juga dapat dibaca pimpinan (baca-saja).
create or replace function public.daftar_talenta()
returns table (
  id_siswa bigint, nama text, nisn text, sekolah text, jenjang text,
  skor numeric, peringkat bigint, lomba text, bidang text, kategori text,
  jumlah_juara bigint, sertifikat_valid bigint,
  status_kurasi text, catatan text, difinalisasi boolean
)
language sql stable security definer set search_path = '' as $$
  with nilai as (
    select distinct on (k.id_siswa)
           k.id_siswa, h.nilai_akhir, h.peringkat, l.nama_lomba, b.nama_bidang, l.kategori
      from public."Hasil_Lomba" h
      join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
      left join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
      left join public."Lomba" l on l.id = b.id_lomba
     where h.nilai_akhir is not null
     order by k.id_siswa, h.nilai_akhir desc
  ),
  juara as (
    select k.id_siswa, count(*) as n
      from public."Hasil_Lomba" h join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
     where h.peringkat between 1 and 3
     group by k.id_siswa
  ),
  sert as (
    select id_siswa, count(*) as n from public."Sertifikat_Prestasi" where status_validasi = 'valid' group by id_siswa
  ),
  calon as (
    select id_siswa from nilai union select id_siswa from sert union select id_siswa from public."Kurasi_Siswa"
  )
  select s.id, p.nama_lengkap::text, s.nisn::text, sk.nama_sekolah::text, s.jenjang::text,
         n.nilai_akhir, n.peringkat, n.nama_lomba::text, n.nama_bidang::text, n.kategori::text,
         coalesce(j.n, 0), coalesce(se.n, 0),
         coalesce(ks.status_keputusan, 'kandidat')::text, ks.catatan::text, ks.difinalisasi_pada is not null
    from calon c
    join public."Siswa" s on s.id = c.id_siswa
    join public."Profil_Pengguna" p on p.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
    left join nilai n on n.id_siswa = s.id
    left join juara j on j.id_siswa = s.id
    left join sert se on se.id_siswa = s.id
    left join public."Kurasi_Siswa" ks on ks.id_siswa = s.id
   where public.adalah_admin() or public.adalah_pimpinan()
   order by n.nilai_akhir desc nulls last, coalesce(se.n, 0) desc, p.nama_lengkap
$$;
