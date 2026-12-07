/**
 * Jenis karya & peserta per bidang lomba (kolom Bidang_Lomba.jenis_karya / jenis_peserta).
 * Dipakai formulir siswa & guru agar isian menyesuaikan lomba, dan oleh admin untuk mengaturnya.
 */
export type JenisKarya = 'dokumen' | 'gambar' | 'video';
export type JenisPeserta = 'perorangan' | 'tim';

export const LABEL_JENIS_KARYA: Record<JenisKarya, string> = {
  dokumen: 'Dokumen (PDF)',
  gambar: 'Gambar (JPG/PNG)',
  video: 'Video (YouTube/Drive)',
};

export const LABEL_JENIS_PESERTA: Record<JenisPeserta, string> = {
  perorangan: 'Perorangan',
  tim: 'Tim / Kelompok',
};

/** Normalisasi nilai dari database (bisa null pada data lama). */
export function keJenisKarya(v: unknown): JenisKarya[] {
  const daftar = Array.isArray(v) ? v.filter((x): x is JenisKarya => x === 'dokumen' || x === 'gambar' || x === 'video') : [];
  return daftar.length ? daftar : ['dokumen'];
}

export const keJenisPeserta = (v: unknown): JenisPeserta => (v === 'tim' ? 'tim' : 'perorangan');

/** Butuh berkas karya utama (PDF / gambar)? */
export const butuhBerkas = (j: JenisKarya[]) => j.includes('dokumen') || j.includes('gambar');

/** Nilai atribut `accept` untuk input berkas karya utama. */
export function acceptBerkas(j: JenisKarya[]): string {
  const a: string[] = [];
  if (j.includes('dokumen')) a.push('application/pdf', '.pdf');
  if (j.includes('gambar')) a.push('image/jpeg', 'image/png', '.jpg', '.jpeg', '.png');
  return a.join(',');
}

/** Teks singkat bentuk karya, mis. "Gambar (JPG/PNG) + Video (YouTube/Drive)". */
export const ringkasJenis = (j: JenisKarya[]) => j.map((x) => LABEL_JENIS_KARYA[x]).join(' + ');

/** Periksa berkas karya utama terhadap jenis yang diizinkan. Mengembalikan pesan galat atau ''. */
export function cekBerkasKarya(file: File, j: JenisKarya[], maksMB: number): string {
  const pdf = file.type === 'application/pdf';
  const gambar = file.type === 'image/jpeg' || file.type === 'image/png';
  if (pdf && !j.includes('dokumen')) return 'Lomba ini tidak menerima berkas PDF.';
  if (gambar && !j.includes('gambar')) return 'Lomba ini tidak menerima berkas gambar.';
  if (!pdf && !gambar) return `Format berkas harus ${ringkasJenis(j.filter((x) => x !== 'video'))}.`;
  if (file.size > maksMB * 1024 * 1024) return `Ukuran berkas maksimal ${maksMB} MB.`;
  return '';
}

/** Tautan video yang diterima: YouTube atau Google Drive (https). */
export const POLA_VIDEO = /^https:\/\/(www\.|m\.)?(youtu\.be|youtube\.com|drive\.google\.com)\/\S+$/i;
