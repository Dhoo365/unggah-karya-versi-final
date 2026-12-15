/*
  Juri › Antrean Penilaian (versi mobile: JuriAnteran.vue)  —  /juri/antrean?lomba=<id|draft|done>
  Web: lembar penilaian tampil sebagai panel di samping (rubrik + skor 0–100 per kriteria).
*/
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  IoArrowForwardOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoColorPaletteOutline,
  IoCreateOutline,
  IoDocumentTextOutline,
  IoEllipseOutline,
  IoHourglassOutline,
  IoImageOutline,
  IoLockClosedOutline,
  IoPlayCircleOutline,
  IoRadioButtonOnOutline,
  IoReaderOutline,
  IoSaveOutline,
  IoSwapVerticalOutline,
} from 'react-icons/io5';
import { Dropdown, Modal } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { AREA, Kerangka, KotakCari } from '../ui.jsx';
import { useJuri } from './aksiJuri.js';
import { ambilUrlBerkasKarya, ambilAntrean, ambilKriteria, ambilTugasJuri, simpanNilai } from '@sikarya/services/juriService';
import { PesanError } from '@sikarya/lib/supabase';
import { fmtTanggal } from '@sikarya/lib/tanggal';
import { hariIniWita } from '@sikarya/lib/tahapanLomba';

const VIDEO = /\.(mp4|mov|webm|mkv)$/i;
const GAMBAR = /\.(jpe?g|png|webp)$/i;
const ikonBerkas = (nama) => (VIDEO.test(nama) ? IoPlayCircleOutline : GAMBAR.test(nama) ? IoImageOutline : IoDocumentTextOutline);
const fmtWaktu = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';
const STATUS = {
  wait: ['Belum Dinilai', 'amber', IoArrowForwardOutline],
  draft: ['Draf Tersimpan', 'blue', IoRadioButtonOnOutline],
  soon: ['Penjurian Belum Dimulai', 'gray', IoHourglassOutline],
  idle: ['Rubrik Belum Siap', 'orange', IoColorPaletteOutline],
  done: ['Sudah Dinilai', 'green', IoLockClosedOutline],
};
const URUT_STATUS = { draft: 0, wait: 1, soon: 2, idle: 3, done: 4 };
const LABEL_URUT = { status: 'Belum dinilai di atas', no: 'Nomor urut karya', judul: 'Judul karya (A–Z)' };
function skorDari(nilai, kr) {
  let s = 0;
  let b = 0;
  for (const c of kr) {
    const v = nilai[String(c.id)];
    if (v === null || v === undefined || v === '') continue;
    s += Number(v) * c.bobot;
    b += c.bobot;
  }
  return b ? s / b : 0;
}

