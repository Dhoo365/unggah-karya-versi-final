import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import { keluarAdmin } from '../services/adminService';

/**
 * Alamat halaman admin. SESUAIKAN dengan path di src/router/index.ts.
 * Halaman yang belum dibuat tetap aman: tombolnya menampilkan pesan "belum tersedia".
 */
export const ADMIN_ROUTES = {
  login: '/pilihlogin', // portal pilih peran (logout & kembali ke halaman masuk)
  portal: '/pilihlogin', // pilih peran untuk masuk
  dashboard: '/beranda',
  verifikasi: '/adminverifikasi',
  lomba: '/admin/lomba',
  lombaBaru: '/admin/lomba/baru',
  juri: '/juri',
  kriteria: '/kriteria',
  peserta: '/peserta',
  talenta: '/talenta',
  laporan: '/admin/laporan',
  pengaturan: '/adminprofil',
  profil: '/adminprofil',
  notifikasi: '/notifikasi',
};

/**
 * Aksi bersama untuk halaman admin.
 * Memakai ulang fungsi bantu dari useGuruAksi (toast, konfirmasi, formAlert, jalankan, dll.)
 * dan menambahkan versi khusus admin untuk navigasi & keluar.
 */
export function useAdminAksi() {
  const g = useGuruAksi();
  const ionRouter = useIonRouter();

  function kembali(fallback = ADMIN_ROUTES.dashboard) {
    g.kembali(fallback);
  }

  function bukaNotifikasi() {
    g.buka('/notifikasi', 'Halaman notifikasi');
  }

  async function keluar() {
    const ok = await g.konfirmasi(
      'Keluar dari Portal Admin?',
      'Sesi administrator akan diakhiri dan tercatat di log audit.',
      'Keluar',
      true,
    );
    if (!ok) return;
    const r = await g.jalankan('Keluar...', keluarAdmin);
    if (r) ionRouter.navigate(ADMIN_ROUTES.login, 'root', 'replace');
  }

  /** Menu akun di pojok kanan atas. */
  async function bukaMenuAkun() {
    const p = await g.pilihMenu('Akun Administrator', [
      { text: 'Profil & Keamanan Akun', value: 'pengaturan' },
      { text: 'Pusat Bantuan', value: 'bantuan' },
      { text: 'Keluar Portal Admin', value: 'keluar', danger: true },
    ]);
    if (p === 'pengaturan') g.buka(ADMIN_ROUTES.profil, 'Profil admin');
    else if (p === 'bantuan') g.bukaBantuan();
    else if (p === 'keluar') keluar();
  }

  /** Unduh berkas lewat tautan (di HP dibuka oleh browser / penampil PDF). */
  function unduhUrl(url: string, namaFile: string) {
    const a = document.createElement('a');
    a.href = url;
    a.download = namaFile;
    a.target = '_blank';
    a.rel = 'noopener';
    a.click();
  }

  return { ...g, kembali, bukaNotifikasi, keluar, bukaMenuAkun, unduhUrl };
}
