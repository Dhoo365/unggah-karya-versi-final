-- Jadwal pendaftaran ditegakkan di database:
-- pendaftaran (baris baru Keikutsertaan) hanya boleh saat lomba berstatus 'dibuka',
-- sudah melewati tanggal_mulai (WITA), dan belum melewati batas_pengumpulan.
-- Berlaku untuk semua jalur: kirim_karya (siswa), kirim_karya_guru, dan daftarkan_siswa_lomba (guru).

create or replace function public.cek_jadwal_pendaftaran()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v record;
  v_hari_ini date := (now() at time zone 'Asia/Makassar')::date;
begin
  select l.status, l.tanggal_mulai, l.batas_pengumpulan into v
    from public."Bidang_Lomba" b join public."Lomba" l on l.id = b.id_lomba
   where b.id = new.id_bidang_lomba;
  if not found then raise exception 'Bidang lomba tidak ditemukan'; end if;

  if v.status is distinct from 'dibuka' then
    raise exception 'Lomba tidak sedang dibuka';
  end if;
  if v.tanggal_mulai is not null and v.tanggal_mulai > v_hari_ini then
    raise exception 'Pendaftaran belum dibuka';
  end if;
  if v.batas_pengumpulan is not null and v.batas_pengumpulan < now() then
    raise exception 'Batas pengumpulan sudah lewat';
  end if;
  return new;
end $$;

revoke execute on function public.cek_jadwal_pendaftaran() from public, anon, authenticated;

drop trigger if exists cek_jadwal_pendaftaran on public."Keikutsertaan";
create trigger cek_jadwal_pendaftaran
  before insert on public."Keikutsertaan"
  for each row execute function public.cek_jadwal_pendaftaran();
