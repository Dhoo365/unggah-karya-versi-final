-- =====================================================================
-- SIKARYA: info verifikasi akun siswa + sertifikat prestasi oleh siswa
-- =====================================================================

-- ---------- 1. Siswa: siapa & kapan memverifikasi, batas perbaikan ----------
alter table public."Siswa"
  add column diverifikasi_oleh bigint references public."Profil_Pengguna"(id),
  add column diverifikasi_pada timestamptz,
  add column batas_perbaikan timestamptz;

-- Nama verifikator akun siswa yang login (siswa tidak boleh membaca Profil_Pengguna orang lain).
create or replace function public.nama_verifikator_saya() returns text
language sql stable security definer set search_path = '' as $$
  select p.nama_lengkap
  from public."Siswa" s join public."Profil_Pengguna" p on p.id = s.diverifikasi_oleh
  where s.id = public.siswa_saya_id()
$$;
revoke execute on function public.nama_verifikator_saya() from public, anon;
grant execute on function public.nama_verifikator_saya() to authenticated;

-- ---------- 2. Sertifikat_Prestasi ----------
alter table public."Sertifikat_Prestasi"
  add column penyelenggara varchar(150),
  alter column status_validasi set default 'menunggu',
  alter column diunggah_pada set default now();

alter table public."Sertifikat_Prestasi"
  add constraint sertifikat_prestasi_status_valid
  check (status_validasi in ('menunggu','valid','perbaikan','ditolak'));

-- Siswa mengajukan sertifikat miliknya sendiri; status awal selalu 'menunggu'
-- dan berkas harus berada di folder Storage miliknya.
create policy "siswa_ajukan_sendiri" on public."Sertifikat_Prestasi" for insert to authenticated
  with check (
    id_siswa = public.siswa_saya_id()
    and status_validasi = 'menunggu'
    and left(lokasi_berkas, 37) = auth.uid()::text || '/'
  );

-- Siswa membaca catatan pemeriksaan untuk sertifikatnya sendiri.
create policy "siswa_baca_sendiri" on public."Pemeriksaan_Sertifikat" for select to authenticated
  using (id_sertifikat_prestasi in (select id from public."Sertifikat_Prestasi" where id_siswa = public.siswa_saya_id()));

-- ---------- 3. RPC: unggah ulang berkas sertifikat yang perlu perbaikan ----------
create or replace function public.unggah_ulang_sertifikat(p_id bigint, p_lokasi text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if left(p_lokasi, 37) <> auth.uid()::text || '/' then
    raise exception 'Lokasi berkas tidak valid';
  end if;
  update public."Sertifikat_Prestasi"
     set lokasi_berkas = p_lokasi, status_validasi = 'menunggu', diunggah_pada = now(), diperbarui_pada = now()
   where id = p_id and id_siswa = public.siswa_saya_id() and status_validasi = 'perbaikan';
  if not found then
    raise exception 'Sertifikat tidak dalam status perbaikan';
  end if;
end $$;
revoke execute on function public.unggah_ulang_sertifikat(bigint, text) from public, anon;
grant execute on function public.unggah_ulang_sertifikat(bigint, text) to authenticated;
