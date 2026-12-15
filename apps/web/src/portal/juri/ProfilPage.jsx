/*
  Juri › Profil (versi mobile: JuriProfil.vue)  —  /juri/profil
*/
import { useNavigate } from 'react-router-dom';
import { IoCheckmarkCircle, IoCopyOutline, IoDocumentLockOutline, IoDocumentTextOutline, IoHammerOutline, IoHelpCircleOutline, IoKeyOutline, IoReaderOutline } from 'react-icons/io5';
import { Pill } from '../../components/ui/index.js';
import { inisial, useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { salinTeks, useData } from '../ui.jsx';
import { GrupAksi, KartuProfil, TombolKeluar } from '../bersama/profil.jsx';
import { formUbahSandi } from '../admin/ProfilPage.jsx';
import { TEKS_PAKTA, useJuri } from './aksiJuri.js';
import { ambilAntrean, setujuiPakta } from '@sikarya/services/juriService';

const fmtTgl = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' });

export default function ProfilPage() {
  const a = useJuri();
  const navigate = useNavigate();
  const { akun, muatUlang } = useAkun();
  const { data: karya } = useData(() => ambilAntrean().catch(() => []), [], []);
  const dinilai = (karya ?? []).filter((x) => x.final).length;
  const antrean = (karya ?? []).length - dinilai;

  const aksiPakta = async () => {
    if (akun?.paktaDisetujui) return a.info('Pakta Integritas', `${TEKS_PAKTA}\n\nDisetujui pada ${fmtTgl(akun.paktaDisetujui)}.`);
    if (!(await a.konfirmasi('Pakta Integritas Penjurian', TEKS_PAKTA, 'Saya Setuju'))) return;
    const r = await a.jalankan('Menyimpan persetujuan...', setujuiPakta, 'Pakta integritas disetujui.');
    if (r) muatUlang();
  };
  const infoSk = () =>
    a.info('SK Penugasan', akun?.nomorSk ? `Anda ditetapkan sebagai dewan juri berdasarkan SK No. ${akun.nomorSk}. Salinan SK dapat dibuka dari menu dokumen atau diminta ke admin SIKARYA.` : 'Nomor SK penugasan Anda belum dicatat admin.');

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <KartuProfil
          inisial={inisial(akun?.nama ?? 'J')}
          nama={akun?.nama || 'Dewan Juri'}
          label={akun?.peran || 'Juri'}
          ikonLabel={IoHammerOutline}
          aksi={akun?.paktaDisetujui ? <Pill tone="green" icon={IoCheckmarkCircle}>Pakta Integritas Aktif</Pill> : <Pill tone="amber">Pakta belum disetujui</Pill>}
          data={[
            ['NIP / ID Juri', <span key="n" className="inline-flex items-center gap-1">{akun?.nomor || '-'} {akun?.nomor && <button type="button" aria-label="Salin ID" onClick={() => salinTeks(akun.nomor, a.toast, 'NIP / ID disalin.')} className="text-subtle hover:text-navy"><IoCopyOutline /></button>}</span>],
            ['Instansi', akun?.instansi],
            ['Bidang keahlian', akun?.bidangKeahlian],
            ['Email', akun?.email],
            ['Status akun', akun?.aktif === false ? 'Dinonaktifkan' : 'Aktif'],
          ]}
        />
        <section className="grid grid-cols-3 gap-4">
          {[[dinilai, 'Karya Dinilai', RUTE.juri.riwayat], [antrean, 'Antrean Karya', RUTE.juri.antrean], [akun?.paktaDisetujui ? 'Ya' : 'Belum', 'Pakta Disetujui', null]].map(([v, l, to]) => (
            <button key={l} type="button" onClick={() => (to ? navigate(to) : aksiPakta())} className="ui-press rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
              <b className="block text-3xl text-navy">{v}</b><small className="text-sm text-muted">{l}</small>
            </button>
          ))}
        </section>
      </div>
      <aside className="space-y-6">
        <GrupAksi
          judul="Dokumen & Keamanan"
          items={[
            { label: 'SK Penugasan Dewan Juri', ket: akun?.nomorSk ? `No. ${akun.nomorSk}` : 'Nomor SK belum dicatat admin', icon: IoDocumentTextOutline, onClick: infoSk },
            { label: 'Pakta Integritas Penjurian', ket: akun?.paktaDisetujui ? `Disetujui ${fmtTgl(akun.paktaDisetujui)}` : 'Wajib disetujui sebelum menilai', icon: IoDocumentLockOutline, tone: akun?.paktaDisetujui ? 'green' : undefined, onClick: aksiPakta },
            { label: 'Keamanan Akun', ket: 'Ubah kata sandi login juri', icon: IoKeyOutline, onClick: () => formUbahSandi(a) },
          ]}
        />
        <GrupAksi
          judul="Dokumen Resmi"
          items={[
            { label: 'Panduan Rubrik Penilaian', icon: IoReaderOutline, onClick: () => a.bukaDokumen('panduan-rubrik') },
            { label: 'Salinan SK Penugasan', icon: IoDocumentTextOutline, onClick: () => a.bukaDokumen('sk') },
            { label: 'Pusat Bantuan', ket: 'Helpdesk Dikda Sulut', icon: IoHelpCircleOutline, onClick: a.bantuan },
          ]}
        />
        <TombolKeluar onClick={a.keluar} label="Keluar dari Portal Juri" />
      </aside>
    </div>
  );
}