export default function AntreanPage() {
  const a = useJuri();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState([]);
  const [tugas, setTugas] = useState([]);
  const [permintaan, setPermintaan] = useState(0);
  const [kriteria, setKriteria] = useState({});
  const [memuat, setMemuat] = useState(true);
  const [query, setQuery] = useState('');
  const [urutan, setUrutan] = useState('status');
  const [lembar, setLembar] = useState(null); // karya yang sedang dinilai / dilihat

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const [semua, penugasan] = await Promise.all([ambilAntrean(), ambilTugasJuri().catch(() => [])]);
      setData(semua);
      setPermintaan(penugasan.filter((t) => t.kesediaan === 'menunggu').length);
      const peta = new Map();
      for (const t of penugasan) {
        if (t.status === 'selesai' || t.kesediaan !== 'diterima') continue;
        const x = peta.get(t.idLomba) ?? { idLomba: t.idLomba, lomba: t.lomba, bidang: [] };
        x.bidang.push(t.bidang);
        peta.set(t.idLomba, x);
      }
      setTugas([...peta.values()]);
      const ids = [...new Set(semua.map((k) => k.idBidang))];
      const daftar = await Promise.all(ids.map((id) => ambilKriteria(id, true).catch(() => [])));
      setKriteria(Object.fromEntries(ids.map((id, i) => [id, daftar[i]])));
    } catch (e) {
      console.error(e);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat antrean.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const hari = hariIniWita();
  const antrean = data.map((k) => {
    const kr = kriteria[k.idBidang] ?? [];
    const terisi = Object.values(k.nilai).filter((v) => v !== null && v !== undefined).length;
    const status = k.final ? 'done' : !k.rubrikTerkunci || !kr.length ? 'idle' : k.mulaiPenjurian && k.mulaiPenjurian > hari ? 'soon' : terisi ? 'draft' : 'wait';
    return { k, kr, terisi, status, no: String(k.nomor || 0).padStart(2, '0'), skor: skorDari(k.nilai, kr) };
  });
  const jumlahDraf = antrean.filter((x) => x.status === 'draft').length;
  const jumlahSelesai = antrean.filter((x) => x.status === 'done').length;

  const pLomba = params.get('lomba') ?? '';
  const aktif = pLomba === 'draft' || pLomba === 'done' ? pLomba : pLomba && (antrean.some((x) => String(x.k.idLomba) === pLomba) || tugas.some((t) => String(t.idLomba) === pLomba)) ? `l${pLomba}` : 'semua';
  const pilih = (f) => {
    setQuery('');
    setParams(f === 'semua' ? {} : { lomba: f.startsWith('l') ? f.slice(1) : f }, { replace: true });
  };
  const lombaMap = new Map();
  for (const t of tugas) lombaMap.set(`l${t.idLomba}`, { nama: t.lomba, n: 0 });
  for (const x of antrean) {
    const key = `l${x.k.idLomba}`;
    const v = lombaMap.get(key) ?? { nama: x.k.lomba, n: 0 };
    if (x.status !== 'done') v.n++;
    lombaMap.set(key, v);
  }
  const filters = [
    { key: 'semua', label: `Semua Karya (${antrean.length})` },
    ...[...lombaMap.entries()].map(([key, v]) => ({ key, label: `${v.nama} (${v.n} belum)` })),
    { key: 'draft', label: `Draf Berjalan (${jumlahDraf})` },
    { key: 'done', label: `Sudah Dinilai (${jumlahSelesai})` },
  ];
  const q = query.trim().toLowerCase();
  const tampil = antrean
    .filter((x) => (aktif === 'semua' ? true : aktif === 'draft' ? x.status === 'draft' : aktif === 'done' ? x.status === 'done' : `l${x.k.idLomba}` === aktif))
    .filter((x) => !q || [x.no, `#${x.no}`, `no. ${x.no}`, x.k.judul].some((t) => t.toLowerCase().includes(q)))
    .sort((x, y) => x.k.idLomba - y.k.idLomba || x.k.idBidang - y.k.idBidang || (urutan === 'status' ? URUT_STATUS[x.status] - URUT_STATUS[y.status] : 0) || (urutan === 'judul' ? x.k.judul.localeCompare(y.k.judul) : x.k.nomor - y.k.nomor));
  const pesanKosong = !tugas.length && !antrean.length
    ? permintaan ? `Ada ${permintaan} permintaan menjadi juri yang menunggu jawaban Anda di Beranda.` : 'Anda belum ditugaskan di lomba mana pun. Hubungi admin SIKARYA.'
    : q ? 'Tidak ada karya yang cocok dengan pencarian.' : aktif.startsWith('l') ? 'Belum ada karya valid yang perlu Anda nilai di lomba ini.' : 'Tidak ada karya yang menunggu penilaian Anda.';
  const k0 = data.find((x) => x.mulaiPenjurian);
  const jadwal = k0?.mulaiPenjurian ? (k0.selesaiPenjurian && k0.selesaiPenjurian !== k0.mulaiPenjurian ? `${fmtTanggal(k0.mulaiPenjurian)} – ${fmtTanggal(k0.selesaiPenjurian)}` : fmtTanggal(k0.mulaiPenjurian)) : '';

  const bukaBerkas = async (b) => {
    if (b.url) return /^https?:\/\//i.test(b.url) ? a.bukaUrl(b.url) : a.toast('Tautan video tidak valid.', 'danger');
    const url = await a.jalankan('Membuka berkas...', () => ambilUrlBerkasKarya(b.path));
    if (url) a.bukaUrl(url);
  };
  const mulai = async (x) => {
    if (x.status === 'soon') a.toast(`Penilaian dibuka mulai ${fmtTanggal(x.k.mulaiPenjurian)}. Anda sudah bisa memeriksa berkas.`, 'warning');
    if (x.status === 'idle') a.toast('Rubrik bidang ini belum dikunci admin. Anda tetap bisa memeriksa berkas.', 'warning');
    if ((x.status === 'wait' || x.status === 'draft') && !(await a.pastikanPakta())) return;
    setLembar(x.k.id);
  };
  const dipilih = antrean.find((x) => x.k.id === lembar) ?? null;

  return (
    <div className="space-y-5">
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          ['Belum Dinilai', antrean.length - jumlahSelesai, 'Karya', 'border-amber-200 bg-amber-50/60', 'semua'],
          ['Draf Berjalan', jumlahDraf, 'Belum Final', 'border-sky-200 bg-sky-50/60', 'draft'],
          ['Sudah Dinilai', jumlahSelesai, 'Terkunci', 'border-emerald-200 bg-emerald-50/60', 'done'],
        ].map(([l, v, u, c, f]) => (
          <button key={l} type="button" onClick={() => pilih(f)} className={cx('ui-press rounded-2xl border p-4 text-left', c)}>
            <small className="text-xs font-bold text-subtle uppercase">{l}</small>
            <b className="block text-3xl text-ink">{v} <small className="text-sm font-medium text-muted">{u}</small></b>
          </button>
        ))}
      </section>
      {jadwal && (
        <button type="button" onClick={a.bukaJadwal} className="flex w-full items-center gap-2 rounded-xl bg-white px-4 py-3 text-left text-sm text-muted ring-1 ring-line-soft hover:text-navy">
          <IoCalendarOutline className="text-navy" /> Jadwal penjurian: <b className="text-ink">{jadwal}</b> <span className="ml-auto text-xs font-bold text-navy">Lihat jadwal</span>
        </button>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={query} onChange={setQuery} placeholder="Cari nomor urut atau judul karya..." className="min-w-64 flex-1" />
        <Dropdown
          trigger={({ toggle }) => <Button variant="outline" icon={IoSwapVerticalOutline} onClick={toggle}>{LABEL_URUT[urutan]}</Button>}
          items={Object.keys(LABEL_URUT).map((k) => ({ label: LABEL_URUT[k], onClick: () => setUrutan(k) }))}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f.key} type="button" onClick={() => pilih(f.key)} className={cx('ui-press rounded-full px-4 py-1.5 text-sm font-semibold', aktif === f.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>{f.label}</button>
        ))}
      </div>

      {memuat && !data.length ? (
        <Kerangka />
      ) : !tampil.length ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">{pesanKosong}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {tampil.map((x) => {
            const [label, tone, Ikon] = STATUS[x.status];
            const berkas = [...x.k.berkas.map((b) => ({ label: b.label, path: b.path })), ...(x.k.video ? [{ label: 'Tautan Video', url: x.k.video }] : [])];
            return (
              <Card key={`${x.k.idBidang}-${x.k.id}`} as="article" className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-navy px-2.5 py-1 font-mono text-sm font-bold text-white">No. {x.no}</span>
                  <Pill tone={tone} icon={Ikon}>{label}</Pill>
                </div>
                <small className="text-xs text-subtle">{x.k.bidang ? `${x.k.lomba} — ${x.k.bidang}` : x.k.lomba}</small>
                <h3 className="font-bold text-ink">{x.k.judul}</h3>
                {x.status === 'draft' && (
                  <div className="space-y-2 rounded-xl bg-sky-50/60 p-3">
                    <div className="flex justify-between text-xs"><span className="text-muted">{x.terisi}/{x.kr.length} kriteria terisi</span><b className="text-navy">Skor sementara {x.skor.toFixed(2)}</b></div>
                    <div className="flex flex-wrap gap-1">{x.kr.map((c) => <span key={c.id} className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]', x.k.nilai[String(c.id)] != null ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-subtle')}>{x.k.nilai[String(c.id)] != null ? <IoCheckmarkCircle /> : <IoEllipseOutline />} {c.singkat}</span>)}</div>
                  </div>
                )}
                {x.status === 'done' && <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">Nilai Anda <b>{x.skor.toFixed(2)}</b> (terkunci)</p>}
                {(x.status === 'wait' || x.status === 'soon' || x.status === 'idle') && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {berkas.map((b) => { const I = b.url ? IoPlayCircleOutline : ikonBerkas(b.label); return <button key={b.label + (b.path ?? '')} type="button" onClick={() => bukaBerkas(b)} className="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-navy hover:bg-soft"><I /> {b.label}</button>; })}
                      {!berkas.length && <small className="text-xs text-subtle">Tidak ada berkas.</small>}
                    </div>
                    <small className="text-xs text-subtle">{x.status === 'soon' && x.k.mulaiPenjurian ? `Penilaian dibuka ${fmtTanggal(x.k.mulaiPenjurian)}` : `Diunggah ${fmtWaktu(x.k.diunggah)}`}</small>
                  </>
                )}
                <div className="mt-auto border-t border-line-soft pt-3">
                  <Button className="w-full" size="sm" variant={x.status === 'wait' ? 'primary' : x.status === 'draft' ? 'soft' : 'outline'}
                    icon={x.status === 'draft' ? IoCreateOutline : x.status === 'wait' ? IoArrowForwardOutline : IoReaderOutline} onClick={() => mulai(x)}>
                    {x.status === 'draft' ? 'Lanjutkan Penilaian' : x.status === 'done' ? 'Lihat Nilai Saya' : x.status === 'wait' ? 'Mulai Menilai Sekarang' : 'Lihat Berkas'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <LembarNilai item={dipilih} onClose={() => setLembar(null)} onSimpan={() => { setLembar(null); muat(); }} bukaBerkas={bukaBerkas} />
    </div>
  );
}

