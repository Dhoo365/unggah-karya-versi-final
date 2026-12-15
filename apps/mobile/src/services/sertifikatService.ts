/**
 * Template sertifikat buatan admin (migrasi 20261207000022).
 * Admin mengunggah gambar sertifikat kosong per lomba (juara & partisipasi) dan mengatur letak tulisan.
 * Saat diunduh, data siswa ditempel di atas gambar tersebut (lihat lib/sertifikat.ts).
 */
import { supabase, PesanError, unggahBerkas } from '../lib/supabase';

const BUCKET = 'dokumen-lomba';

export type JenisSertifikat = 'juara' | 'partisipasi';
export type KodeIsian = 'nama' | 'sekolah' | 'predikat' | 'bidang' | 'lomba' | 'karya' | 'nomor' | 'tanggal';

export interface GayaIsian {
  aktif: boolean;
  /** Posisi tengah tulisan, % lebar gambar. */
  x: number;
  /** Posisi tengah tulisan, % tinggi gambar. */
  y: number;
  /** Tinggi huruf, % lebar gambar. */
  ukuran: number;
  warna: string;
  tebal: boolean;
}

export type TataLetak = Record<KodeIsian, GayaIsian>;

export interface TemplateSertifikat {
  id: number;
  idLomba: number;
  jenis: JenisSertifikat;
  path: string;
  url: string;
  lebar: number;
  tinggi: number;
  tataLetak: TataLetak;
}

export const ISIAN: { kode: KodeIsian; label: string; contoh: string }[] = [
  { kode: 'nama', label: 'Nama siswa', contoh: 'Grace Tumbelaka' },
  { kode: 'sekolah', label: 'Sekolah', contoh: 'SMA Negeri 7 Manado' },
  { kode: 'predikat', label: 'Predikat', contoh: 'Juara 1' },
  { kode: 'bidang', label: 'Bidang lomba', contoh: 'Bidang Cipta Puisi' },
  { kode: 'lomba', label: 'Nama lomba', contoh: 'Lomba Cipta Puisi Pelajar 2026' },
  { kode: 'karya', label: 'Judul karya', contoh: '"Senja di Teluk Manado"' },
  { kode: 'nomor', label: 'Nomor sertifikat', contoh: 'No. 0012/JR/SIKARYA-MDO/2026' },
  { kode: 'tanggal', label: 'Tanggal', contoh: 'Manado, 7 Desember 2026' },
];

const g = (aktif: boolean, y: number, ukuran: number, tebal = false, warna = '#0f172a'): GayaIsian => ({ aktif, x: 50, y, ukuran, warna, tebal });

/** Tata letak awal: tulisan di tengah sertifikat, bisa digeser admin. */
export const tataLetakAwal = (): TataLetak => ({
  nama: g(true, 45, 4.2, true),
  sekolah: g(true, 53, 2),
  predikat: g(true, 60, 2.6, true, '#7a5400'),
  bidang: g(true, 66, 1.8),
  lomba: g(false, 71, 1.8),
  karya: g(false, 76, 1.6),
  nomor: g(true, 12, 1.3, false, '#475569'),
  tanggal: g(false, 84, 1.5),
});

/** Path Storage → URL publik. Path yang diawali "/" (mis. template contoh di folder public aplikasi) atau http(s) dipakai apa adanya. */
const urlBerkas = (path: string) =>
  /^https?:\/\//i.test(path)
    ? path
    : path.startsWith('/')
      ? new URL(path, window.location.origin).href
      : supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

