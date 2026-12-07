-- =====================================================================
-- Fase 3 (catatan dosen): e-sertifikat langsung diunduh, tidak perlu diajukan.
-- Pengajuan hanya bila ada kesalahan data pada sertifikat → laporan ke admin.
-- =====================================================================

create or replace function public.lapor_kesalahan_sertifikat(p_id_sertifikat bigint, p_pesan text)
returns void language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  if length(trim(coalesce(p_pesan, ''))) < 10 then
    raise exception 'Jelaskan kesalahannya (minimal 10 karakter)';
  end if;

  select sp.nomor_sertifikat, pp.nama_lengkap, s.nisn, l.nama_lomba, b.nama_bidang into v
    from public."Sertifikat_Pemenang" sp
    join public."Hasil_Lomba" h on h.id = sp.id_hasil_lomba
    join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pp on pp.id = s.id_profil
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where sp.id = p_id_sertifikat and s.id = public.siswa_saya_id();
  if not found then raise exception 'Sertifikat tidak ditemukan'; end if;

  perform public.kirim_notifikasi_massal(public.profil_admin_aktif(),
    'Laporan kesalahan sertifikat',
    coalesce(v.nama_lengkap, 'Siswa') || ' (NISN ' || coalesce(v.nisn, '-') || ') — ' || coalesce(v.nama_lomba, '')
      || ' / ' || coalesce(v.nama_bidang, '') || ', sertifikat ' || coalesce(v.nomor_sertifikat, '#' || p_id_sertifikat)
      || ': ' || left(trim(p_pesan), 300),
    'peringatan', '/peserta');
end $$;
revoke execute on function public.lapor_kesalahan_sertifikat(bigint, text) from public, anon;
grant execute on function public.lapor_kesalahan_sertifikat(bigint, text) to authenticated;
