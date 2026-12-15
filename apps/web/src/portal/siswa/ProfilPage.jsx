/*
  Siswa › Profil Saya (versi mobile: SiswaProfil.vue)  —  /siswa/profil
*/
import { useNavigate } from 'react-router-dom';
import {
  IoBookOutline,
  IoChatbubblesOutline,
  IoCheckmarkCircle,
  IoDownloadOutline,
  IoHelpBuoyOutline,
  IoKeyOutline,
  IoLockClosedOutline,
  IoLogoWhatsapp,
  IoPersonOutline,
  IoRibbonOutline,
  IoSchoolOutline,
} from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { useAkun, inisial } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { useData } from '../ui.jsx';
import { GrupAksi, KartuProfil, TombolKeluar } from '../bersama/profil.jsx';
import { useSiswa } from './aksiSiswa.js';
import { ambilKaryaSaya, ambilSertifikatPrestasi } from '@sikarya/services/siswaService';
import { cetakPortofolio } from '@sikarya/lib/portofolio';
import { PesanError } from '@sikarya/lib/supabase';

const LABEL_STATUS = { aktif: 'Akun Terverifikasi', menunggu: 'Menunggu Verifikasi', perbaikan: 'Perlu Perbaikan Data', ditolak: 'Akun Tidak Disetujui' };
const fmtLahir = (t) => (t ? new Date(t + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-');

export default function ProfilPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const { data } = useData(async () => {
    const [karya, sertifikat] = await Promise.all([ambilKaryaSaya().catch(() => []), ambilSertifikatPrestasi().catch(() => [])]);
    return { karya, sertifikat };
  }, []);
  const karya = data?.karya ?? [];
  const prestasiValid = (data?.sertifikat ?? []).filter((s) => s.status === 'valid');
  const pembimbing = karya.find((x) => x.namaGuru);

  const unduhPdf = () => {
    try {
      cetakPortofolio(akun, karya, prestasiValid);
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal menyiapkan portofolio.', 'danger');
    }
  };
  const pusatBantuan = async () => {
    const p = await a.pilihMenu('Pusat Bantuan & Panduan Siswa', [
      { text: 'Panduan Unggah Berkas Karya (PDF)', value: 'panduan' },
      { text: 'Validasi Sertifikat Prestasi', value: 'validasi' },
      { text: 'Helpdesk Dikda Sulut', value: 'helpdesk' },
    ]);
    if (p === 'panduan') a.bukaDokumen('panduan');
    else if (p === 'validasi') navigate(RUTE.siswa.prestasi);
    else if (p === 'helpdesk') a.bantuan();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <KartuProfil
          inisial={inisial(akun?.nama ?? 'S')}
          nama={akun?.nama || 'Memuat...'}
          label={LABEL_STATUS[akun?.status] ?? ''}
          ikonLabel={IoCheckmarkCircle}
          data={[
            ['NISN', akun?.nisn],
            ['Sekolah', akun?.sekolah],
            ['Jenjang / Kelas', [akun?.jenjang, akun?.kelas && `Kelas ${akun.kelas}`].filter(Boolean).join(' • ')],
            ['Tanggal Lahir', fmtLahir(akun?.tanggalLahir)],
            akun?.jenisKelamin && ['Jenis Kelamin', akun.jenisKelamin],
            ['Email', akun?.email],
            ['WhatsApp', akun?.wa],
          ]}
        >
          <p className="flex items-center gap-2 text-xs text-subtle"><IoLockClosedOutline /> Data dikunci setelah diverifikasi guru pembimbing. Hubungi operator sekolah untuk perubahan.</p>
        </KartuProfil>

        <section className="grid gap-4 sm:grid-cols-3">
          {[
            [prestasiValid.length, 'Prestasi Terverifikasi', RUTE.siswa.prestasi],
            [karya.length, 'Karya Diajukan', RUTE.siswa.karya],
            [karya.filter((k) => k.status === 'penjurian').length, 'Lomba Sedang Diikuti', RUTE.siswa.karya],
          ].map(([n, l, ke]) => (
            <button key={l} type="button" onClick={() => navigate(ke)} className="ui-press rounded-2xl border border-line-soft bg-white p-5 text-left shadow-sm hover:border-navy/30">
              <strong className="block text-3xl text-navy">{n}</strong><small className="text-sm text-muted">{l}</small>
            </button>
          ))}
        </section>

        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between"><strong className="text-ink">Guru Pembimbing Terhubung</strong>{pembimbing && <Pill tone="green">Aktif</Pill>}</div>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-soft text-navy"><IoPersonOutline className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{pembimbing?.namaGuru ?? 'Belum ada guru pembimbing'}</p>
                <small className="text-xs text-muted">{pembimbing ? `${pembimbing.nipGuru ? `NIP. ${pembimbing.nipGuru} • ` : ''}Pembimbing ${akun?.sekolah ?? ''}` : 'Terisi otomatis dari karya yang Anda kirim'}</small>
              </div>
              <Button variant="soft" size="sm" icon={IoLogoWhatsapp} onClick={a.hubungiGuru}>Chat</Button>
            </div>
          </Card>
          <Card className="space-y-3">
            <div className="flex items-center justify-between"><strong className="text-ink">Sertifikat & Prestasi</strong><Pill tone="amber" icon={IoRibbonOutline}>{prestasiValid.length} Piagam</Pill></div>
            <small className="line-clamp-2 block text-sm text-muted">{prestasiValid.length ? prestasiValid.slice(0, 3).map((p) => p.judul).join(' • ') : 'Belum ada sertifikat terverifikasi'}</small>
            <Button variant="outline" size="sm" onClick={() => navigate(RUTE.siswa.karya)}>Lihat hasil & sertifikat</Button>
          </Card>
        </div>

        <Card className="flex flex-wrap items-center gap-4 bg-gradient-to-r from-navy to-primary text-white">
          <IoSchoolOutline className="size-10 shrink-0 text-gold" />
          <div className="min-w-0 flex-1">
            <strong className="block">Cetak E-Portofolio Lengkap</strong>
            <p className="text-sm text-white/75">Dokumen PDF resmi berisi karya, hasil lomba, dan prestasi terverifikasi Dikda Sulut.</p>
          </div>
          <Button variant="gold" icon={IoDownloadOutline} onClick={unduhPdf}>Unduh PDF</Button>
        </Card>
      </div>

      <aside className="space-y-6">
        <GrupAksi
          judul="Pusat Bantuan & Pengaturan"
          items={[
            { label: 'Keamanan & Ubah Kata Sandi', ket: 'Kata sandi akun portal siswa', icon: IoKeyOutline, onClick: () => navigate(RUTE.siswa.ubahSandi) },
            { label: 'Pusat Bantuan & Panduan Siswa', ket: 'Tata cara unggah berkas karya dan juknis lomba', icon: IoBookOutline, onClick: pusatBantuan },
            { label: 'Hubungi Admin / Operator Sekolah', ket: `Bantuan perubahan data siswa ${akun?.sekolah ?? ''}`, icon: IoChatbubblesOutline, onClick: a.hubungiOperator },
            { label: 'Helpdesk Dikda Sulut', ket: 'Kendala teknis aplikasi', icon: IoHelpBuoyOutline, onClick: a.bantuan },
          ]}
        />
        <TombolKeluar onClick={a.keluar} label="Keluar dari Akun SIKARYA" />
        <p className="text-center text-xs text-subtle">SIKARYA Dikda Sulut v1.0.0</p>
      </aside>
    </div>
  );
}
