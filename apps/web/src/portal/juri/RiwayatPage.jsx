/*
  Juri › Riwayat Penilaian (versi mobile: JuriRiwayat.vue)  —  /juri/riwayat
*/
import { useState } from 'react';
import { IoCloudDoneOutline, IoDownloadOutline, IoInformationCircleOutline, IoLockClosedOutline, IoTrophyOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { KotakCari, Status, useData } from '../ui.jsx';
import { useJuri } from './aksiJuri.js';
import { ambilRiwayat, buatRekapCsv } from '@sikarya/services/juriService';

const predikat = (s) => (s >= 90 ? 'Grade A+ (Istimewa)' : s >= 80 ? 'Grade A (Sangat Baik)' : s >= 70 ? 'Grade B (Baik)' : s >= 60 ? 'Grade C (Cukup)' : 'Grade D (Kurang)');
const fmtWaktu = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';
const kode = (r) => `#KRY-${String(r.idKarya).padStart(5, '0')}`;

export default function RiwayatPage() {
  const a = useJuri();
  const { data, memuat, galat, muatUlang } = useData(ambilRiwayat, [], []);
  const daftar = data ?? [];
  const [aktif, setAktif] = useState('semua');
  const [cari, setCari] = useState('');

  const per = new Map();
  for (const r of daftar) per.set(r.lomba, (per.get(r.lomba) ?? 0) + 1);
  const filters = [{ key: 'semua', label: `Semua Lomba (${daftar.length})` }, ...[...per.entries()].map(([l, n]) => ({ key: l, label: `${l} (${n})` }))];
  const tertinggi = Math.max(0, ...daftar.map((r) => r.skor));
  const q = cari.trim().toLowerCase();
  const tampil = daftar.filter((r) => (aktif === 'semua' || r.lomba === aktif) && (!q || [kode(r), r.judul, r.lomba, r.bidang].some((x) => (x ?? '').toLowerCase().includes(q))));
  const rata = daftar.length ? daftar.reduce((n, r) => n + r.skor, 0) / daftar.length : 0;

  const unduhCsv = (list, nama) => {
    if (!list.length) return a.toast('Belum ada nilai final untuk direkap.', 'warning');
    const url = buatRekapCsv(list);
    const el = document.createElement('a');
    el.href = url;
    el.download = nama;
    el.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <div className="space-y-5">
      <section className="grid gap-4 sm:grid-cols-3">
        <Card><small className="text-xs font-bold text-subtle uppercase">Nilai final terkunci</small><b className="block text-3xl text-ink">{daftar.length}</b></Card>
        <Card><small className="text-xs font-bold text-subtle uppercase">Rata-rata skor</small><b className="block text-3xl text-ink">{rata.toFixed(2)}</b></Card>
        <Card className="flex items-center gap-3 bg-emerald-50/60">
          <IoCloudDoneOutline className="size-8 shrink-0 text-emerald-600" />
          <p className="text-sm text-emerald-900">Setiap nilai final yang Anda kunci <b>langsung tersimpan dan terbaca admin</b>. Nilai akhir peserta dihitung otomatis.</p>
        </Card>
      </section>
      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={cari} onChange={setCari} placeholder="Cari kode, judul karya, atau lomba..." className="min-w-64 flex-1" />
        <Button variant="outline" icon={IoDownloadOutline} onClick={() => unduhCsv(tampil, `Rekap-Nilai-Juri-${new Date().toISOString().slice(0, 10)}.csv`)}>Unduh Rekap (Excel)</Button>
      </div>
      {filters.length > 2 && (
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button key={f.key} type="button" onClick={() => setAktif(f.key)} className={cx('ui-press rounded-full px-4 py-1.5 text-sm font-semibold', aktif === f.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft')}>{f.label}</button>
          ))}
        </div>
      )}
      <Status memuat={memuat} galat={galat} kosong={!daftar.length} ulang={muatUlang} ikon={IoLockClosedOutline} pesanKosong="Belum ada nilai final. Karya yang nilainya sudah Anda kunci akan tampil di sini.">
        {!tampil.length ? (
          <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">Tidak ada riwayat yang cocok.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {tampil.map((r) => (
              <Card key={r.idKarya} as="article" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-navy">{kode(r)}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {r.skor === tertinggi && daftar.length > 1 && <Pill tone="amber" icon={IoTrophyOutline}>Skor Tertinggi Anda</Pill>}
                    <Pill tone="green" icon={IoLockClosedOutline}>Terkunci</Pill>
                  </div>
                </div>
                <small className="text-xs text-subtle">{r.bidang ? `${r.lomba} — ${r.bidang}` : r.lomba}</small>
                <h3 className="font-bold text-ink">{r.judul}</h3>
                <div className="flex items-end justify-between rounded-xl bg-surface px-4 py-3">
                  <div><b className="block text-3xl text-navy">{r.skor.toFixed(2)}</b><small className="text-xs text-muted">{predikat(r.skor)}</small></div>
                  <small className="text-right text-xs text-subtle">Dikunci<br />{fmtWaktu(r.waktu)}</small>
                </div>
                {r.rincian.length > 0 && (
                  <ul className="space-y-1.5">
                    {r.rincian.map((b, i) => (
                      <li key={i} className="text-xs">
                        <div className="flex justify-between"><span className="text-muted">K{i + 1} • {b.nama} <small className="text-subtle">({b.bobot}%)</small></span><b className="text-ink">{b.nilai.toFixed(2)}</b></div>
                        <i className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-surface"><i className="block h-full rounded-full bg-navy" style={{ width: `${Math.min(100, b.nilai)}%` }} /></i>
                      </li>
                    ))}
                  </ul>
                )}
                {r.catatan && <blockquote className="border-l-4 border-gold pl-3 text-sm text-muted italic">"{r.catatan}"</blockquote>}
                <div className="flex justify-end gap-2 border-t border-line-soft pt-3">
                  <Button variant="ghost" size="sm" icon={IoInformationCircleOutline} onClick={() => a.info('Nilai Terkunci', 'Nilai pada halaman ini sudah dikunci di server SIKARYA dan tidak dapat diubah. Admin melihat nilai ini secara langsung.')}>Tentang</Button>
                  <Button variant="soft" size="sm" icon={IoDownloadOutline} onClick={() => unduhCsv([r], `Lembar-Nilai-${kode(r).replace('#', '')}.csv`)}>Lembar Nilai</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Status>
    </div>
  );
}
