-- =====================================================================
-- SIKARYA: hubungkan Profil_Pengguna ke Supabase Auth + RLS dasar
-- =====================================================================

-- ---------- 1. Bersihkan default yang keliru ----------
-- Beberapa kolom varchar memiliki DEFAULT berupa angka panjang kolom
-- (mis. '150'), sehingga baris baru otomatis berisi teks "150". Hapus.
alter table public."Bidang_Lomba"    alter column nama_bidang drop default, alter column deskripsi drop default;
alter table public."Guru"            alter column nip drop default;
alter table public."Juri"            alter column bidang_keahlian drop default;
alter table public."Keikutsertaan"   alter column status drop default;
alter table public."Kepala_Balai"    alter column jabatan drop default;
alter table public."Lomba"           alter column nama_lomba drop default, alter column deskripsi drop default, alter column status drop default;
alter table public."Profil_Pengguna" alter column nama_lengkap drop default, alter column email drop default, alter column peran drop default;
alter table public."Sekolah"         alter column nama_sekolah drop default, alter column alamat drop default;
alter table public."Siswa"           alter column nis drop default, alter column nisn drop default, alter column jenis_kelamin drop default;

-- dibuat_pada otomatis terisi waktu sekarang
do $$
declare r record;
begin
  for r in select table_name from information_schema.columns
           where table_schema = 'public' and column_name = 'dibuat_pada'
  loop
    execute format('alter table public.%I alter column dibuat_pada set default now()', r.table_name);
  end loop;
end $$;

-- ---------- 2. Kolom baru ----------
alter table public."Profil_Pengguna"
  add column id_auth uuid unique references auth.users(id) on delete cascade,
  add column no_wa varchar(20);

alter table public."Profil_Pengguna"
  add constraint profil_peran_valid check (peran in ('siswa','guru','admin','juri','pimpinan'));

alter table public."Siswa"
  add column jenjang varchar(10),
  add column kelas varchar(50),
  add column cabdin varchar(50),
  add column status_akun varchar(20) not null default 'menunggu',
  add column catatan_verifikasi varchar(500),
  add column lokasi_kartu_pelajar varchar(300);

alter table public."Siswa"
  add constraint siswa_status_akun_valid check (status_akun in ('menunggu','aktif','perbaikan','ditolak')),
  add constraint siswa_nisn_unik unique (nisn);

alter table public."Sekolah" add constraint sekolah_nama_unik unique (nama_sekolah);

-- ---------- 3. Fungsi bantu (dipakai oleh RLS) ----------
create or replace function public.profil_saya_id() returns bigint
language sql stable security definer set search_path = '' as $$
  select id from public."Profil_Pengguna" where id_auth = auth.uid()
$$;

create or replace function public.peran_saya() returns text
language sql stable security definer set search_path = '' as $$
  select peran from public."Profil_Pengguna" where id_auth = auth.uid()
$$;

create or replace function public.siswa_saya_id() returns bigint
language sql stable security definer set search_path = '' as $$
  select s.id from public."Siswa" s
  join public."Profil_Pengguna" p on p.id = s.id_profil
  where p.id_auth = auth.uid()
$$;

create or replace function public.adalah_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select peran = 'admin' from public."Profil_Pengguna" where id_auth = auth.uid()), false)
$$;

-- ---------- 4. Pendaftaran otomatis saat akun Auth dibuat ----------
-- Hanya peran 'siswa' yang bisa mendaftar sendiri. Peran lain
-- (admin, juri, pimpinan, guru) dibuat oleh admin.
create or replace function public.tangani_pengguna_baru() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  m jsonb := new.raw_user_meta_data;
  v_profil bigint;
  v_sekolah bigint;
begin
  if coalesce(m->>'peran', '') <> 'siswa' then
    return new;
  end if;

  insert into public."Profil_Pengguna" (id_auth, nama_lengkap, email, peran, no_wa, status_aktif)
  values (new.id, left(m->>'nama', 50), new.email, 'siswa', left(m->>'wa', 20), false)
  returning id into v_profil;

  if nullif(trim(m->>'sekolah'), '') is not null then
    insert into public."Sekolah" (nama_sekolah) values (left(trim(m->>'sekolah'), 40))
    on conflict (nama_sekolah) do update set nama_sekolah = excluded.nama_sekolah
    returning id into v_sekolah;
  end if;

  insert into public."Siswa" (id_profil, id_sekolah, nisn, jenjang, kelas, cabdin, status_akun)
  values (v_profil, v_sekolah, m->>'nisn', left(m->>'jenjang', 10), left(m->>'kelas', 50), left(m->>'cabdin', 50), 'menunggu');

  return new;
