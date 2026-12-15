-- =====================================================================
-- SIKARYA: karya juara (opsional) pada sertifikat prestasi
-- Saat mengajukan sertifikat prestasi untuk divalidasi, siswa BOLEH melampirkan
-- karya yang dijuarai: berkas (PDF / foto) di folder Storage miliknya, atau tautan.
-- Admin melihatnya di menu Kurasi Talenta. Jalankan sekali di Supabase SQL Editor.
-- =====================================================================

-- ---------- 1. Kolom karya ----------
alter table public."Sertifikat_Prestasi"
  add column if not exists jenis_karya varchar(10),          -- 'berkas' | 'tautan' | null (tidak dilampirkan)
  add column if not exists lokasi_karya varchar(300),        -- path di bucket berkas-siswa (jenis 'berkas')
  add column if not exists tautan_karya varchar(500),        -- URL http(s) (jenis 'tautan')
  add column if not exists keterangan_karya varchar(300);    -- judul / keterangan singkat karya

alter table public."Sertifikat_Prestasi" drop constraint if exists sertifikat_prestasi_karya_valid;
alter table public."Sertifikat_Prestasi"
  add constraint sertifikat_prestasi_karya_valid check (
    (jenis_karya is null and lokasi_karya is null and tautan_karya is null)
    or (jenis_karya = 'berkas' and lokasi_karya is not null and tautan_karya is null)
    or (jenis_karya = 'tautan' and tautan_karya ~* '^https?://' and lokasi_karya is null)
  );

-- ---------- 2. Insert oleh siswa: berkas karya juga wajib di folder miliknya ----------
drop policy if exists "siswa_ajukan_sendiri" on public."Sertifikat_Prestasi";
create policy "siswa_ajukan_sendiri" on public."Sertifikat_Prestasi" for insert to authenticated
  with check (
    id_siswa = public.siswa_saya_id()
    and status_validasi = 'menunggu'
    and left(lokasi_berkas, 37) = auth.uid()::text || '/'
    and (lokasi_karya is null or left(lokasi_karya, 37) = auth.uid()::text || '/')
  );

-- ---------- 3. RPC: lampirkan / ganti / hapus karya pada sertifikat milik sendiri ----------
-- p_jenis null = hapus lampiran karya.
create or replace function public.lampirkan_karya_prestasi(
  p_id bigint, p_jenis text, p_lokasi text, p_tautan text, p_keterangan text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_jenis is not null and p_jenis not in ('berkas', 'tautan') then
    raise exception 'Jenis karya tidak valid';
  end if;
  if p_jenis = 'berkas' and (p_lokasi is null or left(p_lokasi, 37) <> auth.uid()::text || '/') then
    raise exception 'Lokasi berkas tidak valid';
  end if;
  if p_jenis = 'tautan' and (p_tautan is null or p_tautan !~* '^https?://') then
    raise exception 'Tautan karya tidak valid';
  end if;
  update public."Sertifikat_Prestasi"
     set jenis_karya = p_jenis,
         lokasi_karya = case when p_jenis = 'berkas' then p_lokasi end,
         tautan_karya = case when p_jenis = 'tautan' then p_tautan end,
         keterangan_karya = case when p_jenis is null then null else nullif(trim(coalesce(p_keterangan, '')), '') end,
         diperbarui_pada = now()
   where id = p_id and id_siswa = public.siswa_saya_id() and status_validasi <> 'ditolak';
  if not found then
    raise exception 'Sertifikat tidak ditemukan atau sudah ditolak';
  end if;
end $$;
revoke execute on function public.lampirkan_karya_prestasi(bigint, text, text, text, text) from public, anon;
grant execute on function public.lampirkan_karya_prestasi(bigint, text, text, text, text) to authenticated;

-- Catatan: bucket berkas-siswa sudah bisa dibaca admin (policy migrasi 01),
-- jadi berkas karya langsung bisa dibuka admin lewat URL bertanda tangan.
