-- =====================================================================
-- SIKARYA: kolom lomba & karya, RPC kirim karya, statistik, storage dokumen
-- =====================================================================

-- ---------- 1. Lomba ----------
alter table public."Lomba"
  add column jenjang text[] not null default '{}',          -- mis. {SMA,SMK}
  add column kuota varchar(50),                             -- mis. '3 Peserta/Sekolah'
  add column kategori varchar(100),                         -- mis. 'Kearifan Lokal Sulut'
  add column tanggal_pengumuman timestamptz,
  add column lokasi_juknis varchar(300),                    -- path di bucket dokumen-lomba
  add column lokasi_sk_pemenang varchar(300);               -- path di bucket dokumen-lomba

alter table public."Lomba"
  add constraint lomba_status_valid check (status is null or status in ('draf','dibuka','ditutup','selesai'));

-- ---------- 2. Karya_Lomba ----------
alter table public."Karya_Lomba"
  add column nama_tim varchar(100),
  add column nama_guru_pembimbing varchar(100),
  add column nip_pembimbing varchar(30),
  add column tautan_video varchar(500),
  add column lokasi_poster varchar(300),
  add column berkas_pendukung jsonb not null default '[]'::jsonb;  -- [{nama, path, ukuran}]

alter table public."Karya_Lomba" alter column diunggah_pada set default now();

-- satu siswa hanya satu keikutsertaan per bidang lomba
alter table public."Keikutsertaan" add constraint keikutsertaan_unik unique (id_siswa, id_bidang_lomba);

-- ---------- 3. Hasil_Lomba: catatan juri untuk ditampilkan ke siswa ----------
alter table public."Hasil_Lomba" add column catatan_juri varchar(500);

-- ---------- 4. RPC: siswa mengirim karya ----------
create or replace function public.kirim_karya(
  p_id_bidang bigint,
  p_judul text,
  p_sinopsis text,
  p_nama_tim text,
  p_nama_guru text,
  p_nip text,
  p_tautan_video text,
  p_lokasi_poster text,
  p_berkas jsonb
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_siswa bigint := public.siswa_saya_id();
  v_profil bigint := public.profil_saya_id();
  v_status text;
  v_lomba record;
  v_ikut bigint;
  v_karya bigint;
  v_prefix text := auth.uid()::text || '/';
  b jsonb;
begin
  if v_siswa is null then raise exception 'Bukan akun siswa'; end if;

  select status_akun into v_status from public."Siswa" where id = v_siswa;
  if v_status <> 'aktif' then raise exception 'Akun siswa belum aktif'; end if;

  select l.status, l.batas_pengumpulan into v_lomba
  from public."Bidang_Lomba" bl join public."Lomba" l on l.id = bl.id_lomba
  where bl.id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;
  if v_lomba.status <> 'dibuka' then raise exception 'Lomba tidak sedang dibuka'; end if;
  if v_lomba.batas_pengumpulan is not null and v_lomba.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;

  -- semua berkas harus berada di folder milik pengunggah
  if p_lokasi_poster is not null and left(p_lokasi_poster, length(v_prefix)) <> v_prefix then
    raise exception 'Lokasi poster tidak valid';
  end if;
  for b in select * from jsonb_array_elements(coalesce(p_berkas, '[]'::jsonb)) loop
    if left(b->>'path', length(v_prefix)) <> v_prefix then raise exception 'Lokasi berkas tidak valid'; end if;
  end loop;

  insert into public."Keikutsertaan" (id_siswa, id_bidang_lomba, tanggal_pendaftaran, status)
  values (v_siswa, p_id_bidang, now(), 'terdaftar')
  on conflict (id_siswa, id_bidang_lomba) do update set diperbarui_pada = now()
  returning id into v_ikut;

  if exists (select 1 from public."Karya_Lomba" where id_keikutsertaan = v_ikut) then
    raise exception 'Karya untuk lomba ini sudah dikirim';
  end if;

  insert into public."Karya_Lomba" (
    id_keikutsertaan, diunggah_oleh, jenis_pengunggah, judul, deskripsi,
    nama_tim, nama_guru_pembimbing, nip_pembimbing, tautan_video, lokasi_poster, berkas_pendukung,
    status_validasi_berkass
  ) values (
    v_ikut, v_profil, 'siswa', left(p_judul, 255), p_sinopsis,
    left(p_nama_tim, 100), left(p_nama_guru, 100), left(p_nip, 30), left(p_tautan_video, 500), p_lokasi_poster,
    coalesce(p_berkas, '[]'::jsonb), 'menunggu'
  ) returning id into v_karya;

  return v_karya;
end $$;

revoke execute on function public.kirim_karya(bigint, text, text, text, text, text, text, text, jsonb) from public, anon;
grant execute on function public.kirim_karya(bigint, text, text, text, text, text, text, text, jsonb) to authenticated;

-- ---------- 5. RPC: statistik beranda (angka agregat saja) ----------
create or replace function public.statistik_beranda()
returns table (lomba_aktif bigint, sekolah_terdaftar bigint, total_karya bigint)
language sql stable security definer set search_path = '' as $$
  select
    (select count(*) from public."Lomba" where status = 'dibuka'),
    (select count(distinct id_sekolah) from public."Siswa" where id_sekolah is not null),
    (select count(*) from public."Karya_Lomba")
$$;
revoke execute on function public.statistik_beranda() from public, anon;
grant execute on function public.statistik_beranda() to authenticated;

-- ---------- 6. Storage ----------
-- Dokumen lomba (juknis, SK pemenang): publik untuk dibaca, hanya admin menulis.
insert into storage.buckets (id, name, public, file_size_limit)
values ('dokumen-lomba', 'dokumen-lomba', true, 20971520)
on conflict (id) do nothing;

create policy "admin_kelola_dokumen_lomba" on storage.objects for all to authenticated
  using (bucket_id = 'dokumen-lomba' and public.adalah_admin())
  with check (bucket_id = 'dokumen-lomba' and public.adalah_admin());

-- Sertifikat pemenang: privat, admin menulis, siswa membaca sertifikat miliknya
-- (RLS Sertifikat_Pemenang menyaring baris yang boleh dilihat siswa).
insert into storage.buckets (id, name, public, file_size_limit)
values ('sertifikat', 'sertifikat', false, 10485760)
on conflict (id) do nothing;

create policy "admin_kelola_sertifikat" on storage.objects for all to authenticated
  using (bucket_id = 'sertifikat' and public.adalah_admin())
  with check (bucket_id = 'sertifikat' and public.adalah_admin());

create policy "siswa_baca_sertifikat_sendiri" on storage.objects for select to authenticated
  using (bucket_id = 'sertifikat'
         and exists (select 1 from public."Sertifikat_Pemenang" sp where sp.lokasi_berkas = storage.objects.name));
