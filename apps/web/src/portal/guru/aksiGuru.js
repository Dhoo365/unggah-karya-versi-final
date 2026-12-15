/* Aksi khusus guru (cermin composables/useGuruAksi.ts di mobile). */
import { useNavigate } from 'react-router-dom';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { bukaBantuan } from '../peran.jsx';
import { keluarAkun, ambilUrlDokumen } from '@sikarya/services/guruService';

export const TUJUAN_STATUS_GURU = {
  disetujui: RUTE.guru.beranda,
  menunggu: RUTE.guru.statusAkun,
  perbaikan: RUTE.guru.perbaikan,
  ditolak: RUTE.guru.ditolak,
};

export function useGuru() {
  const a = useAksi();
  const navigate = useNavigate();
  const keluar = async () => {
    if (!(await a.konfirmasi('Keluar dari Portal Guru?', 'Anda perlu masuk kembali untuk mengakses data.', 'Keluar', true))) return;
    const r = await a.jalankan('Keluar...', keluarAkun);
    if (r) navigate(RUTE.guru.login, { replace: true });
  };
  const bukaDokumen = async (jenis, id = '') => {
    const url = await a.jalankan('Membuka dokumen...', () => ambilUrlDokumen(jenis, id));
    if (url) a.bukaUrl(url);
  };
  return { ...a, keluar, bukaDokumen, bantuan: () => bukaBantuan(a) };
}
