/*
  Guru › Karya Siswa (versi mobile: GuruKaryaSiswa.vue)  —  /guru/karya?status=
*/
import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  IoAddOutline,
  IoAlertCircle,
  IoArrowUndoOutline,
  IoCheckmarkCircle,
  IoCloudUploadOutline,
  IoColorPaletteOutline,
  IoDocumentTextOutline,
  IoEyeOutline,
  IoFilmOutline,
  IoHardwareChipOutline,
  IoPaperPlane,
  IoRefreshOutline,
  IoShareSocialOutline,
  IoStatsChartOutline,
} from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { RUTE } from '../rute.js';
import { Kerangka, KotakCari } from '../ui.jsx';
import { useGuru } from './aksiGuru.js';
import { tarikKarya, unggahUlangBerkas, ambilUrlBerkas, ambilKaryaSekolah } from '@sikarya/services/guruService';

const LABEL = {
  menunggu: ['Diajukan → Menunggu Verifikasi Dispen', 'amber', IoPaperPlane],
  revisi: ['Perlu Perbaikan / Revisi', 'red', IoAlertCircle],
  dinilai: ['Diterima → Sedang Dinilai Juri', 'green', IoCheckmarkCircle],
};
const FILTER = [
  { key: 'semua', label: 'Semua' },
  { key: 'menunggu', label: 'Menunggu Verifikasi' },
  { key: 'revisi', label: 'Perlu Revisi' },
  { key: 'diterima', label: 'Diterima / Lolos' },
];
function ikon(kategori) {
  const k = (kategori ?? '').toLowerCase();
  if (/film|video|sinema/.test(k)) return IoFilmOutline;
  if (/teknologi|robot|inovasi|lks/.test(k)) return IoHardwareChipOutline;
  if (/seni|kriya|lukis|desain|tari/.test(k)) return IoColorPaletteOutline;
  return IoDocumentTextOutline;
}
const persen = (k) => Math.round(((k.juriSelesai ?? 0) / (k.juriTotal || 1)) * 100);