/* ---------------- Lembar penilaian ---------------- */
function LembarNilai({ item, onClose, onSimpan, bukaBerkas }) {
  const a = useJuri();
  const [nilai, setNilai] = useState({});
  const [catatan, setCatatan] = useState('');
  const [galat, setGalat] = useState('');
  useEffect(() => {
    if (!item) return;
    setNilai(Object.fromEntries(item.kr.map((c) => [String(c.id), item.k.nilai[String(c.id)] ?? ''])));
    setCatatan(item.k.catatan ?? '');
    setGalat('');
  }, [item?.k.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!item) return <Modal open={false} onClose={onClose} />;

  const bisaNilai = item.status === 'wait' || item.status === 'draft';
  const kr = item.kr;
  const terisi = kr.filter((c) => nilai[String(c.id)] !== '' && nilai[String(c.id)] != null).length;
  const lengkap = terisi === kr.length && kr.length > 0;
  const skor = skorDari(nilai, kr);
  const berkas = [...item.k.berkas.map((b) => ({ label: b.label, path: b.path })), ...(item.k.video ? [{ label: 'Tautan Video', url: item.k.video }] : [])];

  const simpan = async (final) => {
    for (const c of kr) {
      const v = nilai[String(c.id)];
      if (v === '' || v == null) continue;
      const n = Number(v);
      if (Number.isNaN(n) || n < 0 || n > 100) return setGalat(`Skor ${c.singkat} harus 0 sampai 100.`);
    }
    if (!terisi) return setGalat('Isi minimal satu kriteria.');
    const data = Object.fromEntries(kr.map((c) => { const v = nilai[String(c.id)]; return [String(c.id), v === '' || v == null ? null : Number(v)]; }));
    if (final) {
      const bawah = kr.filter((c) => c.min && (data[String(c.id)] ?? 101) < c.min).map((c) => c.singkat);
      if (!(await a.konfirmasi('Kunci nilai final?', `Skor ${skor.toFixed(2)} akan dikunci dan tidak dapat diubah lagi.${bawah.length ? ` Catatan: ${bawah.join(', ')} di bawah nilai minimum.` : ''}`, 'Kunci Nilai'))) return;
    }
    const r = await a.jalankan(final ? 'Mengunci nilai...' : 'Menyimpan draf...', () => simpanNilai(item.k.id, data, catatan.trim(), final), final ? 'Nilai final terkunci.' : 'Draf penilaian tersimpan.');
    if (r) onSimpan();
  };

  return (
    <Modal
      open={!!item}
      onClose={onClose}
      title={`No. ${item.no} • ${item.k.judul}`}
      subtitle={item.k.bidang ? `${item.k.lomba} — ${item.k.bidang}` : item.k.lomba}
      icon={bisaNilai ? IoCreateOutline : IoReaderOutline}
      size="xl"
      footer={
        bisaNilai ? (
          <>
            <span className="mr-auto text-sm text-muted">{terisi}/{kr.length} terisi • skor <b className="text-navy">{skor.toFixed(2)}</b></span>
            <Button variant="soft" icon={IoSaveOutline} onClick={() => simpan(false)}>Simpan Draf</Button>
            <Button icon={IoLockClosedOutline} disabled={!lengkap} onClick={() => simpan(true)}>Kunci Nilai Final</Button>
          </>
        ) : (
          <Button variant="ghost" onClick={onClose}>Tutup</Button>
        )
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-4">
          {item.k.deskripsi && <div><h4 className="text-sm font-bold text-ink">Deskripsi karya</h4><p className="mt-1 max-h-60 overflow-y-auto text-sm whitespace-pre-line text-muted">{item.k.deskripsi}</p></div>}
          <div>
            <h4 className="mb-2 text-sm font-bold text-ink">Berkas karya</h4>
            <div className="space-y-2">
              {berkas.map((b) => { const I = b.url ? IoPlayCircleOutline : ikonBerkas(b.label); return <button key={b.label + (b.path ?? '')} type="button" onClick={() => bukaBerkas(b)} className="flex w-full items-center gap-3 rounded-xl border border-line-soft p-3 text-left text-sm hover:bg-surface"><I className="size-5 text-navy" /> <span className="flex-1 truncate text-ink">{b.label}</span><span className="text-xs font-bold text-navy">Buka</span></button>; })}
              {!berkas.length && <p className="text-sm text-subtle">Karya ini tidak memiliki berkas.</p>}
            </div>
          </div>
          <small className="block text-xs text-subtle">Diunggah {fmtWaktu(item.k.diunggah)} • Identitas peserta disembunyikan untuk menjaga objektivitas.</small>
        </div>
        <div className="space-y-3">
          <h4 className="text-sm font-bold text-ink">Rubrik penilaian {item.status === 'done' && <Pill tone="green" icon={IoLockClosedOutline} className="ml-1">Terkunci</Pill>}</h4>
          {!kr.length && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Rubrik bidang ini belum disusun / dikunci admin.</p>}
          {kr.map((c) => {
            const v = nilai[String(c.id)];
            const bawah = c.min && v !== '' && v != null && Number(v) < c.min;
            return (
              <div key={c.id} className="rounded-xl border border-line-soft p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <b className="block text-sm text-ink">{c.nama}</b>
                    <small className="text-xs text-muted">Bobot {c.bobot}%{c.min ? ` • min. ${c.min}` : ''}{c.deskripsi && ` • ${c.deskripsi}`}</small>
                  </div>
                  <input type="number" min={0} max={100} inputMode="decimal" disabled={!bisaNilai} value={v ?? ''} placeholder="0–100"
                    onChange={(e) => { setNilai((p) => ({ ...p, [String(c.id)]: e.target.value })); setGalat(''); }}
                    className={cx('h-11 w-24 shrink-0 rounded-xl border bg-white px-3 text-center text-lg font-bold outline-none focus:ring-4 focus:ring-soft disabled:bg-surface', bawah ? 'border-amber-400 text-amber-700' : 'border-line text-ink focus:border-navy')} />
                </div>
                {bisaNilai && <input type="range" min={0} max={100} value={v === '' || v == null ? 0 : Number(v)} onChange={(e) => setNilai((p) => ({ ...p, [String(c.id)]: e.target.value }))} className="mt-2 w-full accent-navy" aria-label={`Skor ${c.singkat}`} />}
              </div>
            );
          })}
          <label className="block">
            <span className="text-sm font-bold text-ink">Catatan / umpan balik untuk peserta <small className="font-normal text-subtle">(opsional)</small></span>
            <textarea rows={3} disabled={!bisaNilai} className={cx(AREA, 'mt-1.5')} value={catatan} onChange={(e) => setCatatan(e.target.value)} />
          </label>
          {galat && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{galat}</p>}
          {bisaNilai && !lengkap && kr.length > 0 && <p className="text-xs text-subtle">Isi semua kriteria untuk mengunci nilai final. Draf boleh disimpan walau belum lengkap.</p>}
        </div>
      </div>
    </Modal>
  );
}
