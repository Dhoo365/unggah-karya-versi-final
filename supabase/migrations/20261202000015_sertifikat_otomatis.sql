-- E-sertifikat otomatis: saat hasil lomba diumumkan, setiap peserta mendapat sertifikat.
--   peringkat 1-3  -> jenis 'juara'
--   lainnya        -> jenis 'partisipasi'
-- Nomor: <id hasil 4 digit>/<JR|PT>/SIKARYA-MDO/<tahun>

alter table public."Sertifikat_Pemenang"
  add column if not exists jenis varchar not null default 'partisipasi';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'sertifikat_pemenang_jenis_cek') then
    alter table public."Sertifikat_Pemenang"
      add constraint sertifikat_pemenang_jenis_cek check (jenis in ('juara', 'partisipasi'));
  end if;
end $$;

-- Satu sertifikat per hasil lomba.
create unique index if not exists sertifikat_pemenang_hasil_unik
  on public."Sertifikat_Pemenang" (id_hasil_lomba);

create or replace function public.terbitkan_sertifikat_hasil()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_jenis text := case when new.peringkat between 1 and 3 then 'juara' else 'partisipasi' end;
begin
  if new.status_pengumuman = 'diumumkan' then
    insert into public."Sertifikat_Pemenang" (id_hasil_lomba, jenis, nomor_sertifikat)
    values (
      new.id,
      v_jenis,
      format('%s/%s/SIKARYA-MDO/%s',
             lpad(new.id::text, 4, '0'),
             case when v_jenis = 'juara' then 'JR' else 'PT' end,
             extract(year from coalesce(new.diumumkan_pada, now()))::int)
    )
    on conflict (id_hasil_lomba) do update
      set jenis = excluded.jenis,
          nomor_sertifikat = excluded.nomor_sertifikat;
  end if;
  return new;
end $$;

create or replace trigger sertifikat_otomatis
  after insert or update of status_pengumuman, peringkat on public."Hasil_Lomba"
  for each row execute function public.terbitkan_sertifikat_hasil();

-- Terbitkan untuk hasil yang sudah diumumkan sebelum fitur ini ada.
insert into public."Sertifikat_Pemenang" (id_hasil_lomba, jenis, nomor_sertifikat)
select h.id,
       case when h.peringkat between 1 and 3 then 'juara' else 'partisipasi' end,
       format('%s/%s/SIKARYA-MDO/%s', lpad(h.id::text, 4, '0'),
              case when h.peringkat between 1 and 3 then 'JR' else 'PT' end,
              extract(year from coalesce(h.diumumkan_pada, now()))::int)
from public."Hasil_Lomba" h
where h.status_pengumuman = 'diumumkan'
on conflict (id_hasil_lomba) do nothing;

-- Data lengkap untuk mencetak sertifikat. Hanya pemilik (siswa), guru sekolahnya,
-- admin, atau pimpinan yang boleh membaca, dan hanya bila hasil sudah diumumkan.
create or replace function public.data_sertifikat(p_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare v jsonb;
begin
  select jsonb_build_object(
           'nomor', sp.nomor_sertifikat,
           'jenis', sp.jenis,
           'nama', pr.nama_lengkap,
           'nisn', s.nisn,
           'sekolah', coalesce(sk.nama_sekolah, '-'),
           'lomba', l.nama_lomba,
           'bidang', b.nama_bidang,
           'judul_karya', kl.judul,
           'pembimbing', kl.nama_guru_pembimbing,
           'peringkat', h.peringkat,
           'nilai', h.nilai_akhir,
           'tanggal', coalesce(h.diumumkan_pada, sp.dibuat_pada)
         )
    into v
    from public."Sertifikat_Pemenang" sp
    join public."Hasil_Lomba" h on h.id = sp.id_hasil_lomba
    join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pr on pr.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
    left join lateral (
      select x.judul, x.nama_guru_pembimbing from public."Karya_Lomba" x where x.id_keikutsertaan = k.id order by x.id desc limit 1
    ) kl on true
   where sp.id = p_id
     and h.status_pengumuman = 'diumumkan'
     and (
       public.adalah_admin()
       or k.id_siswa = public.siswa_saya_id()
       or s.id_sekolah = public.sekolah_guru_aktif()
       or exists (
         select 1 from public."Kepala_Balai" kb
         join public."Profil_Pengguna" pp on pp.id = kb.id_profil
         where pp.id_auth = auth.uid()
       )
     );
  if v is null then
    raise exception 'Sertifikat tidak ditemukan';
  end if;
  return v;
end $$;

revoke all on function public.data_sertifikat(bigint) from public, anon;
grant execute on function public.data_sertifikat(bigint) to authenticated;
revoke all on function public.terbitkan_sertifikat_hasil() from public, anon, authenticated;
