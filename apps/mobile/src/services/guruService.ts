/**
 * Lapisan data untuk halaman Guru.
 *
 * Semua tombol di halaman guru memanggil fungsi di file ini, BUKAN langsung ke database.
 * Saat ini isinya masih data contoh (mock) + jeda waktu palsu.
 * Saat menyambungkan ke database/backend, cukup ganti isi tiap fungsi
 * (lihat komentar TODO) — halaman tidak perlu diubah.
 *
 * Contoh pakai axios:
 *   import axios from 'axios';
 *   const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
 */

const jeda = (ms = 600) => new Promise((r) => setTimeout(r, ms));

/* ---------- Tipe data ---------- */

export type StatusSiswa = 'aktif' | 'lulus' | 'nonaktif' | 'ditangguhkan';

export interface SiswaRingkas {
  nisn: string;
  nama: string;
  kelas: string;
}

export interface DataUploadKarya {
  judul: string;
  nisn: string;
  kategori: string;
  file: File;
}

export interface KontakGuru {
  email: string;
  telepon: string;
  alamat?: string;
}

/* ---------- Siswa ---------- */

/** Daftar siswa aktif untuk pilihan (upload karya, daftar lomba). */
export async function ambilSiswaAktif(): Promise<SiswaRingkas[]> {
  // TODO: return (await api.get('/guru/siswa', { params: { status: 'aktif' } })).data;
  await jeda(300);
  return [
    { nisn: '123456', nama: 'Andi Pratama', kelas: 'IX-A' },
    { nisn: '123457', nama: 'Budi Santoso', kelas: 'IX-B' },
    { nisn: '123458', nama: 'Citra Wenas', kelas: 'VIII-C' },
  ];
}

/** Ubah status siswa + catatan audit. */
export async function ubahStatusSiswa(nisn: string, status: StatusSiswa, catatan: string) {
  // TODO: return (await api.patch(`/guru/siswa/${nisn}/status`, { status, catatan })).data;
  await jeda();
  return { ok: true, nisn, status, catatan, waktu: new Date() };
}

/* ---------- Karya ---------- */

export async function unggahKarya(data: DataUploadKarya) {
  // TODO:
  // const fd = new FormData();
  // fd.append('judul', data.judul); fd.append('nisn', data.nisn);
  // fd.append('kategori', data.kategori); fd.append('berkas', data.file);
  // return (await api.post('/guru/karya', fd)).data;
  await jeda(1200);
  return { ok: true, id: Date.now() };
}

export async function unggahUlangBerkas(karyaId: number, file: File) {
  // TODO: const fd = new FormData(); fd.append('berkas', file);
  //       return (await api.put(`/guru/karya/${karyaId}/berkas`, fd)).data;
  await jeda(1200);
  return { ok: true, karyaId, namaFile: file.name };
}

export async function tarikKarya(karyaId: number) {
  // TODO: return (await api.delete(`/guru/karya/${karyaId}`)).data;
  await jeda();
  return { ok: true, karyaId };
}

/** URL untuk melihat berkas karya. */
export async function ambilUrlBerkas(karyaId: number): Promise<string> {
  // TODO: return (await api.get(`/guru/karya/${karyaId}/berkas-url`)).data.url;
  await jeda(300);
  return `https://example.com/berkas/karya-${karyaId}`;
}

/* ---------- Lomba ---------- */

export async function daftarkanSiswaLomba(lombaId: number, nisn: string) {
  // TODO: return (await api.post(`/guru/lomba/${lombaId}/peserta`, { nisn })).data;
  await jeda();
  return { ok: true, lombaId, nisn };
}

export async function ambilUrlJuknis(lombaId: number): Promise<string> {
  // TODO: return (await api.get(`/lomba/${lombaId}/juknis`)).data.url;
  await jeda(300);
  return `https://example.com/juknis/lomba-${lombaId}.pdf`;
}

export async function aturPengingatLomba(lombaId: number, aktif: boolean) {
  // TODO: return (await api.post(`/guru/lomba/${lombaId}/pengingat`, { aktif })).data;
  await jeda(400);
  return { ok: true, lombaId, aktif };
}

/* ---------- Profil & dokumen ---------- */

export async function ambilUrlSK(): Promise<string> {
  // TODO: return (await api.get('/guru/sk')).data.url;
  await jeda(300);
  return 'https://example.com/dokumen/sk-pembimbing-2026.pdf';
}

export async function unggahSK(file: File) {
  // TODO: const fd = new FormData(); fd.append('sk', file);
  //       return (await api.post('/guru/sk', fd)).data;
  await jeda(1200);
  return { ok: true, namaFile: file.name };
}

export async function ambilUrlSertifikat(judul: string): Promise<string> {
  // TODO: return (await api.get('/guru/sertifikat', { params: { judul } })).data.url;
  await jeda(300);
  return `https://example.com/sertifikat/${encodeURIComponent(judul)}.pdf`;
}

export async function ambilUrlPanduan(): Promise<string> {
  // TODO: ganti dengan URL buku saku asli
  return 'https://example.com/panduan-guru.pdf';
}

export async function simpanKontak(data: KontakGuru) {
  // TODO: return (await api.patch('/guru/profil/kontak', data)).data;
  await jeda();
  return { ok: true, ...data };
}

export async function aturNotifikasi(aktif: boolean) {
  // TODO: return (await api.patch('/guru/profil/notifikasi', { aktif })).data;
  await jeda(400);
  return { ok: true, aktif };
}

export async function gantiKataSandi(lama: string, baru: string) {
  // TODO: return (await api.post('/auth/ganti-password', { lama, baru })).data;
  await jeda();
  if (!lama || !baru) throw new Error('Data tidak lengkap');
  return { ok: true };
}

