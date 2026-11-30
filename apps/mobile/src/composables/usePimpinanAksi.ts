import { ref } from 'vue';
import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import {
  keluarPimpinan,
  ambilNotifikasiPimpinan,
  ambilAgendaPimpinan,
  ambilUrlDokumenPimpinan,
  ambilDasbor,
  progresLomba,
  ambilAkunPimpinan,
  inisialNama,
} from '../services/pimpinanService';
import type { JenisDokumenPimpinan } from '../services/pimpinanService';

/**
 * Alamat halaman pimpinan. SESUAIKAN dengan path di src/router/index.js.
 */
export const PIMPINAN_ROUTES = {
  login: '/loginpimpinan',
  portal: '/pilihakun',
  eksekutif: '/eksekutif',
  lomba: '/pantaulomba',
  prestasi: '/prestasi',
  profil: '/profilpimpinan',
};

/** Inisial nama pimpinan yang login (untuk avatar di pojok kanan atas), dimuat sekali. */
const inisialAkun = ref('');
let inisialDimuat = false;
function muatInisial() {
  if (inisialDimuat) return;
  inisialDimuat = true;
  ambilAkunPimpinan()
    .then((a) => (inisialAkun.value = inisialNama(a.nama)))
    .catch(() => (inisialDimuat = false));
}

/**
 * Aksi bersama untuk halaman pimpinan (hanya pemantauan).
 * Memakai ulang fungsi bantu dari useGuruAksi (toast, konfirmasi, formAlert, jalankan, dll.).
 */
export function usePimpinanAksi() {
  const g = useGuruAksi();
  const ionRouter = useIonRouter();
  muatInisial();

  function kembali(fallback = PIMPINAN_ROUTES.eksekutif) {
    g.kembali(fallback);
  }

  async function bukaNotifikasi() {
    const daftar = await g.jalankan('Memuat notifikasi...', ambilNotifikasiPimpinan);
    if (!daftar) return;
    if (!daftar.length) return g.toast('Belum ada hal yang perlu perhatian.');
    const p = await g.pilihMenu('Perlu Perhatian', daftar.map((n) => ({ text: n.judul, value: n.tujuan })));
    if (p) g.buka(p);
  }

  async function bukaAgenda() {
    const agenda = await g.jalankan('Memuat agenda...', ambilAgendaPimpinan);
    if (!agenda) return;
    if (!agenda.length) return g.toast('Belum ada agenda lomba mendatang.');
    await g.pilihMenu('Agenda Lomba', agenda.map((a) => ({ text: `${a.waktu} — ${a.kegiatan}`, value: '' })));
  }

  async function bukaDokumen(jenis: JenisDokumenPimpinan) {
    const url = await g.jalankan('Membuka dokumen...', () => ambilUrlDokumenPimpinan(jenis));
    if (url) g.bukaUrl(url);
  }

  async function keluar() {
    const ok = await g.konfirmasi('Keluar dari Portal Eksekutif?', 'Sesi Anda akan diakhiri.', 'Keluar', true);
    if (!ok) return;
    const r = await g.jalankan('Keluar...', keluarPimpinan);
    if (r) {
      inisialAkun.value = '';
      inisialDimuat = false;
    }
    if (r) ionRouter.navigate(PIMPINAN_ROUTES.login, 'root', 'replace');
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

  /** Tampilkan progres penilaian tiap juri untuk satu lomba (baca-saja). */
  async function pantauJuri(idLomba: number) {
    const d = await g.jalankan('Memuat status juri...', () => ambilDasbor());
    if (!d) return;
    const l = d.lomba.find((x) => x.id === idLomba);
    if (!l) return g.toast('Lomba tidak ditemukan.', 'warning');
    if (!l.juri.length) return g.info(`Dewan Juri • ${l.nama}`, 'Belum ada juri yang ditugaskan untuk lomba ini.');
    await g.pilihMenu(
      `Dewan Juri • ${l.nama} (${progresLomba(l)}% karya tuntas)`,
      l.juri.map((j) => ({
        text: `${j.nama} — ${j.total ? `${j.selesai}/${j.total} karya dikunci` : 'belum ada karya valid'}`,
        value: '',
      })),
    );
  }

  return { ...g, kembali, bukaNotifikasi, bukaAgenda, bukaDokumen, keluar, bukaMenuAkun, pantauJuri, inisialAkun };
}
