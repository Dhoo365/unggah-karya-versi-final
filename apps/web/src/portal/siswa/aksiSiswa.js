/* Aksi khusus siswa (cermin composables/useSiswaAksi.ts di mobile). */
import { useNavigate } from 'react-router-dom';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { bukaBantuan } from '../peran.jsx';
import { ambilKontakGuru, keluarSiswa, ambilUrlDokumenSiswa } from '@sikarya/services/siswaService';
import { urlWa } from '@sikarya/lib/kontak';

export const TUJUAN_STATUS = {
  aktif: RUTE.siswa.beranda,
  menunggu: RUTE.siswa.statusAkun,
  perbaikan: RUTE.siswa.perbaikan,
  ditolak: RUTE.siswa.ditolak,
};

export function useSiswa() {
  const a = useAksi();
  const navigate = useNavigate();

  /** Chat WhatsApp guru pembimbing aktif di sekolah siswa. */
  const hubungiGuru = async () => {
    const daftar = await a.jalankan('Mencari guru pembimbing...', ambilKontakGuru);
    if (!daftar) return;
    if (!daftar.length)
      return a.info('Guru Pembimbing', 'Belum ada guru pembimbing aktif dengan nomor WhatsApp di sekolah Anda. Silakan temui guru pembimbing secara langsung.');
    const pesan = 'Halo Bapak/Ibu, saya siswa peserta lomba SIKARYA. Mohon bantuannya.';
    if (daftar.length === 1) return a.bukaUrl(urlWa(daftar[0].wa, pesan));
    const p = await a.pilihMenu('Pilih Guru Pembimbing', daftar.map((x) => ({ text: x.mapel ? `${x.nama} (${x.mapel})` : x.nama, value: urlWa(x.wa, pesan) })));
    if (p) a.bukaUrl(p);
  };

  const hubungiOperator = async () => {
    const p = await a.pilihMenu('Bantuan Data Siswa', [
      { text: 'Chat WhatsApp Guru Pembimbing', value: 'guru' },
      { text: 'Helpdesk Dikda Sulut', value: 'helpdesk' },
    ]);
    if (p === 'helpdesk') bukaBantuan(a);
    else if (p === 'guru') hubungiGuru();
  };

  const keluar = async () => {
    if (!(await a.konfirmasi('Keluar dari SIKARYA?', 'Anda perlu masuk kembali dengan NISN dan kata sandi.', 'Keluar', true))) return;
    const r = await a.jalankan('Keluar...', keluarSiswa);
    if (r) navigate(RUTE.siswa.login, { replace: true });
  };

  const bukaDokumen = async (jenis, id = '') => {
    const url = await a.jalankan('Membuka dokumen...', () => ambilUrlDokumenSiswa(jenis, id));
    if (url) a.bukaUrl(url);
  };

  return { ...a, hubungiGuru, hubungiOperator, keluar, bukaDokumen, bantuan: () => bukaBantuan(a) };
}
