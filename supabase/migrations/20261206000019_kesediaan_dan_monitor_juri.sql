-- =====================================================================
-- Fase 2 (catatan dosen): alur juri
--   1. Permintaan menjadi juri lewat sistem + pernyataan kesediaan (bukan lewat WA).
--      Penugasan_Juri.status: 'menunggu' → 'diterima' / 'ditolak'.
--      Hanya penugasan 'diterima' yang memberi akses antrean & ikut dihitung dalam nilai akhir.
--   2. Antrean juri membawa jadwal penjurian (mulai/selesai).
--   3. Admin memantau penilaian per bidang & per juri, melihat hasil/peringkat per bidang,
--      dan baru bisa mengumumkan setelah SEMUA karya valid selesai dinilai.
-- =====================================================================

-- ---------- 1. Status kesediaan ----------
alter table public."Penugasan_Juri"
  add column if not exists status varchar not null default 'menunggu',
  add column if not exists ditanggapi_pada timestamptz,
  add column if not exists alasan_tolak varchar;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'penugasan_status_cek') then
    alter table public."Penugasan_Juri" add constraint penugasan_status_cek
      check (status in ('menunggu', 'diterima', 'ditolak'));
  end if;
end $$;

-- Penugasan lama dianggap sudah bersedia (sudah berjalan sebelum fitur ini ada).
update public."Penugasan_Juri" set status = 'diterima', ditanggapi_pada = coalesce(ditugaskan_pada, now())
 where status = 'menunggu' and ditanggapi_pada is null;

-- Hanya bidang yang sudah disetujui juri.
create or replace function public.bidang_juri_saya() returns setof bigint
language sql stable security definer set search_path = '' as $$
  select pj.id_bidang_lomba from public."Penugasan_Juri" pj
   where pj.id_juri = public.juri_saya_id() and pj.status = 'diterima'
$$;

