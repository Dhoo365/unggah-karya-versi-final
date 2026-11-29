/**
 * Lapisan data untuk halaman Admin.
 *
 * Semua tombol di halaman admin memanggil fungsi di file ini, BUKAN langsung ke database.
 * Saat ini isinya masih data contoh (mock) + jeda waktu palsu.
 * Saat menyambungkan ke backend, cukup ganti isi tiap fungsi (lihat komentar TODO).
 *
 * Contoh pakai axios:
 *   import axios from 'axios';
 *   const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
 */

const jeda = (ms = 600) => new Promise((r) => setTimeout(r, ms));

const urlContoh = (jenis: string, id: string | number = '') =>
  `https://example.com/admin/${jenis}${id !== '' ? '-' + id : ''}.pdf`;

/* ---------- Autentikasi ---------- */

export async function loginAdmin(nip: string, password: string, unit: string) {
  // TODO: return (await api.post('/auth/admin/login', { nip, password, unit })).data;
  //       Simpan token yang dikembalikan server, mis. localStorage.setItem('token', data.token)
  // Jangan menulis kata sandi ke console atau log.
  await jeda(1200);
  if (!nip || !password) throw new Error('Kredensial tidak lengkap');
  return { ok: true, nama: 'Admin Disdikbud Manado', unit };
}

/** URL halaman login SSO ASN Digital Sulut. */
export async function ambilUrlSso(): Promise<string> {
  // TODO: return (await api.get('/auth/admin/sso-url')).data.url;
  await jeda(500);
  return 'https://example.com/sso-asn-sulut';
}

export async function keluarAdmin() {
  // TODO: await api.post('/auth/logout'); localStorage.removeItem('token');
  await jeda(400);
  return { ok: true };
}

/* ---------- Lomba ---------- */

export interface DataLomba {
  judul: string;
  jenjang: string;
  kuota: number;
  batas: string; // YYYY-MM-DD
}

export async function buatLomba(data: DataLomba) {
  // TODO: return (await api.post('/admin/lomba', data)).data;
  await jeda(900);
  return { ok: true, id: Date.now(), ...data };
}

export async function ubahLomba(id: string | number, data: Partial<DataLomba>) {
  // TODO: return (await api.patch(`/admin/lomba/${id}`, data)).data;
  await jeda();
  return { ok: true, id, ...data };
}

export async function hapusLomba(id: string | number) {
  // TODO: return (await api.delete(`/admin/lomba/${id}`)).data;
  await jeda();
  return { ok: true, id };
}

/* ---------- Dewan juri ---------- */

export interface DataJuri {
  nama: string;
  nip: string;
  instansi: string;
  bidang: string;
}

export async function tambahJuri(data: DataJuri) {
  // TODO: return (await api.post('/admin/juri', data)).data;
  await jeda(900);
  return { ok: true, id: Date.now(), ...data };
}

export async function ubahJuri(id: string, data: Partial<DataJuri>) {
  // TODO: return (await api.patch(`/admin/juri/${id}`, data)).data;
  await jeda();
  return { ok: true, id, ...data };
}

export async function nonaktifkanJuri(id: string) {
  // TODO: return (await api.post(`/admin/juri/${id}/nonaktif`)).data;
  await jeda();
  return { ok: true, id };
}

export async function kirimUlangPakta(id: string) {
  // TODO: return (await api.post(`/admin/juri/${id}/kirim-pakta`)).data;
  await jeda(700);
  return { ok: true, id };
}

export async function tugaskanJuri(id: string, lomba: string) {
  // TODO: return (await api.post(`/admin/juri/${id}/tugas`, { lomba })).data;
  await jeda(700);
  return { ok: true, id, lomba };
}

/* ---------- Kriteria & rubrik ---------- */

export interface DataKriteria {
  judul: string;
  singkat: string;
  bobot: number;
  min: number;
  indikator: string;
}

export async function simpanKriteria(lomba: string, kriteria: DataKriteria[]) {
  // TODO: return (await api.put(`/admin/rubrik/${encodeURIComponent(lomba)}`, { kriteria })).data;
  await jeda(700);
  return { ok: true, lomba, jumlah: kriteria.length };
}

export async function salinRubrik(dari: string, ke: string) {
  // TODO: return (await api.post('/admin/rubrik/salin', { dari, ke })).data;
  await jeda(900);
  return { ok: true, dari, ke };
}

/* ---------- Peserta & validasi prestasi ---------- */

export async function validasiPrestasi(nisn: string) {
  // TODO: return (await api.post(`/admin/prestasi/${nisn}/validasi`)).data;  // + sahkan TTE BSrE
  await jeda(1000);
  return { ok: true, nisn, waktu: new Date() };
}

export async function tolakPrestasi(nisn: string, alasan: string) {
  // TODO: return (await api.post(`/admin/prestasi/${nisn}/revisi`, { alasan })).data;
  await jeda(800);
  return { ok: true, nisn, alasan };
}

export async function validasiMassal(daftarNisn: string[]) {
  // TODO: return (await api.post('/admin/prestasi/validasi-massal', { nisn: daftarNisn })).data;
  await jeda(1500);
  return { ok: true, jumlah: daftarNisn.length };
}

/* ---------- Pengumuman ---------- */

export async function rilisPengumuman(data: { judul: string; ringkasan: string }) {
  // TODO: return (await api.post('/admin/pengumuman', data)).data;
  await jeda(900);
  return { ok: true, id: Date.now(), ...data };
}

/* ---------- Talenta ---------- */

export async function eksporTalenta(format: 'pdf' | 'excel'): Promise<string> {
  // TODO: return (await api.post('/admin/talenta/ekspor', { format })).data.url;
  await jeda(1300);
  return `https://example.com/admin/kurasi-talenta.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
}

export async function terbitkanPiagam(nama: string) {
  // TODO: return (await api.post('/admin/talenta/piagam', { nama })).data;
  await jeda(1000);
  return { ok: true, nama };
}

export async function finalisasiKurasi() {
  // TODO: return (await api.post('/admin/talenta/finalisasi')).data;
  await jeda(1000);
  return { ok: true };
}

/* ---------- Dokumen (juknis, SK, pakta, portofolio, sertifikat, rapor, laporan) ---------- */

export async function ambilUrlDokumenAdmin(jenis: string, id: string | number = ''): Promise<string> {
  // TODO: return (await api.get(`/admin/dokumen/${jenis}/${id}`)).data.url;
  await jeda(300);
  return urlContoh(jenis, id);
}