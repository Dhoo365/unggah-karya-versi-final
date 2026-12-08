import { useRouter } from 'vue-router';
import {
  useIonRouter,
  toastController,
  alertController,
  actionSheetController,
  loadingController,
} from '@ionic/vue';
import type { AlertInput } from '@ionic/vue';
import { opsiHelpdesk, PESAN_HELPDESK_KOSONG } from '../lib/kontak';
import { alertCircle, checkmarkCircle, closeCircle, informationCircle } from 'ionicons/icons';
import {
  masukKartu, keluarKartu, masukSheet, keluarSheet, masukToast, keluarToast, rayakan,
} from './useAnimasi';
import { ambilSiswaAktif, unggahKarya, keluarAkun, ambilBidangDibuka } from '../services/guruService';
import { PesanError } from '../lib/supabase';

/**
 * Alamat halaman guru. SESUAIKAN dengan path di src/router/index.ts.
 * Halaman yang belum dibuat tetap aman: tombolnya menampilkan pesan "belum tersedia".
 */
export const GURU_ROUTES = {
  beranda: '/berandaguru',
  siswa: '/datasiswa',
  kelolaStatus: (nisn: string) => `/gurukelolastatus?nisn=${nisn}`,
  karya: '/karyasiswa',
  lomba: '/kataloglomba',
  profil: '/guruprofil',
  pengumuman: '/gurupengumuman',
  notifikasi: '/notifikasi',
  riwayat: '/guru/riwayat',
  sertifikat: '/guru/sertifikat',
  keamanan: '/gurukatasandi',
  kontak: '/gurukontak',
  panduan: '/gurupanduan',
  riwayatSiswa: (nisn: string) => `/gururiwayatsiswa?nisn=${nisn}`,
  unggahKarya: '/guruunggahkarya',
  verifikasiSiswa: '/guruverifikasisiswa',
  daftar: '/gurupendaftaran',
  statusMenunggu: '/gurustatusakun',
  statusPerbaikan: '/gurustatusperbaikan',
  statusDitolak: '/guruditolak',
  login: '/pilihlogin', // portal pilih peran (logout & kembali ke halaman masuk)
};

type Warna = 'success' | 'danger' | 'warning' | 'medium' | 'primary';

const IKON_TOAST: Partial<Record<Warna, string>> = {
  success: checkmarkCircle,
  danger: closeCircle,
  warning: alertCircle,
  primary: informationCircle,
};

/** Animasi kartu dialog yang dipakai semua alert. */
const ANIMASI_KARTU = { enterAnimation: masukKartu, leaveAnimation: keluarKartu };

/**
 * Proses yang dianggap "aksi besar": jika berhasil, ditutup dengan kartu sukses (centang + percikan),
 * bukan toast biasa. Dicocokkan dengan awal pesan loading di jalankan().
 */
const AKSI_BESAR = /^(Mengirim|Mengunggah|Menandatangani|Mendaftarkan|Menerbitkan|Mengunci|Mengesahkan|Memfinalisasi|Membuat lomba)/;

