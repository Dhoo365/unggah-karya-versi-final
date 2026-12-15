/*
  Admin › Kurasi Talenta (versi mobile: AdminTalenta.vue)  —  /admin/talenta
  Siswa berprestasi per bidang, dari sertifikat prestasi yang sudah divalidasi admin.
  Bidang dikenali dari kata kunci pada nama lomba & judul sertifikat.
  Karya yang dijuarai (berkas PDF/foto atau tautan, opsional dari siswa) bisa dibuka dari detail siswa.
*/
import { useState } from 'react';
import {
  IoBodyOutline,
  IoBookOutline,
  IoChevronForwardOutline,
  IoCloseOutline,
  IoColorPaletteOutline,
  IoDownloadOutline,
  IoEllipsisHorizontalCircleOutline,
  IoFlaskOutline,
  IoFootballOutline,
  IoGridOutline,
  IoImagesOutline,
  IoMusicalNotesOutline,
  IoPeopleOutline,
  IoRibbonOutline,
  IoSparklesOutline,
  IoSwapVerticalOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Dropdown, Modal } from '../../components/feedback/index.js';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { unduhBlob } from '../../lib/files.js';
import { useAksi } from '../aksi.js';
import { KotakCari, Status, useData } from '../ui.jsx';
import { KartuKaryaPrestasi, useBukaKarya } from '../bersama/KaryaPrestasi.jsx';
import { ambilPrestasiValid, ambilUrlBerkasAdmin, urlKaryaPrestasiAdmin } from '@sikarya/services/adminService';

const BIDANG = [
  { key: 'tari', label: 'Seni Tari', icon: IoBodyOutline, re: /\btari|menari|dance|koreografi/i },
  { key: 'musik', label: 'Musik & Vokal', icon: IoMusicalNotesOutline, re: /musik|vokal|nyanyi|lagu|paduan suara|\bband\b|gitar|piano|biola|kolintang|drum|qasidah|solo song/i },
  { key: 'rupa', label: 'Seni Rupa & Kriya', icon: IoColorPaletteOutline, re: /lukis|gambar|poster|desain|kriya|seni rupa|anyam|ukir|kaligrafi|komik|fotografi|film|batik|patung|mewarnai/i },
  { key: 'sastra', label: 'Sastra & Bahasa', icon: IoBookOutline, re: /puisi|pidato|cerpen|sastra|bahasa|debat|story ?telling|mendongeng|menulis|esai|essay|teater|drama|baca|monolog|\bmc\b/i },
  { key: 'sains', label: 'Sains & KIR', icon: IoFlaskOutline, re: /riset|inovasi|ilmiah|sains|teknologi|\bkir\b|robot|olimpiade|\bosn\b|matematika|fisika|kimia|biologi|informatika|astronomi|geografi|ekonomi/i },
  { key: 'olahraga', label: 'Olahraga', icon: IoFootballOutline, re: /olahraga|o2sn|atletik|\blari\b|renang|sepak ?bola|futsal|basket|voli|bulu ?tangkis|badminton|catur|silat|karate|taekwondo|judo|tenis|panahan/i },
];
const LAINNYA = { key: 'lainnya', label: 'Lainnya', icon: IoEllipsisHorizontalCircleOutline };
const infoBidang = (k) => BIDANG.find((b) => b.key === k) ?? LAINNYA;
const bidangDari = (x) => {
  const teks = `${x.lomba} ${x.judul}`;
  const hasil = BIDANG.filter((b) => b.re.test(teks)).map((b) => b.key);
  return hasil.length ? hasil : ['lainnya'];
};
const TINGKAT = ['internasional', 'nasional', 'provinsi', 'kabupaten', 'kota', 'kecamatan', 'sekolah'];
const nilaiTingkat = (t) => {
  const i = TINGKAT.findIndex((x) => t.toLowerCase().includes(x));
  return i < 0 ? TINGKAT.length : i;
};
const nilaiJuara = (p) => {
  const m = /(\d+)/.exec(p);
  if (m) return Number(m[1]) + (/harapan/i.test(p) ? 3 : 0);
  return /favorit|terbaik/i.test(p) ? 5 : 9;
};
const urutPrestasi = (a, b) => nilaiTingkat(a.tingkat) - nilaiTingkat(b.tingkat) || nilaiJuara(a.peringkat) - nilaiJuara(b.peringkat);
const juara1 = (p) => /\b1\b|pertama/i.test(p) && !/harapan/i.test(p);
const inisial = (nama) => nama.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();
const fmtTgl = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const LABEL_URUT = { prestasi: 'Prestasi terbanyak', tingkat: 'Tingkat tertinggi', nama: 'Nama A–Z' };

