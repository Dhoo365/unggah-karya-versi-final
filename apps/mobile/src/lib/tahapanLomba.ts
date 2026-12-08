/**
 * Tahapan baku lomba (zona WITA). Dipakai admin (form & kartu lomba), siswa, dan guru
 * agar semua role membaca jadwal yang sama.
 *
 *   Pendaftaran       : tanggal_mulai     → batas_pendaftaran
 *   Unggah karya      : mulai_unggah      → batas_pengumpulan (tanggal + jam WITA dari admin)
 *   Verifikasi berkas : mulai_verifikasi  → selesai_verifikasi
 *   Penjurian         : mulai_penjurian   → selesai_penjurian
 *   Pengumuman        : tanggal_pengumuman
 */
import { fmtTanggal } from './tanggal';

export type KodeTahap = 'pendaftaran' | 'unggah' | 'verifikasi' | 'penjurian' | 'pengumuman';
export type KeadaanTahap = 'selesai' | 'berjalan' | 'nanti' | 'kosong';

/** Tanggal tahapan dalam bentuk YYYY-MM-DD (atau '' bila belum diisi). */
export interface JadwalLomba {
  mulaiDaftar: string;
  batasDaftar: string;
  mulaiUnggah: string;
  batasUnggah: string;
  /** Jam batas unggah karya, HH:MM (WITA). Default 23:59. */
  jamBatasUnggah: string;
  mulaiVerifikasi: string;
  selesaiVerifikasi: string;
  mulaiPenjurian: string;
  selesaiPenjurian: string;
  pengumuman: string;
}

export const JADWAL_KOSONG: JadwalLomba = {
  mulaiDaftar: '', batasDaftar: '', mulaiUnggah: '', batasUnggah: '', jamBatasUnggah: '23:59',
  mulaiVerifikasi: '', selesaiVerifikasi: '', mulaiPenjurian: '', selesaiPenjurian: '', pengumuman: '',
};

export const TAHAPAN: { kode: KodeTahap; label: string; mulai: keyof JadwalLomba; selesai: keyof JadwalLomba; wajib: boolean; ket: string }[] = [
  { kode: 'pendaftaran', label: 'Pendaftaran', mulai: 'mulaiDaftar', selesai: 'batasDaftar', wajib: true, ket: 'Sekolah & siswa mendaftar ke bidang lomba' },
  { kode: 'unggah', label: 'Unggah Karya', mulai: 'mulaiUnggah', selesai: 'batasUnggah', wajib: true, ket: 'Siswa mengunggah karya sampai jam batas yang ditentukan' },
  { kode: 'verifikasi', label: 'Verifikasi Berkas', mulai: 'mulaiVerifikasi', selesai: 'selesaiVerifikasi', wajib: false, ket: 'Admin memeriksa kelengkapan karya' },
  { kode: 'penjurian', label: 'Penjurian', mulai: 'mulaiPenjurian', selesai: 'selesaiPenjurian', wajib: false, ket: 'Juri menilai karya (hari H)' },
  { kode: 'pengumuman', label: 'Pengumuman Hasil', mulai: 'pengumuman', selesai: 'pengumuman', wajib: true, ket: 'Hasil & e-sertifikat terbit' },
];

const ZONA = 'Asia/Makassar';
export const hariIniWita = () => new Date().toLocaleDateString('sv-SE', { timeZone: ZONA });
/** ISO / timestamptz → YYYY-MM-DD (WITA). */
export const keTanggalWita = (iso: string | null | undefined) =>
  !iso ? '' : /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : new Date(iso).toLocaleDateString('sv-SE', { timeZone: ZONA });