function rapikan(t: Partial<Record<KodeIsian, Partial<GayaIsian>>> | null): TataLetak {
  const awal = tataLetakAwal();
  for (const k of Object.keys(awal) as KodeIsian[]) awal[k] = { ...awal[k], ...(t?.[k] ?? {}) };
  return awal;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const keTemplate = (r: any): TemplateSertifikat => ({
  id: r.id,
  idLomba: r.id_lomba,
  jenis: r.jenis,
  path: r.lokasi_berkas,
  url: urlBerkas(r.lokasi_berkas),
  lebar: r.lebar,
  tinggi: r.tinggi,
  tataLetak: rapikan(r.tata_letak),
});

const galatTabel = (e: { code?: string } | null) =>
  e?.code === '42P01' || e?.code === 'PGRST205'
    ? new PesanError('Fitur template sertifikat belum aktif. Jalankan migrasi 20261207000022 di Supabase.')
    : new PesanError('Gagal memuat template sertifikat.');

export async function ambilTemplateLomba(idLomba: number): Promise<Partial<Record<JenisSertifikat, TemplateSertifikat>>> {
  const { data, error } = await supabase.from('Template_Sertifikat').select('*').eq('id_lomba', idLomba);
  if (error) throw galatTabel(error);
  return Object.fromEntries((data ?? []).map((r) => [r.jenis, keTemplate(r)]));
}

/** Untuk unduhan siswa/guru: null bila belum ada template (pakai sertifikat bawaan). */
export async function ambilTemplateUntuk(idLomba: number, jenis: JenisSertifikat): Promise<TemplateSertifikat | null> {
  const { data, error } = await supabase
    .from('Template_Sertifikat').select('*').eq('id_lomba', idLomba).eq('jenis', jenis).maybeSingle();
  if (error || !data) return null;
  return keTemplate(data);
}

/** Ukuran asli gambar (px), dibaca di perangkat sebelum diunggah. */
export function ukuranGambar(src: string): Promise<{ lebar: number; tinggi: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ lebar: img.naturalWidth, tinggi: img.naturalHeight });
    img.onerror = () => reject(new PesanError('Gambar template tidak bisa dibaca.'));
    img.src = src;
  });
}

export async function simpanTemplate(d: {
  idLomba: number;
  jenis: JenisSertifikat;
  berkas: File | null;
  pathLama?: string;
  lebar: number;
  tinggi: number;
  tataLetak: TataLetak;
}) {
  let path = d.pathLama ?? '';
  if (d.berkas) {
    if (!/^image\/(png|jpeg)$/.test(d.berkas.type)) throw new PesanError('Template harus berupa gambar PNG atau JPG.');
    if (d.berkas.size > 5 * 1024 * 1024) throw new PesanError('Ukuran template maksimal 5 MB.');
    path = await unggahBerkas(`template-sertifikat/${d.idLomba}`, d.berkas, BUCKET);
  }
  if (!path) throw new PesanError('Unggah gambar template terlebih dahulu.');
  const { error } = await supabase.from('Template_Sertifikat').upsert(
    {
      id_lomba: d.idLomba,
      jenis: d.jenis,
      lokasi_berkas: path,
      lebar: d.lebar,
      tinggi: d.tinggi,
      tata_letak: d.tataLetak,
      diperbarui_pada: new Date().toISOString(),
    },
    { onConflict: 'id_lomba,jenis' },
  );
  if (error) {
    console.error(error);
    throw error.code === '42P01' || error.code === 'PGRST205' ? galatTabel(error) : new PesanError('Gagal menyimpan template sertifikat.');
  }
  if (d.berkas && d.pathLama && d.pathLama !== path) await hapusBerkasBilaTakDipakai(d.pathLama);
  return { ok: true };
}

/** Hapus berkas gambar hanya bila tidak dipakai template lain (juara & partisipasi boleh berbagi desain). */
async function hapusBerkasBilaTakDipakai(path: string) {
  if (!path) return;
  const { count } = await supabase.from('Template_Sertifikat').select('id', { count: 'exact', head: true }).eq('lokasi_berkas', path);
  if (!count) await supabase.storage.from(BUCKET).remove([path]);
}

export async function hapusTemplate(t: TemplateSertifikat) {
  const { error } = await supabase.from('Template_Sertifikat').delete().eq('id', t.id);
  if (error) throw new PesanError('Gagal menghapus template.');
  await hapusBerkasBilaTakDipakai(t.path);
  return { ok: true };
}
