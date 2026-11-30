-- =====================================================================
-- SIKARYA Juri: antrean karya, penilaian per kriteria, pakta, hasil lomba
-- =====================================================================

-- ---------- 1. Penilaian: satu baris per (juri, karya, kriteria) ----------
alter table public."Penilaian"
  add column dibuat_pada timestamptz not null default now(),
  add column diperbarui_pada timestamptz;
alter table public."Penilaian" add constraint penilaian_unik unique (id_juri, id_karya_lomba, id_kriteria_penilaian);
alter table public."Penilaian" add constraint penilaian_rentang check (nilai is null or nilai between 0 and 100);
-- diserahkan_pada NULL = draf; terisi = nilai final terkunci.

alter table public."Hasil_Lomba" alter column status_pengumuman set default 'draf';
alter table public."Hasil_Lomba" add constraint hasil_keikutsertaan_unik unique (id_keikutsertaan);

-- ---------- 2. Akses baca juri ----------
-- Bidang lomba yang ditugaskan ke juri yang sedang login.
create or replace function public.bidang_juri_saya() returns setof bigint
language sql stable security definer set search_path = '' as $$
  select pj.id_bidang_lomba from public."Penugasan_Juri" pj where pj.id_juri = public.juri_saya_id()
$$;
revoke execute on function public.bidang_juri_saya() from public, anon;
grant execute on function public.bidang_juri_saya() to authenticated;

create policy "juri_baca_sendiri" on public."Penugasan_Juri" for select to authenticated
  using (id_juri = public.juri_saya_id());
create policy "juri_baca_sendiri" on public."Penilaian" for select to authenticated
  using (id_juri = public.juri_saya_id());

-- Juri boleh membuka berkas karya valid di bidang tugasnya.
create or replace function public.juri_boleh_baca_berkas(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public."Karya_Lomba" kl
      join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
     where k.id_bidang_lomba in (select public.bidang_juri_saya())
       and kl.status_validasi_berkass = 'valid'
       and (kl.lokasi_berkas = p_path or kl.lokasi_poster = p_path
            or kl.berkas_pendukung @> jsonb_build_array(jsonb_build_object('path', p_path)))
  )
$$;
revoke execute on function public.juri_boleh_baca_berkas(text) from public, anon;
grant execute on function public.juri_boleh_baca_berkas(text) to authenticated;

create policy "juri_baca_berkas_karya" on storage.objects for select to authenticated
  using (bucket_id = 'berkas-siswa' and public.juri_boleh_baca_berkas(name));

-- ---------- 3. Profil & pakta ----------
create or replace function public.akun_juri_saya()
returns table (
  id bigint, nama text, nomor text, email text, instansi text, peran text, kategori text,
  bidang_keahlian text, nomor_sk text, status text, pakta_disetujui_pada timestamptz
)
language sql stable security definer set search_path = '' as $$
  select j.id, p.nama_lengkap::text, p.nomor_induk::text, p.email::text, j.instansi::text, j.peran_juri::text,
         j.kategori::text, j.bidang_keahlian::text, j.nomor_sk::text, j.status::text, j.pakta_disetujui_pada
    from public."Juri" j join public."Profil_Pengguna" p on p.id = j.id_profil
   where p.id_auth = auth.uid()
$$;
revoke execute on function public.akun_juri_saya() from public, anon;
grant execute on function public.akun_juri_saya() to authenticated;

create or replace function public.setujui_pakta()
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare v timestamptz;
begin
  if public.juri_saya_id() is null then raise exception 'Bukan juri aktif'; end if;
  update public."Juri" set pakta_disetujui_pada = coalesce(pakta_disetujui_pada, now()), diperbarui_pada = now()
   where id = public.juri_saya_id()
   returning pakta_disetujui_pada into v;
  return v;
end $$;
revoke execute on function public.setujui_pakta() from public, anon;
grant execute on function public.setujui_pakta() to authenticated;