export default function KaryaSiswaPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = FILTER.some((f) => f.key === params.get('status')) ? params.get('status') : 'semua';
  const [karya, setKarya] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [cari, setCari] = useState('');

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      setKarya(await ambilKaryaSekolah());
    } catch (e) {
      console.error(e);
      a.toast('Gagal memuat karya siswa.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const q = cari.trim().toLowerCase();
  const cocok = (k, f) => (!q || [k.judul, k.siswa, k.nisn, k.kelas, k.kategori].some((x) => (x ?? '').toLowerCase().includes(q))) && (f === 'semua' || (f === 'diterima' ? k.status === 'dinilai' : k.status === f));
  const tampil = karya.filter((k) => cocok(k, filter));

  const lihat = async (k) => {
    const url = await a.jalankan('Membuka berkas...', () => ambilUrlBerkas(k.id));
    if (url) a.bukaUrl(url);
  };
  const tarik = async (k) => {
    if (!(await a.konfirmasi('Tarik pengajuan karya?', `"${k.judul}" akan dibatalkan dari antrean verifikasi Dispen. Tindakan ini tidak bisa dibatalkan.`, 'Tarik Karya', true))) return;
    const r = await a.jalankan('Menarik karya...', () => tarikKarya(k.id), 'Pengajuan karya ditarik.');
    if (r) setKarya((l) => l.filter((x) => x.id !== k.id));
  };
  const unggahUlang = async (k) => {
    const file = await a.pilihBerkas('application/pdf,video/mp4,application/zip,.zip', 500);
    if (!file) return;
    const r = await a.jalankan('Mengunggah berkas perbaikan...', () => unggahUlangBerkas(k.id, file), 'Berkas perbaikan terkirim.');
    if (r) muat();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={cari} onChange={setCari} placeholder="Cari judul, nama siswa, NISN, atau kategori..." className="min-w-64 flex-1" />
        <Button variant="outline" icon={IoRefreshOutline} loading={memuat} onClick={muat}>Muat ulang</Button>
        <Button icon={IoAddOutline} onClick={() => navigate(RUTE.guru.unggah)}>Upload Karya Siswa</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {FILTER.map((f) => (
          <button key={f.key} type="button" onClick={() => setParams(f.key === 'semua' ? {} : { status: f.key }, { replace: true })}
            className={cx('ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold', filter === f.key ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted hover:text-ink')}>
            {f.label} <span className={cx('rounded-full px-1.5 text-xs', filter === f.key ? 'bg-white/20' : 'bg-soft text-navy')}>{karya.filter((k) => cocok(k, f.key)).length}</span>
          </button>
        ))}
      </div>

      {memuat && !karya.length ? (
        <Kerangka />
      ) : !tampil.length ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">{karya.length ? 'Tidak ada karya pada pilihan ini.' : 'Belum ada karya siswa yang diajukan.'}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {tampil.map((k) => {
            const [label, tone, IkonStatus] = LABEL[k.status] ?? LABEL.menunggu;
            const IkonKat = ikon(k.kategori);
            return (
              <Card key={k.id} as="article" className="flex flex-col gap-3">
                <Pill tone={tone} icon={IkonStatus} className="w-fit">{label}</Pill>
                <div className="flex gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-navy"><IkonKat className="size-5" /></span>
                  <div className="min-w-0">
                    <h3 className="font-bold text-ink">{k.judul}</h3>
                    <p className="text-sm text-muted">{k.siswa} • Kelas {k.kelas} • NISN {k.nisn}</p>
                    <small className="text-xs text-subtle">{k.kategori} • Diajukan {k.tanggal}</small>
                  </div>
                </div>
                {k.adaBerkas && k.file && <p className="flex items-center gap-2 truncate rounded-xl bg-surface px-3 py-2 text-xs text-muted"><IoDocumentTextOutline className="shrink-0" /> {k.file}{k.ukuran && ` • ${k.ukuran}`}</p>}
                {k.status === 'revisi' && (
                  <div className="rounded-xl bg-red-50 p-3 text-sm text-red-900">
                    <b>Alasan revisi:</b> {k.alasan || '-'}{k.batas && <small className="mt-1 block text-xs">Batas perbaikan: {k.batas}</small>}
                  </div>
                )}
                {k.status === 'dinilai' && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-muted"><span>Penilaian juri {k.juriSelesai}/{k.juriTotal}</span><b className="text-ink">Skor {k.skor ?? '-'}/100</b></div>
                    <i className="block h-2 overflow-hidden rounded-full bg-surface"><i className="block h-full rounded-full bg-emerald-500" style={{ width: `${persen(k)}%` }} /></i>
                  </div>
                )}
                <div className="mt-auto flex flex-wrap gap-2 border-t border-line-soft pt-3">
                  {k.adaBerkas && <Button variant="soft" size="sm" icon={IoEyeOutline} onClick={() => lihat(k)}>Lihat Berkas</Button>}
                  {k.status === 'menunggu' && <Button variant="danger" size="sm" icon={IoArrowUndoOutline} onClick={() => tarik(k)}>Tarik</Button>}
                  {k.status === 'revisi' && <Button size="sm" icon={IoCloudUploadOutline} onClick={() => unggahUlang(k)}>Unggah Perbaikan</Button>}
                  {k.status === 'dinilai' && (
                    <Button variant="ghost" size="sm" icon={IoStatsChartOutline}
                      onClick={() => a.info('Rubrik Penilaian', `Skor sementara: ${k.skor ?? '-'}/100. Penilaian: ${k.juriSelesai} dari ${k.juriTotal} juri selesai (${persen(k)}%). Rincian rubrik per kriteria akan tampil setelah semua juri selesai menilai.`)}>
                      Rubrik
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" icon={IoShareSocialOutline} onClick={() => a.bagikan(k.judul, `${k.siswa} (Kelas ${k.kelas}) • ${k.kategori} • Skor ${k.skor ?? '-'}/100`)}>Bagikan</Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
