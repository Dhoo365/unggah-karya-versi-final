-- Ringkasan beranda siswa: jumlah lomba dibuka, sekolah terdaftar, dan peserta (siswa unik),
-- beserta rincian untuk halaman detail ketika kartu statistik diketuk.
-- Hanya angka agregat & nama sekolah/lomba (tanpa data pribadi siswa).
create or replace function public.ringkasan_beranda()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'lomba_aktif', (select count(*) from public."Lomba" where status = 'dibuka'),
    'sekolah_terdaftar', (select count(*) from public."Sekolah"),
    'total_peserta', (
      select count(distinct k.id_siswa)
        from public."Keikutsertaan" k
        join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
        join public."Lomba" l on l.id = b.id_lomba
       where l.status = 'dibuka'
    ),
    'sekolah', coalesce((
      select jsonb_agg(jsonb_build_object('nama', s.nama_sekolah, 'jenjang', s.jenjang, 'peserta', coalesce(p.n, 0))
                       order by coalesce(p.n, 0) desc, s.nama_sekolah)
        from public."Sekolah" s
        left join (
          select si.id_sekolah, count(distinct k.id_siswa) as n
            from public."Keikutsertaan" k
            join public."Siswa" si on si.id = k.id_siswa
            join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
            join public."Lomba" l on l.id = b.id_lomba
           where l.status = 'dibuka'
           group by si.id_sekolah
        ) p on p.id_sekolah = s.id
    ), '[]'::jsonb),
    'peserta_bidang', coalesce((
      select jsonb_object_agg(b.id::text, x.n)
        from public."Bidang_Lomba" b
        join public."Lomba" l on l.id = b.id_lomba
        join (select id_bidang_lomba, count(distinct id_siswa) as n from public."Keikutsertaan" group by id_bidang_lomba) x
          on x.id_bidang_lomba = b.id
       where l.status = 'dibuka'
    ), '{}'::jsonb)
  )
$$;

revoke execute on function public.ringkasan_beranda() from public;
grant execute on function public.ringkasan_beranda() to anon, authenticated;
