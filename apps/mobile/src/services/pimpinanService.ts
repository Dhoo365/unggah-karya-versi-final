/**
 * Lapisan data untuk halaman Pimpinan (Kepala Dinas / Kepala Balai).
 *
 * Semua tombol di halaman pimpinan memanggil fungsi di file ini, BUKAN langsung ke database.
 * Saat ini isinya masih data contoh (mock) + jeda waktu palsu.
 * Saat menyambungkan ke backend, cukup ganti isi tiap fungsi (lihat komentar TODO).
 *
 * Contoh pakai axios:
 *   import axios from 'axios';
 *   const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
 */

const jeda = (ms = 600) => new Promise((r) => setTimeout(r, ms));

const urlContoh = (jenis: string, id: string | number = '') =>
  `https://example.com/pimpinan/${jenis}${id !== '' ? '-' + id : ''}.pdf`;

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/* ---------- Sesi ---------- */

export async function keluarPimpinan() {
  // TODO: await api.post('/auth/logout'); localStorage.removeItem('token');
  await jeda(400);
  return { ok: true };
}

/* ---------- Notifikasi & agenda ---------- */

export async function ambilNotifikasiPimpinan() {
  // TODO: return (await api.get('/pimpinan/notifikasi')).data;
  await jeda(400);
  return [
    { id: 1, judul: '1 draf SK pemenang menunggu TTE Anda', tujuan: '/prestasi' },
    { id: 2, judul: 'FLS2N Desain Poster: sisa 12 karya belum dinilai', tujuan: '/pantaulomba' },
    { id: 3, judul: 'Rekap pleno Kriya Anyam siap ditinjau', tujuan: '/pantaulomba' },
  ];
}

export async function ambilAgendaPimpinan() {
  // TODO: return (await api.get('/pimpinan/agenda')).data;
  await jeda(400);
  return [
    { waktu: 'Hari ini, 23:59', kegiatan: 'Batas penilaian FLS2N Desain Poster' },
    { waktu: 'Besok, 09:00', kegiatan: 'Rapat pleno dewan juri FLS2N' },
    { waktu: 'Jumat, 14:00', kegiatan: 'Penyerahan piagam juara tingkat kota' },
  ];
}

/** Tarik ulang data Dapodik & status BSrE. */
export async function sinkronDashboard() {
  // TODO: return (await api.post('/pimpinan/sinkron')).data;
  await jeda(1200);
  return { ok: true, waktu: new Date() };
}

/* ---------- SK & tanda tangan elektronik ---------- */

export async function ambilUrlDraftSk(idSk: string): Promise<string> {
  // TODO: return (await api.get(`/pimpinan/sk/${idSk}/draf`)).data.url;
  await jeda(500);
  return urlContoh('draf-sk', idSk);
}

/**
 * Tanda tangani SK dengan TTE BSrE. PIN dikirim langsung ke server/BSrE dan
 * TIDAK boleh disimpan di aplikasi maupun ditulis ke console.
 */
export async function tandaTanganiSk(idSk: string, pin: string) {
  // TODO: return (await api.post(`/pimpinan/sk/${idSk}/tte`, { pin })).data;
  await jeda(1500);
  if (!/^\d{6}$/.test(pin)) throw new Error('PIN tidak valid');
  return { ok: true, idSk, waktu: new Date() };
}

/* ---------- Pemantauan lomba ---------- */

export async function kirimNotifJuri(lomba: string, pesan: string) {
  // TODO: await api.post('/pimpinan/notif-juri', { lomba, pesan });
  await jeda(900);
  return { ok: true, terkirim: lomba === 'Semua Lomba' ? 9 : 3 };
}

export async function ambilStatusJuri(lomba: string) {
  // TODO: return (await api.get(`/pimpinan/lomba/${slug(lomba)}/juri`)).data;
  await jeda(500);
  return [
    { nama: 'Dr. Timothy Mumek', status: 'Sudah submit (20/20)' },
    { nama: 'Maria Lumentut, M.Sn.', status: 'Sudah submit (20/20)' },
    { nama: 'Ronald Wowor, S.Ds.', status: 'Sedang menilai (2/22)' },
  ];
}

export type JenisDokumenLomba = 'rekap-skor' | 'berita-acara';

export async function ambilUrlDokumenLomba(lomba: string, jenis: JenisDokumenLomba): Promise<string> {
  // TODO: return (await api.get(`/pimpinan/lomba/${slug(lomba)}/${jenis}`)).data.url;
  await jeda(500);
  return urlContoh(jenis, slug(lomba));
}

export async function mintaKlarifikasiNisn(lomba: string, jumlah: number) {
  // TODO: await api.post(`/pimpinan/lomba/${slug(lomba)}/klarifikasi-nisn`);
  await jeda(900);
  return { ok: true, jumlah };
}

/* ---------- Laporan & ekspor ---------- */

export async function unduhRingkasanEksekutif(): Promise<string> {
  // TODO: return (await api.get('/pimpinan/ringkasan-eksekutif')).data.url;
  await jeda(1200);
  return urlContoh('ringkasan-eksekutif');
}

export async function ambilUrlPetaPartisipasi(): Promise<string> {
  // TODO: return (await api.get('/pimpinan/peta-partisipasi')).data.url;
  await jeda(400);
  return 'https://example.com/pimpinan/peta-partisipasi';
}

export async function ambilUrlDossier(namaSiswa: string): Promise<string> {
  // TODO: return (await api.get(`/pimpinan/talenta/${id}/dossier`)).data.url;
  await jeda(500);
  return urlContoh('dossier', slug(namaSiswa));
}

export async function eksporBankTalenta(format: 'excel' | 'pdf', filter: string): Promise<string> {
  // TODO: return (await api.post('/pimpinan/talenta/ekspor', { format, filter })).data.url;
  await jeda(1200);
  return `https://example.com/pimpinan/bank-talenta-${slug(filter)}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
}

export type JenisDokumenPimpinan = 'log-audit-tte' | 'buku-saku-tte';

export async function ambilUrlDokumenPimpinan(jenis: JenisDokumenPimpinan): Promise<string> {
  // TODO: return (await api.get(`/pimpinan/dokumen/${jenis}`)).data.url;
  await jeda(400);
  return urlContoh(jenis);
}

/* ---------- Keamanan & pengaturan ---------- */

export async function sinkronSertifikatTte() {
  // TODO: return (await api.post('/pimpinan/tte/sinkron')).data;
  await jeda(1500);
  return { ok: true, berlaku: '24 Des 2026' };
}

/** Ganti PIN pengesahan. PIN tidak boleh disimpan di aplikasi maupun ditulis ke console. */
export async function ubahPinPengesahan(pinLama: string, pinBaru: string) {
  // TODO: await api.post('/pimpinan/tte/pin', { pinLama, pinBaru });
  await jeda(1000);
  if (!pinLama || !pinBaru) throw new Error('PIN tidak lengkap');
  return { ok: true };
}

export async function aturBiometrik(aktif: boolean) {
  // TODO: await api.put('/pimpinan/pengaturan/biometrik', { aktif });
  await jeda(500);
  return { ok: true, aktif };
}

export async function aturNotifikasiPimpinan(judul: string, aktif: boolean) {
  // TODO: await api.put('/pimpinan/pengaturan/notifikasi', { judul, aktif });
  await jeda(400);
  return { ok: true, judul, aktif };
}

export const HOTLINE_IT = 'tel:0431000000'; // GANTI dengan nomor asli
