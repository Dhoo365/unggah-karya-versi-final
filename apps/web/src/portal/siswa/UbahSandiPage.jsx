/*
  Siswa › Ubah Kata Sandi (versi mobile: SiswaUbahSandi.vue)  —  /siswa/ubah-sandi
*/
import { useNavigate } from 'react-router-dom';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import UbahSandi from '../bersama/UbahSandi.jsx';
import { useSiswa } from './aksiSiswa.js';
import { ubahSandiSiswa, kirimResetSandi } from '@sikarya/services/siswaService';

export default function UbahSandiPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const lupa = async () => {
    const d = await a.formAlert(
      'Lupa Kata Sandi',
      [{ name: 'nisn', type: 'text', label: 'NISN (10 digit)', value: akun?.nisn ?? '' }],
      'Kirim Tautan',
      (v) => (/^\d{10}$/.test((v.nisn ?? '').trim()) ? '' : 'NISN harus 10 digit angka.'),
      'Tautan atur ulang kata sandi akan dikirim ke email dan WhatsApp yang terdaftar.'
    );
    if (!d) return;
    await a.jalankan('Mengirim tautan...', () => kirimResetSandi(d.nisn.trim()), 'Tautan atur ulang terkirim. Periksa email / WhatsApp Anda.');
  };
  return (
    <UbahSandi
      a={a}
      simpan={ubahSandiSiswa}
      identitas={[['Nama', akun?.nama], ['NISN', akun?.nisn], ['Sekolah', akun?.sekolah], akun?.kelas && ['Kelas', akun.kelas]]}
      onLupa={lupa}
      onSelesai={() => navigate(RUTE.siswa.profil)}
      onBantuan={a.hubungiOperator}
    />
  );
}
