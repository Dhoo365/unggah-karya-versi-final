-- Migrasi 30: guru pembimbing merevisi data siswa binaan (nama, NISN, kelas, jenjang).
-- - Hanya siswa di sekolah guru; alasan wajib (audit).
-- - Perubahan dicatat di Riwayat_Status_Siswa (jenis 'ubah_data') beserta rincian lama → baru.
-- - Siswa mendapat notifikasi. NISN baru langsung dipakai untuk login (auth-nisn mencari NISN di tabel Siswa).

alter table public."Riwayat_Status_Siswa" drop constraint if exists "Riwayat_Status_Siswa_jenis_check";
alter table public."Riwayat_Status_Siswa" add constraint "Riwayat_Status_Siswa_jenis_check"
  check (jenis in ('status_siswa', 'verifikasi_akun', 'ubah_data'));

create or replace function public.revisi_data_siswa(
  p_id_siswa bigint, p_nama text, p_nisn text, p_kelas text, p_jenjang text, p_catatan text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_sekolah bigint := public.sekolah_guru_aktif();
  v record;
  v_nama text := regexp_replace(trim(coalesce(p_nama, '')), '\s+', ' ', 'g');
  v_nisn text := trim(coalesce(p_nisn, ''));
  v_kelas text := left(regexp_replace(trim(coalesce(p_kelas, '')), '\s+', ' ', 'g'), 50);
  v_jenjang text := upper(trim(coalesce(p_jenjang, '')));
  v_ubah text[] := '{}';
  v_rincian text;
begin
  if v_sekolah is null then raise exception 'Akun guru belum aktif'; end if;
  if length(trim(coalesce(p_catatan, ''))) < 5 then raise exception 'Catatan wajib diisi'; end if;
  if length(v_nama) < 3 then raise exception 'Nama tidak valid'; end if;
  if v_nisn !~ '^[0-9]{10}$' then raise exception 'NISN tidak valid'; end if;
  if v_kelas = '' then raise exception 'Kelas wajib diisi'; end if;
  if v_jenjang not in ('SD', 'SMP', 'SMA', 'SMK', 'SLB') then raise exception 'Jenjang tidak valid'; end if;

  select s.id, s.id_profil, s.nisn, s.kelas, s.jenjang, p.nama_lengkap into v
    from public."Siswa" s join public."Profil_Pengguna" p on p.id = s.id_profil
   where s.id = p_id_siswa and s.id_sekolah = v_sekolah
   for update of s;
  if not found then raise exception 'Siswa tidak ditemukan'; end if;

  if v_nisn is distinct from v.nisn and exists (select 1 from public."Siswa" where nisn = v_nisn and id <> v.id) then
    raise exception 'NISN sudah dipakai';
  end if;

  if v_nama is distinct from v.nama_lengkap then v_ubah := v_ubah || ('Nama: ' || coalesce(v.nama_lengkap, '-') || ' → ' || v_nama); end if;
  if v_nisn is distinct from v.nisn then v_ubah := v_ubah || ('NISN: ' || coalesce(v.nisn, '-') || ' → ' || v_nisn); end if;
  if v_kelas is distinct from v.kelas then v_ubah := v_ubah || ('Kelas: ' || coalesce(v.kelas, '-') || ' → ' || v_kelas); end if;
  if v_jenjang is distinct from v.jenjang then v_ubah := v_ubah || ('Jenjang: ' || coalesce(v.jenjang, '-') || ' → ' || v_jenjang); end if;
  if cardinality(v_ubah) = 0 then raise exception 'Tidak ada perubahan'; end if;

  update public."Siswa" set nisn = v_nisn, kelas = v_kelas, jenjang = v_jenjang, diperbarui_data = now() where id = v.id;
  update public."Profil_Pengguna" set nama_lengkap = v_nama, diperbarui_pada = now() where id = v.id_profil;

  v_rincian := array_to_string(v_ubah, '; ');
  insert into public."Riwayat_Status_Siswa" (id_siswa, jenis, status_lama, status_baru, catatan, diubah_oleh)
  values (v.id, 'ubah_data', null, 'data', left(v_rincian || '. Alasan: ' || trim(p_catatan), 500), public.profil_saya_id());

  perform public.kirim_notifikasi(
    v.id_profil, 'Data Anda diperbarui guru pembimbing',
    left(v_rincian || '. Alasan: ' || trim(p_catatan), 500), 'info', '/siswaprofil'
  );
end $$;

revoke execute on function public.revisi_data_siswa(bigint, text, text, text, text, text) from public, anon;
grant execute on function public.revisi_data_siswa(bigint, text, text, text, text, text) to authenticated;

notify pgrst, 'reload schema';
