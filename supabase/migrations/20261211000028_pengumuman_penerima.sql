-- Migrasi 28: penerima pengumuman (siswa, guru, juri, pimpinan).
-- - Kolom penerima: peran yang dituju (minimal satu). Pengumuman lama = siswa + guru (perilaku sebelumnya).
-- - RLS: pengumuman terbit hanya terbaca oleh peran yang dituju (admin tetap melihat semua).
-- - Notifikasi hanya ke peran yang dituju; email kepala sekolah hanya bila siswa/guru dituju.
-- - Penerima tidak bisa diubah selama pengumuman terbit (notifikasi sudah terkirim).

alter table public."Pengumuman"
  add column if not exists penerima text[] not null default array['siswa','guru'];

alter table public."Pengumuman" drop constraint if exists "Pengumuman_penerima_check";
alter table public."Pengumuman" add constraint "Pengumuman_penerima_check"
  check (cardinality(penerima) >= 1 and penerima <@ array['siswa','guru','juri','pimpinan']);

-- Baca: hanya pengumuman terbit untuk peran sendiri.
drop policy if exists "baca_terbit" on public."Pengumuman";
create policy "baca_terbit" on public."Pengumuman" for select to authenticated
  using (status = 'terbit' and public.peran_saya() = any (penerima));

-- Kunci penerima selama terbit.
create or replace function public.kunci_penerima_pengumuman() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.status = 'terbit' and new.status = 'terbit' and new.penerima is distinct from old.penerima then
    raise exception 'Penerima pengumuman yang sudah terbit tidak bisa diubah. Tarik ke draf terlebih dahulu.';
  end if;
  return new;
end $$;
drop trigger if exists kunci_penerima_pengumuman on public."Pengumuman";
create trigger kunci_penerima_pengumuman before update on public."Pengumuman"
  for each row execute function public.kunci_penerima_pengumuman();

-- Notifikasi sesuai penerima.
create or replace function public.notif_pengumuman() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v bigint[]; v_judul text; v_isi text;
begin
  if new.status = 'terbit' and (tg_op = 'INSERT' or old.status is distinct from 'terbit') then
    v_judul := 'Pengumuman: ' || new.judul;
    v_isi := coalesce(new.ringkasan, '');
    if 'siswa' = any (new.penerima) then
      select coalesce(array_agg(id_profil), '{}') into v from public."Siswa" where status_akun = 'aktif';
      perform public.kirim_notifikasi_massal(v, v_judul, v_isi, 'info', '/siswapengumuman?id=' || new.id);
    end if;
    if 'guru' = any (new.penerima) then
      select coalesce(array_agg(id_profil), '{}') into v from public."Guru" where status_akun = 'aktif';
      perform public.kirim_notifikasi_massal(v, v_judul, v_isi, 'info', '/gurupengumuman?id=' || new.id);
    end if;
    if 'juri' = any (new.penerima) then
      select coalesce(array_agg(id_profil), '{}') into v from public."Juri" where status = 'aktif';
      perform public.kirim_notifikasi_massal(v, v_judul, v_isi, 'info', '/juripengumuman?id=' || new.id);
    end if;
    if 'pimpinan' = any (new.penerima) then
      select coalesce(array_agg(id), '{}') into v from public."Profil_Pengguna" where peran = 'pimpinan' and status_aktif;
      perform public.kirim_notifikasi_massal(v, v_judul, v_isi, 'info', '/pimpinanpengumuman?id=' || new.id);
    end if;
  end if;
  return new;
end $$;

-- Email kepala sekolah hanya untuk pengumuman yang menyasar sekolah (siswa/guru).
create or replace function public.email_pengumuman() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'terbit' and (tg_op = 'INSERT' or old.status is distinct from 'terbit')
     and new.penerima && array['siswa','guru'] then
    perform public.antre_email_sekolah(null, 'Pengumuman SIKARYA: ' || new.judul,
      E'Yth. Kepala Sekolah,\n\n' || coalesce(nullif(new.isi, ''), new.ringkasan, new.judul)
        || coalesce(E'\n\nTautan rapat daring: ' || new.tautan_rapat, '')
        || coalesce(E'\n\nPengumuman ini berlaku sampai ' || to_char(new.tampil_sampai, 'DD-MM-YYYY') || '.', ''),
      '/masuk', 'pengumuman');
  end if;
  return new;
end $$;

revoke execute on function public.notif_pengumuman() from public, anon, authenticated;
revoke execute on function public.email_pengumuman() from public, anon, authenticated;
revoke execute on function public.kunci_penerima_pengumuman() from public, anon, authenticated;

notify pgrst, 'reload schema';