/* ---------- Sesi ---------- */

export async function keluarAkun() {
  // TODO: await api.post('/auth/logout'); hapus token, mis. localStorage.removeItem('token')
  await jeda(400);
  return { ok: true };
}

/* =====================================================================
 * Tambahan untuk halaman: Kontak, Panduan, Pengumuman, Riwayat Siswa,
 * Unggah Karya, Pendaftaran Guru & Status Akun
 * ===================================================================== */

export type StatusAkun = 'menunggu' | 'disetujui' | 'ditolak' | 'perbaikan';

/* ---------- Kontak & Dapodik ---------- */

export async function kirimUjiSms(telepon: string) {
  // TODO: return (await api.post('/guru/profil/uji-sms', { telepon })).data;
  await jeda(500);
  return { ok: true, telepon };
}

export async function sinkronUlangDapodik() {
  // TODO: return (await api.post('/guru/profil/sinkron-dapodik')).data;
  await jeda(1200);
  return { ok: true, waktu: new Date() };
}

/* ---------- Dokumen & pengumuman ---------- */

/** URL dokumen umum (buku saku, juknis, format, notulensi, dll). */
export async function ambilUrlDokumen(jenis: string, id: number | string = ''): Promise<string> {
  // TODO: return (await api.get(`/dokumen/${jenis}/${id}`)).data.url;
  await jeda(300);
  return `https://example.com/dokumen/${jenis}${id !== '' ? '-' + id : ''}.pdf`;
}

/** Tautan rapat daring (Zoom) untuk pengumuman tertentu. */
export async function ambilTautanZoom(pengumumanId: number): Promise<string> {
  // TODO: return (await api.get(`/pengumuman/${pengumumanId}/zoom`)).data.url;
  await jeda(300);
  return 'https://zoom.us/';
}

// GANTI dengan kanal YouTube resmi Dikda Sulut
export const URL_YOUTUBE_DIKDA = 'https://www.youtube.com/';

/* ---------- Portofolio siswa ---------- */

export async function ambilUrlSertifikatSiswa(lombaId: number): Promise<string> {
  // TODO: return (await api.get(`/guru/portofolio/sertifikat/${lombaId}`)).data.url;
  await jeda(300);
  return `https://example.com/sertifikat/siswa-${lombaId}.pdf`;
}

export async function cetakRekapPortofolio(nisn: string): Promise<string> {
  // TODO: return (await api.post(`/guru/siswa/${nisn}/rekap-pdf`)).data.url;
  await jeda(1000);
  return `https://example.com/rekap/portofolio-${nisn}.pdf`;
}

/* ---------- Unggah karya (formulir lengkap) ---------- */

export interface DataKaryaLengkap {
  nisn: string;
  cabang: string;
  judul: string;
  deskripsi: string;
  tautan?: string;
  berkasUtama: File;
  suratOrisinalitas: File;
  suratRekomendasi: File;
}

export async function kirimKaryaLengkap(data: DataKaryaLengkap) {
  // TODO:
  // const fd = new FormData();
  // Object.entries(data).forEach(([k, v]) => v != null && fd.append(k, v as Blob | string));
  // return (await api.post('/guru/karya', fd)).data;
  await jeda(1500);
  return { ok: true, id: Date.now() };
}

/* ---------- Pendaftaran & status akun guru ---------- */

/** Cek NUPTK ke Dapodik. Mengembalikan data guru jika ditemukan, null jika tidak. */
export async function cekNuptkDapodik(nuptk: string): Promise<{ nama: string; sekolah: string } | null> {
  // TODO: return (await api.get(`/dapodik/ptk/${nuptk}`)).data;
  await jeda(900);
  if (!/^\d{16}$/.test(nuptk)) return null;
  return { nama: 'Dra. Maria Sondakh, M.Pd.', sekolah: 'SMAN 1 Manado' };
}

export interface DataDaftarGuru {
  nuptk: string;
  nik: string;
  nama: string;
  cabang: string;
  sekolah: string;
  mapel: string;
  wa: string;
  email: string;
  sandi: string;
  berkas: File;
}

export async function daftarAkunGuru(data: DataDaftarGuru) {
  // TODO:
  // const fd = new FormData();
  // Object.entries(data).forEach(([k, v]) => fd.append(k, v as Blob | string));
  // return (await api.post('/auth/daftar-guru', fd)).data;
  // Jangan menulis kata sandi ke console atau log.
  await jeda(1500);
  return { ok: true, noReg: 'REG-GURU-' + Date.now().toString().slice(-6) };
}

export async function cekStatusAkun(): Promise<{ status: StatusAkun; antrean: number; tahap: string }> {
  // TODO: return (await api.get('/auth/status-akun')).data;
  await jeda(1000);
  return { status: 'menunggu', antrean: 12, tahap: 'Admin Cabang Dinas Wilayah I' };
}

export async function kirimKoreksiBerkas(data: { nomorSk: string; catatan: string; file: File }) {
  // TODO:
  // const fd = new FormData();
  // fd.append('nomorSk', data.nomorSk); fd.append('catatan', data.catatan); fd.append('sk', data.file);
  // return (await api.post('/auth/koreksi-berkas', fd)).data;
  await jeda(1300);
  return { ok: true };
}

export async function ambilUrlBerkasPengajuan(): Promise<string> {
  // TODO: return (await api.get('/auth/berkas-pengajuan')).data.url;
  await jeda(300);
  return 'https://example.com/berkas/sk-pembimbing.pdf';
}