/**
 * Dokumen resmi (PDF) yang diunggah admin dan dibuka oleh semua role.
 * Disimpan di bucket publik `dokumen-lomba` dengan path tetap `resmi/<kode>.pdf`,
 * sehingga mengganti dokumen cukup dengan mengunggah ulang (menimpa berkas lama).
 */
import { supabase, PesanError } from './supabase';

const BUCKET = 'dokumen-lomba';

export const DOKUMEN_RESMI = [
  { kode: 'juknis-lomba', judul: 'Juknis Lomba Tingkat Kota Manado', untuk: 'Guru & Siswa' },
  { kode: 'buku-saku-guru', judul: 'Buku Saku Guru Pembimbing', untuk: 'Guru' },
  { kode: 'format-pakta-orisinalitas', judul: 'Format Pakta Orisinalitas Karya', untuk: 'Guru & Siswa' },
  { kode: 'panduan-siswa', judul: 'Panduan Unggah Karya Siswa', untuk: 'Siswa' },
  { kode: 'panduan-rubrik', judul: 'Pedoman Penilaian & Rubrik Juri', untuk: 'Juri & Guru' },
  { kode: 'sk-dewan-juri', judul: 'SK Penetapan Dewan Juri', untuk: 'Juri & Admin' },
  { kode: 'pakta-integritas-juri', judul: 'Pakta Integritas Dewan Juri', untuk: 'Juri & Admin' },
  { kode: 'sk-regulasi-penilaian', judul: 'SK Regulasi Standar Penilaian', untuk: 'Admin & Juri' },
  { kode: 'panduan-pimpinan', judul: 'Panduan Portal Pimpinan', untuk: 'Pimpinan' },
] as const;

export type KodeDokumenResmi = (typeof DOKUMEN_RESMI)[number]['kode'];

const pathDokumen = (kode: KodeDokumenResmi) => `resmi/${kode}.pdf`;

export const judulDokumen = (kode: KodeDokumenResmi) =>
  DOKUMEN_RESMI.find((d) => d.kode === kode)?.judul ?? 'Dokumen';

/** URL publik dokumen; diperiksa dulu keberadaannya agar tidak membuka halaman error. */
export async function urlDokumenResmi(kode: KodeDokumenResmi): Promise<string> {
  const url = supabase.storage.from(BUCKET).getPublicUrl(pathDokumen(kode)).data.publicUrl;
  let ada = false;
  try {
    const r = await fetch(url, { method: 'HEAD', cache: 'no-store' });
    ada = r.ok;
  } catch {
    throw new PesanError('Gagal memeriksa dokumen. Periksa koneksi internet.');
  }
  if (!ada) throw new PesanError(`${judulDokumen(kode)} belum diunggah oleh Admin Dikda Sulut.`);
  // Penanda waktu mencegah browser menampilkan versi lama setelah admin mengganti berkas.
  return `${url}?v=${Date.now()}`;
}

/** Status ketersediaan semua dokumen (untuk halaman admin). */
export async function statusDokumenResmi(): Promise<Record<string, { ada: boolean; diperbarui: string | null }>> {
  const { data, error } = await supabase.storage.from(BUCKET).list('resmi', { limit: 100 });
  if (error) throw new PesanError('Gagal memuat daftar dokumen resmi.');
  const hasil: Record<string, { ada: boolean; diperbarui: string | null }> = {};
  for (const d of DOKUMEN_RESMI) {
    const f = (data ?? []).find((x) => x.name === `${d.kode}.pdf`);
    hasil[d.kode] = { ada: !!f, diperbarui: f?.updated_at ?? f?.created_at ?? null };
  }
  return hasil;
}

/** Unggah / ganti dokumen resmi (khusus admin; dijaga RLS storage). */
export async function unggahDokumenResmi(kode: KodeDokumenResmi, file: File) {
  if (file.type !== 'application/pdf') throw new PesanError('Dokumen harus berformat PDF.');
  if (file.size > 10 * 1024 * 1024) throw new PesanError('Ukuran dokumen maksimal 10 MB.');
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(pathDokumen(kode), file, { contentType: 'application/pdf', upsert: true, cacheControl: '60' });
  if (error) throw new PesanError('Gagal mengunggah dokumen. Pastikan Anda masuk sebagai admin.');
  return { ok: true };
}