function kelompokkan(prestasi) {
  const m = new Map();
  for (const x of prestasi) m.set(x.idSiswa, [...(m.get(x.idSiswa) ?? []), x]);
  return [...m.entries()].map(([idSiswa, daftar]) => {
    const urutan = [...daftar].sort(urutPrestasi);
    const bidang = [...new Set(urutan.flatMap(bidangDari))];
    const t = urutan[0];
    return {
      idSiswa,
      nama: t.nama,
      nisn: t.nisn,
      sekolah: t.sekolah,
      prestasi: urutan,
      bidang: bidang.length > 1 ? bidang.filter((k) => k !== 'lainnya') : bidang,
      juara1: urutan.filter((x) => juara1(x.peringkat)).length,
      jumlahKarya: urutan.filter((x) => x.karya).length,
      tingkatTertinggi: t.tingkat,
      cari: [t.nama, t.nisn, t.sekolah, ...urutan.map((x) => `${x.lomba} ${x.judul} ${x.penyelenggara} ${x.tingkat} ${x.peringkat} ${x.karya?.keterangan ?? ''}`)].join(' ').toLowerCase(),
    };
  });
}

export default function TalentaPage() {
  const a = useAksi();
  const { data, memuat, galat, muatUlang } = useData(ambilPrestasiValid, [], []);
  const prestasi = data ?? [];
  const [query, setQuery] = useState('');
  const [aktif, setAktif] = useState('semua');
  const [urut, setUrut] = useState('prestasi');
  const [detail, setDetail] = useState(null);
  const [hanyaKarya, setHanyaKarya] = useState(false);
  const { buka: bukaKarya, penampil: penampilKarya } = useBukaKarya(urlKaryaPrestasiAdmin);

  const siswa = kelompokkan(prestasi);
  const stats = [
    { label: 'Siswa berprestasi', value: siswa.length, icon: IoPeopleOutline, tone: 'blue' },
    { label: 'Sertifikat valid', value: prestasi.length, icon: IoRibbonOutline, tone: 'sky' },
    { label: 'Juara 1', value: prestasi.filter((x) => juara1(x.peringkat)).length, icon: IoTrophyOutline, tone: 'amber' },
    { label: 'Karya juara terlampir', value: prestasi.filter((x) => x.karya).length, icon: IoImagesOutline, tone: 'green' },
  ];
  const filters = [
    { key: 'semua', label: 'Semua', icon: IoGridOutline, count: siswa.length },
    ...[...BIDANG, LAINNYA].map((b) => ({ key: b.key, label: b.label, icon: b.icon, count: siswa.filter((s) => s.bidang.includes(b.key)).length })).filter((f) => f.count > 0),
  ];
  const q = query.trim().toLowerCase();
  const tampil = siswa
    .filter((s) => (aktif === 'semua' || s.bidang.includes(aktif)) && (!q || s.cari.includes(q)) && (!hanyaKarya || s.jumlahKarya > 0))
    .map((s) => ({ ...s, prestasiTampil: aktif === 'semua' ? s.prestasi : s.prestasi.filter((x) => bidangDari(x).includes(aktif)) }));
  if (urut === 'nama') tampil.sort((x, y) => x.nama.localeCompare(y.nama));
  else if (urut === 'tingkat') tampil.sort((x, y) => urutPrestasi(x.prestasiTampil[0], y.prestasiTampil[0]) || y.prestasiTampil.length - x.prestasiTampil.length);
  else tampil.sort((x, y) => y.prestasiTampil.length - x.prestasiTampil.length || urutPrestasi(x.prestasiTampil[0], y.prestasiTampil[0]));

  const lihatSertifikat = async (path) => {
    const url = await a.jalankan('Membuka sertifikat...', () => ambilUrlBerkasAdmin(path));
    if (url) a.bukaUrl(url);
  };
  const ekspor = () => {
    const baris = tampil.flatMap((s) => s.prestasiTampil.map((x) => ({ s, x })));
    if (!baris.length) return a.toast('Belum ada data prestasi untuk diunduh.', 'warning');
    const sel = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const isi = [
      ['No', 'Nama', 'NISN', 'Sekolah', 'Bidang', 'Nama Lomba', 'Judul Prestasi', 'Peringkat', 'Tingkat', 'Penyelenggara', 'Tanggal'],
      ...baris.map(({ s, x }, i) => [i + 1, s.nama, `'${s.nisn}`, s.sekolah, bidangDari(x).map((k) => infoBidang(k).label).join(', '), x.lomba, x.judul, x.peringkat, x.tingkat, x.penyelenggara, x.tanggal ? fmtTgl(x.tanggal) : '']),
    ];
    const csv = '﻿' + isi.map((r) => r.map(sel).join(';')).join('\r\n');
    const akhiran = aktif === 'semua' ? '' : `-${infoBidang(aktif).label.replace(/\W+/g, '-')}`;
    unduhBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `Talenta-Siswa${akhiran}.csv`);
    a.toast('Data talenta diunduh (buka dengan Excel).', 'success');
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-navy p-6 text-white">
        <div className="max-w-xl">
          <Pill tone="amber" icon={IoSparklesOutline}>Siswa Berprestasi</Pill>
          <h2 className="mt-2 text-2xl font-bold">Talenta Pelajar Kota Manado</h2>
          <p className="mt-1 text-sm text-white/75">Daftar siswa berprestasi per bidang, berdasarkan sertifikat prestasi yang sudah divalidasi admin.</p>
        </div>
        <Button variant="gold" icon={IoDownloadOutline} onClick={ekspor}>Unduh data (Excel)</Button>
      </section>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex items-center gap-3">
            <Pill tone={s.tone} className="grid size-11 place-items-center rounded-xl p-0"><s.icon className="size-6" /></Pill>
            <div><b className="block text-2xl font-bold text-ink">{s.value}</b><small className="text-xs text-muted">{s.label}</small></div>
          </Card>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={query} onChange={setQuery} placeholder="Cari nama, sekolah, NISN, atau prestasi..." className="min-w-64 flex-1" />
        <Dropdown
          trigger={({ toggle }) => <Button variant="outline" icon={IoSwapVerticalOutline} onClick={toggle}>{LABEL_URUT[urut]}</Button>}
          items={Object.keys(LABEL_URUT).map((k) => ({ label: LABEL_URUT[k], onClick: () => setUrut(k) }))}
        />
        <button type="button" onClick={() => setHanyaKarya((v) => !v)} aria-pressed={hanyaKarya}
          className={cx('ui-press inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold', hanyaKarya ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>
          <IoImagesOutline className="size-4" /> Ada karya juara
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f.key} type="button" onClick={() => setAktif(f.key)}
            className={cx('ui-press inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold', aktif === f.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>
            <f.icon className="size-4" /> {f.label} ({f.count})
          </button>
        ))}
      </div>

      <h2 className="text-lg font-bold text-ink">
        {aktif === 'semua' ? 'Semua siswa berprestasi' : infoBidang(aktif).label} <small className="text-sm font-medium text-muted">• {tampil.length} siswa</small>
      </h2>

      <Status memuat={memuat} galat={galat} kosong={!prestasi.length} ulang={muatUlang} ikon={IoTrophyOutline}
        pesanKosong="Belum ada sertifikat prestasi yang divalidasi. Validasi sertifikat siswa di Verifikasi › Sertifikat, lalu siswanya akan muncul di sini.">
        {!tampil.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Tidak ada siswa yang cocok dengan pencarian / bidang ini.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {tampil.map((s) => (
              <button key={s.idSiswa} type="button" onClick={() => setDetail(s)}
                className="ui-press group flex flex-col gap-3 rounded-2xl border border-line-soft bg-white p-5 text-left shadow-sm hover:border-navy/30 hover:shadow-md">
                <div className="flex items-start gap-3">
                  <Avatar initials={inisial(s.nama)} tone="sky" />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-ink">{s.nama}</h3>
                    <p className="text-sm text-muted">{s.sekolah}</p>
                    {s.nisn && <small className="text-xs text-subtle">NISN {s.nisn}</small>}
                  </div>
                  <span className="shrink-0 rounded-xl bg-amber-50 px-3 py-1.5 text-center text-xs text-amber-900"><b className="block text-lg leading-none">{s.prestasiTampil.length}</b>prestasi</span>
                </div>
                <ul className="space-y-1 text-sm">
                  {s.prestasiTampil.slice(0, 2).map((x) => (
                    <li key={x.id} className="flex gap-2 text-muted"><IoTrophyOutline className="mt-0.5 shrink-0 text-amber-600" /><span><b className="text-ink">{x.peringkat || 'Prestasi'}</b> · {x.lomba}{x.tingkat && ` (${x.tingkat})`}</span></li>
                  ))}
                  {s.prestasiTampil.length > 2 && <li className="pl-6 text-xs text-subtle">+{s.prestasiTampil.length - 2} prestasi lainnya</li>}
                </ul>
                {s.jumlahKarya > 0 && (
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                    <IoImagesOutline className="size-4" /> {s.jumlahKarya} karya juara terlampir
                  </span>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                  <div className="flex flex-wrap gap-1">{s.bidang.map((k) => <Pill key={k} tone="blue">{infoBidang(k).label}</Pill>)}</div>
                  <span className="inline-flex items-center text-xs font-bold text-navy">Lihat <IoChevronForwardOutline /></span>
                </div>
              </button>
            ))}
          </div>
        )}
      </Status>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.nama ?? ''} subtitle={detail ? `${detail.sekolah}${detail.nisn ? ` • NISN ${detail.nisn}` : ''}` : ''} icon={IoTrophyOutline} tone="amber" size="lg"
        footer={<Button variant="ghost" icon={IoCloseOutline} onClick={() => setDetail(null)}>Tutup</Button>}>
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
              {[[detail.prestasi.length, 'Prestasi valid'], [detail.juara1, 'Juara 1'], [detail.jumlahKarya, 'Karya juara'], [detail.tingkatTertinggi || '-', 'Tingkat tertinggi']].map(([v, l]) => (
                <div key={l} className="rounded-xl bg-surface p-3"><b className="block truncate text-lg text-ink">{v}</b><small className="text-xs text-muted">{l}</small></div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {detail.bidang.map((k) => { const B = infoBidang(k); return <Pill key={k} tone="blue" icon={B.icon}>{B.label}</Pill>; })}
            </div>
            <div className="space-y-2">
              {detail.prestasi.map((x) => (
                <div key={x.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-line-soft p-3">
                  <IoRibbonOutline className="mt-0.5 size-5 shrink-0 text-amber-600" />
                  <div className="min-w-0 flex-1 text-sm">
                    <b className="block text-ink">{x.lomba}</b>
                    <small className="block text-muted">{[x.peringkat, x.tingkat, x.penyelenggara].filter(Boolean).join(' • ')}</small>
                    {x.judul && x.judul !== x.lomba && <small className="block text-muted">{x.judul}</small>}
                    <small className="block text-xs text-subtle">{bidangDari(x).map((k) => infoBidang(k).label).join(', ')}{x.tanggal && ` • ${fmtTgl(x.tanggal)}`}</small>
                  </div>
                  {x.path && <Button variant="outline" size="sm" onClick={() => lihatSertifikat(x.path)}>Sertifikat</Button>}
                  {x.karya && <div className="basis-full pl-8"><KartuKaryaPrestasi karya={x.karya} kecil onBuka={() => bukaKarya(x.karya, `${detail.nama} — ${x.lomba}`)} /></div>}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
      {penampilKarya}
    </div>
  );
}
