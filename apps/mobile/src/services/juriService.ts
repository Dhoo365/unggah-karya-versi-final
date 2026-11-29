/**
 * Lapisan data untuk halaman Juri.
 *
 * Semua tombol di halaman juri memanggil fungsi di file ini, BUKAN langsung ke database.
 * Saat ini isinya masih data contoh (mock) + jeda waktu palsu.
 * Saat menyambungkan ke backend, cukup ganti isi tiap fungsi (lihat komentar TODO).
 *
 * Contoh pakai axios:
 *   import axios from 'axios';
 *   const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
 */

const jeda = (ms = 600) => new Promise((r) => setTimeout(r, ms));

const urlContoh = (jenis: string, id: string | number = '') =>
  `https://example.com/juri/${jenis}${id !== '' ? '-' + id : ''}.pdf`;

/* ---------- Autentikasi ---------- */

export async function loginJuri(idJuri: string, password: string) {
  // TODO: return (await api.post('/auth/juri/login', { idJuri, password })).data;
  //       Simpan token dari server, mis. localStorage.setItem('token', data.token)
  // Jangan menulis kata sandi ke console atau log.
  await jeda(1000);
  if (!idJuri || !password) throw new Error('Kredensial tidak lengkap');
  return { ok: true, nama: 'Dr. Timothy Mumek, S.T., M.T.' };
}

/** Minta tautan atur ulang kata sandi dikirim ke email/WA juri yang terdaftar. */
export async function kirimResetSandi(idJuri: string) {
  // TODO: await api.post('/auth/juri/lupa-sandi', { idJuri });
  await jeda(800);
  return { ok: true, tujuan: 'email terdaftar' };
}

export async function keluarJuri() {
  // TODO: await api.post('/auth/logout'); localStorage.removeItem('token');
  await jeda(400);
  return { ok: true };
}

/* ---------- Notifikasi & jadwal ---------- */

export interface NotifikasiJuri {
  id: number;
  judul: string;
  tujuan?: string; // path halaman yang dibuka saat notifikasi ditekan
}

export async function ambilNotifikasi(): Promise<NotifikasiJuri[]> {
  // TODO: return (await api.get('/juri/notifikasi')).data;
  await jeda(400);
  return [
    { id: 1, judul: '6 karya baru masuk antrean penilaian', tujuan: '/antreanjuri' },
    { id: 2, judul: 'Tenggat penilaian: 28 Feb 2026, 23:59 WITA', tujuan: '/berandajuri' },
    { id: 3, judul: 'Rekap pleno FLS2N Seni Tari siap dikirim', tujuan: '/riwayatjuri' },
  ];
}

export async function ambilJadwal() {
  // TODO: return (await api.get('/juri/jadwal')).data;
  await jeda(400);
  return [
    { tanggal: '25 Feb 2026', kegiatan: 'Penilaian karya video tari' },
    { tanggal: '28 Feb 2026', kegiatan: 'Batas akhir input skor (23:59 WITA)' },
    { tanggal: '2 Mar 2026', kegiatan: 'Sidang pleno dewan juri' },
  ];
}

/* ---------- Penilaian ---------- */

export interface Kriteria {
  nama: string;
  bobot: number; // persen
}

/** Kriteria & bobot penilaian per kategori lomba. */
export async function ambilKriteria(kategori: string): Promise<Kriteria[]> {
  // TODO: return (await api.get(`/juri/kriteria?kategori=${kategori}`)).data;
  await jeda(300);
  if (kategori === 'kriya') {
    return [
      { nama: 'Estetika', bobot: 35 },
      { nama: 'Ergonomi', bobot: 30 },
      { nama: 'Portofolio', bobot: 35 },
    ];
  }
  return [
    { nama: 'Wiraga', bobot: 30 },
    { nama: 'Wirama', bobot: 30 },
    { nama: 'Wirasa', bobot: 20 },
    { nama: 'Kreativitas', bobot: 20 },
  ];
}

/**
 * Simpan nilai satu karya. `final = true` mengunci nilai (tidak bisa diubah lagi).
 * `nilai` berisi skor 0–100 per kriteria; kriteria yang belum diisi bernilai null.
 */
export async function simpanNilai(noAntrean: string, nilai: Record<string, number | null>, final: boolean) {
  // TODO: return (await api.post(`/juri/penilaian/${noAntrean}`, { nilai, final })).data;
  await jeda(900);
  return { ok: true, noAntrean, final, waktu: new Date() };
}

/** Tautan berkas karya peserta (video, PDF, foto). */
export async function ambilUrlBerkasKarya(noAntrean: string, berkas: string): Promise<string> {
  // TODO: return (await api.get(`/juri/karya/${noAntrean}/berkas?nama=${encodeURIComponent(berkas)}`)).data.url;
  await jeda(400);
  return urlContoh('karya', `${noAntrean}-${berkas.split(' ')[0].toLowerCase()}`);
}

/* ---------- Riwayat & rekap ---------- */

export async function cetakRekapPdf(kategori: string): Promise<string> {
  // TODO: return (await api.post('/juri/rekap/pdf', { kategori })).data.url;
  await jeda(1200);
  return urlContoh('rekap', kategori);
}

export async function ambilUrlBuktiNilai(kode: string): Promise<string> {
  // TODO: return (await api.get(`/juri/riwayat/${encodeURIComponent(kode)}/bukti`)).data.url;
  await jeda(500);
  return urlContoh('bukti-nilai', kode.replace('#', ''));
}

export async function kirimRekapPleno(catatan: string) {
  // TODO: await api.post('/juri/rekap/pleno', { catatan });
  await jeda(1200);
  return { ok: true, waktu: new Date() };
}

/* ---------- Dokumen ---------- */

export type JenisDokumenJuri = 'sk' | 'sertifikat' | 'pakta' | 'panduan-rubrik' | 'sk-disdikbud' | 'audit-log';

export async function ambilUrlDokumenJuri(jenis: JenisDokumenJuri): Promise<string> {
  // TODO: return (await api.get(`/juri/dokumen/${jenis}`)).data.url;
  await jeda(400);
  return urlContoh(jenis);
}

/** Unggah foto profil juri. Mengembalikan URL foto baru. */
export async function unggahFotoJuri(file: File): Promise<string> {
  // TODO: const fd = new FormData(); fd.append('foto', file);
  //       return (await api.post('/juri/profil/foto', fd)).data.url;
  await jeda(800);
  return URL.createObjectURL(file);
}
