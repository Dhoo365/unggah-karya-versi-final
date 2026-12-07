-- Template sertifikat buatan admin (per lomba: juara & partisipasi).
-- Admin mengunggah gambar sertifikat kosong (sudah berisi desain, tanda tangan, stempel)
-- lalu menentukan letak tulisan (nama siswa, sekolah, predikat, dst.). Saat siswa/guru
-- mengunduh e-sertifikat, aplikasi menempelkan data siswa di atas template ini.
-- Bila lomba belum punya template, sertifikat bawaan SIKARYA tetap dipakai.

create table if not exists public."Template_Sertifikat" (
  id bigint generated always as identity primary key,
  id_lomba bigint not null references public."Lomba"(id) on delete cascade,
  jenis varchar not null check (jenis in ('juara', 'partisipasi')),
  lokasi_berkas text not null,
  lebar integer not null check (lebar > 0),
  tinggi integer not null check (tinggi > 0),
  -- { "nama": { "aktif": true, "x": 50, "y": 45, "ukuran": 4.2, "warna": "#0f172a", "tebal": true }, ... }
  -- x, y = posisi tengah tulisan (% lebar/tinggi gambar); ukuran = tinggi huruf (% lebar gambar).
  tata_letak jsonb not null default '{}'::jsonb,
  dibuat_pada timestamptz not null default now(),
  diperbarui_pada timestamptz not null default now(),
  unique (id_lomba, jenis)
);

alter table public."Template_Sertifikat" enable row level security;

-- Semua pengguna yang masuk boleh membaca (dibutuhkan saat siswa/guru mengunduh sertifikat).
drop policy if exists "baca_template_sertifikat" on public."Template_Sertifikat";
create policy "baca_template_sertifikat" on public."Template_Sertifikat"
  for select to authenticated using (true);

-- Hanya admin yang mengelola.
drop policy if exists "admin_kelola_template_sertifikat" on public."Template_Sertifikat";
create policy "admin_kelola_template_sertifikat" on public."Template_Sertifikat"
  for all to authenticated using (public.adalah_admin()) with check (public.adalah_admin());

grant select, insert, update, delete on public."Template_Sertifikat" to authenticated;

-- Data sertifikat kini menyertakan id_lomba agar aplikasi bisa memilih template yang tepat.
create or replace function public.data_sertifikat(p_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare v jsonb;
begin
  select jsonb_build_object(
           'nomor', sp.nomor_sertifikat,
           'jenis', sp.jenis,
           'nama', pr.nama_lengkap,
           'nisn', s.nisn,
           'sekolah', coalesce(sk.nama_sekolah, '-'),
           'lomba', l.nama_lomba,
           'bidang', b.nama_bidang,
           'judul_karya', kl.judul,
           'pembimbing', kl.nama_guru_pembimbing,
           'peringkat', h.peringkat,
           'nilai', h.nilai_akhir,
           'tanggal', coalesce(h.diumumkan_pada, sp.dibuat_pada),
           'id_lomba', l.id
         )
    into v
    from public."Sertifikat_Pemenang" sp
    join public."Hasil_Lomba" h on h.id = sp.id_hasil_lomba
    join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pr on pr.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
    left join lateral (
      select x.judul, x.nama_guru_pembimbing from public."Karya_Lomba" x where x.id_keikutsertaan = k.id order by x.id desc limit 1
    ) kl on true
   where sp.id = p_id
     and h.status_pengumuman = 'diumumkan'
     and (
       public.adalah_admin()
       or k.id_siswa = public.siswa_saya_id()
       or s.id_sekolah = public.sekolah_guru_aktif()
       or exists (
         select 1 from public."Kepala_Balai" kb
         join public."Profil_Pengguna" pp on pp.id = kb.id_profil
         where pp.id_auth = auth.uid()
       )
     );
  if v is null then
    raise exception 'Sertifikat tidak ditemukan';
  end if;
  return v;
end $$;

revoke all on function public.data_sertifikat(bigint) from public, anon;
grant execute on function public.data_sertifikat(bigint) to authenticated;
