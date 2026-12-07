import { computed, nextTick, ref } from 'vue';
import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import { keluarAdmin, ambilAkunAdmin, type AkunAdmin } from '../services/adminService';
import { inisialNama } from '../services/pimpinanService';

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
  pengumumanBaru: '/admin/pengumuman/baru',
  juri: '/juri',
  juriBaru: '/admin/juri/baru',
  kriteria: '/kriteria',
  peserta: '/peserta',
  talenta: '/talenta',
  laporan: '/admin/laporan',
  pengaturan: '/adminprofil',
  profil: '/adminprofil',
  notifikasi: '/notifikasi',
};

/* ---------- Menu samping & akun (dibagi semua halaman admin) ---------- */

/** Menu samping admin (dirender sekali di App.vue). */
export const drawerAdmin = ref(false);
/** Komponen menu baru dipasang setelah pertama kali dibuka (peran lain tidak ikut memuat). */
export const drawerAdminSiap = ref(false);
/** Akun admin yang login, untuk avatar & kepala menu samping. */
export const akunAdmin = ref<AkunAdmin | null>(null);
let akunDimuat = false;

export function muatAkunAdmin(paksa = false) {
  if (akunDimuat && !paksa) return;
  akunDimuat = true;
  ambilAkunAdmin()
    .then((a) => (akunAdmin.value = a))
    .catch(() => (akunDimuat = false));
}

const inisialAkun = computed(() => (akunAdmin.value ? inisialNama(akunAdmin.value.nama) : ''));

/**
 * Aksi bersama untuk halaman admin.
 * Memakai ulang fungsi bantu dari useGuruAksi (toast, konfirmasi, formAlert, jalankan, dll.)
 * dan menambahkan versi khusus admin untuk navigasi & keluar.
 */
export function useAdminAksi() {
  const g = useGuruAksi();
  const ionRouter = useIonRouter();
  muatAkunAdmin();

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
    drawerAdmin.value = false;
    akunAdmin.value = null;
    akunDimuat = false;
    ionRouter.navigate(ADMIN_ROUTES.login, 'root', 'replace');
  }

  /** Avatar di pojok kanan atas: buka menu samping (profil + navigasi lengkap). */
  function bukaMenuAkun() {
    muatAkunAdmin(true);
    drawerAdminSiap.value = true;
    void nextTick(() => (drawerAdmin.value = true));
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

  return { ...g, kembali, bukaNotifikasi, keluar, bukaMenuAkun, unduhUrl, inisialAkun };
}
