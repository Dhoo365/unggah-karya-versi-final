/** Utilitas tanggal lomba (zona waktu WITA). */

const ZONA = 'Asia/Makassar';

/** "15 Desember 2026" (atau gaya pendek "15 Des 2026"). */
export function fmtTanggal(iso: string | null | undefined, pendek = false): string {
  if (!iso) return '';
  // Tanggal tanpa jam (YYYY-MM-DD) dibaca sebagai tengah hari WITA agar tidak bergeser hari.
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00+08:00` : iso);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: pendek ? 'short' : 'long', year: 'numeric', timeZone: ZONA });
}

/**
 * Periode pendaftaran, mis. "28 Nov – 15 Des 2026".
 * Tanpa tanggal mulai: "s.d. 15 Des 2026". Tanpa keduanya: "Belum ditentukan".
 */
export function periodePendaftaran(mulai: string | null | undefined, batas: string | null | undefined): string {
  if (!mulai && !batas) return 'Belum ditentukan';
  if (!mulai) return `s.d. ${fmtTanggal(batas, true)}`;
  if (!batas) return `Mulai ${fmtTanggal(mulai, true)}`;
  const a = fmtTanggal(mulai, true);
  const b = fmtTanggal(batas, true);
  const tahunA = a.slice(-4);
  // Tahun sama: tulis tahun sekali saja.
  return tahunA === b.slice(-4) ? `${a.slice(0, -5)} – ${b}` : `${a} – ${b}`;
}

/** True jika pendaftaran belum dibuka (tanggal mulai masih di depan). */
export function belumDibuka(mulai: string | null | undefined): boolean {
  if (!mulai) return false;
  const hariIni = new Date().toLocaleDateString('sv-SE', { timeZone: ZONA });
  return mulai.slice(0, 10) > hariIni;
}
