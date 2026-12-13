import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import {
  keluarSiswa,
  kirimResetSandi,
  ambilUrlDokumenSiswa,
  ambilKontakGuru,
} from '../services/siswaService';
import { urlWa } from '../lib/kontak';
import type { JenisDokumenSiswa, StatusAkunSiswa } from '../services/siswaService';

/**
 * Alamat halaman siswa. SESUAIKAN dengan path di src/router/index.js.
 */
export const SISWA_ROUTES = {
  portal: '/pilihakun',
  login: '/pilihlogin', // portal pilih peran (logout & kembali ke halaman masuk)
  daftar: '/siswaregister',
  verifikasiOtp: '/siswaverifikasi',
  statusMenunggu: '/siswaverifikasistatus',
  statusPerbaikan: '/siswastatusperbaikan',
  statusDitolak: '/siswastatusakunditolak',
  beranda: '/berandasiswa',
  /** Tab Lomba: katalog lomba sebelum formulir unggah. */
  lomba: '/siswalomba',
  unggah: '/unggahkarya',
  hasil: '/siswahasil', // tab "Karya Saya"
  validasi: '/siswavalidasi',
  profil: '/siswaprofil',
  ubahSandi: '/siswaubahsandi',
};

/** Halaman tujuan sesuai status akun. */
export const TUJUAN_STATUS: Record<StatusAkunSiswa, string> = {
  aktif: SISWA_ROUTES.beranda,
  menunggu: SISWA_ROUTES.statusMenunggu,
  perbaikan: SISWA_ROUTES.statusPerbaikan,
  ditolak: SISWA_ROUTES.statusDitolak,
};

/**
 * Aksi bersama untuk halaman siswa.
 * Memakai ulang fungsi bantu dari useGuruAksi (toast, konfirmasi, formAlert, jalankan, dll.).
 */
export function useSiswaAksi() {
  const g = useGuruAksi();
  const ionRouter = useIonRouter();

  function kembali(fallback = SISWA_ROUTES.beranda) {
    g.kembali(fallback);
  }

  /** Pindah halaman tanpa menambah riwayat (dipakai untuk tab bawah & alur status). */
  function ganti(path: string) {
    if (!g.adaRute(path)) return g.toast('Halaman ini belum tersedia.', 'warning');
    ionRouter.navigate(path, 'root', 'replace');
  }

  async function bukaMenu() {
    const p = await g.pilihMenu('Menu Siswa', [
      { text: 'Beranda Lomba', value: SISWA_ROUTES.beranda },
      { text: 'Lomba (Daftar & Unggah Karya)', value: SISWA_ROUTES.lomba },
      { text: 'Karya Saya & Hasil Lomba', value: SISWA_ROUTES.hasil },
      { text: 'Validasi Sertifikat Prestasi', value: SISWA_ROUTES.validasi },
      { text: 'Profil', value: SISWA_ROUTES.profil },
      { text: 'Keluar', value: 'keluar', danger: true },
    ]);
    if (!p) return;
    if (p === 'keluar') return keluar();
    g.buka(p);
  }

  function bukaNotifikasi() {
    g.buka('/notifikasi', 'Halaman notifikasi');
  }

  async function bukaDokumen(jenis: JenisDokumenSiswa, id = '') {
    const url = await g.jalankan('Membuka dokumen...', () => ambilUrlDokumenSiswa(jenis, id));
    if (url) g.bukaUrl(url);
  }

  async function keluar() {
    const ok = await g.konfirmasi('Keluar dari SIKARYA?', 'Anda perlu masuk kembali dengan NISN dan kata sandi.', 'Keluar', true);
    if (!ok) return;
    const r = await g.jalankan('Keluar...', keluarSiswa);
    if (r) ionRouter.navigate(SISWA_ROUTES.login, 'root', 'replace');
  }

  /** Chat WhatsApp guru pembimbing aktif di sekolah siswa (nomor diambil dari database). */
  async function hubungiGuru() {
    const daftar = await g.jalankan('Mencari guru pembimbing...', ambilKontakGuru);
    if (!daftar) return;
    if (!daftar.length) {
      return g.info(
        'Guru Pembimbing',
        'Belum ada guru pembimbing aktif dengan nomor WhatsApp di sekolah Anda. Silakan temui guru pembimbing secara langsung.',
      );
    }
    const pesan = 'Halo Bapak/Ibu, saya siswa peserta lomba SIKARYA. Mohon bantuannya.';
    if (daftar.length === 1) return g.bukaUrl(urlWa(daftar[0]!.wa, pesan));
    const p = await g.pilihMenu(
      'Pilih Guru Pembimbing',
      daftar.map((x) => ({ text: x.mapel ? `${x.nama} (${x.mapel})` : x.nama, value: urlWa(x.wa, pesan) })),
    );
    if (p) g.bukaUrl(p);
  }

  async function hubungiOperator() {
    const p = await g.pilihMenu('Bantuan Data Siswa', [
      { text: 'Chat WhatsApp Guru Pembimbing', value: 'guru' },
      { text: 'Helpdesk Dikda Sulut', value: 'helpdesk' },
    ]);
    if (p === 'helpdesk') g.bukaBantuan();
    else if (p === 'guru') hubungiGuru();
  }

  /** Alur "Lupa kata sandi": minta NISN lalu kirim tautan atur ulang. */
  async function lupaSandi(nisnAwal = '') {
    const isian = await g.formAlert(
      'Lupa Kata Sandi',
      [{ name: 'nisn', type: 'text', placeholder: 'NISN (10 digit)', value: nisnAwal, attributes: { inputmode: 'numeric', maxlength: 10 } }],
      'Kirim Tautan',
      (d) => (/^\d{10}$/.test((d.nisn ?? '').trim()) ? '' : 'NISN harus 10 digit angka.'),
      'Tautan atur ulang kata sandi akan dikirim ke email dan WhatsApp yang terdaftar.',
    );
    if (!isian) return;
    await g.jalankan(
      'Mengirim tautan...',
      () => kirimResetSandi(isian.nisn.trim()),
      'Tautan atur ulang terkirim. Periksa email / WhatsApp Anda.',
    );
  }

  return {
    ...g, kembali, ganti, bukaMenu, bukaNotifikasi, bukaDokumen, keluar, hubungiGuru, hubungiOperator, lupaSandi,
  };
}
