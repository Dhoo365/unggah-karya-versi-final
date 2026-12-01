-- Kontak guru pembimbing untuk siswa: nama + nomor WhatsApp guru berstatus aktif
-- di sekolah yang sama dengan siswa yang sedang login. Hanya mengembalikan data
-- minimal (tanpa email/NUPTK) sehingga aman dibuka lewat SECURITY DEFINER.
create or replace function public.kontak_guru_sekolah_saya()
returns table (nama text, no_wa text, mapel text)
language sql
stable
security definer
set search_path to ''
as $$
  select p.nama_lengkap::text, p.no_wa::text, g.mapel::text
  from public."Siswa" s
  join public."Guru" g on g.id_sekolah = s.id_sekolah and g.status_akun = 'aktif'
  join public."Profil_Pengguna" p on p.id = g.id_profil
  where s.id = public.siswa_saya_id()
    and coalesce(p.no_wa, '') <> ''
  order by g.id
  limit 5
$$;

revoke all on function public.kontak_guru_sekolah_saya() from public, anon;
grant execute on function public.kontak_guru_sekolah_saya() to authenticated;
