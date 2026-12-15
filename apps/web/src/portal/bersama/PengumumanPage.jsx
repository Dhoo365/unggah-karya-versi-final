/*
  Baca pengumuman untuk guru, siswa, juri, pimpinan (versi mobile: GuruPengumuman.vue)  —  /{peran}/pengumuman?id=
  RLS hanya mengembalikan pengumuman terbit yang ditujukan ke peran pembaca.
*/
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  IoArchiveOutline,
  IoBriefcaseOutline,
  IoCalendarOutline,
  IoCheckmark,
  IoChevronForwardOutline,
  IoDocumentAttachOutline,
  IoDownloadOutline,
  IoHammerOutline,
  IoMegaphoneOutline,
  IoPersonOutline,
  IoSchoolOutline,
  IoVideocamOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { useAkun } from '../Portal.jsx';
import { KotakCari, Status, useData } from '../ui.jsx';
import { ambilPengumumanGuru } from '@sikarya/services/guruService';
import { fmtTanggal } from '@sikarya/lib/tanggal';
import { hariIniWita } from '@sikarya/lib/tahapanLomba';

const PERAN = {
  guru: { label: 'Khusus guru pembimbing', untuk: 'guru pembimbing', icon: IoSchoolOutline },
  siswa: { label: 'Untuk siswa', untuk: 'siswa', icon: IoPersonOutline },
  juri: { label: 'Untuk dewan juri', untuk: 'dewan juri', icon: IoHammerOutline },
  pimpinan: { label: 'Untuk pimpinan', untuk: 'pimpinan', icon: IoBriefcaseOutline },
};
const KATEGORI = [
  { key: 'semua', label: 'Semua', icon: IoCheckmark },
  { key: 'baru', label: '7 Hari Terakhir', icon: IoCalendarOutline },
  { key: 'lampiran', label: 'Ada Lampiran', icon: IoDocumentAttachOutline },
  { key: 'rapat', label: 'Rapat Daring', icon: IoVideocamOutline },
  { key: 'arsip', label: 'Arsip', icon: IoArchiveOutline },
];
const baru = (iso) => Date.now() - new Date(iso).getTime() < 7 * 24 * 3600 * 1000;
const kedaluwarsa = (p) => !!p.tampilSampai && p.tampilSampai < hariIniWita();
const fmtWaktu = (iso) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';

