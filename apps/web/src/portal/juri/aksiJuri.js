/* Aksi khusus juri (cermin composables/useJuriAksi.ts di mobile). */
import { useNavigate } from 'react-router-dom';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { bukaBantuan } from '../peran.jsx';
import { ambilAkunJuri, setujuiPakta, keluarJuri, ambilJadwal, ambilUrlDokumenJuri } from '@sikarya/services/juriService';

export const TEKS_PAKTA =
  'Saya menyatakan akan menilai secara jujur, objektif, dan netral sesuai rubrik; tidak memiliki konflik ' +
  'kepentingan dengan peserta; serta menjaga kerahasiaan karya dan nilai sampai hasil diumumkan resmi.';

export function useJuri() {
  const a = useAksi();
  const navigate = useNavigate();
  /** Pastikan pakta integritas sudah disetujui. true = boleh menilai. */
  const pastikanPakta = async () => {
    const akun = await a.jalankan('Memeriksa akun juri...', ambilAkunJuri);
    if (!akun) return false;
    if (akun.paktaDisetujui) return true;
    if (!(await a.konfirmasi('Pakta Integritas Penjurian', TEKS_PAKTA, 'Saya Setuju'))) return false;
    return !!(await a.jalankan('Menyimpan persetujuan...', setujuiPakta, 'Pakta integritas disetujui.'));
  };
  const bukaJadwal = async () => {
    const jadwal = await a.jalankan('Memuat jadwal...', ambilJadwal);
    if (!jadwal) return;
    a.info('Jadwal Penjurian', jadwal.length ? jadwal.map((j) => `${j.tanggal} — ${j.kegiatan}`).join('\n') : 'Belum ada jadwal penjurian.');
  };
  const bukaDokumen = async (jenis) => {
    const url = await a.jalankan('Membuka dokumen...', () => ambilUrlDokumenJuri(jenis));
    if (url) a.bukaUrl(url);
  };
  const keluar = async () => {
    if (!(await a.konfirmasi('Keluar dari Portal Juri?', 'Draf penilaian tetap tersimpan. Anda perlu masuk kembali untuk melanjutkan.', 'Keluar', true))) return;
    const r = await a.jalankan('Keluar...', keluarJuri);
    if (r) navigate(RUTE.juri.login, { replace: true });
  };
  return { ...a, pastikanPakta, bukaJadwal, bukaDokumen, keluar, bantuan: () => bukaBantuan(a) };
}
