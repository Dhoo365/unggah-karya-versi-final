-- Ringkasan sederhana untuk beranda pimpinan (Kepala Balai):
-- siapa saja pesertanya (per sekolah) dan siapa saja jurinya, per lomba.
-- Baca-saja; hanya admin & pimpinan yang mendapat data.

create or replace function public.ringkasan_pimpinan()
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when public.adalah_admin() or public.adalah_pimpinan() then jsonb_build_object(
    'lomba', coalesce((
      select jsonb_agg(jsonb_build_object('id', l.id, 'nama', l.nama_lomba, 'status', l.status) order by l.id desc)
        from public."Lomba" l
       where l.status <> 'draf'
    ), '[]'::jsonb),
    -- Satu baris per siswa per lomba (siswa dihitung sekali walau ikut beberapa bidang).
    'peserta', coalesce((
      select jsonb_agg(x)
        from (
          select distinct b.id_lomba, s.id as id_siswa, sk.id as id_sekolah,
                 sk.nama_sekolah as sekolah, sk.jenjang
            from public."Keikutsertaan" k
            join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
            join public."Siswa" s on s.id = k.id_siswa
            join public."Sekolah" sk on sk.id = s.id_sekolah
        ) x
    ), '[]'::jsonb),
    -- Satu baris per juri aktif per lomba yang ditugaskan (diterima atau menunggu jawaban).
    'juri', coalesce((
      select jsonb_agg(x)
        from (
          select distinct j.id as id_juri, p.nama_lengkap as nama, j.instansi, j.bidang_keahlian as keahlian,
                 b.id_lomba, b.nama_bidang as bidang,
                 (pj.status = 'diterima') as diterima
            from public."Penugasan_Juri" pj
            join public."Juri" j on j.id = pj.id_juri and j.status = 'aktif'
            join public."Profil_Pengguna" p on p.id = j.id_profil
            join public."Bidang_Lomba" b on b.id = pj.id_bidang_lomba
           where pj.status in ('diterima', 'menunggu')
        ) x
    ), '[]'::jsonb)
  ) end
$$;

revoke execute on function public.ringkasan_pimpinan() from public, anon;
grant execute on function public.ringkasan_pimpinan() to authenticated;