export default function PengumumanPage() {
  const a = useAksi();
  const { peran: kodePeran } = useAkun();
  const peran = PERAN[kodePeran] ?? PERAN.guru;
  const [params, setParams] = useSearchParams();
  const { data, memuat, galat, muatUlang } = useData(ambilPengumumanGuru, [], []);
  const semua = data ?? [];
  const [kategori, setKategori] = useState('semua');
  const [cari, setCari] = useState('');
  const [sorot, setSorot] = useState(0);

  const idDetail = Number(params.get('id')) || 0;
  const detail = semua.find((p) => p.id === idDetail) ?? null;
  const bukaDetail = (p) => setParams(p ? { id: String(p.id) } : {}, { replace: !p });

  // Dibuka dari notifikasi (?id=…): pindah ke kategori yang benar & sorot sebentar.
  useEffect(() => {
    if (!detail) return;
    setKategori(kedaluwarsa(detail) ? 'arsip' : 'semua');
    setSorot(detail.id);
    const t = setTimeout(() => setSorot(0), 2500);
    return () => clearTimeout(t);
  }, [detail?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = cari.trim().toLowerCase();
  const daftar = semua.filter((p) => !q || [p.judul, p.isi, p.ringkasan, p.namaLampiran].some((x) => (x ?? '').toLowerCase().includes(q)));
  const aktif = daftar.filter((p) => !kedaluwarsa(p));
  const tampil =
    kategori === 'arsip' ? daftar.filter(kedaluwarsa)
      : kategori === 'baru' ? aktif.filter((p) => baru(p.waktu))
        : kategori === 'lampiran' ? aktif.filter((p) => p.lampiran)
          : kategori === 'rapat' ? aktif.filter((p) => p.tautanRapat)
            : aktif;

  return (
    <div className="space-y-5">
      <section className="flex items-center gap-5 rounded-3xl bg-navy p-6 text-white">
        <span className="hidden size-16 shrink-0 place-items-center rounded-2xl bg-white/10 sm:grid"><IoMegaphoneOutline className="size-8 text-gold" /></span>
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-gold uppercase"><peran.icon /> {peran.label}</span>
          <h2 className="mt-1 text-2xl font-bold">Pengumuman Lomba Tingkat Kota Manado</h2>
          <p className="mt-1 text-sm text-white/75">Edaran, jadwal, dan informasi yang diterbitkan Admin Dikda Sulut untuk {peran.untuk} tampil di sini secara otomatis.</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={cari} onChange={setCari} placeholder="Cari judul atau isi pengumuman..." className="min-w-64 flex-1" />
      </div>
      <div className="flex flex-wrap gap-2">
        {KATEGORI.map((k) => (
          <button key={k.key} type="button" aria-selected={kategori === k.key} onClick={() => setKategori(k.key)}
            className={cx('ui-press inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold', kategori === k.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>
            <k.icon className="size-4" /> {k.label}
          </button>
        ))}
      </div>

      <Status memuat={memuat} galat={galat} kosong={!semua.length} ulang={muatUlang} ikon={IoMegaphoneOutline} pesanKosong="Belum ada pengumuman yang diterbitkan admin.">
        {!tampil.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
            {q ? `Tidak ada pengumuman yang cocok dengan “${cari.trim()}”.` : 'Belum ada pengumuman pada kategori ini.'}
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {tampil.map((item) => (
              <Card key={item.id} as="article" id={`pengumuman-${item.id}`} tabIndex={0} onClick={() => bukaDetail(item)} onKeyDown={(e) => e.key === 'Enter' && bukaDetail(item)}
                aria-label={`Lihat detail pengumuman ${item.judul}`}
                className={cx('flex cursor-pointer flex-col gap-3 transition hover:border-navy/30 hover:shadow-md', sorot === item.id && 'ring-4 ring-gold/60')}>
                <div className="flex items-center justify-between gap-2">
                  <Pill tone={baru(item.waktu) ? 'green' : 'blue'}>{baru(item.waktu) ? 'Terbaru' : 'Pengumuman'}</Pill>
                  <time className="text-xs text-subtle">{fmtTanggal(item.waktu)}{item.diperbarui && ' • Diperbarui'}</time>
                </div>
                <h3 className="text-lg font-bold text-ink">{item.judul}</h3>
                {item.tampilSampai && <small className="text-xs text-muted">{kedaluwarsa(item) ? 'Diarsipkan' : 'Berlaku'} s.d. {fmtTanggal(item.tampilSampai)}</small>}
                <p className="text-xs font-semibold text-navy">Admin Dikda Sulut</p>
                {item.isi && <p className="line-clamp-3 text-sm text-muted">{item.isi}</p>}
                {item.lampiran && (
                  <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
                    <span className="grid size-10 place-items-center rounded-lg bg-red-100 text-xs font-bold text-red-700">PDF</span>
                    <div className="min-w-0 flex-1"><strong className="block truncate text-sm text-ink">{item.namaLampiran || 'Lampiran pengumuman'}</strong><small className="text-xs text-muted">Lampiran resmi</small></div>
                    <Button variant="white" size="sm" icon={IoDownloadOutline} onClick={(e) => { e.stopPropagation(); a.bukaUrl(item.lampiran); }}>Unduh</Button>
                  </div>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 pt-1">
                  {item.tautanRapat ? (
                    <Button variant="soft" size="sm" icon={IoVideocamOutline} onClick={(e) => { e.stopPropagation(); a.bukaUrl(item.tautanRapat); }}>Buka Tautan Rapat</Button>
                  ) : <span />}
                  <span className="inline-flex items-center text-sm font-bold text-navy">Lihat detail <IoChevronForwardOutline /></span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Status>

      <Modal open={!!detail} onClose={() => bukaDetail(null)} title={detail?.judul ?? ''} subtitle="Diterbitkan oleh Admin Dikda Sulut" icon={IoMegaphoneOutline} size="lg"
        footer={
          detail && (
            <>
              {detail.tautanRapat && <Button variant="soft" icon={IoVideocamOutline} onClick={() => a.bukaUrl(detail.tautanRapat)}>Buka Tautan Rapat</Button>}
              {detail.lampiran && <Button icon={IoDownloadOutline} onClick={() => a.bukaUrl(detail.lampiran)}>Unduh Lampiran</Button>}
              {!detail.tautanRapat && !detail.lampiran && <Button variant="ghost" onClick={() => bukaDetail(null)}>Tutup</Button>}
            </>
          )
        }>
        {detail && (
          <div className="space-y-4">
            <dl className="grid gap-3 rounded-xl bg-surface p-4 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-subtle">Diterbitkan</dt><dd className="font-semibold text-ink">{fmtWaktu(detail.waktu)}</dd></div>
              {detail.diperbarui && <div><dt className="text-xs text-subtle">Terakhir diperbarui</dt><dd className="font-semibold text-ink">{fmtWaktu(detail.diperbarui)}</dd></div>}
              <div><dt className="text-xs text-subtle">Masa tampil</dt><dd className="font-semibold text-ink">{!detail.tampilSampai ? 'Tanpa batas' : `${kedaluwarsa(detail) ? 'Diarsipkan' : 'Berlaku'} s.d. ${fmtTanggal(detail.tampilSampai)}`}</dd></div>
              <div><dt className="text-xs text-subtle">Ditujukan untuk</dt><dd className="font-semibold text-ink capitalize">{peran.untuk}</dd></div>
            </dl>
            {detail.ringkasan && detail.ringkasan !== detail.isi && (
              <div><h3 className="text-sm font-bold text-ink">Ringkasan</h3><p className="text-sm text-muted">{detail.ringkasan}</p></div>
            )}
            <div><h3 className="text-sm font-bold text-ink">Isi Pengumuman</h3><p className="text-sm whitespace-pre-line text-muted">{detail.isi || 'Tidak ada isi tambahan.'}</p></div>
            {detail.lampiran && (
              <p className="flex items-center gap-2 rounded-xl border border-line-soft p-3 text-sm"><IoDocumentAttachOutline className="size-5 text-navy" /> {detail.namaLampiran || 'Lampiran pengumuman'}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
