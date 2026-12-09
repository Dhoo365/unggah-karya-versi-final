import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import { keluarAdmin } from '../services/adminService';
import { bukaMenuSamping } from './useMenuSamping';

/**
 * Id pengumuman yang detailnya dibuka saat halaman Kelola Pengumuman tampil berikutnya
 * (diisi form setelah terbit / simpan draf / edit). 0 = tidak ada.
 */
export const detailPengumumanBerikut = { id: 0 };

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
  pengumuman: '/admin/pengumuman',
  pengumumanBaru: '/admin/pengumuman/baru',
  sertifikat: '/admin/sertifikat',
  juri: '/juri',
  juriBaru: '/admin/juri/baru',
  kriteria: '/kriteria',
  peserta: '/adminverifikasi?tab=sertifikat',
  sekolah: '/admin/sekolah',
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
    if (!r) return;
    ionRouter.navigate(ADMIN_ROUTES.login, 'root', 'replace');
  }

  /** Avatar di pojok kanan atas: buka menu samping (profil + navigasi lengkap). */
  function bukaMenuAkun() {
    bukaMenuSamping('admin');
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