-- ---------- 4. Antrean & riwayat ----------
-- Semua karya valid di bidang tugas juri + status penilaian juri ini.
create or replace function public.antrean_juri()
returns table (
  id_karya bigint, id_bidang bigint, id_lomba bigint, lomba text, bidang text, kategori text,
  judul text, deskripsi text, nama_siswa text, nama_tim text, sekolah text,
  lokasi_berkas text, lokasi_poster text, berkas_pendukung jsonb, tautan_video text,
  diunggah_pada timestamptz, batas_penilaian timestamptz, rubrik_terkunci boolean,
  nilai jsonb, catatan text, final boolean, diserahkan_pada timestamptz
)
language sql stable security definer set search_path = '' as $$
  select kl.id, b.id, l.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text,
         kl.judul::text, kl.deskripsi::text, pp.nama_lengkap::text, kl.nama_tim::text, sk.nama_sekolah::text,
         kl.lokasi_berkas::text, kl.lokasi_poster::text, kl.berkas_pendukung, kl.tautan_video::text,
         kl.diunggah_pada, l.tanggal_pengumuman, b.rubrik_terkunci,
         coalesce((select jsonb_object_agg(pn.id_kriteria_penilaian::text, pn.nilai)
                     from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), '{}'::jsonb),
         (select max(pn.umpan_balik) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id())::text,
         coalesce((select bool_and(pn.diserahkan_pada is not null) from public."Penilaian" pn
                    where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()), false),
         (select max(pn.diserahkan_pada) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id())
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pp on pp.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
   where b.id in (select public.bidang_juri_saya())
     and kl.status_validasi_berkass = 'valid'
   order by kl.diunggah_pada, kl.id
$$;
revoke execute on function public.antrean_juri() from public, anon;
grant execute on function public.antrean_juri() to authenticated;

-- ---------- 5. Simpan penilaian ----------
-- p_nilai: { "<id_kriteria>": 85, ... } (null/tidak ada = belum diisi). p_final mengunci nilai.
create or replace function public.simpan_penilaian(p_id_karya bigint, p_nilai jsonb, p_catatan text, p_final boolean)
returns numeric language plpgsql security definer set search_path = '' as $$
declare
  v_juri bigint := public.juri_saya_id();
  v_bidang bigint;
  v_kk bigint;
  v_jumlah int;
  v_terisi int;
  r record;
  v_skor numeric;
begin
  if v_juri is null then raise exception 'Bukan juri aktif'; end if;
  if not exists (select 1 from public."Juri" where id = v_juri and pakta_disetujui_pada is not null) then
    raise exception 'Setujui pakta integritas terlebih dahulu';
  end if;

  select k.id_bidang_lomba, k.id into v_bidang, v_kk
    from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
   where kl.id = p_id_karya and kl.status_validasi_berkass = 'valid';
  if v_bidang is null or v_bidang not in (select public.bidang_juri_saya()) then
    raise exception 'Karya tidak ada di antrean Anda';
  end if;
  if not exists (select 1 from public."Bidang_Lomba" where id = v_bidang and rubrik_terkunci) then
    raise exception 'Rubrik belum dikunci admin';
  end if;
  if exists (select 1 from public."Lomba" l join public."Bidang_Lomba" b on b.id_lomba = l.id where b.id = v_bidang and l.status = 'selesai') then
    raise exception 'Lomba sudah selesai';
  end if;
  if exists (select 1 from public."Penilaian" where id_juri = v_juri and id_karya_lomba = p_id_karya and diserahkan_pada is not null) then
    raise exception 'Nilai sudah dikunci';
  end if;
  if jsonb_typeof(coalesce(p_nilai, '{}'::jsonb)) <> 'object' then raise exception 'Data nilai tidak valid'; end if;

  select count(*) into v_jumlah from public."Kriteria_Penilaian" where id_bidang_lomba = v_bidang;
  if v_jumlah = 0 then raise exception 'Rubrik belum tersedia'; end if;
  -- Hanya kriteria milik bidang ini yang diterima.
  if exists (
    select 1 from jsonb_object_keys(coalesce(p_nilai, '{}'::jsonb)) kunci
     where kunci !~ '^\d+$'
        or kunci::bigint not in (select id from public."Kriteria_Penilaian" where id_bidang_lomba = v_bidang)
  ) then raise exception 'Kriteria tidak valid'; end if;

  for r in select id, bobot from public."Kriteria_Penilaian" where id_bidang_lomba = v_bidang loop
    declare v_n numeric := nullif(p_nilai->>(r.id::text), '')::numeric;
    begin
      if v_n is not null and (v_n < 0 or v_n > 100) then raise exception 'Nilai harus 0 sampai 100'; end if;
      if v_n is null then
        delete from public."Penilaian" where id_juri = v_juri and id_karya_lomba = p_id_karya and id_kriteria_penilaian = r.id;
      else
        insert into public."Penilaian" (id_juri, id_karya_lomba, id_kriteria_penilaian, nilai, umpan_balik, diperbarui_pada)
        values (v_juri, p_id_karya, r.id, v_n, nullif(left(trim(coalesce(p_catatan, '')), 1000), ''), now())
        on conflict (id_juri, id_karya_lomba, id_kriteria_penilaian) do update
          set nilai = excluded.nilai, umpan_balik = excluded.umpan_balik, diperbarui_pada = now();
      end if;
    end;
  end loop;

  select count(*) into v_terisi from public."Penilaian" where id_juri = v_juri and id_karya_lomba = p_id_karya;
  if v_terisi = 0 then raise exception 'Isi minimal satu kriteria'; end if;

  -- Skor tertimbang juri ini (dari kriteria yang terisi).
  select round(sum(pn.nilai * kp.bobot) / nullif(sum(kp.bobot), 0), 2) into v_skor
    from public."Penilaian" pn join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
   where pn.id_juri = v_juri and pn.id_karya_lomba = p_id_karya;

  if p_final then
    if v_terisi < v_jumlah then raise exception 'Semua kriteria wajib diisi sebelum dikunci'; end if;
    update public."Penilaian" set diserahkan_pada = now() where id_juri = v_juri and id_karya_lomba = p_id_karya;
    perform public.hitung_hasil_karya(p_id_karya);
  end if;
  return v_skor;
