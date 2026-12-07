-- Penilaian anonim (blind review): juri tidak boleh mengetahui identitas peserta.
-- antrean_juri() dan riwayat_juri() tidak lagi mengembalikan nama siswa, nama tim, dan sekolah.
-- Tipe kembalian berubah, jadi fungsi harus di-drop dulu.

drop function if exists public.antrean_juri();
create function public.antrean_juri()
returns table (
  id_karya bigint, id_bidang bigint, id_lomba bigint, lomba text, bidang text, kategori text,
  judul text, deskripsi text,
  lokasi_berkas text, lokasi_poster text, berkas_pendukung jsonb, tautan_video text,
  diunggah_pada timestamptz, batas_penilaian timestamptz, rubrik_terkunci boolean,
  nilai jsonb, catatan text, final boolean, diserahkan_pada timestamptz
)
language sql stable security definer set search_path = '' as $$
  select kl.id, b.id, l.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text,
         kl.judul::text, kl.deskripsi::text,
         kl.lokasi_berkas::text, kl.lokasi_poster::text, kl.berkas_pendukung, kl.tautan_video::text,
         kl.diunggah_pada, l.tanggal_pengumuman, b.rubrik_terkunci,
         coalesce((select jsonb_object_agg(pn.id_kriteria_penilaian::text, pn.nilai)
                     from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), '{}'::jsonb),
         (select max(pn.umpan_balik) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id())::text,
         coalesce((select bool_and(pn.diserahkan_pada is not null) from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), false),
         (select max(pn.diserahkan_pada) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id())
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where b.id in (select public.bidang_juri_saya())
     and kl.status_validasi_berkass = 'valid'
   order by kl.diunggah_pada, kl.id
$$;
revoke execute on function public.antrean_juri() from public, anon;
grant execute on function public.antrean_juri() to authenticated;


drop function if exists public.riwayat_juri();
create function public.riwayat_juri()
returns table (
  id_karya bigint, lomba text, bidang text, kategori text, judul text,
  skor numeric, catatan text, diserahkan_pada timestamptz, rincian jsonb
)
language sql stable security definer set search_path = '' as $$
  select kl.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text, kl.judul::text,
         round(sum(pn.nilai * kp.bobot) / nullif(sum(kp.bobot), 0), 2),
         max(pn.umpan_balik)::text, max(pn.diserahkan_pada),
         jsonb_agg(jsonb_build_object('nama', kp.nama_kriteria, 'bobot', kp.bobot, 'nilai', pn.nilai) order by kp.urutan, kp.id)
    from public."Penilaian" pn
    join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
    join public."Karya_Lomba" kl on kl.id = pn.id_karya_lomba
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where pn.id_juri = public.juri_saya_id() and pn.diserahkan_pada is not null
   group by kl.id, l.nama_lomba, b.nama_bidang, l.kategori, kl.judul
   order by max(pn.diserahkan_pada) desc
$$;
revoke execute on function public.riwayat_juri() from public, anon;
grant execute on function public.riwayat_juri() to authenticated;
