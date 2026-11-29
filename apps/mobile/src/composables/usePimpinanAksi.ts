import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import {
  keluarPimpinan,
  ambilNotifikasiPimpinan,
  ambilAgendaPimpinan,
  tandaTanganiSk,
  kirimNotifJuri,
  ambilUrlDokumenPimpinan,
} from '../services/pimpinanService';
import type { JenisDokumenPimpinan } from '../services/pimpinanService';

/**
 * Alamat halaman pimpinan. SESUAIKAN dengan path di src/router/index.js.
 */
export const PIMPINAN_ROUTES = {
  portal: '/pilihakun', // tujuan setelah keluar (belum ada halaman login pimpinan)
  eksekutif: '/eksekutif',
  lomba: '/pantaulomba',
  prestasi: '/prestasi',
  profil: '/profilpimpinan',
};

/**
 * Aksi bersama untuk halaman pimpinan.
 * Memakai ulang fungsi bantu dari useGuruAksi (toast, konfirmasi, formAlert, jalankan, dll.).
 */
export function usePimpinanAksi() {
  const g = useGuruAksi();
  const ionRouter = useIonRouter();

  function kembali(fallback = PIMPINAN_ROUTES.eksekutif) {
    g.kembali(fallback);
  }

  async function bukaNotifikasi() {
    const daftar = await g.jalankan('Memuat notifikasi...', ambilNotifikasiPimpinan);
    if (!daftar) return;
    if (!daftar.length) return g.toast('Belum ada notifikasi baru.');
    const p = await g.pilihMenu('Notifikasi Pimpinan', daftar.map((n) => ({ text: n.judul, value: n.tujuan })));
    if (p) g.buka(p);
  }

  async function bukaAgenda() {
    const agenda = await g.jalankan('Memuat agenda...', ambilAgendaPimpinan);
    if (!agenda) return;
    await g.pilihMenu('Agenda Pimpinan', agenda.map((a) => ({ text: `${a.waktu} — ${a.kegiatan}`, value: '' })));
  }

  async function bukaDokumen(jenis: JenisDokumenPimpinan) {
    const url = await g.jalankan('Membuka dokumen...', () => ambilUrlDokumenPimpinan(jenis));
    if (url) g.bukaUrl(url);
  }

  async function keluar() {
    const ok = await g.konfirmasi(
      'Keluar dari Portal Eksekutif?',
      'Sesi aman eksekutif akan diakhiri dan tercatat di log audit.',
      'Keluar',
      true,
    );
    if (!ok) return;
    const r = await g.jalankan('Keluar...', keluarPimpinan);
    if (r) ionRouter.navigate(PIMPINAN_ROUTES.portal, 'root', 'replace');
  }

  /** Menu dari avatar di pojok kanan atas. */
  async function bukaMenuAkun() {
    const p = await g.pilihMenu('Akun Pimpinan', [
      { text: 'Profil & Keamanan', value: 'profil' },
      { text: 'Pusat Bantuan', value: 'bantuan' },
      { text: 'Keluar dari Portal Eksekutif', value: 'keluar', danger: true },
    ]);
    if (p === 'profil') g.buka(PIMPINAN_ROUTES.profil, 'Profil pimpinan');
    else if (p === 'bantuan') g.bukaBantuan();
    else if (p === 'keluar') keluar();
  }

  /**
   * Alur tanda tangan elektronik SK: konfirmasi → masukkan PIN 6 digit → kirim.
   * Mengembalikan true jika berhasil.
   */
  async function tandaTanganSk(idSk: string, judulSk: string): Promise<boolean> {
    const isian = await g.formAlert(
      'Tanda Tangan Elektronik',
      [{ name: 'pin', type: 'password', placeholder: 'PIN pengesahan 6 digit', attributes: { inputmode: 'numeric', maxlength: 6 } }],
      'Tanda Tangani',
      (d) => (/^\d{6}$/.test((d.pin ?? '').trim()) ? '' : 'PIN harus 6 digit angka.'),
      `${judulSk}. Dengan memasukkan PIN, Anda mengesahkan dokumen ini secara elektronik melalui BSrE.`,
    );
    if (!isian) return false;
    const r = await g.jalankan(
      'Menandatangani dokumen...',
      () => tandaTanganiSk(idSk, isian.pin.trim()),
      'SK berhasil ditandatangani secara elektronik.',
    );
    return !!r;
  }

  /** Kirim pengingat ke juri suatu lomba (atau 'Semua Lomba'). */
  async function ingatkanJuri(lomba: string) {
    const isian = await g.formAlert(
      'Kirim Notifikasi Juri',
      [
        {
          name: 'pesan',
          type: 'textarea',
          placeholder: 'Pesan untuk juri',
          value: 'Mohon segera menuntaskan penilaian sebelum tenggat. Terima kasih.',
        },
      ],
      'Kirim',
      (d) => ((d.pesan ?? '').trim().length < 10 ? 'Pesan minimal 10 karakter.' : ''),
      `Lomba: ${lomba}`,
    );
    if (!isian) return;
    const r = await g.jalankan('Mengirim notifikasi...', () => kirimNotifJuri(lomba, isian.pesan.trim()));
    if (r) g.toast(`Notifikasi terkirim ke ${r.terkirim} juri.`, 'success');
  }

  return { ...g, kembali, bukaNotifikasi, bukaAgenda, bukaDokumen, keluar, bukaMenuAkun, tandaTanganSk, ingatkanJuri };
}