/** timestamptz → HH:MM (WITA); default 23:59. */
export const keJamWita = (iso: string | null | undefined) =>
  !iso || /^\d{4}-\d{2}-\d{2}$/.test(iso)
    ? '23:59'
    : new Date(iso).toLocaleTimeString('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false });

/** Teks jam batas unggah, mis. "23.59 WITA". */
export const teksJamBatas = (j: Pick<JadwalLomba, 'jamBatasUnggah'>) => `${(j.jamBatasUnggah || '23:59').replace(':', '.')} WITA`;

/** Baris database Lomba → JadwalLomba. */
export function jadwalDariBaris(l: {
  tanggal_mulai?: string | null; batas_pendaftaran?: string | null; mulai_unggah?: string | null; batas_pengumpulan?: string | null;
  mulai_verifikasi?: string | null; selesai_verifikasi?: string | null; mulai_penjurian?: string | null; selesai_penjurian?: string | null;
  tanggal_pengumuman?: string | null;
}): JadwalLomba {
  return {
    mulaiDaftar: keTanggalWita(l.tanggal_mulai),
    batasDaftar: keTanggalWita(l.batas_pendaftaran ?? l.batas_pengumpulan),
    mulaiUnggah: keTanggalWita(l.mulai_unggah ?? l.tanggal_mulai),
    batasUnggah: keTanggalWita(l.batas_pengumpulan),
    jamBatasUnggah: keJamWita(l.batas_pengumpulan),
    mulaiVerifikasi: keTanggalWita(l.mulai_verifikasi),
    selesaiVerifikasi: keTanggalWita(l.selesai_verifikasi),
    mulaiPenjurian: keTanggalWita(l.mulai_penjurian),
    selesaiPenjurian: keTanggalWita(l.selesai_penjurian),
    pengumuman: keTanggalWita(l.tanggal_pengumuman),
  };
}

/** Kolom pilihan Supabase untuk jadwal tahapan. */
export const KOLOM_JADWAL =
  'tanggal_mulai, batas_pendaftaran, mulai_unggah, batas_pengumpulan, mulai_verifikasi, selesai_verifikasi, mulai_penjurian, selesai_penjurian, tanggal_pengumuman';

export interface BarisTahap {
  kode: KodeTahap;
  label: string;
  ket: string;
  mulai: string;
  selesai: string;
  keadaan: KeadaanTahap;
  /** "1 Des – 15 Des 2026" / "20 Des 2026" / "Belum ditentukan" */
  rentang: string;
}

function rentang(mulai: string, selesai: string): string {
  if (!mulai && !selesai) return 'Belum ditentukan';
  if (!mulai || mulai === selesai) return fmtTanggal(selesai, true);
  if (!selesai) return `Mulai ${fmtTanggal(mulai, true)}`;
  const a = fmtTanggal(mulai, true);
  const b = fmtTanggal(selesai, true);
  return a.slice(-4) === b.slice(-4) ? `${a.slice(0, -5)} – ${b}` : `${a} – ${b}`;
}

/** Daftar tahapan beserta keadaannya hari ini. */
export function daftarTahap(j: JadwalLomba, hariIni = hariIniWita()): BarisTahap[] {
  return TAHAPAN.map((t) => {
    const mulai = j[t.mulai];
    const selesai = j[t.selesai];
    let keadaan: KeadaanTahap;
    if (!mulai && !selesai) keadaan = 'kosong';
    else if (mulai && mulai > hariIni) keadaan = 'nanti';
    else if (selesai && selesai < hariIni) keadaan = 'selesai';
    else keadaan = 'berjalan';
    return { kode: t.kode, label: t.label, ket: t.ket, mulai, selesai, keadaan, rentang: rentang(mulai, selesai) };
  });
}

/** Tahap yang sedang berjalan (atau tahap berikutnya bila sedang jeda). */
export function tahapSekarang(j: JadwalLomba, hariIni = hariIniWita()): { tahap: BarisTahap | null; teks: string } {
  const d = daftarTahap(j, hariIni);
  const jalan = d.filter((t) => t.keadaan === 'berjalan');
  const t = jalan[0];
  if (t) {
    const sampai = t.selesai && t.kode !== 'pengumuman' ? ` s.d. ${fmtTanggal(t.selesai, true)}` : '';
    return { tahap: t, teks: `${t.label}${sampai}` };
  }
  const berikut = d.find((x) => x.keadaan === 'nanti');
  if (berikut) return { tahap: berikut, teks: `Menunggu ${berikut.label.toLowerCase()} (${fmtTanggal(berikut.mulai || berikut.selesai, true)})` };
  if (d.every((x) => x.keadaan === 'kosong')) return { tahap: null, teks: 'Jadwal belum ditentukan' };
  return { tahap: null, teks: 'Semua tahap selesai' };
}

/** Periksa urutan tanggal. Mengembalikan pesan galat atau ''. */
export function cekUrutanJadwal(j: JadwalLomba, wajibLengkap: boolean): string {
  if (wajibLengkap) {
    for (const t of TAHAPAN.filter((x) => x.wajib)) {
      if (!j[t.mulai] || !j[t.selesai]) return `Tanggal tahap ${t.label} wajib diisi.`;
    }
  }
  const lebihAwal = (a: string, b: string) => !!a && !!b && a < b;
  if (lebihAwal(j.batasDaftar, j.mulaiDaftar)) return 'Batas pendaftaran tidak boleh sebelum pendaftaran dibuka.';
  if (lebihAwal(j.mulaiUnggah, j.mulaiDaftar)) return 'Unggah karya tidak boleh dimulai sebelum pendaftaran dibuka.';
  if (lebihAwal(j.batasUnggah, j.mulaiUnggah)) return 'Batas unggah karya tidak boleh sebelum unggah karya dibuka.';
  if (lebihAwal(j.batasUnggah, j.batasDaftar)) return 'Batas unggah karya tidak boleh sebelum batas pendaftaran.';
  if (lebihAwal(j.mulaiVerifikasi, j.mulaiUnggah)) return 'Verifikasi berkas tidak boleh dimulai sebelum unggah karya dibuka.';
  if (lebihAwal(j.selesaiVerifikasi, j.mulaiVerifikasi)) return 'Selesai verifikasi tidak boleh sebelum mulai verifikasi.';
  if (lebihAwal(j.mulaiPenjurian, j.batasUnggah)) return 'Penjurian dimulai setelah batas unggah karya.';
  if (lebihAwal(j.selesaiPenjurian, j.mulaiPenjurian)) return 'Selesai penjurian tidak boleh sebelum mulai penjurian.';
  const akhirJuri = j.selesaiPenjurian || j.mulaiPenjurian || j.batasUnggah;
  if (lebihAwal(j.pengumuman, akhirJuri)) return 'Tanggal pengumuman harus setelah penjurian selesai.';
  if ((j.mulaiVerifikasi && !j.selesaiVerifikasi) || (!j.mulaiVerifikasi && j.selesaiVerifikasi)) return 'Lengkapi tanggal mulai dan selesai verifikasi.';
  if ((j.mulaiPenjurian && !j.selesaiPenjurian) || (!j.mulaiPenjurian && j.selesaiPenjurian)) return 'Lengkapi tanggal mulai dan selesai penjurian.';
  return '';
}

/** Periode unggah karya sedang berjalan hari ini? */
export function sedangUnggah(j: JadwalLomba, hariIni = hariIniWita()): boolean {
  const mulai = j.mulaiUnggah || j.mulaiDaftar;
  if (mulai && mulai > hariIni) return false;
  if (!j.batasUnggah || j.batasUnggah > hariIni) return true;
  if (j.batasUnggah < hariIni) return false;
  // Hari terakhir: bandingkan dengan jam batas (WITA).
  const jamKini = new Date().toLocaleTimeString('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false });
  return jamKini <= (j.jamBatasUnggah || '23:59');
}

/** Periode pendaftaran sedang berjalan hari ini? */
export function sedangDaftar(j: JadwalLomba, hariIni = hariIniWita()): boolean {
  return (!j.mulaiDaftar || j.mulaiDaftar <= hariIni) && (!j.batasDaftar || j.batasDaftar >= hariIni);
}

/**
 * Masa tampil: lomba yang hasilnya sudah diumumkan tetap tampil di daftar utama selama
 * ARSIP_HARI hari setelah tanggal pengumuman, lalu pindah ke Arsip (data tidak dihapus,
 * tetap bisa dibuka per tahun).
 */
export const ARSIP_HARI = 30;

export function tambahHari(tgl: string, hari: number): string {
  const d = new Date(`${tgl}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + hari);
  return d.toISOString().slice(0, 10);
}

export function diarsipkan(status: string, j: JadwalLomba, hariIni = hariIniWita()): boolean {
  if (status !== 'selesai') return false;
  const acuan = j.pengumuman || j.selesaiPenjurian || j.batasUnggah;
  return !acuan || tambahHari(acuan, ARSIP_HARI) < hariIni;
}

/** Tahun lomba (dari tanggal mulai pendaftaran / pengumuman). */
export const tahunLomba = (j: JadwalLomba) => (j.mulaiDaftar || j.pengumuman || j.batasUnggah).slice(0, 4);
