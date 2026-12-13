-- =====================================================================
-- Notifikasi ke guru saat hasil lomba diumumkan.
-- Sebelumnya hanya siswa yang diberi tahu (notif_hasil). Sekarang setiap guru
-- aktif di sekolah peserta menerima SATU ringkasan per lomba: jumlah siswa yang
-- mendapat hasil, siapa yang juara, siswa bimbingannya (bila tercatat sebagai
-- pembimbing / pengunggah karya), dan tautan ke Data Siswa untuk mengunduh
-- e-sertifikat.
--
-- Trigger tingkat pernyataan (FOR EACH STATEMENT) dengan tabel transisi, jadi
-- umumkan_hasil yang memperbarui banyak baris sekaligus tetap menghasilkan satu
-- notifikasi per guru per lomba, bukan satu per siswa.
-- =====================================================================

create or replace function public.notif_hasil_guru() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  for r in
    with umum as (
      select b.id_lomba, l.nama_lomba, s.id_sekolah, p.nama_lengkap as nama_siswa, n.peringkat,
             kl.nip_pembimbing, kl.jenis_pengunggah, kl.diunggah_oleh
        from baru n
        join lama o on o.id = n.id
        join public."Keikutsertaan" k on k.id = n.id_keikutsertaan
        join public."Siswa" s on s.id = k.id_siswa
        join public."Profil_Pengguna" p on p.id = s.id_profil
        join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
        join public."Lomba" l on l.id = b.id_lomba
        left join lateral (
          select x.nip_pembimbing, x.jenis_pengunggah, x.diunggah_oleh
            from public."Karya_Lomba" x where x.id_keikutsertaan = k.id order by x.id desc limit 1
        ) kl on true
       where n.status_pengumuman = 'diumumkan'
         and o.status_pengumuman is distinct from 'diumumkan'
    )
    select g.id_profil, u.nama_lomba,
           count(*) as jumlah,
           string_agg(u.nama_siswa || ' (Juara ' || u.peringkat || ')', ', ' order by u.peringkat, u.nama_siswa)
             filter (where u.peringkat between 1 and 3) as juara,
           string_agg(u.nama_siswa, ', ' order by u.nama_siswa)
             filter (where (coalesce(u.nip_pembimbing, '') <> '' and u.nip_pembimbing in (g.nip, g.nuptk))
                        or (u.jenis_pengunggah = 'guru' and u.diunggah_oleh = g.id_profil)) as bimbingan
      from umum u
      join public."Guru" g on g.id_sekolah = u.id_sekolah and g.status_akun = 'aktif'
      join public."Profil_Pengguna" pg on pg.id = g.id_profil and pg.status_aktif
     group by g.id_profil, u.id_lomba, u.nama_lomba
  loop
    perform public.kirim_notifikasi(
      r.id_profil,
      'Hasil lomba diumumkan: ' || r.nama_lomba,
      r.jumlah || ' siswa sekolah Anda mendapat hasil.'
        || case when r.juara is not null then ' Juara: ' || r.juara || '.' else ' Belum ada yang meraih juara 1–3.' end
        || case when r.bimbingan is not null then ' Siswa bimbingan Anda: ' || r.bimbingan || '.' else '' end
        || ' E-sertifikat dapat diunduh di Data Siswa › Riwayat.',
      case when r.juara is not null then 'sukses' else 'info' end,
      '/datasiswa');
  end loop;
  return null;
end $$;

revoke execute on function public.notif_hasil_guru() from public, anon, authenticated;

create or replace trigger notif_hasil_guru
  after update on public."Hasil_Lomba"
  referencing old table as lama new table as baru
  for each statement execute function public.notif_hasil_guru();
