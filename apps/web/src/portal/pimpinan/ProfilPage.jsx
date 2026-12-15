/*
  Pimpinan › Profil (versi mobile: ProfilPimpinan.vue)  —  /pimpinan/profil
*/
import { useNavigate } from 'react-router-dom';
import { IoBarChartOutline, IoBookOutline, IoBriefcaseOutline, IoDocumentOutline, IoEyeOutline, IoHeadsetOutline, IoKeyOutline, IoSchoolOutline, IoTrophyOutline } from 'react-icons/io5';
import { Pill } from '../../components/ui/index.js';
import { useAksi } from '../aksi.js';
import { inisial, useAkun } from '../Portal.jsx';
import { bukaBantuan } from '../peran.jsx';
import { RUTE } from '../rute.js';
import { useData } from '../ui.jsx';
import { GrupAksi, KartuProfil, TombolKeluar } from '../bersama/profil.jsx';
import { formUbahSandi } from '../admin/ProfilPage.jsx';
import { ambilDasbor } from '@sikarya/services/pimpinanService';

export default function ProfilPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const { akun, keluar } = useAkun();
  const { data: d } = useData(() => ambilDasbor().catch(() => null), []);
  const s = d?.sekolah ?? [];
  const stats = [
    { value: d?.lombaTotal ?? 0, label: 'Lomba Terpantau', icon: IoDocumentOutline, to: RUTE.pimpinan.lomba },
    { value: (d?.sertifikatValid ?? 0) + (d?.sertifikatPemenang ?? 0), label: 'Sertifikat', icon: IoTrophyOutline, to: RUTE.pimpinan.prestasi },
    { value: `${s.filter((x) => x.karya > 0).length}/${s.length}`, label: 'Sekolah Peserta', icon: IoSchoolOutline, to: RUTE.pimpinan.lomba },
  ];

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <KartuProfil
          inisial={inisial(akun?.nama ?? 'P')}
          nama={akun?.nama || 'Pimpinan'}
          label={akun?.jabatan || 'Pimpinan'}
          ikonLabel={IoBriefcaseOutline}
          aksi={<Pill tone="blue" icon={IoEyeOutline}>Akses Pemantauan (baca-saja)</Pill>}
          data={[['NIP', akun?.nomor || '-'], ['Satuan Kerja', akun?.unit || '-'], ['Email', akun?.email || '-'], akun?.wa && ['WhatsApp', akun.wa]]}
        />
        <section className="grid grid-cols-3 gap-4">
          {stats.map((x) => (
            <button key={x.label} type="button" onClick={() => navigate(x.to)} className="ui-press rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
              <x.icon className="size-6 text-navy" />
              <b className="mt-2 block text-2xl text-ink">{x.value}</b><small className="text-sm text-muted">{x.label}</small>
            </button>
          ))}
        </section>
      </div>
      <aside className="space-y-6">
        <GrupAksi
          judul="Keamanan & Akses"
          items={[
            { label: 'Ubah Kata Sandi', ket: 'Ganti kata sandi akun pimpinan', icon: IoKeyOutline, onClick: () => formUbahSandi(a) },
            { label: 'Akses Pemantauan', ket: 'Baca-saja; perubahan data oleh admin', icon: IoEyeOutline, onClick: () => a.info('Akses Pemantauan', 'Akun pimpinan bersifat baca-saja: Anda dapat memantau lomba, progres juri, partisipasi sekolah, dan bank talenta. Perubahan data dilakukan oleh admin SIKARYA.') },
            { label: 'Laporan Prestasi', ket: 'Sekolah berprestasi, juara, dan tren peserta', icon: IoBarChartOutline, onClick: () => navigate(RUTE.pimpinan.laporan) },
          ]}
        />
        <GrupAksi
          judul="Bantuan"
          items={[
            { label: 'Helpdesk SIKARYA', ket: 'WhatsApp, email, atau telepon tim teknis', icon: IoHeadsetOutline, onClick: () => bukaBantuan(a) },
            {
              label: 'Panduan Portal Pimpinan',
              ket: 'Cara membaca data pemantauan',
              icon: IoBookOutline,
              onClick: () => a.info('Panduan Portal Pimpinan', 'Beranda: ringkasan peserta per sekolah dan dewan juri. Pantau Lomba: progres validasi berkas dan penilaian juri per lomba. Prestasi: bank talenta dan rekomendasi hasil kurasi admin. Laporan: sekolah berprestasi, daftar juara, dan tren peserta. Semua angka diambil langsung dari database SIKARYA; tekan "Muat ulang" untuk data terbaru.'),
            },
          ]}
        />
        <TombolKeluar onClick={keluar} label="Keluar dari Portal Pimpinan" />
      </aside>
    </div>
  );
}
