/*
  Siswa › Karya Saya & Hasil (versi mobile: SiswaHasilLomba.vue + PanelKaryaSiswa.vue)  —  /siswa/karya
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoAddOutline,
  IoAlertCircleOutline,
  IoCheckmarkCircle,
  IoCheckmarkCircleOutline,
  IoChevronBackOutline,
  IoChevronDownOutline,
  IoChevronForwardOutline,
  IoCloseCircleOutline,
  IoCloseOutline,
  IoCreateOutline,
  IoDocumentAttachOutline,
  IoDocumentTextOutline,
  IoEllipseOutline,
  IoFlagOutline,
  IoHelpCircleOutline,
  IoHourglassOutline,
  IoInformationCircleOutline,
  IoLinkOutline,
  IoMedalOutline,
  IoPrintOutline,
  IoRadioButtonOnOutline,
  IoRibbonOutline,
  IoSchoolOutline,
  IoShieldCheckmarkOutline,
  IoTimeOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { AREA, INPUT, Kerangka, KotakCari } from '../ui.jsx';
import { useSiswa } from './aksiSiswa.js';
import { ambilKaryaSaya, laporKesalahanSertifikat, ajukanEditKarya, ambilGuruPembimbing, ambilUrlBerkasKarya, pastikanSertifikatSaya } from '@sikarya/services/siswaService';
import { cetakPortofolio } from '@sikarya/lib/portofolio';
import { bukaSertifikat } from '@sikarya/lib/sertifikat';
import { daftarTahap } from '@sikarya/lib/tahapanLomba';
import { fmtTanggal } from '@sikarya/lib/tanggal';
import { namaBerkas, PesanError } from '@sikarya/lib/supabase';

const TABS = [
  { key: 'berjalan', label: 'Sedang Berjalan' },
  { key: 'riwayat', label: 'Riwayat & Hasil' },
  { key: 'semua', label: 'Semua' },
];
const KET_TAB = {
  berjalan: 'Karya pada lomba yang hasilnya belum diumumkan: verifikasi berkas, penjurian, atau menunggu pengumuman.',
  riwayat: 'Lomba yang hasilnya sudah diumumkan, dari yang terbaru. Sertifikat bisa langsung diunduh.',
  semua: 'Semua karya yang pernah Anda kirim sepanjang menjadi peserta.',
};
const PER_HALAMAN = 6;
const TAHAP = {
  verifikasi: { label: 'Verifikasi Berkas', tone: 'amber', ikon: IoShieldCheckmarkOutline, arti: 'Admin sedang memeriksa kelengkapan dan kesesuaian berkas karya.' },
  revisi: { label: 'Perlu Revisi', tone: 'red', ikon: IoAlertCircleOutline, arti: 'Berkas perlu diperbaiki sebelum batas revisi; lihat catatan admin.' },
  ditolak: { label: 'Tidak Lolos Verifikasi', tone: 'red', ikon: IoCloseCircleOutline, arti: 'Berkas tidak memenuhi syarat sehingga karya tidak dinilai juri.' },
  penjurian: { label: 'Dalam Penjurian', tone: 'amber', ikon: IoTimeOutline, arti: 'Berkas lolos verifikasi; dewan juri sedang/akan menilai karya sesuai jadwal penjurian.' },
  menunggu_pengumuman: { label: 'Menunggu Pengumuman', tone: 'blue', ikon: IoHourglassOutline, arti: 'Penjurian selesai; admin merekap nilai semua juri lalu mengumumkan pemenang.' },
  diumumkan: { label: 'Diumumkan', tone: 'blue', ikon: IoMedalOutline, arti: 'Hasil resmi sudah dirilis: nilai, peringkat, dan e-sertifikat tersedia.' },
};
const tahunIni = String(new Date().getFullYear());
const juara = (k) => k.peringkat !== null && k.peringkat >= 1 && k.peringkat <= 3;
const cocokTab = (k, t) => (t === 'semua' ? true : t === 'berjalan' ? k.tahap !== 'diumumkan' : k.tahap === 'diumumkan');
const labelHasil = (k) => (juara(k) ? `Juara ${k.peringkat}` : k.peringkat ? `Peringkat ${k.peringkat}` : 'Peserta');
const fmtWaktu = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';
const formatPengumuman = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA' : 'Belum dijadwalkan');
const baruDiputuskan = (k) => {
  const t = k.pengajuan[0]?.diputuskan;
  return !!t && Date.now() - new Date(t).getTime() < 14 * 864e5;
};
function keteranganTahap(k) {
  const j = k.jadwal;
  switch (k.tahap) {
    case 'verifikasi': return 'Berkas sedang diperiksa admin.';
    case 'revisi': return `Perbaiki lalu unggah ulang berkas.${k.catatanValidasi ? ` Catatan admin: "${k.catatanValidasi}"` : ''}`;
    case 'ditolak': return k.catatanValidasi ? `Catatan admin: "${k.catatanValidasi}"` : 'Karya tidak lolos verifikasi berkas.';
    case 'penjurian':
      return j.mulaiPenjurian
        ? `Penjurian ${fmtTanggal(j.mulaiPenjurian, true)}${j.selesaiPenjurian ? ` – ${fmtTanggal(j.selesaiPenjurian, true)}` : ''}. Pengumuman ${fmtTanggal(j.pengumuman) || 'menyusul'}.`
        : `Pengumuman dijadwalkan ${formatPengumuman(k.tanggalPengumuman)}.`;
    case 'menunggu_pengumuman': return `Hasil diumumkan ${fmtTanggal(j.pengumuman) || 'segera'}. Anda akan mendapat notifikasi otomatis.`;
    default: return `Diumumkan${k.tanggalPengumuman ? ` ${fmtTanggal(k.tanggalPengumuman)}` : ''}.`;
  }
}

export default function KaryaSayaPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const [karya, setKarya] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [tab, setTab] = useState('berjalan');
  const [tahun, setTahun] = useState('semua');
  const [cari, setCari] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [dibuka, setDibuka] = useState(new Set());
  const [dipilihId, setDipilihId] = useState(null);
  const [artiStatus, setArtiStatus] = useState(false);

  const muat = async (awal = false) => {
    if (awal) setMemuat(true);
    try {
      const daftar = await ambilKaryaSaya();
      setKarya(daftar);
      if (awal && daftar.length && !daftar.some((k) => k.tahap !== 'diumumkan')) setTab('riwayat');
    } catch (e) {
      console.error(e);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat karya Anda.', 'danger');
    } finally {
      setMemuat(false);
    }
  };
  useEffect(() => {
    muat(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setHalaman(1), [tab, tahun, cari]);

  const siswa = { nama: akun?.nama ?? '', nisn: akun?.nisn ?? '', sekolah: akun?.sekolah ?? '' };
  const berjalan = karya.filter((k) => k.tahap !== 'diumumkan');
  const jumlahJuara = karya.filter((k) => k.tahap === 'diumumkan' && juara(k)).length;
  const juaraTahunIni = karya.filter((k) => k.tahap === 'diumumkan' && juara(k) && k.tahun === tahunIni).length;
  const daftarTahun = [...new Set(karya.map((k) => k.tahun).filter(Boolean))].sort().reverse();
  const q = cari.trim().toLowerCase();
  const cocokCari = (k) => !q || [k.judulKarya, k.lomba, k.bidang, k.kategori, k.tahun].some((x) => (x ?? '').toLowerCase().includes(q));
  const tersaring = karya.filter((k) => cocokCari(k) && cocokTab(k, tab) && (tahun === 'semua' || k.tahun === tahun)).sort((x, y) => (y.diunggah || '').localeCompare(x.diunggah || ''));
  const jumlahHalaman = Math.max(1, Math.ceil(tersaring.length / PER_HALAMAN));
  const hal = Math.min(halaman, jumlahHalaman);
  const potong = tersaring.slice((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN);
  const dipilih = karya.find((k) => k.idKaryaLomba === dipilihId) ?? null;

  const toggle = (id) => setDibuka((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const unduhSertifikat = async (id) => {
    try {
      // Hanya e-sertifikat milik siswa yang login yang boleh dibuka.
      await pastikanSertifikatSaya(id);
      await bukaSertifikat(id);
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal membuka sertifikat.', 'danger');
    }
  };
  const laporKesalahan = async (k) => {
    if (!k.idSertifikat) return;
    const d = await a.formAlert(
      'Laporkan Kesalahan Sertifikat',
      [{ name: 'pesan', type: 'textarea', label: 'Apa yang keliru?', placeholder: 'Mis. ejaan nama salah, seharusnya "...". Bidang lomba tertulis keliru.' }],
      'Kirim',
      (v) => ((v.pesan ?? '').trim().length < 10 ? 'Jelaskan kesalahannya (minimal 10 karakter).' : ''),
      'Sertifikat Anda tetap bisa diunduh. Laporan ini hanya untuk meminta admin memperbaiki data yang keliru.'
    );
    if (!d) return;
    await a.jalankan('Mengirim laporan...', () => laporKesalahanSertifikat(k.idSertifikat, d.pesan.trim()), 'Laporan terkirim ke admin.');
  };
  const cetak = () => {
    try {
      cetakPortofolio(siswa, karya);
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal menyiapkan portofolio.', 'danger');
    }
  };

  return (
    <div className="space-y-6">
      {/* Profil & capaian */}
      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr_1fr]">
        <Card className="flex items-center gap-4 bg-navy text-white">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-xl font-bold">{siswa.nama.split(' ').map((k) => k[0]).slice(0, 2).join('').toUpperCase()}</span>
          <div className="min-w-0">
            <strong className="block truncate text-lg">{siswa.nama}</strong>
            <small className="block truncate text-white/70">NISN: {siswa.nisn} • {siswa.sekolah}</small>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-xs font-semibold text-emerald-200"><IoCheckmarkCircle /> Diverifikasi Guru</span>
          </div>
        </Card>
        <Card>
          <span className="text-xs font-bold tracking-wide text-subtle uppercase">Total Capaian</span>
          <p><strong className="text-3xl text-ink">{jumlahJuara}</strong> <small className="text-muted">Juara</small></p>
          <small className="text-xs text-muted">Sepanjang menjadi peserta{juaraTahunIni ? ` • ${juaraTahunIni} tahun ${tahunIni}` : ''}</small>
        </Card>
        <Card>
          <span className="text-xs font-bold tracking-wide text-subtle uppercase">Karya Terkirim</span>
          <p><strong className="text-3xl text-ink">{karya.length}</strong> <small className="text-muted">Karya</small></p>
          <small className="text-xs text-muted">{berjalan.length} sedang berjalan • {karya.length - berjalan.length} selesai</small>
        </Card>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={cari} onChange={setCari} placeholder="Cari judul karya, lomba, atau bidang..." className="min-w-64 flex-1" />
        <select className={cx(INPUT, 'w-auto')} value={tahun} onChange={(e) => setTahun(e.target.value)}>
          <option value="semua">Semua tahun</option>
          {daftarTahun.map((t) => <option key={t} value={t}>Tahun {t}</option>)}
        </select>
        <Button variant="outline" icon={IoPrintOutline} onClick={cetak}>Cetak Portofolio (PDF)</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button key={t.key} type="button" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
            className={cx('ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold', tab === t.key ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted hover:text-ink')}>
            {t.label} <span className={cx('rounded-full px-1.5 text-xs', tab === t.key ? 'bg-white/20' : 'bg-soft text-navy')}>{karya.filter((k) => cocokCari(k) && cocokTab(k, t.key)).length}</span>
          </button>
        ))}
        <button type="button" onClick={() => setArtiStatus(true)} className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-navy hover:underline"><IoHelpCircleOutline /> Arti status</button>
      </div>
      <p className="text-sm text-muted">{KET_TAB[tab]}</p>

      {memuat ? (
        <Kerangka baris={3} />
      ) : !tersaring.length ? (
        <Card className="space-y-3 py-12 text-center">
          <p className="text-sm text-muted">{q ? `Tidak ada karya yang cocok dengan “${cari.trim()}”.` : karya.length ? 'Tidak ada karya pada pilihan ini.' : 'Belum ada karya yang dikirim. Pilih lomba dan unggah karya pertama Anda.'}</p>
          {!karya.length && <Button icon={IoAddOutline} onClick={() => navigate(RUTE.siswa.lomba)}>Pilih Lomba</Button>}
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {potong.map((k) => {
            const t = TAHAP[k.tahap] ?? TAHAP.verifikasi;
            const diumumkan = k.tahap === 'diumumkan';
            return (
              <Card key={k.idKaryaLomba} as="article" className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <Pill tone={diumumkan ? (juara(k) ? 'amber' : 'blue') : t.tone} icon={diumumkan && juara(k) ? IoTrophyOutline : t.ikon}>{diumumkan ? labelHasil(k) : t.label}</Pill>
                  <small className="text-xs text-subtle">{[k.kategori, k.tahun].filter(Boolean).join(' • ')}</small>
                </div>
                <div>
                  <h3 className="font-bold text-ink">{k.lomba}</h3>
                  <p className="text-sm text-muted">{k.bidang} • Karya: "{k.judulKarya}"</p>
                </div>
                <p className="rounded-xl bg-surface px-3 py-2 text-sm text-muted">{keteranganTahap(k)}</p>
                {k.pengajuan[0]?.status === 'menunggu' ? (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700"><IoHourglassOutline /> Pengajuan perubahan data sedang diperiksa admin</p>
                ) : k.pengajuan[0] && baruDiputuskan(k) ? (
                  <p className={cx('flex items-center gap-1.5 text-xs font-semibold', k.pengajuan[0].status === 'disetujui' ? 'text-emerald-700' : 'text-red-700')}>
                    {k.pengajuan[0].status === 'disetujui' ? <IoCheckmarkCircleOutline /> : <IoCloseCircleOutline />} Pengajuan perubahan {k.pengajuan[0].status === 'disetujui' ? 'disetujui' : 'ditolak'} admin
                  </p>
                ) : null}
                {diumumkan && (
                  <div className="space-y-3 rounded-xl border border-line-soft p-3">
                    {k.nilai !== null && (
                      <div className="flex items-end justify-between">
                        <span className="text-xs font-bold text-subtle uppercase">Nilai Akhir Dewan Juri</span>
                        <strong className="text-2xl text-navy">{k.nilai} <small className="text-sm text-subtle">/ 100</small></strong>
                      </div>
                    )}
                    {k.catatanJuri && <blockquote className="border-l-4 border-gold pl-3 text-sm text-muted italic">"{k.catatanJuri}"</blockquote>}
                    {k.idSertifikat && (
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant={juara(k) ? 'gold' : 'primary'} icon={IoRibbonOutline} onClick={() => unduhSertifikat(String(k.idSertifikat))}>{juara(k) ? 'Unduh E-Sertifikat Juara' : 'Unduh Sertifikat Partisipasi'}</Button>
                        {juara(k) && k.adaSk && <Button size="sm" variant="outline" icon={IoDocumentTextOutline} onClick={() => a.bukaDokumen('sk-pemenang', String(k.idLomba))}>Lihat SK</Button>}
                        <button type="button" onClick={() => laporKesalahan(k)} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-red-700"><IoFlagOutline /> Laporkan kesalahan sertifikat</button>
                      </div>
                    )}
                  </div>
                )}
                <div className="mt-auto flex flex-wrap gap-2 border-t border-line-soft pt-3">
                  <Button variant="ghost" size="sm" icon={IoChevronDownOutline} onClick={() => toggle(k.idKaryaLomba)}>{dibuka.has(k.idKaryaLomba) ? 'Tutup tahapan' : 'Lihat tahapan lomba'}</Button>
                  <Button variant="soft" size="sm" icon={IoInformationCircleOutline} onClick={() => setDipilihId(k.idKaryaLomba)}>Detail karya</Button>
                </div>
                {dibuka.has(k.idKaryaLomba) && (
                  <ol className="ui-enter space-y-2">
                    {daftarTahap(k.jadwal).map((s) => {
                      const Ikon = s.keadaan === 'selesai' ? IoCheckmarkCircle : s.keadaan === 'berjalan' ? IoRadioButtonOnOutline : IoEllipseOutline;
                      return (
                        <li key={s.kode} className="flex items-start gap-2 text-sm">
                          <Ikon className={cx('mt-0.5 shrink-0', s.keadaan === 'kosong' || s.keadaan === 'nanti' ? 'text-subtle' : 'text-emerald-600')} />
                          <div><b className="text-ink">{s.label}</b> <small className="text-muted">{s.rentang}</small></div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Card>
            );
          })}
        </div>
      )}
      {tersaring.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <small className="text-xs text-subtle">Menampilkan {(hal - 1) * PER_HALAMAN + 1}–{Math.min(hal * PER_HALAMAN, tersaring.length)} dari {tersaring.length} karya • terbaru di atas</small>
          {jumlahHalaman > 1 && (
            <nav className="flex items-center gap-3">
              <Button variant="outline" size="sm" icon={IoChevronBackOutline} disabled={hal === 1} onClick={() => setHalaman(hal - 1)}>Sebelumnya</Button>
              <span className="text-sm font-semibold text-muted">{hal} / {jumlahHalaman}</span>
              <Button variant="outline" size="sm" iconRight={IoChevronForwardOutline} disabled={hal === jumlahHalaman} onClick={() => setHalaman(hal + 1)}>Berikutnya</Button>
            </nav>
          )}
        </div>
      )}

      <Card className="flex flex-wrap items-center gap-4 bg-gold/15">
        <IoSchoolOutline className="size-10 shrink-0 text-navy" />
        <div className="min-w-0 flex-1">
          <strong className="block text-ink">Kebutuhan SNBP & Beasiswa</strong>
          <p className="text-sm text-muted">Sertifikat juara diterbitkan Admin Dikda Sulut dan portofolio dapat dicetak sebagai PDF untuk melengkapi berkas SNBP atau beasiswa.</p>
        </div>
        <Button icon={IoPrintOutline} onClick={cetak}>Cetak Portofolio Prestasi (PDF)</Button>
      </Card>

      <Modal open={artiStatus} onClose={() => setArtiStatus(false)} title="Arti Status Karya" icon={IoHelpCircleOutline} footer={<Button variant="ghost" onClick={() => setArtiStatus(false)}>Tutup</Button>}>
        <ul className="space-y-3">
          {Object.values(TAHAP).map((t) => (
            <li key={t.label} className="flex gap-3"><Pill tone={t.tone} icon={t.ikon} className="shrink-0">{t.label}</Pill><span className="text-sm text-muted">{t.arti}</span></li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">Setelah diumumkan, karya pindah dari "Sedang Berjalan" ke "Riwayat & Hasil".</p>
      </Modal>

      <PanelKarya karya={dipilih} namaSiswa={siswa.nama} onClose={() => setDipilihId(null)} onDiperbarui={() => muat()} />
    </div>
  );
}

/* ---------------- Panel detail karya + pengajuan perubahan ---------------- */
const LABEL_AJU = { menunggu: ['Pengajuan perubahan menunggu admin', 'amber'], disetujui: ['Pengajuan perubahan disetujui', 'green'], ditolak: ['Pengajuan perubahan ditolak', 'red'] };
const LABEL_KOLOM = { judul: 'Judul', deskripsi: 'Deskripsi', tautan_video: 'Tautan', nama_tim: 'Nama tim', anggota_tim: 'Anggota tim', nama_guru: 'Guru pembimbing' };
const teksNilai = (v) => (Array.isArray(v) ? v.join(', ') : String(v ?? ''));
const daftarUbah = (p) => Object.keys(p.dataBaru).filter((k) => LABEL_KOLOM[k]).map((k) => ({ kunci: k, label: LABEL_KOLOM[k], lama: teksNilai(p.dataLama[k]), baru: teksNilai(p.dataBaru[k]) }));

function PanelKarya({ karya, namaSiswa, onClose, onDiperbarui }) {
  const a = useSiswa();
  const [mode, setMode] = useState('detail');
  const [f, setF] = useState({ judul: '', deskripsi: '', tautan: '', namaTim: '', anggota: [], idGuru: 0, alasan: '' });
  const [galat, setGalat] = useState('');
  const [daftarGuru, setDaftarGuru] = useState([]);
  useEffect(() => setMode('detail'), [karya?.idKaryaLomba]);

  const terakhir = karya?.pengajuan[0] ?? null;
  const alasanTerkunci = !karya ? '' : karya.tahap === 'diumumkan' ? 'Hasil lomba sudah diumumkan, data karya tidak dapat diubah lagi.' : terakhir?.status === 'menunggu' ? 'Pengajuan perubahan Anda sedang diperiksa admin.' : '';
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setGalat(''); };
  const bukaBerkas = async (path) => {
    const url = await a.jalankan('Membuka berkas...', () => ambilUrlBerkasKarya(path));
    if (url) a.bukaUrl(url);
  };
  const mulaiEdit = async () => {
    if (!karya || alasanTerkunci) return;
    let guru = daftarGuru;
    if (!guru.length) {
      guru = await ambilGuruPembimbing().catch(() => []);
      setDaftarGuru(guru);
    }
    setF({ judul: karya.judulKarya, deskripsi: karya.deskripsi, tautan: karya.tautan, namaTim: karya.namaTim, anggota: [...karya.anggotaTim], idGuru: guru.find((g) => g.nama === karya.namaGuru)?.id ?? 0, alasan: '' });
    setGalat('');
    setMode('edit');
  };
  const kirim = async () => {
    const k = karya;
    const anggota = f.anggota.map((x) => x.trim()).filter(Boolean);
    const guru = daftarGuru.find((g) => g.id === f.idGuru);
    const ubah = {
      judul: f.judul.trim() !== k.judulKarya ? f.judul.trim() : undefined,
      deskripsi: f.deskripsi.trim() !== k.deskripsi ? f.deskripsi.trim() : undefined,
      tautan: f.tautan.trim() !== k.tautan ? f.tautan.trim() : undefined,
      namaTim: k.jenisPeserta === 'tim' && f.namaTim.trim() !== k.namaTim ? f.namaTim.trim() : undefined,
      anggota: k.jenisPeserta === 'tim' && anggota.join('\n') !== k.anggotaTim.join('\n') ? anggota : undefined,
      idGuru: guru && guru.nama !== k.namaGuru ? guru.id : undefined,
    };
    if (Object.values(ubah).every((v) => v === undefined)) return setGalat('Belum ada data yang diubah.');
    if (ubah.judul !== undefined && !ubah.judul) return setGalat('Judul karya tidak boleh kosong.');
    if (ubah.tautan && !/^https?:\/\//i.test(ubah.tautan)) return setGalat('Tautan harus diawali http:// atau https://.');
    if (ubah.anggota) {
      const n = 1 + ubah.anggota.length;
      if (k.minAnggota && n < k.minAnggota) return setGalat(`Anggota tim minimal ${k.minAnggota} orang (termasuk ketua).`);
      if (k.maksAnggota && n > k.maksAnggota) return setGalat(`Anggota tim maksimal ${k.maksAnggota} orang (termasuk ketua).`);
    }
    if (f.alasan.trim().length < 5) return setGalat('Tuliskan alasan perubahan (minimal 5 karakter).');
    const r = await a.jalankan('Mengirim pengajuan...', () => ajukanEditKarya(k.idKaryaLomba, f.alasan.trim(), ubah), 'Pengajuan terkirim. Admin akan memeriksanya.');
    if (!r) return;
    setMode('detail');
    onDiperbarui();
  };

  return (
    <Modal
      open={!!karya}
      onClose={onClose}
      title={mode === 'detail' ? 'Detail Karya' : 'Ajukan Perubahan Data'}
      subtitle={karya ? `${karya.lomba} • ${karya.bidang}` : ''}
      icon={mode === 'detail' ? IoDocumentTextOutline : IoCreateOutline}
      size="lg"
      footer={
        mode === 'detail' ? (
          <>
            <Button variant="ghost" onClick={onClose}>Tutup</Button>
            <Button icon={IoCreateOutline} disabled={!!alasanTerkunci} onClick={mulaiEdit}>Ajukan perubahan</Button>
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={() => setMode('detail')}>Batal</Button>
            <Button onClick={kirim}>Kirim pengajuan</Button>
          </>
        )
      }
    >
      {karya && mode === 'detail' && (
        <div className="space-y-4">
          {terakhir && (
            <div className={cx('space-y-2 rounded-xl p-3 text-sm', { amber: 'bg-amber-50', green: 'bg-emerald-50', red: 'bg-red-50' }[LABEL_AJU[terakhir.status][1]])}>
              <div className="flex items-center justify-between gap-2"><b className="text-ink">{LABEL_AJU[terakhir.status][0]}</b><small className="text-xs text-muted">{fmtWaktu(terakhir.diputuskan || terakhir.dibuat)}</small></div>
              <ul className="space-y-1">
                {daftarUbah(terakhir).map((u) => <li key={u.kunci} className="text-xs"><span className="font-semibold">{u.label}:</span> <s className="text-muted">{u.lama || '(kosong)'}</s> → <b>{u.baru || '(kosong)'}</b></li>)}
              </ul>
              <p className="text-xs"><b>Alasan:</b> {terakhir.alasan}</p>
              {terakhir.catatanAdmin && <p className="text-xs"><b>Catatan admin:</b> {terakhir.catatanAdmin}</p>}
            </div>
          )}
          <dl className="space-y-3 text-sm">
            <div><dt className="text-xs text-subtle">Judul karya</dt><dd className="font-semibold text-ink">{karya.judulKarya || '-'}</dd></div>
            <div><dt className="text-xs text-subtle">Deskripsi / sinopsis</dt><dd className="whitespace-pre-line text-muted">{karya.deskripsi || '-'}</dd></div>
            {karya.tautan && <div><dt className="text-xs text-subtle">Tautan karya</dt><dd><a href={karya.tautan} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-navy hover:underline"><IoLinkOutline /> {karya.tautan}</a></dd></div>}
            {(karya.berkasUtama || karya.berkasPendukung.length > 0) && (
              <div>
                <dt className="text-xs text-subtle">Berkas</dt>
                <dd className="mt-1 flex flex-wrap gap-2">
                  {karya.berkasUtama && <Button variant="soft" size="sm" icon={IoDocumentAttachOutline} onClick={() => bukaBerkas(karya.berkasUtama)}>{namaBerkas(karya.berkasUtama) || 'Berkas karya'}</Button>}
                  {karya.berkasPendukung.map((b) => <Button key={b.path} variant="outline" size="sm" icon={IoDocumentTextOutline} onClick={() => bukaBerkas(b.path)}>{b.nama}</Button>)}
                </dd>
              </div>
            )}
            {karya.jenisPeserta === 'tim' ? (
              <>
                <div><dt className="text-xs text-subtle">Nama tim</dt><dd className="font-semibold text-ink">{karya.namaTim || '-'}</dd></div>
                <div>
                  <dt className="text-xs text-subtle">Anggota tim ({1 + karya.anggotaTim.length} orang)</dt>
                  <dd><ol className="list-decimal pl-5 text-ink"><li><b>{namaSiswa}</b> <small className="text-subtle">Ketua</small></li>{karya.anggotaTim.map((x, i) => <li key={i}>{x}</li>)}</ol></dd>
                </div>
              </>
            ) : (
              <div><dt className="text-xs text-subtle">Peserta</dt><dd className="text-ink">{namaSiswa} <small className="text-subtle">(perorangan)</small></dd></div>
            )}
            <div><dt className="text-xs text-subtle">Guru pembimbing</dt><dd className="text-ink">{karya.namaGuru || '-'}{karya.nipGuru && <small className="text-subtle"> • NIP/NUPTK {karya.nipGuru}</small>}</dd></div>
            <div><dt className="text-xs text-subtle">Dikirim</dt><dd className="text-ink">{karya.diunggah ? fmtWaktu(karya.diunggah) : '-'}</dd></div>
          </dl>
          <p className={cx('rounded-xl p-3 text-sm', alasanTerkunci ? 'bg-surface text-muted' : 'bg-soft/50 text-navy')}>
            {alasanTerkunci || 'Ada data yang salah? Ajukan perubahan. Admin akan memeriksa dan menyetujui atau menolak pengajuan Anda.'}
          </p>
        </div>
      )}
      {karya && mode === 'edit' && (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); kirim(); }}>
          <p className="flex items-center gap-2 rounded-xl bg-surface p-3 text-xs text-muted"><IoInformationCircleOutline /> Ubah hanya data yang salah. Berkas karya tidak dapat diganti lewat pengajuan ini.</p>
          <label className="block"><span className="text-sm font-semibold text-ink">Judul karya</span><input className={cx(INPUT, 'mt-1.5')} value={f.judul} maxLength={255} onChange={(e) => set('judul', e.target.value)} /></label>
          <label className="block"><span className="text-sm font-semibold text-ink">Deskripsi / sinopsis</span><textarea rows={4} maxLength={5000} className={cx(AREA, 'mt-1.5')} value={f.deskripsi} onChange={(e) => set('deskripsi', e.target.value)} /></label>
          <label className="block"><span className="text-sm font-semibold text-ink">Tautan karya <small className="text-subtle">(opsional)</small></span><input type="url" className={cx(INPUT, 'mt-1.5')} value={f.tautan} placeholder="https://..." onChange={(e) => set('tautan', e.target.value)} /></label>
          {karya.jenisPeserta === 'tim' && (
            <>
              <label className="block"><span className="text-sm font-semibold text-ink">Nama tim</span><input className={cx(INPUT, 'mt-1.5')} value={f.namaTim} maxLength={100} onChange={(e) => set('namaTim', e.target.value)} /></label>
              <div className="space-y-2">
                <span className="text-sm font-semibold text-ink">Anggota tim</span>
                <div className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm"><b>1.</b> {namaSiswa} <small className="text-subtle">Ketua</small></div>
                {f.anggota.map((x, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="w-6 text-sm font-bold text-subtle">{i + 2}.</span>
                    <input className={INPUT} value={x} maxLength={100} placeholder="Nama lengkap anggota" onChange={(e) => set('anggota', f.anggota.map((y, j) => (j === i ? e.target.value : y)))} />
                    <button type="button" aria-label="Hapus anggota" onClick={() => set('anggota', f.anggota.filter((_, j) => j !== i))} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline /></button>
                  </div>
                ))}
                {1 + f.anggota.length < (karya.maksAnggota ?? 10) && <Button variant="ghost" size="sm" icon={IoAddOutline} onClick={() => set('anggota', [...f.anggota, ''])}>Tambah anggota</Button>}
              </div>
            </>
          )}
          <label className="block">
            <span className="text-sm font-semibold text-ink">Guru pembimbing</span>
            <select className={cx(INPUT, 'mt-1.5')} value={f.idGuru} onChange={(e) => set('idGuru', Number(e.target.value))}>
              <option value={0}>{karya.namaGuru || 'Pilih guru pembimbing'}</option>
              {[...daftarGuru].sort((x, y) => x.nama.localeCompare(y.nama)).map((g) => <option key={g.id} value={g.id}>{g.nama}{g.mapel ? ` (${g.mapel})` : ''}</option>)}
            </select>
          </label>
          <label className="block"><span className="text-sm font-semibold text-ink">Alasan perubahan <i className="text-red-600 not-italic">*</i></span><textarea rows={3} maxLength={1000} className={cx(AREA, 'mt-1.5')} value={f.alasan} placeholder="Mis. salah ketik judul, anggota tim kurang satu orang, guru pembimbing keliru." onChange={(e) => set('alasan', e.target.value)} /></label>
          {galat && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{galat}</p>}
        </form>
      )}
    </Modal>
  );
}