end $$;
revoke execute on function public.simpan_penilaian(bigint, jsonb, text, boolean) from public, anon;
grant execute on function public.simpan_penilaian(bigint, jsonb, text, boolean) to authenticated;

-- Nilai akhir = rata-rata skor tertimbang semua juri bidang yang sudah mengunci nilai.
-- Hasil_Lomba baru dibuat/diperbarui jika SEMUA juri yang ditugaskan sudah final; peringkat dihitung ulang per bidang.
create or replace function public.hitung_hasil_karya(p_id_karya bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_kk bigint; v_bidang bigint; v_juri_total int; v_juri_final int; v_nilai numeric;
begin
  select k.id, k.id_bidang_lomba into v_kk, v_bidang
    from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan where kl.id = p_id_karya;
  select count(*) into v_juri_total from public."Penugasan_Juri" pj join public."Juri" j on j.id = pj.id_juri
   where pj.id_bidang_lomba = v_bidang and j.status = 'aktif';
  select count(distinct pn.id_juri) into v_juri_final from public."Penilaian" pn
   where pn.id_karya_lomba = p_id_karya and pn.diserahkan_pada is not null;
  if v_juri_final = 0 or v_juri_final < v_juri_total then return; end if;

  select round(avg(skor), 2) into v_nilai from (
    select sum(pn.nilai * kp.bobot) / nullif(sum(kp.bobot), 0) as skor
      from public."Penilaian" pn join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
     where pn.id_karya_lomba = p_id_karya and pn.diserahkan_pada is not null
     group by pn.id_juri
  ) t;

  insert into public."Hasil_Lomba" (id_keikutsertaan, nilai_akhir, status_pengumuman, diperbarui_pada)
  values (v_kk, v_nilai, 'draf', now())
  on conflict (id_keikutsertaan) do update set nilai_akhir = excluded.nilai_akhir, diperbarui_pada = now();

  update public."Hasil_Lomba" h set peringkat = r.rk, diperbarui_pada = now()
    from (
      select h2.id, rank() over (order by h2.nilai_akhir desc) as rk
        from public."Hasil_Lomba" h2 join public."Keikutsertaan" k2 on k2.id = h2.id_keikutsertaan
       where k2.id_bidang_lomba = v_bidang and h2.nilai_akhir is not null
    ) r
   where h.id = r.id;

  -- Catatan juri digabung untuk ditampilkan ke siswa setelah diumumkan.
  update public."Hasil_Lomba" set catatan_juri = (
    select left(string_agg(distinct pn.umpan_balik, ' | '), 1000) from public."Penilaian" pn
     where pn.id_karya_lomba = p_id_karya and pn.umpan_balik is not null
  ) where id_keikutsertaan = v_kk;
end $$;
revoke execute on function public.hitung_hasil_karya(bigint) from public, anon, authenticated;

-- Riwayat nilai final juri ini, dengan rincian per kriteria.
create or replace function public.riwayat_juri()
returns table (
  id_karya bigint, lomba text, bidang text, kategori text, judul text, nama_siswa text, sekolah text,
  skor numeric, catatan text, diserahkan_pada timestamptz, rincian jsonb
)
language sql stable security definer set search_path = '' as $$
  select kl.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text, kl.judul::text,
         pp.nama_lengkap::text, sk.nama_sekolah::text,
         round(sum(pn.nilai * kp.bobot) / nullif(sum(kp.bobot), 0), 2),
         max(pn.umpan_balik)::text, max(pn.diserahkan_pada),
         jsonb_agg(jsonb_build_object('nama', kp.nama_kriteria, 'bobot', kp.bobot, 'nilai', pn.nilai) order by kp.urutan, kp.id)
    from public."Penilaian" pn
    join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
    join public."Karya_Lomba" kl on kl.id = pn.id_karya_lomba
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pp on pp.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
   where pn.id_juri = public.juri_saya_id() and pn.diserahkan_pada is not null
   group by kl.id, l.nama_lomba, b.nama_bidang, l.kategori, kl.judul, pp.nama_lengkap, sk.nama_sekolah
   order by max(pn.diserahkan_pada) desc
$$;
revoke execute on function public.riwayat_juri() from public, anon;
grant execute on function public.riwayat_juri() to authenticated;

-- ---------- 6. Admin: umumkan hasil lomba ----------
create or replace function public.umumkan_hasil(p_id_lomba bigint)
returns int language plpgsql security definer set search_path = '' as $$
declare v_jumlah int;
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  update public."Hasil_Lomba" h set status_pengumuman = 'diumumkan', diumumkan_pada = now(), diperbarui_pada = now()
    from public."Keikutsertaan" k join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
   where k.id = h.id_keikutsertaan and b.id_lomba = p_id_lomba and h.status_pengumuman is distinct from 'diumumkan';
  get diagnostics v_jumlah = row_count;
  if v_jumlah = 0 then raise exception 'Belum ada hasil penilaian final untuk diumumkan'; end if;
  update public."Lomba" set status = 'selesai', diperbarui_pada = now() where id = p_id_lomba;
  return v_jumlah;
end $$;
revoke execute on function public.umumkan_hasil(bigint) from public, anon;
grant execute on function public.umumkan_hasil(bigint) to authenticated;

-- Progres penilaian per lomba untuk admin.
create or replace function public.progres_penilaian_lomba()
returns table (id_lomba bigint, karya_valid bigint, karya_selesai bigint, hasil_draf bigint, hasil_diumumkan bigint)
language sql stable security definer set search_path = '' as $$
  select b.id_lomba,
         count(distinct kl.id) filter (where kl.status_validasi_berkass = 'valid'),
         count(distinct h.id) filter (where h.nilai_akhir is not null),
         count(distinct h.id) filter (where h.status_pengumuman = 'draf'),
         count(distinct h.id) filter (where h.status_pengumuman = 'diumumkan')
    from public."Bidang_Lomba" b
    left join public."Keikutsertaan" k on k.id_bidang_lomba = b.id
    left join public."Karya_Lomba" kl on kl.id_keikutsertaan = k.id
    left join public."Hasil_Lomba" h on h.id_keikutsertaan = k.id
   where public.adalah_admin()
   group by b.id_lomba
$$;
revoke execute on function public.progres_penilaian_lomba() from public, anon;
grant execute on function public.progres_penilaian_lomba() to authenticated;