end $$;

create trigger saat_pengguna_baru
  after insert on auth.users
  for each row execute function public.tangani_pengguna_baru();

-- ---------- 5. RPC: siswa mengirim perbaikan data akun ----------
create or replace function public.kirim_perbaikan_akun(p_kelas text, p_lokasi_kartu text, p_catatan text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public."Siswa"
     set kelas = coalesce(nullif(left(p_kelas, 50), ''), kelas),
         lokasi_kartu_pelajar = coalesce(nullif(p_lokasi_kartu, ''), lokasi_kartu_pelajar),
         catatan_verifikasi = left(p_catatan, 500),
         status_akun = 'menunggu',
         diperbarui_data = now()
   where id = public.siswa_saya_id() and status_akun = 'perbaikan';
  if not found then
    raise exception 'Akun tidak dalam status perbaikan';
  end if;
end $$;

revoke execute on function public.kirim_perbaikan_akun(text, text, text) from public, anon;
grant execute on function public.kirim_perbaikan_akun(text, text, text) to authenticated;
revoke execute on function public.tangani_pengguna_baru() from public, anon, authenticated;

-- ---------- 6. RLS policy ----------
-- Admin: akses penuh ke semua tabel.
do $$
declare r record;
begin
  for r in select tablename from pg_tables where schemaname = 'public'
  loop
    execute format('create policy "admin_semua" on public.%I for all to authenticated using (public.adalah_admin()) with check (public.adalah_admin())', r.tablename);
  end loop;
end $$;

-- Data referensi: boleh dibaca semua pengguna yang login.
create policy "baca_login" on public."Sekolah"            for select to authenticated using (true);
create policy "baca_login" on public."Lomba"              for select to authenticated using (true);
create policy "baca_login" on public."Bidang_Lomba"       for select to authenticated using (true);
create policy "baca_login" on public."Kriteria_Penilaian" for select to authenticated using (true);

-- Profil & Siswa: pemilik membaca datanya sendiri.
create policy "baca_sendiri" on public."Profil_Pengguna" for select to authenticated using (id_auth = auth.uid());
create policy "baca_sendiri" on public."Siswa"           for select to authenticated using (id = public.siswa_saya_id());

-- Data milik siswa: siswa membaca miliknya sendiri.
create policy "siswa_baca_sendiri" on public."Keikutsertaan"        for select to authenticated using (id_siswa = public.siswa_saya_id());
create policy "siswa_baca_sendiri" on public."Sertifikat_Prestasi"  for select to authenticated using (id_siswa = public.siswa_saya_id());
create policy "siswa_baca_sendiri" on public."Laporan_Kesalahan_Sertifikat" for select to authenticated using (id_siswa = public.siswa_saya_id());
create policy "siswa_baca_sendiri" on public."Karya_Lomba" for select to authenticated
  using (id_keikutsertaan in (select id from public."Keikutsertaan" where id_siswa = public.siswa_saya_id()));
create policy "siswa_baca_sendiri" on public."Hasil_Lomba" for select to authenticated
  using (status_pengumuman = 'diumumkan'
         and id_keikutsertaan in (select id from public."Keikutsertaan" where id_siswa = public.siswa_saya_id()));
create policy "siswa_baca_sendiri" on public."Sertifikat_Pemenang" for select to authenticated
  using (id_hasil_lomba in (select h.id from public."Hasil_Lomba" h join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
                            where k.id_siswa = public.siswa_saya_id() and h.status_pengumuman = 'diumumkan'));

-- ---------- 7. Storage: berkas siswa (privat, per folder auth.uid()) ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('berkas-siswa', 'berkas-siswa', false, 10485760)
on conflict (id) do nothing;

create policy "siswa_unggah_folder_sendiri" on storage.objects for insert to authenticated
  with check (bucket_id = 'berkas-siswa' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "siswa_baca_folder_sendiri" on storage.objects for select to authenticated
  using (bucket_id = 'berkas-siswa' and ((storage.foldername(name))[1] = auth.uid()::text or public.adalah_admin()));