export function useGuruAksi() {
  const router = useRouter();
  const ionRouter = useIonRouter();

  /* ---------- Umpan balik ---------- */

  async function toast(message: string, color: Warna = 'medium') {
    const t = await toastController.create({
      message,
      duration: 2400,
      position: 'bottom',
      icon: IKON_TOAST[color],
      cssClass: ['sk-toast', `sk-toast--${color}`],
      enterAnimation: masukToast,
      leaveAnimation: keluarToast,
      swipeGesture: 'vertical',
    });
    await t.present();
  }

  async function konfirmasi(header: string, message: string, ok = 'Ya', bahaya = false): Promise<boolean> {
    const a = await alertController.create({
      header,
      message,
      cssClass: ['sk-alert', bahaya ? 'sk-alert--danger' : 'sk-alert--confirm'],
      ...ANIMASI_KARTU,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        { text: ok, role: 'confirm', cssClass: bahaya ? 'alert-btn-danger' : '' },
      ],
    });
    await a.present();
    const { role } = await a.onDidDismiss();
    return role === 'confirm';
  }

  async function info(header: string, message: string) {
    const a = await alertController.create({
      header,
      message,
      cssClass: ['sk-alert', 'sk-alert--info'],
      ...ANIMASI_KARTU,
      buttons: ['Mengerti'],
    });
    await a.present();
  }

  /**
   * Form singkat di dalam alert. `validasi` mengembalikan pesan error (form tetap terbuka) atau ''.
   * Hasil: objek isian, atau null jika dibatalkan.
   */
  async function formAlert(
    header: string,
    inputs: AlertInput[],
    ok = 'Simpan',
    validasi?: (d: Record<string, string>) => string,
    message?: string,
  ): Promise<Record<string, string> | null> {
    let hasil: Record<string, string> | null = null;
    const a = await alertController.create({
      header,
      message,
      inputs,
      cssClass: ['sk-alert', 'sk-alert--form'],
      ...ANIMASI_KARTU,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: ok,
          handler: (d: Record<string, string>) => {
            const err = validasi?.(d) ?? '';
            if (err) {
              toast(err, 'danger');
              return false;
            }
            hasil = d;
            return true;
          },
        },
      ],
    });
    await a.present();
    await a.onDidDismiss();
    return hasil;
  }

  /** Pilih satu dari beberapa opsi (radio). */
  async function pilihRadio(header: string, opsi: { label: string; value: string }[], ok = 'Pilih') {
    let hasil: string | null = null;
    const a = await alertController.create({
      header,
      cssClass: ['sk-alert', 'sk-alert--pilih'],
      ...ANIMASI_KARTU,
      inputs: opsi.map((o, i) => ({ type: 'radio', label: o.label, value: o.value, checked: i === 0 })),
      buttons: [
        { text: 'Batal', role: 'cancel' },
        { text: ok, handler: (v: string) => { hasil = v; } },
      ],
    });
    await a.present();
    await a.onDidDismiss();
    return hasil as string | null;
  }

  /** Pilih beberapa opsi sekaligus (checkbox). Mengembalikan null bila dibatalkan. */
  async function pilihCentang(header: string, opsi: { label: string; value: string; checked?: boolean }[], ok = 'Simpan') {
    let hasil: string[] | null = null;
    const a = await alertController.create({
      header,
      cssClass: ['sk-alert', 'sk-alert--pilih'],
      ...ANIMASI_KARTU,
      inputs: opsi.map((o) => ({ type: 'checkbox', label: o.label, value: o.value, checked: !!o.checked })),
      buttons: [
        { text: 'Batal', role: 'cancel' },
        { text: ok, handler: (v: string[]) => { hasil = v; } },
      ],
    });
    await a.present();
    await a.onDidDismiss();
    return hasil as string[] | null;
  }

  /** Menu pilihan dari bawah layar. */
  async function pilihMenu(header: string, opsi: { text: string; value: string; danger?: boolean }[]) {
    const s = await actionSheetController.create({
      header,
      cssClass: 'sk-sheet',
      enterAnimation: masukSheet,
      leaveAnimation: keluarSheet,
      buttons: [
        ...opsi.map((o) => ({ text: o.text, role: o.danger ? 'destructive' : undefined, data: o.value })),
        { text: 'Batal', role: 'cancel' },
      ],
    });
    await s.present();
    const { data, role } = await s.onDidDismiss();
    return role === 'cancel' || role === 'backdrop' ? null : (data as string | null);
  }

  /**
   * Jalankan proses async dengan loading + pesan sukses/gagal.
   * `opsi.rayakan`: tampilkan kartu sukses beranimasi. Jika tidak diisi, otomatis aktif untuk
   * aksi besar (kirim, unggah, tanda tangan, daftar, terbitkan, kunci) — lihat AKSI_BESAR.
   */
  async function jalankan<T>(
    pesan: string,
    fn: () => Promise<T>,
    sukses?: string,
    opsi: { rayakan?: boolean } = {},
  ): Promise<T | null> {
    const l = await loadingController.create({
      message: pesan,
      spinner: 'crescent',
      cssClass: 'sk-loading',
      ...ANIMASI_KARTU,
    });
    await l.present();
    try {
      const r = await fn();
      if (sukses) {
        const besar = opsi.rayakan ?? AKSI_BESAR.test(pesan);
        await l.dismiss();
        if (besar) rayakan('Berhasil!', sukses);
        else await toast(sukses, 'success');
      }
      return r;
    } catch (e) {
      console.error(e);
      await toast(e instanceof PesanError ? e.message : 'Terjadi kesalahan. Silakan coba lagi.', 'danger');
      return null;
    } finally {
      await l.dismiss();
    }
  }

  /* ---------- Navigasi & berkas ---------- */

  /** Pindah halaman. Jika rute belum terdaftar di router, tampilkan pesan. */
  /** Cek apakah alamat terdaftar di router. */
  function adaRute(path: string) {
    const r = router.resolve(path);
    return r.matched.length > 0 && !r.matched.some((m) => m.path.includes(':pathMatch'));
  }

  function buka(path: string, nama = 'Halaman ini') {
    if (!adaRute(path)) {
      toast(`${nama} belum tersedia.`, 'warning');
      return;
    }
    ionRouter.navigate(path, 'forward', 'push');
  }

  /**
   * Kembali ke halaman sebelumnya. Jika tidak ada riwayat (mis. halaman dibuka langsung / setelah refresh),
   * pindah ke `fallback`; jika `fallback` belum terdaftar di router, ke beranda guru, lalu ke '/'.
   */
  /** Halaman masuk / portal / onboarding: tombol kembali di dalam aplikasi tidak boleh mundur ke sini. */
  const HALAMAN_MASUK = /^\/(pilihlogin|masuk|onboarding\d?|pilihakun|adminlogin|loginjuri|loginguru|siswalogin|loginpimpinan)(\?|$)/i;

  function kembali(fallback = GURU_ROUTES.beranda) {
    if (ionRouter.canGoBack()) {
      ionRouter.back();
      return;
    }
    // Setelah halaman dimuat ulang, riwayat browser bisa menunjuk ke halaman login sebelumnya.
    // Jangan mundur ke sana (terasa seperti "keluar sendiri"); pakai halaman tujuan cadangan.
    const sebelum = window.history.state?.back;
    if (typeof sebelum === 'string' && sebelum && !HALAMAN_MASUK.test(sebelum)) {
      router.back();
      return;
    }
    const tujuan = [fallback, GURU_ROUTES.beranda].find(adaRute) ?? '/';
    ionRouter.navigate(tujuan, 'back', 'replace');
  }

  function bukaUrl(url: string) {
    window.open(url, '_blank', 'noopener');
  }

  /** Pilih berkas dari perangkat. Mengembalikan null jika batal / terlalu besar. */
  function pilihBerkas(accept: string, maksMB: number): Promise<File | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept;
      input.onchange = () => {
        const f = input.files?.[0] ?? null;
        if (f && f.size > maksMB * 1024 * 1024) {
          toast(`Ukuran berkas maksimal ${maksMB} MB.`, 'danger');
          resolve(null);
          return;
        }
        resolve(f);
      };
      input.addEventListener('cancel', () => resolve(null));
      input.click();
    });
  }

  async function bagikan(title: string, text: string, url = window.location.href) {
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${title}\n${text}\n${url}`);
      toast('Tautan disalin ke papan klip.', 'success');
    } catch {
      /* dibatalkan pengguna */
    }
  }

  /* ---------- Aksi bersama ---------- */

  async function bukaMenuGuru() {
    const p = await pilihMenu('Menu Guru', [
      { text: 'Beranda', value: GURU_ROUTES.beranda },
      { text: 'Data Siswa', value: GURU_ROUTES.siswa },
      { text: 'Verifikasi Akun Siswa', value: GURU_ROUTES.verifikasiSiswa },
      { text: 'Karya Siswa', value: GURU_ROUTES.karya },
      { text: 'Katalog Lomba', value: GURU_ROUTES.lomba },
      { text: 'Profil', value: GURU_ROUTES.profil },
      { text: 'Keluar', value: 'keluar', danger: true },
    ]);
    if (!p) return;
    if (p === 'keluar') return keluar();
    buka(p);
  }

  function bukaNotifikasi() {
    buka(GURU_ROUTES.notifikasi, 'Halaman notifikasi');
  }

  async function bukaBantuan() {
    const opsi = opsiHelpdesk();
    if (!opsi.length) return info('Pusat Bantuan', PESAN_HELPDESK_KOSONG);
    const p = await pilihMenu('Pusat Bantuan Dikda Sulut', opsi);
    if (p) bukaUrl(p);
  }

  async function keluar() {
    const ok = await konfirmasi('Keluar dari Portal Guru?', 'Anda perlu masuk kembali untuk mengakses data.', 'Keluar', true);
    if (!ok) return;
    const r = await jalankan('Keluar...', keluarAkun);
    if (r) ionRouter.navigate(GURU_ROUTES.login, 'root', 'replace');
  }

  /** Alur upload karya baru: pilih siswa → pilih lomba/bidang → isi judul → pilih berkas → kirim. */
  async function uploadKaryaBaru(onBerhasil?: (d: { judul: string; nisn: string; kategori: string; file: File }) => void) {
    const siswa = await jalankan('Memuat data siswa...', ambilSiswaAktif);
    if (!siswa?.length) return;

    const nisn = await pilihRadio(
      'Pilih Siswa',
      siswa.map((s) => ({ label: `${s.nama} (${s.kelas})`, value: s.nisn })),
      'Lanjut',
    );
    if (!nisn) return;

    const bidang = await jalankan('Memuat lomba...', ambilBidangDibuka);
    if (!bidang) return;
    if (!bidang.length) return toast('Belum ada lomba yang sedang dibuka.', 'warning');
    const idBidang = await pilihRadio(
      'Pilih Lomba / Bidang',
      bidang.map((b) => ({ label: `${b.lomba} • ${b.bidang}`, value: String(b.idBidang) })),
      'Lanjut',
    );
    if (!idBidang) return;
    const dipilih = bidang.find((b) => String(b.idBidang) === idBidang)!;

    const isian = await formAlert(
      'Data Karya',
      [{ name: 'judul', type: 'text', placeholder: 'Judul karya' }],
      'Pilih Berkas',
      (d) => ((d.judul ?? '').trim().length < 5 ? 'Judul minimal 5 karakter.' : ''),
      `${dipilih.lomba} • ${dipilih.bidang}`,
    );
    if (!isian) return;

    // Batas Storage 50 MB per berkas; video besar sebaiknya lewat tautan di formulir lengkap.
    const file = await pilihBerkas('video/mp4,application/pdf,application/zip,.zip', 50);
    if (!file) return;

    const data = {
      judul: isian.judul.trim(), kategori: `${dipilih.lomba} • ${dipilih.bidang}`, idBidang: dipilih.idBidang, nisn, file,
    };
    const r = await jalankan('Mengunggah karya...', () => unggahKarya(data), 'Karya berhasil diajukan.');
    if (r) onBerhasil?.(data);
  }

  return {
    toast, konfirmasi, info, formAlert, pilihRadio, pilihMenu, jalankan, rayakan,
    buka, adaRute, pilihCentang, kembali, bukaUrl, pilihBerkas, bagikan,
    bukaMenuGuru, bukaNotifikasi, bukaBantuan, keluar, uploadKaryaBaru,
  };
}
