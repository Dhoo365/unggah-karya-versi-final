-- =====================================================================
-- SIKARYA Admin-2: rubrik kriteria, validasi sertifikat prestasi, kurasi talenta
-- =====================================================================

-- ---------- 1. Rubrik / kriteria penilaian per bidang lomba ----------
alter table public."Kriteria_Penilaian"
  add column nama_singkat varchar(50),
  add column nilai_minimum numeric check (nilai_minimum is null or nilai_minimum between 0 and 100),
  add column urutan int not null default 0;
alter table public."Bidang_Lomba" add column rubrik_terkunci boolean not null default false;

-- Simpan seluruh rubrik satu bidang sekaligus (total bobot wajib 100), lalu kunci.
-- p_kriteria: [{ "id": 12 | null, "nama": "...", "singkat": "...", "deskripsi": "...", "bobot": 35, "minimum": 70 }, ...]
create or replace function public.simpan_rubrik(p_id_bidang bigint, p_kriteria jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  k jsonb;
  v_id bigint;
  v_urut int := 0;
  v_total numeric;
  v_ids bigint[];
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  if not exists (select 1 from public."Bidang_Lomba" where id = p_id_bidang) then raise exception 'Bidang tidak ditemukan'; end if;
  if jsonb_typeof(p_kriteria) <> 'array' or jsonb_array_length(p_kriteria) = 0 then raise exception 'Rubrik kosong'; end if;
  if jsonb_array_length(p_kriteria) > 20 then raise exception 'Kriteria terlalu banyak'; end if;

  select coalesce(sum((e->>'bobot')::numeric), 0) into v_total from jsonb_array_elements(p_kriteria) e;
  if v_total <> 100 then raise exception 'Total bobot harus 100'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_kriteria) e
    where length(trim(coalesce(e->>'nama', ''))) < 3
       or (e->>'bobot')::numeric not between 1 and 100
       or coalesce((e->>'minimum')::numeric, 0) not between 0 and 100
  ) then raise exception 'Data kriteria tidak valid'; end if;

  select coalesce(array_agg((e->>'id')::bigint), '{}') into v_ids
    from jsonb_array_elements(p_kriteria) e where nullif(e->>'id', '') is not null;

  -- Kriteria yang dihapus dari rubrik: tolak jika sudah dipakai juri menilai.
  if exists (
    select 1 from public."Penilaian" pn join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
    where kp.id_bidang_lomba = p_id_bidang and kp.id <> all (v_ids)
  ) then raise exception 'Kriteria yang sudah dinilai juri tidak bisa dihapus'; end if;
  delete from public."Kriteria_Penilaian" where id_bidang_lomba = p_id_bidang and id <> all (v_ids);

  for k in select * from jsonb_array_elements(p_kriteria) loop
    v_urut := v_urut + 1;
    v_id := nullif(k->>'id', '')::bigint;
    if v_id is not null then
      update public."Kriteria_Penilaian"
         set nama_kriteria = left(trim(k->>'nama'), 150),
             nama_singkat = nullif(left(trim(coalesce(k->>'singkat', '')), 50), ''),
             deskripsi = nullif(left(trim(coalesce(k->>'deskripsi', '')), 1000), ''),
             bobot = (k->>'bobot')::numeric,
             nilai_minimum = (k->>'minimum')::numeric,
             nilai_maksimum = 100,
             urutan = v_urut,
             diperbarui_pada = now()
       where id = v_id and id_bidang_lomba = p_id_bidang;
      if not found then raise exception 'Kriteria tidak valid'; end if;
    else
      insert into public."Kriteria_Penilaian"
        (id_bidang_lomba, nama_kriteria, nama_singkat, deskripsi, bobot, nilai_minimum, nilai_maksimum, urutan)
      values (p_id_bidang, left(trim(k->>'nama'), 150), nullif(left(trim(coalesce(k->>'singkat', '')), 50), ''),
              nullif(left(trim(coalesce(k->>'deskripsi', '')), 1000), ''), (k->>'bobot')::numeric,
              (k->>'minimum')::numeric, 100, v_urut);
    end if;
  end loop;

  update public."Bidang_Lomba" set rubrik_terkunci = true, diperbarui_pada = now() where id = p_id_bidang;
end $$;
revoke execute on function public.simpan_rubrik(bigint, jsonb) from public, anon;
grant execute on function public.simpan_rubrik(bigint, jsonb) to authenticated;

