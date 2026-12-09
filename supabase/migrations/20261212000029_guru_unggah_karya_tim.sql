-- Migrasi 29: unggah karya oleh guru mengikuti alur siswa.
-- kirim_karya_guru kini menerima nama tim & anggota tim (lomba beregu), dengan pemeriksaan
-- yang sama seperti kirim_karya_siswa (nama tim wajib, jumlah anggota sesuai ketentuan bidang).
-- Siswa yang dipilih guru tercatat sebagai ketua tim; guru pengunggah otomatis menjadi guru pembimbing.

drop function if exists public.kirim_karya_guru(bigint, bigint, text, text, text, text, text, bigint, jsonb);

create or replace function public.kirim_karya_guru(
  p_id_siswa bigint, p_id_bidang bigint, p_judul text, p_deskripsi text, p_tautan text,
  p_lokasi_berkas text, p_jenis_berkas text, p_ukuran bigint, p_berkas jsonb,
  p_nama_tim text default null, p_anggota text[] default '{}'
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_sekolah bigint := public.sekolah_guru_aktif();
  v_profil bigint := public.profil_saya_id();
  v_guru record;
  v_siswa record;
  v_lomba record;
  v_tim text;
  v_anggota text[] := '{}';
  v_jumlah int;
  v_ikut bigint;
  v_karya bigint;
  v_prefix text := auth.uid()::text || '/';
  b jsonb;
begin
  if v_sekolah is null then raise exception 'Akun guru belum aktif'; end if;

  select status_akun, status_siswa into v_siswa from public."Siswa" where id = p_id_siswa and id_sekolah = v_sekolah;
  if not found then raise exception 'Siswa tidak ditemukan'; end if;
  if v_siswa.status_akun <> 'aktif' or v_siswa.status_siswa <> 'aktif' then raise exception 'Siswa tidak aktif'; end if;

  select l.status, l.batas_pengumpulan, bl.jenis_peserta, bl.min_anggota, bl.maks_anggota into v_lomba
    from public."Bidang_Lomba" bl join public."Lomba" l on l.id = bl.id_lomba
   where bl.id = p_id_bidang;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;
  if v_lomba.status <> 'dibuka' then raise exception 'Lomba tidak sedang dibuka'; end if;
  if v_lomba.batas_pengumpulan is not null and v_lomba.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;

  perform public.cek_kelayakan_lomba(p_id_siswa, p_id_bidang);
  perform public.cek_syarat_karya(p_id_bidang, p_tautan, p_lokasi_berkas, p_jenis_berkas, p_nama_tim, true);

  if v_lomba.jenis_peserta = 'tim' then
    select coalesce(array_agg(left(trim(x), 100)), '{}') into v_anggota
      from unnest(coalesce(p_anggota, '{}')) x where trim(x) <> '';
    v_jumlah := 1 + cardinality(v_anggota);
    if v_lomba.min_anggota is not null and v_jumlah < v_lomba.min_anggota then
      raise exception 'Jumlah anggota tim kurang';
    end if;
    if v_lomba.maks_anggota is not null and v_jumlah > v_lomba.maks_anggota then
      raise exception 'Jumlah anggota tim melebihi batas';
    end if;
  end if;

  if coalesce(p_lokasi_berkas, '') <> '' and left(p_lokasi_berkas, length(v_prefix)) <> v_prefix then
    raise exception 'Lokasi berkas tidak valid';
  end if;
  for b in select * from jsonb_array_elements(coalesce(p_berkas, '[]'::jsonb)) loop
    if left(b->>'path', length(v_prefix)) <> v_prefix then raise exception 'Lokasi berkas tidak valid'; end if;
  end loop;

  select p.nama_lengkap, coalesce(nullif(g.nip, ''), g.nuptk) as nomor into v_guru
    from public."Guru" g join public."Profil_Pengguna" p on p.id = g.id_profil
   where g.id = public.guru_saya_id();

  v_tim := case when v_lomba.jenis_peserta = 'tim' then left(trim(p_nama_tim), 100) else null end;

  insert into public."Keikutsertaan" (id_siswa, id_bidang_lomba, tanggal_pendaftaran, status)
  values (p_id_siswa, p_id_bidang, now(), 'terdaftar')
  on conflict (id_siswa, id_bidang_lomba) do update set diperbarui_pada = now()
  returning id into v_ikut;

  if exists (select 1 from public."Karya_Lomba" where id_keikutsertaan = v_ikut) then
    raise exception 'Karya untuk lomba ini sudah dikirim';
  end if;

  insert into public."Karya_Lomba" (
    id_keikutsertaan, diunggah_oleh, jenis_pengunggah, judul, deskripsi, nama_tim, anggota_tim, tautan_video,
    lokasi_berkas, jenis_berkas, ukuran_berkas_byte, berkas_pendukung,
    nama_guru_pembimbing, nip_pembimbing, status_validasi_berkass
  ) values (
    v_ikut, v_profil, 'guru', left(p_judul, 255), p_deskripsi, v_tim, v_anggota,
    nullif(left(coalesce(p_tautan, ''), 500), ''),
    nullif(p_lokasi_berkas, ''), left(p_jenis_berkas, 100), p_ukuran, coalesce(p_berkas, '[]'::jsonb),
    left(v_guru.nama_lengkap, 100), left(v_guru.nomor, 30), 'menunggu'
  ) returning id into v_karya;
  return v_karya;
end $$;

revoke execute on function public.kirim_karya_guru(bigint, bigint, text, text, text, text, text, bigint, jsonb, text, text[]) from public, anon;
grant execute on function public.kirim_karya_guru(bigint, bigint, text, text, text, text, text, bigint, jsonb, text, text[]) to authenticated;

notify pgrst, 'reload schema';