-- Juri menanggapi permintaan.
create or replace function public.tanggapi_penugasan(p_id bigint, p_bersedia boolean, p_alasan text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v record;
  v_status text := case when p_bersedia then 'diterima' else 'ditolak' end;
begin
  select pj.id, pj.status, pj.id_juri, b.nama_bidang, l.nama_lomba, pp.nama_lengkap into v
    from public."Penugasan_Juri" pj
    join public."Bidang_Lomba" b on b.id = pj.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
    join public."Juri" j on j.id = pj.id_juri
    join public."Profil_Pengguna" pp on pp.id = j.id_profil
   where pj.id = p_id and pj.id_juri = public.juri_saya_id();
  if not found then raise exception 'Permintaan tidak ditemukan'; end if;
  if v.status <> 'menunggu' then raise exception 'Permintaan ini sudah ditanggapi'; end if;
  if not p_bersedia and length(trim(coalesce(p_alasan, ''))) < 5 then
    raise exception 'Tuliskan alasan penolakan (minimal 5 karakter)';
  end if;

  update public."Penugasan_Juri"
     set status = v_status, ditanggapi_pada = now(),
         alasan_tolak = case when p_bersedia then null else left(trim(p_alasan), 300) end
   where id = p_id;

  perform public.kirim_notifikasi_massal(public.profil_admin_aktif(),
    case when p_bersedia then 'Juri bersedia menilai' else 'Juri menolak permintaan' end,
    coalesce(v.nama_lengkap, 'Juri') || (case when p_bersedia then ' bersedia menilai ' else ' tidak bersedia menilai ' end)
      || coalesce(v.nama_bidang, '') || ' — ' || coalesce(v.nama_lomba, '')
      || (case when p_bersedia then '.' else '. Alasan: ' || left(trim(p_alasan), 200) end),
    case when p_bersedia then 'sukses' else 'peringatan' end, '/juri');
  return v_status;
end $$;
revoke execute on function public.tanggapi_penugasan(bigint, boolean, text) from public, anon;
grant execute on function public.tanggapi_penugasan(bigint, boolean, text) to authenticated;

-- Notifikasi permintaan ke juri.
create or replace function public.notif_penugasan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select j.id_profil, b.nama_bidang, l.nama_lomba, l.mulai_penjurian, l.selesai_penjurian into v
    from public."Juri" j, public."Bidang_Lomba" b join public."Lomba" l on l.id = b.id_lomba
   where j.id = new.id_juri and b.id = new.id_bidang_lomba;
  if new.status = 'menunggu' then
    perform public.kirim_notifikasi(v.id_profil, 'Permintaan menjadi juri',
      'Anda diminta menilai ' || coalesce(v.nama_bidang, '') || ' — ' || coalesce(v.nama_lomba, '')
        || coalesce(' (penjurian ' || to_char(v.mulai_penjurian, 'DD-MM-YYYY')
                    || coalesce(' s.d. ' || to_char(v.selesai_penjurian, 'DD-MM-YYYY'), '') || ')', '')
        || '. Nyatakan kesediaan Anda di beranda juri.',
      'peringatan', '/berandajuri');
  end if;
  return new;
end $$;

-- Nilai akhir hanya menunggu juri yang sudah bersedia.
create or replace function public.hitung_hasil_karya(p_id_karya bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_kk bigint; v_bidang bigint; v_juri_total int; v_juri_final int; v_nilai numeric;
begin
  select k.id, k.id_bidang_lomba into v_kk, v_bidang
    from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan where kl.id = p_id_karya;
  select count(*) into v_juri_total from public."Penugasan_Juri" pj join public."Juri" j on j.id = pj.id_juri
   where pj.id_bidang_lomba = v_bidang and j.status = 'aktif' and pj.status = 'diterima';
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

  update public."Hasil_Lomba" set catatan_juri = (
    select left(string_agg(distinct pn.umpan_balik, ' | '), 1000) from public."Penilaian" pn
     where pn.id_karya_lomba = p_id_karya and pn.umpan_balik is not null
  ) where id_keikutsertaan = v_kk;
end $$;
revoke execute on function public.hitung_hasil_karya(bigint) from public, anon, authenticated;


-- ---------- 2. Antrean juri + jadwal penjurian ----------
drop function if exists public.antrean_juri();
create function public.antrean_juri()
returns table (
  id_karya bigint, id_bidang bigint, id_lomba bigint, lomba text, bidang text, kategori text,
  judul text, deskripsi text,
  lokasi_berkas text, lokasi_poster text, berkas_pendukung jsonb, tautan_video text,
  diunggah_pada timestamptz, batas_penilaian timestamptz, rubrik_terkunci boolean,
  nilai jsonb, catatan text, final boolean, diserahkan_pada timestamptz,
  mulai_penjurian date, selesai_penjurian date, nomor_urut int
)
language sql stable security definer set search_path = '' as $$
  select kl.id, b.id, l.id, l.nama_lomba::text, b.nama_bidang::text, l.kategori::text,
         kl.judul::text, kl.deskripsi::text,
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
           where pn.id_karya_lomba = kl.id and pn.id_juri = public.juri_saya_id()),
         l.mulai_penjurian, l.selesai_penjurian,
         -- Nomor urut tetap per bidang (urutan unggah), tidak berubah setelah karya dinilai.
         (row_number() over (partition by b.id order by kl.diunggah_pada, kl.id))::int
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    join public."Lomba" l on l.id = b.id_lomba
   where b.id in (select public.bidang_juri_saya())
     and kl.status_validasi_berkass = 'valid'
   order by b.id, kl.diunggah_pada, kl.id
$$;
revoke execute on function public.antrean_juri() from public, anon;
grant execute on function public.antrean_juri() to authenticated;


-- ---------- 3. Pemantauan admin ----------
-- Satu baris per bidang lomba, dengan daftar juri & progresnya (jsonb).
create or replace function public.monitor_penilaian(p_id_lomba bigint)
returns table (
  id_bidang bigint, bidang text, rubrik_terkunci boolean,
  karya_valid int, karya_menunggu_validasi int, karya_dinilai int, hasil_diumumkan int,
  juri jsonb
)
language sql stable security definer set search_path = '' as $$
  select b.id, b.nama_bidang::text, b.rubrik_terkunci,
    (select count(*) from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
      where k.id_bidang_lomba = b.id and kl.status_validasi_berkass = 'valid')::int,
    (select count(*) from public."Karya_Lomba" kl join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
      where k.id_bidang_lomba = b.id and coalesce(kl.status_validasi_berkass, 'menunggu') not in ('valid', 'ditolak'))::int,
    (select count(*) from public."Hasil_Lomba" h join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
      join public."Karya_Lomba" kl on kl.id_keikutsertaan = k.id
      where k.id_bidang_lomba = b.id and h.nilai_akhir is not null and kl.status_validasi_berkass = 'valid')::int,
    (select count(*) from public."Hasil_Lomba" h join public."Keikutsertaan" k on k.id = h.id_keikutsertaan
      where k.id_bidang_lomba = b.id and h.status_pengumuman = 'diumumkan')::int,
    coalesce((
      select jsonb_agg(jsonb_build_object(
               'id_penugasan', pj.id, 'id_juri', j.id, 'nama', pp.nama_lengkap, 'keahlian', j.bidang_keahlian,
               'status', pj.status, 'alasan', pj.alasan_tolak, 'aktif', j.status = 'aktif',
               'final', (select count(distinct pn.id_karya_lomba) from public."Penilaian" pn
                          join public."Karya_Lomba" kl on kl.id = pn.id_karya_lomba
                          join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
                         where pn.id_juri = j.id and k.id_bidang_lomba = b.id and pn.diserahkan_pada is not null
                           and kl.status_validasi_berkass = 'valid'),
               'draf', (select count(distinct pn.id_karya_lomba) from public."Penilaian" pn
                          join public."Karya_Lomba" kl on kl.id = pn.id_karya_lomba
                          join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
                         where pn.id_juri = j.id and k.id_bidang_lomba = b.id and pn.diserahkan_pada is null
                           and kl.status_validasi_berkass = 'valid')
             ) order by pp.nama_lengkap)
        from public."Penugasan_Juri" pj
        join public."Juri" j on j.id = pj.id_juri
        join public."Profil_Pengguna" pp on pp.id = j.id_profil
       where pj.id_bidang_lomba = b.id
    ), '[]'::jsonb)
  from public."Bidang_Lomba" b
  where b.id_lomba = p_id_lomba and public.adalah_admin()
  order by b.id
$$;
revoke execute on function public.monitor_penilaian(bigint) from public, anon;
grant execute on function public.monitor_penilaian(bigint) to authenticated;

-- Hasil & peringkat per bidang (admin melihat identitas peserta; juri tidak).
create or replace function public.hasil_bidang(p_id_bidang bigint)
returns table (
  id_karya bigint, judul text, nama_siswa text, nama_tim text, sekolah text,
  nilai_akhir numeric, peringkat bigint, status_pengumuman text, juri_final int
)
language sql stable security definer set search_path = '' as $$
  select kl.id, kl.judul::text, pp.nama_lengkap::text, kl.nama_tim::text, sk.nama_sekolah::text,
         h.nilai_akhir, h.peringkat, coalesce(h.status_pengumuman, 'belum')::text,
         (select count(distinct pn.id_juri) from public."Penilaian" pn
           where pn.id_karya_lomba = kl.id and pn.diserahkan_pada is not null)::int
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Siswa" s on s.id = k.id_siswa
    join public."Profil_Pengguna" pp on pp.id = s.id_profil
    left join public."Sekolah" sk on sk.id = s.id_sekolah
    left join public."Hasil_Lomba" h on h.id_keikutsertaan = k.id
   where k.id_bidang_lomba = p_id_bidang and kl.status_validasi_berkass = 'valid' and public.adalah_admin()
   order by h.peringkat nulls last, kl.judul
$$;
revoke execute on function public.hasil_bidang(bigint) from public, anon;
grant execute on function public.hasil_bidang(bigint) to authenticated;


-- ---------- 4. Umumkan hanya bila semua karya valid sudah punya nilai akhir ----------
create or replace function public.umumkan_hasil(p_id_lomba bigint)
returns int language plpgsql security definer set search_path = '' as $$
declare v_jumlah int; v_belum int; v_menunggu int;
begin
  if not public.adalah_admin() then raise exception 'Bukan admin'; end if;

  select count(*) into v_menunggu
    from public."Penugasan_Juri" pj join public."Bidang_Lomba" b on b.id = pj.id_bidang_lomba
   where b.id_lomba = p_id_lomba and pj.status = 'menunggu';
  if v_menunggu > 0 then
    raise exception 'Masih ada % permintaan juri yang belum dijawab', v_menunggu;
  end if;

  select count(*) into v_belum
    from public."Karya_Lomba" kl
    join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
    join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
    left join public."Hasil_Lomba" h on h.id_keikutsertaan = k.id
   where b.id_lomba = p_id_lomba and kl.status_validasi_berkass = 'valid' and h.nilai_akhir is null;
  if v_belum > 0 then
    raise exception 'Masih ada % karya yang belum selesai dinilai semua juri', v_belum;
  end if;

  update public."Hasil_Lomba" h set status_pengumuman = 'diumumkan', diumumkan_pada = now(), diperbarui_pada = now()
    from public."Keikutsertaan" k join public."Bidang_Lomba" b on b.id = k.id_bidang_lomba
   where k.id = h.id_keikutsertaan and b.id_lomba = p_id_lomba and h.status_pengumuman is distinct from 'diumumkan';
  get diagnostics v_jumlah = row_count;
  if v_jumlah = 0 then raise exception 'Belum ada hasil penilaian final untuk diumumkan'; end if;
  update public."Lomba" set status = 'selesai', diperbarui_pada = now() where id = p_id_lomba;
  return v_jumlah;
end $$;


-- ---------- 5. Progres penilaian di portal guru: hanya juri yang sudah bersedia ----------
create or replace function public.progres_penilaian_sekolah()
returns table (id_karya bigint, juri_selesai bigint, juri_total bigint, skor_rata numeric)
language sql stable security definer set search_path = '' as $$
  select kl.id,
         (select count(distinct p.id_juri) from public."Penilaian" p
           where p.id_karya_lomba = kl.id and p.diserahkan_pada is not null),
         (select count(*) from public."Penugasan_Juri" pj
           where pj.id_bidang_lomba = k.id_bidang_lomba and pj.status = 'diterima'),
         (select round(avg(p.nilai), 1) from public."Penilaian" p where p.id_karya_lomba = kl.id)
  from public."Karya_Lomba" kl
  join public."Keikutsertaan" k on k.id = kl.id_keikutsertaan
  join public."Siswa" s on s.id = k.id_siswa
  where s.id_sekolah = public.sekolah_guru_aktif()
$$;
