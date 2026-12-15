/*
  Admin › Kelola Pengumuman (versi mobile: AdminPengumuman.vue)  —  /admin/pengumuman?id=
  Daftar berhalaman, saring, detail, edit, terbitkan/tarik, hapus.
*/
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  IoAddOutline,
  IoArrowUndoOutline,
  IoChevronBackOutline,
  IoChevronForwardOutline,
  IoCreateOutline,
  IoDocumentAttachOutline,
  IoMegaphoneOutline,
  IoPeopleOutline,
  IoSendOutline,
  IoTrashOutline,
  IoVideocamOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { KotakCari, Status, useData } from '../ui.jsx';
import { ambilPengumumanAdmin, terbitkanPengumuman, tarikPengumuman, hapusPengumuman, labelPenerima, PENERIMA_PENGUMUMAN } from '@sikarya/services/adminService';
import { hariIniWita } from '@sikarya/lib/tahapanLomba';

const SARING = [
  { key: 'semua', label: 'Semua' },
  { key: 'terbit', label: 'Terbit' },
  { key: 'draf', label: 'Draf' },
  { key: 'arsip', label: 'Diarsipkan' },
];
const LABEL = { terbit: ['Terbit', 'green'], draf: ['Draf', 'amber'], arsip: ['Diarsipkan', 'gray'] };
const PER_HALAMAN = 10;
const SARING_PENERIMA = [{ key: 'semua', label: 'Semua' }, ...PENERIMA_PENGUMUMAN];
/** Diarsipkan = terbit tetapi sudah lewat tanggal tampil. */
const jenis = (p) => (p.status === 'draf' ? 'draf' : p.tampilSampai && p.tampilSampai < hariIniWita() ? 'arsip' : 'terbit');
const fmtTgl = (iso) =>
  new Date(iso.length === 10 ? `${iso}T00:00:00+08:00` : iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' });
const fmtWaktu = (iso) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';

export default function PengumumanPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, memuat, galat, muatUlang } = useData(() => ambilPengumumanAdmin(1000), [], []);
  const semua = data ?? [];
  const [query, setQuery] = useState('');
  const [saring, setSaring] = useState('semua');
  const [untuk, setUntuk] = useState('semua');
  const [halaman, setHalaman] = useState(1);

  const idDipilih = Number(params.get('id')) || 0;
  const dipilih = semua.find((p) => p.id === idDipilih) ?? null;
  const pilih = (p) => setParams(p ? { id: String(p.id) } : {}, { replace: !p });
  useEffect(() => setHalaman(1), [query, saring, untuk]);

  const cocokCari = (p) => {
    const q = query.trim().toLowerCase();
    return (!q || `${p.judul} ${p.ringkasan}`.toLowerCase().includes(q)) && (untuk === 'semua' || p.penerima.includes(untuk));
  };
  const hitung = (s) => semua.filter((p) => cocokCari(p) && (s === 'semua' || jenis(p) === s)).length;
  const tersaring = semua.filter((p) => cocokCari(p) && (saring === 'semua' || jenis(p) === saring));
  const jumlahHalaman = Math.max(1, Math.ceil(tersaring.length / PER_HALAMAN));
  const hal = Math.min(halaman, jumlahHalaman);
  const halamanIni = tersaring.slice((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN);

  const terbitkan = async (p) => {
    const sekolah = p.penerima.includes('siswa') || p.penerima.includes('guru');
    if (!(await a.konfirmasi('Terbitkan pengumuman?', `"${p.judul}" dikirim ke ${labelPenerima(p.penerima)}${sekolah ? ' dan ke email sekolah' : ''}.`, 'Terbitkan'))) return;
    const r = await a.jalankan('Menerbitkan...', () => terbitkanPengumuman(p.id), 'Pengumuman diterbitkan.');
    if (r) muatUlang();
  };
  const tarik = async (p) => {
    const ok = await a.konfirmasi(
      'Tarik ke draf?',
      `"${p.judul}" tidak lagi tampil di portal ${labelPenerima(p.penerima)}. Penerima bisa diubah selama draf. Bila diterbitkan lagi nanti, notifikasi akan terkirim kembali.`,
      'Tarik',
      true
    );
    if (!ok) return;
    const r = await a.jalankan('Menarik pengumuman...', () => tarikPengumuman(p.id), 'Pengumuman dikembalikan menjadi draf.');
    if (r) muatUlang();
  };
  const hapus = async (p) => {
    if (!(await a.konfirmasi('Hapus pengumuman?', `"${p.judul}" beserta lampirannya dihapus permanen.`, 'Hapus', true))) return;
    const r = await a.jalankan('Menghapus...', () => hapusPengumuman(p.id), 'Pengumuman dihapus.');
    if (!r) return;
    pilih(null);
    muatUlang();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={query} onChange={setQuery} placeholder="Cari judul atau isi pengumuman..." className="min-w-64 flex-1" />
        <Button icon={IoAddOutline} onClick={() => navigate(RUTE.admin.pengumumanBaru)}>Buat Pengumuman Baru</Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {SARING.map((s) => (
            <button key={s.key} type="button" onClick={() => setSaring(s.key)}
              className={cx('ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold', saring === s.key ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted hover:text-ink')}>
              {s.label} <b className={cx('rounded-full px-1.5 text-xs', saring === s.key ? 'bg-white/20' : 'bg-soft text-navy')}>{hitung(s.key)}</b>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-subtle uppercase"><IoPeopleOutline /> Penerima</span>
          {SARING_PENERIMA.map((o) => (
            <button key={o.key} type="button" onClick={() => setUntuk(o.key)}
              className={cx('rounded-full px-3 py-1 text-xs font-semibold', untuk === o.key ? 'bg-soft text-navy ring-1 ring-navy/30' : 'text-muted hover:text-navy')}>
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <Status memuat={memuat} galat={galat} kosong={!semua.length} ulang={muatUlang} ikon={IoMegaphoneOutline} pesanKosong='Belum ada pengumuman. Tekan "Buat Pengumuman Baru".'>
        {!tersaring.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Tidak ada pengumuman yang cocok.</p>
        ) : (
          <Card className="divide-y divide-line-soft p-0">
            {halamanIni.map((p) => {
              const [label, tone] = LABEL[jenis(p)];
              return (
                <button key={p.id} type="button" onClick={() => pilih(p)} className="flex w-full items-start gap-4 px-5 py-4 text-left hover:bg-surface/60">
                  <span className={cx('grid size-11 shrink-0 place-items-center rounded-xl', p.status === 'draf' ? 'bg-amber-50 text-amber-700' : 'bg-soft text-navy')}><IoMegaphoneOutline className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <b className="block font-semibold text-ink">{p.judul}</b>
                    <small className="line-clamp-2 block text-sm text-muted">{p.ringkasan || 'Tanpa isi'}</small>
                    <small className="mt-1 flex flex-wrap gap-x-3 text-xs text-subtle">
                      <span className="inline-flex items-center gap-1"><IoPeopleOutline /> {labelPenerima(p.penerima)}</span>
                      <span>{p.status === 'terbit' ? `Terbit ${fmtTgl(p.waktu)}` : `Draf • dibuat ${fmtTgl(p.dibuat)}`}{p.diperbarui && ` • diperbarui ${fmtTgl(p.diperbarui)}`}</span>
                    </small>
                  </span>
                  <Pill tone={tone}>{label}</Pill>
                </button>
              );
            })}
          </Card>
        )}
        {tersaring.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <small className="text-xs text-subtle">Menampilkan {(hal - 1) * PER_HALAMAN + 1}–{Math.min(hal * PER_HALAMAN, tersaring.length)} dari {tersaring.length} pengumuman</small>
            {jumlahHalaman > 1 && (
              <nav className="flex items-center gap-3">
                <Button variant="outline" size="sm" icon={IoChevronBackOutline} disabled={hal === 1} onClick={() => setHalaman(hal - 1)}>Sebelumnya</Button>
                <span className="text-sm font-semibold text-muted">{hal} / {jumlahHalaman}</span>
                <Button variant="outline" size="sm" iconRight={IoChevronForwardOutline} disabled={hal === jumlahHalaman} onClick={() => setHalaman(hal + 1)}>Berikutnya</Button>
              </nav>
            )}
          </div>
        )}
      </Status>

      <Modal
        open={!!dipilih}
        onClose={() => pilih(null)}
        title={dipilih?.judul ?? ''}
        subtitle={dipilih ? LABEL[jenis(dipilih)][0] : ''}
        icon={IoMegaphoneOutline}
        size="lg"
        footer={
          dipilih && (
            <>
              <Button variant="danger" icon={IoTrashOutline} onClick={() => hapus(dipilih)}>Hapus</Button>
              <span className="flex-1" />
              {dipilih.status === 'terbit' ? (
                <Button variant="outline" icon={IoArrowUndoOutline} onClick={() => tarik(dipilih)}>Tarik ke draf</Button>
              ) : (
                <Button variant="soft" icon={IoSendOutline} onClick={() => terbitkan(dipilih)}>Terbitkan</Button>
              )}
              <Button icon={IoCreateOutline} onClick={() => navigate(RUTE.admin.pengumumanUbah(dipilih.id))}>Edit</Button>
            </>
          )
        }
      >
        {dipilih && (
          <div className="space-y-4">
            <p className="text-sm whitespace-pre-line text-ink">{dipilih.ringkasan || 'Pengumuman ini tidak memiliki isi.'}</p>
            {dipilih.tautanRapat && (
              <a href={dipilih.tautanRapat} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-line-soft p-3 hover:bg-surface">
                <IoVideocamOutline className="size-6 text-navy" />
                <span className="min-w-0"><b className="block text-sm text-ink">Tautan rapat daring</b><small className="block truncate text-xs text-muted">{dipilih.tautanRapat}</small></span>
              </a>
            )}
            {dipilih.lampiranUrl && (
              <a href={dipilih.lampiranUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-xl border border-line-soft p-3 hover:bg-surface">
                <IoDocumentAttachOutline className="size-6 text-navy" />
                <span><b className="block text-sm text-ink">{dipilih.namaLampiran || 'Lampiran PDF'}</b><small className="text-xs text-muted">Buka lampiran</small></span>
              </a>
            )}
            <dl className="grid gap-3 rounded-xl bg-surface p-4 text-sm sm:grid-cols-2">
              {[
                ['Dikirim ke', labelPenerima(dipilih.penerima)],
                ['Status', dipilih.status === 'terbit' ? 'Terbit' : 'Draf (belum tampil di portal)'],
                ['Dibuat', fmtWaktu(dipilih.dibuat)],
                dipilih.diterbitkan && ['Diterbitkan', fmtWaktu(dipilih.diterbitkan)],
                dipilih.diperbarui && ['Diperbarui', fmtWaktu(dipilih.diperbarui)],
                ['Tampil sampai', dipilih.tampilSampai ? fmtTgl(dipilih.tampilSampai) : 'Tanpa batas'],
              ].filter(Boolean).map(([k, v]) => (
                <div key={k}><dt className="text-xs text-subtle">{k}</dt><dd className="font-semibold text-ink">{v}</dd></div>
              ))}
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
