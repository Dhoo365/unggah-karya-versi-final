-- SIKARYA hanya melayani satu Cabang Dinas: Kota Manado.
-- Nilai harus sama dengan CABDIN_DEFAULT di apps/mobile/src/services/sekolahService.ts.
alter table public."Sekolah" alter column cabdin set default 'Cabang Dinas Wilayah Kota Manado';
update public."Sekolah" set cabdin = 'Cabang Dinas Wilayah Kota Manado' where cabdin is null or cabdin = '';