create or replace function public.buka_kunci_rubrik(p_id_bidang bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  update public."Bidang_Lomba" set rubrik_terkunci = false, diperbarui_pada = now() where id = p_id_bidang;
end $$;
revoke execute on function public.buka_kunci_rubrik(bigint) from public, anon;
grant execute on function public.buka_kunci_rubrik(bigint) to authenticated;

-- Salin rubrik ke bidang lain (menimpa rubrik tujuan; ditolak jika tujuan sudah dinilai).
create or replace function public.salin_rubrik(p_dari bigint, p_ke bigint)
returns int language plpgsql security definer set search_path = '' as $$
declare v_jumlah int;
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  if p_dari = p_ke then raise exception 'Bidang tujuan sama'; end if;
  if not exists (select 1 from public."Kriteria_Penilaian" where id_bidang_lomba = p_dari) then raise exception 'Rubrik sumber kosong'; end if;
  if exists (
    select 1 from public."Penilaian" pn join public."Kriteria_Penilaian" kp on kp.id = pn.id_kriteria_penilaian
    where kp.id_bidang_lomba = p_ke
  ) then raise exception 'Rubrik tujuan sudah dipakai juri menilai'; end if;

  delete from public."Kriteria_Penilaian" where id_bidang_lomba = p_ke;
  insert into public."Kriteria_Penilaian"
    (id_bidang_lomba, nama_kriteria, nama_singkat, deskripsi, bobot, nilai_minimum, nilai_maksimum, urutan)
  select p_ke, nama_kriteria, nama_singkat, deskripsi, bobot, nilai_minimum, nilai_maksimum, urutan
    from public."Kriteria_Penilaian" where id_bidang_lomba = p_dari;
  get diagnostics v_jumlah = row_count;
  update public."Bidang_Lomba" set rubrik_terkunci = true, diperbarui_pada = now() where id = p_ke;
  return v_jumlah;
end $$;
revoke execute on function public.salin_rubrik(bigint, bigint) from public, anon;
grant execute on function public.salin_rubrik(bigint, bigint) to authenticated;

-- ---------- 2. Validasi sertifikat prestasi siswa ----------
alter table public."Pemeriksaan_Sertifikat" alter column diperiksa_pada set default now();

create or replace function public.periksa_sertifikat_prestasi(p_id bigint, p_keputusan text, p_catatan text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  if p_keputusan not in ('valid','perbaikan','ditolak') then raise exception 'Keputusan tidak valid'; end if;
  if p_keputusan <> 'valid' and length(trim(coalesce(p_catatan, ''))) < 5 then raise exception 'Catatan wajib diisi'; end if;

  update public."Sertifikat_Prestasi" set status_validasi = p_keputusan, diperbarui_pada = now()
   where id = p_id and status_validasi = 'menunggu';
  if not found then raise exception 'Sertifikat tidak sedang menunggu validasi'; end if;

  insert into public."Pemeriksaan_Sertifikat" (id_sertifikat_prestasi, id_pemeriksa, status, catatan, diperiksa_pada)
  values (p_id, public.profil_saya_id(), p_keputusan, nullif(left(trim(coalesce(p_catatan, '')), 500), ''), now());

  if p_keputusan = 'valid' then
    insert into public."Arsip_Prestasi" (id_sertifikat_prestasi, diarsipkan_pada) values (p_id, now());
  end if;
end $$;
revoke execute on function public.periksa_sertifikat_prestasi(bigint, text, text) from public, anon;
grant execute on function public.periksa_sertifikat_prestasi(bigint, text, text) to authenticated;

-- Validasi massal: hanya sertifikat yang masih menunggu; mengembalikan jumlah yang divalidasi.
create or replace function public.validasi_sertifikat_massal(p_ids bigint[])
returns int language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_jumlah int := 0;
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  foreach v_id in array coalesce(p_ids, '{}') loop
    if exists (select 1 from public."Sertifikat_Prestasi" where id = v_id and status_validasi = 'menunggu') then
      perform public.periksa_sertifikat_prestasi(v_id, 'valid', null);
      v_jumlah := v_jumlah + 1;
    end if;
  end loop;
  return v_jumlah;
end $$;
revoke execute on function public.validasi_sertifikat_massal(bigint[]) from public, anon;
grant execute on function public.validasi_sertifikat_massal(bigint[]) to authenticated;

-- ---------- 3. Kurasi talenta daerah ----------
alter table public."Kurasi_Siswa"
  add column difinalisasi_pada timestamptz,
  alter column dibuat_pada set default now();
alter table public."Kurasi_Siswa" add constraint kurasi_siswa_unik unique (id_siswa);
alter table public."Kurasi_Siswa" add constraint kurasi_status_valid
  check (status_keputusan is null or status_keputusan in ('kandidat','direkomendasikan','tidak_direkomendasikan'));

-- Daftar kandidat talenta: siswa dengan nilai lomba dan/atau sertifikat prestasi valid.
create or replace function public.daftar_talenta()
returns table (
  id_siswa bigint, nama text, nisn text, sekolah text, jenjang text,
  skor numeric, peringkat bigint, lomba text, bidang text, kategori text,
  jumlah_juara bigint, sertifikat_valid bigint,
  status_kurasi text, catatan text, difinalisasi boolean
)
language sql stable security definer set search_path = '' as $$
  with nilai as (
    select distinct on (k.id_siswa)
           k.id_siswa, h.nilai_akhir, h.peringkat, l.nama_lomba, b.nama_bidang, l.kategori
      from public."Hasil_Lomba" h
      join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
      left join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
      left join public."Lomba" l on l.id = b.id_lomba
     where h.nilai_akhir is not null
     order by k.id_siswa, h.nilai_akhir desc
  ),
  juara as (
    select k.id_siswa, count(*) as n
      from public."Hasil_Lomba" h join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
     where h.peringkat between 1 and 3
     group by k.id_siswa
  ),
  sert as (
    select id_siswa, count(*) as n from public."Sertifikat_Prestasi" where status_validasi = 'valid' group by id_siswa
  ),
  calon as (
    select id_siswa from nilai union select id_siswa from sert union select id_siswa from public."Kurasi_Siswa"
  )
  select s.id, p.nama_lengkap::text, s.nisn::text, sk.nama_sekolah::text, s.jenjang::text,
         n.nilai_akhir, n.peringkat, n.nama_lomba::text, n.nama_bidang::text, n.kategori::text,
         coalesce(j.n, 0), coalesce(se.n, 0),
         coalesce(ks.status_keputusan, 'kandidat')::text, ks.catatan::text, ks.difinalisasi_pada is not null
    from calon c
    join public."Siswa" s on s.id = c.id_siswa
    join public."Profil_Pengguna" p on p.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
    left join nilai n on n.id_siswa = s.id
    left join juara j on j.id_siswa = s.id
    left join sert se on se.id_siswa = s.id
    left join public."Kurasi_Siswa" ks on ks.id_siswa = s.id
   where public.adalah_admin()
   order by n.nilai_akhir desc nulls last, coalesce(se.n, 0) desc, p.nama_lengkap
$$;
revoke execute on function public.daftar_talenta() from public, anon;
grant execute on function public.daftar_talenta() to authenticated;

create or replace function public.putuskan_kurasi(p_id_siswa bigint, p_status text, p_catatan text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  if p_status not in ('kandidat','direkomendasikan','tidak_direkomendasikan') then raise exception 'Status tidak valid'; end if;
  if exists (select 1 from public."Kurasi_Siswa" where id_siswa = p_id_siswa and difinalisasi_pada is not null) then
    raise exception 'Kurasi siswa ini sudah difinalisasi';
  end if;
  insert into public."Kurasi_Siswa" (id_siswa, status_keputusan, catatan, diputuskan_oleh, direkomendasikan_sistem, diperbarui_pada)
  values (p_id_siswa, p_status, nullif(left(trim(coalesce(p_catatan, '')), 500), ''), public.profil_saya_id(), false, now())
  on conflict (id_siswa) do update
    set status_keputusan = excluded.status_keputusan, catatan = excluded.catatan,
        diputuskan_oleh = excluded.diputuskan_oleh, diperbarui_pada = now();
end $$;
revoke execute on function public.putuskan_kurasi(bigint, text, text) from public, anon;
grant execute on function public.putuskan_kurasi(bigint, text, text) to authenticated;

-- Kunci semua siswa yang direkomendasikan; mengembalikan jumlah yang difinalisasi.
create or replace function public.finalisasi_kurasi()
returns int language plpgsql security definer set search_path = '' as $$
declare v_jumlah int;
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;
  update public."Kurasi_Siswa" set difinalisasi_pada = now(), diperbarui_pada = now()
   where status_keputusan = 'direkomendasikan' and difinalisasi_pada is null;
  get diagnostics v_jumlah = row_count;
  if v_jumlah = 0 then raise exception 'Belum ada siswa yang direkomendasikan'; end if;
  return v_jumlah;
end $$;
revoke execute on function public.finalisasi_kurasi() from public, anon;
grant execute on function public.finalisasi_kurasi() to authenticated;
