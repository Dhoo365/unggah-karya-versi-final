/*
  Guru › Keamanan & Kata Sandi (versi mobile: GuruKataSandi.vue)  —  /guru/kata-sandi
*/
import { useNavigate } from 'react-router-dom';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import UbahSandi from '../bersama/UbahSandi.jsx';
import { useGuru } from './aksiGuru.js';
import { gantiKataSandi, kirimResetSandiGuru } from '@sikarya/services/guruService';

export default function KataSandiPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const lupa = async () => {
    if (!akun?.nuptk) return a.toast('Data akun belum dimuat.', 'warning');
    if (!(await a.konfirmasi('Kirim tautan atur ulang?', `Tautan untuk membuat kata sandi baru dikirim ke ${akun.email || 'email akun ini'}.`, 'Kirim'))) return;
    await a.jalankan('Mengirim tautan...', () => kirimResetSandiGuru(akun.nuptk), 'Tautan atur ulang terkirim. Periksa email Anda.');
  };
  return (
    <UbahSandi
      a={a}
      simpan={gantiKataSandi}
      identitas={[['Nama', akun?.nama], ['NUPTK', akun?.nuptk], ['Sekolah', akun?.sekolah]]}
      onLupa={lupa}
      onSelesai={() => navigate(RUTE.guru.profil)}
      onBantuan={a.bantuan}
      catatan="Akun guru dapat memverifikasi data siswa — jaga kerahasiaan kata sandi Anda."
    />
  );
}
