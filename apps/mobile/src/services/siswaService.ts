/**
 * Lapisan data untuk halaman Siswa.
 *
 * Semua tombol di halaman siswa memanggil fungsi di file ini, BUKAN langsung ke database.
 * Saat ini isinya masih data contoh (mock) + jeda waktu palsu.
 * Saat menyambungkan ke backend, cukup ganti isi tiap fungsi (lihat komentar TODO).
 *
 * Contoh pakai axios:
 *   import axios from 'axios';
 *   const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
 */

const jeda = (ms = 600) => new Promise((r) => setTimeout(r, ms));

const urlContoh = (jenis: string, id: string | number = '') =>
  `https://example.com/siswa/${jenis}${id !== '' ? '-' + id : ''}.pdf`;

/** Status akun siswa setelah mendaftar. */
export type StatusAkunSiswa = 'aktif' | 'menunggu' | 'perbaikan' | 'ditolak';

/* ---------- Autentikasi & registrasi ---------- */

export async function loginSiswa(nisn: string, password: string): Promise<{ nama: string; status: StatusAkunSiswa }> {
  // TODO: return (await api.post('/auth/siswa/login', { nisn, password })).data;
  //       Simpan token dari server, mis. localStorage.setItem('token', data.token)
  // Jangan menulis kata sandi ke console atau log.
  await jeda(900);
  if (!nisn || !password) throw new Error('Kredensial tidak lengkap');
  return { nama: 'Kevin Pangkey', status: 'aktif' };
}

/** URL halaman login Google (OAuth). */
export async function ambilUrlLoginGoogle(): Promise<string> {
  // TODO: return (await api.get('/auth/siswa/google-url')).data.url;
  await jeda(400);
  return 'https://example.com/auth/google';
}

export async function kirimResetSandi(nisn: string) {
  // TODO: await api.post('/auth/siswa/lupa-sandi', { nisn });
  await jeda(800);
  return { ok: true };
}

export async function keluarSiswa() {
  // TODO: await api.post('/auth/logout'); localStorage.removeItem('token');
  await jeda(400);
  return { ok: true };
}

/** Cek NISN ke Dapodik. Mengembalikan data siswa jika ditemukan. */
export async function cekNisnDapodik(nisn: string) {
  // TODO: return (await api.get(`/dapodik/siswa/${nisn}`)).data;
  await jeda(1000);
  if (nisn.startsWith('000')) return null; // contoh: NISN tidak ditemukan
  return { nama: 'Kevin Pangkey', sekolah: 'SMAN 1 Manado', jenjang: 'SMA', kelas: 'XII IPA 1' };
}

export interface DataDaftarSiswa {
  nisn: string;
  nama: string;
  jenjang: string;
  cabdin: string;
  sekolah: string;
  kelas: string;
  email: string;
  wa: string;
  password: string;
}

export async function daftarSiswa(data: DataDaftarSiswa) {
  // TODO: return (await api.post('/auth/siswa/daftar', data)).data;
  await jeda(1200);
  return { ok: true, tiket: '#REG-SISWA-2025-0842', email: data.email, wa: data.wa };
}

export async function verifikasiOtp(kode: string) {
  // TODO: return (await api.post('/auth/siswa/verifikasi-otp', { kode })).data;
  await jeda(900);
  if (kode === '000000') throw new Error('Kode OTP salah');
  return { ok: true };
}

export async function kirimUlangOtp(lewat: 'whatsapp' | 'email') {
  // TODO: await api.post('/auth/siswa/kirim-ulang-otp', { lewat });
  await jeda(700);
  return { ok: true, lewat };
}

let jumlahCek = 0;
/** Cek status verifikasi akun oleh guru pembimbing. */
export async function cekStatusAkunSiswa(): Promise<StatusAkunSiswa> {
  // TODO: return (await api.get('/siswa/status-akun')).data.status;
  await jeda(1000);
  jumlahCek++;
  return jumlahCek < 2 ? 'menunggu' : 'aktif'; // contoh: cek kedua dianggap sudah disetujui
}

