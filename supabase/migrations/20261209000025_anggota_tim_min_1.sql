-- Jumlah anggota bidang tim/kelompok: minimal 1 orang, maksimal 10 orang
-- (sebelumnya 2–50). Aman dijalankan ulang.
alter table public."Bidang_Lomba" drop constraint if exists bidang_jumlah_anggota_cek;

alter table public."Bidang_Lomba" add constraint bidang_jumlah_anggota_cek check (
  (min_anggota is null or min_anggota between 1 and 10)
  and (maks_anggota is null or maks_anggota between 1 and 10)
  and (min_anggota is null or maks_anggota is null or min_anggota <= maks_anggota)
);