export async function kirimPerbaikanAkun(data: { rombel: string; berkas: File | null; catatan: string }) {
  // TODO: const fd = new FormData(); fd.append('rombel', data.rombel);
  //       if (data.berkas) fd.append('kartuPelajar', data.berkas); fd.append('catatan', data.catatan);
  //       return (await api.post('/siswa/perbaikan-akun', fd)).data;
  await jeda(1200);
  return { ok: true };
}

/* ---------- Lomba & karya ---------- */

export async function ambilUrlJuknis(lomba = 'umum'): Promise<string> {
  // TODO: return (await api.get(`/lomba/${lomba}/juknis`)).data.url;
  await jeda(400);
  return urlContoh('juknis', lomba.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}

export interface DataKaryaSiswa {
  lomba: string;
  namaTim: string;
  guru: string;
  nip: string;
  videoUrl: string;
  sinopsis: string;
  judulKarya: string;
  berkas: (File | null)[];
  poster: File | null;
}

export async function kirimKarya(data: DataKaryaSiswa) {
  // TODO: kirim sebagai FormData ke api.post('/siswa/karya', fd)
  await jeda(1500);
  return { ok: true, nomor: 'KRY-2025-0193', judul: data.judulKarya };
}

export async function simpanDrafKarya(data: Omit<DataKaryaSiswa, 'berkas' | 'poster'>) {
  // TODO: await api.put('/siswa/karya/draf', data);
  await jeda(600);
  return { ok: true };
}

/* ---------- Hasil, sertifikat & portofolio ---------- */

export type JenisDokumenSiswa = 'sk-pemenang' | 'e-sertifikat' | 'sertifikat-partisipasi' | 'portofolio' | 'panduan';

export async function ambilUrlDokumenSiswa(jenis: JenisDokumenSiswa, id: string = ''): Promise<string> {
  // TODO: return (await api.get(`/siswa/dokumen/${jenis}/${id}`)).data.url;
  await jeda(500);
  return urlContoh(jenis, id);
}

export async function kirimSertifikat(data: { namaPrestasi: string; tingkat: string; tahun: string; penyelenggara: string; berkas: File }) {
  // TODO: const fd = new FormData(); Object.entries(data).forEach(([k, v]) => fd.append(k, v));
  //       return (await api.post('/siswa/sertifikat', fd)).data;
  await jeda(1200);
  return { ok: true, id: String(Date.now()) };
}

export async function unggahUlangSkSertifikat(id: string, berkas: File) {
  // TODO: const fd = new FormData(); fd.append('sk', berkas);
  //       return (await api.post(`/siswa/sertifikat/${id}/sk`, fd)).data;
  await jeda(1000);
  return { ok: true, id, namaFile: berkas.name };
}

/* ---------- Akun ---------- */

export async function ubahSandiSiswa(sandiLama: string, sandiBaru: string) {
  // TODO: await api.post('/siswa/ubah-sandi', { sandiLama, sandiBaru });
  // Jangan menulis kata sandi ke console atau log.
  await jeda(1000);
  if (!sandiLama || !sandiBaru) throw new Error('Data tidak lengkap');
  return { ok: true };
}

export async function ambilNotifikasiSiswa() {
  // TODO: return (await api.get('/siswa/notifikasi')).data;
  await jeda(400);
  return [
    { id: 1, judul: 'Karya FLS2N Anda sedang dinilai juri', tujuan: '/siswahasil' },
    { id: 2, judul: 'Sertifikat Robotik perlu perbaikan berkas', tujuan: '/siswavalidasi' },
    { id: 3, judul: 'Lomba baru dibuka: OSD Sulut 2025', tujuan: '/berandasiswa' },
  ];
}

/** Kontak guru pembimbing & operator sekolah. GANTI dengan data dari server. */
export const KONTAK_SEKOLAH = {
  guruWa: 'https://wa.me/62XXXXXXXXXX?text=Halo%20Bapak%2FIbu%20Guru%20Pembimbing',
  operatorWa: 'https://wa.me/62XXXXXXXXXX?text=Halo%20Operator%20Dapodik',
  operatorTelp: 'tel:0431000000',
};
