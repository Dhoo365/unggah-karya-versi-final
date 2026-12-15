/*
  Admin › Template Sertifikat (versi mobile: AdminTemplateSertifikat.vue)  —  /admin/sertifikat?lomba=
*/
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  IoCheckmarkCircle,
  IoCloudUploadOutline,
  IoEyeOutline,
  IoImageOutline,
  IoInformationCircleOutline,
  IoPeopleOutline,
  IoSaveOutline,
  IoTrashOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Button, Card } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { INPUT, Kerangka } from '../ui.jsx';
import { ambilDaftarLombaAdmin } from '@sikarya/services/adminService';
import { ambilTemplateLomba, simpanTemplate, hapusTemplate, ukuranGambar, tataLetakAwal, ISIAN } from '@sikarya/services/sertifikatService';
import { bukaContohTemplate } from '@sikarya/lib/sertifikat';
import { PesanError } from '@sikarya/lib/supabase';

const JENIS = [
  { kode: 'juara', label: 'Juara (1–3)', ikon: IoTrophyOutline },
  { kode: 'partisipasi', label: 'Partisipasi', ikon: IoPeopleOutline },
];
const drafKosong = () => ({ id: null, url: '', pathLama: '', berkas: null, lebar: 0, tinggi: 0, tataLetak: tataLetakAwal(), ubah: false });
const dariTemplate = (t) => (t ? { id: t.id, url: t.url, pathLama: t.path, berkas: null, lebar: t.lebar, tinggi: t.tinggi, tataLetak: t.tataLetak, ubah: false } : drafKosong());
const labelIsian = (k) => ISIAN.find((i) => i.kode === k)?.label ?? k;

export default function SertifikatPage() {
  const a = useAksi();
  const [params, setParams] = useSearchParams();
  const [lomba, setLomba] = useState([]);
  const [idLomba, setIdLomba] = useState(0);
  const [jenis, setJenis] = useState('juara');
  const [draf, setDraf] = useState({ juara: drafKosong(), partisipasi: drafKosong() });
  const [terpilih, setTerpilih] = useState('nama');
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const kanvas = useRef(null);
  const dipegang = useRef(null);
  const urlLokal = useRef([]);

  const d = draf[jenis];
  const labelJenis = jenis === 'juara' ? 'Juara' : 'Partisipasi';
  const isianAktif = ISIAN.filter((i) => d.tataLetak[i.kode].aktif);
  const gaya = d.tataLetak[terpilih]?.aktif ? d.tataLetak[terpilih] : null;
  const contoh = (k) => (k === 'predikat' && jenis === 'partisipasi' ? 'Peserta' : ISIAN.find((i) => i.kode === k)?.contoh ?? '');

  /** Ubah draf jenis aktif (salinan dalam). */
  const ubahDraf = (fn, kode = jenis) =>
    setDraf((s) => {
      const x = structuredClone({ ...s[kode], berkas: null });
      x.berkas = s[kode].berkas;
      fn(x);
      x.ubah = true;
      return { ...s, [kode]: x };
    });

  const muatTemplate = async (id) => {
    if (!id) return setMemuat(false);
    setMemuat(true);
    try {
      const t = await ambilTemplateLomba(id);
      setDraf({ juara: dariTemplate(t.juara), partisipasi: dariTemplate(t.partisipasi) });
      setTerpilih('nama');
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat template.', 'danger');
    } finally {
      setMemuat(false);
    }
  };

  useEffect(() => {
    (async () => {
      let daftar;
      try {
        daftar = await ambilDaftarLombaAdmin();
      } catch (e) {
        a.toast(e instanceof PesanError ? e.message : 'Gagal memuat daftar lomba.', 'danger');
        return setMemuat(false);
      }
      setLomba(daftar);
      const dariRute = Number(params.get('lomba') ?? 0);
      const id = daftar.some((l) => l.id === dariRute) ? dariRute : daftar[0]?.id ?? 0;
      setIdLomba(id);
      await muatTemplate(id);
    })();
    const lokal = urlLokal.current;
    return () => lokal.forEach((u) => URL.revokeObjectURL(u));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const gantiLomba = async (id) => {
    if ((draf.juara.ubah || draf.partisipasi.ubah) && !(await a.konfirmasi('Ganti lomba?', 'Perubahan template yang belum disimpan akan hilang.', 'Ganti', true))) return;
    setIdLomba(id);
    setParams({ lomba: String(id) }, { replace: true });
    muatTemplate(id);
  };

  const pilihGambar = async () => {
    const berkas = await a.pilihBerkas('image/png,image/jpeg', 5);
    if (!berkas) return;
    const url = URL.createObjectURL(berkas);
    urlLokal.current.push(url);
    try {
      const u = await ukuranGambar(url);
      ubahDraf((x) => Object.assign(x, { url, lebar: u.lebar, tinggi: u.tinggi }));
      setDraf((s) => ({ ...s, [jenis]: { ...s[jenis], berkas } }));
      if (u.lebar < 1000) a.toast('Resolusi gambar rendah; hasil cetak bisa kurang tajam.', 'warning');
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gambar tidak bisa dibaca.', 'danger');
    }
  };
  const pakaiDesainJuara = () => {
    const j = draf.juara;
    setDraf((s) => ({
      ...s,
      partisipasi: { ...s.partisipasi, berkas: j.berkas, url: j.url, pathLama: j.berkas ? '' : j.pathLama, lebar: j.lebar, tinggi: j.tinggi, tataLetak: structuredClone(j.tataLetak), ubah: true },
    }));
  };
  const alihIsian = (k) => {
    ubahDraf((x) => {
      const g = x.tataLetak[k];
      if (!g.aktif) g.aktif = true;
      else if (terpilih === k) g.aktif = false;
    });
    setTerpilih(k);
  };
  const aturGaya = (perubahan) => ubahDraf((x) => Object.assign(x.tataLetak[terpilih], perubahan));

  /* ---------- Geser tulisan ---------- */
  const pegang = (e, k) => {
    e.preventDefault();
    setTerpilih(k);
    dipegang.current = k;
    kanvas.current?.setPointerCapture(e.pointerId);
  };
  const geser = (e) => {
    const k = dipegang.current;
    if (!k || !kanvas.current) return;
    const r = kanvas.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
    ubahDraf((dr) => Object.assign(dr.tataLetak[k], { x, y }));
  };
  const lepas = () => (dipegang.current = null);

  const lihatContoh = () => {
    try {
      bukaContohTemplate({ id: 0, idLomba, jenis, path: '', url: d.url, lebar: d.lebar, tinggi: d.tinggi, tataLetak: d.tataLetak }, jenis);
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal membuka pratinjau.', 'danger');
    }
  };
  const simpan = async () => {
    if (menyimpan || !idLomba) return;
    setMenyimpan(true);
    try {
      const x = d;
      const r = await a.jalankan(
        'Menyimpan template...',
        () => simpanTemplate({ idLomba, jenis, berkas: x.berkas, pathLama: x.pathLama || undefined, lebar: x.lebar, tinggi: x.tinggi, tataLetak: x.tataLetak }),
        `Template ${labelJenis.toLowerCase()} disimpan.`
      );
      if (r) {
        const lain = jenis === 'juara' ? 'partisipasi' : 'juara';
        const drafLain = draf[lain];
        const t = await ambilTemplateLomba(idLomba).catch(() => null);
        if (t) setDraf({ [jenis]: dariTemplate(t[jenis]), [lain]: drafLain.ubah ? drafLain : dariTemplate(t[lain]) });
      }
    } finally {
      setMenyimpan(false);
    }
  };
  const hapus = async () => {
    if (!d.id) return;
    const ok = await a.konfirmasi(`Hapus template ${labelJenis.toLowerCase()}?`, 'Sertifikat yang diunduh setelah ini kembali memakai desain bawaan SIKARYA.', 'Hapus', true);
    if (!ok) return;
    const r = await a.jalankan(
      'Menghapus template...',
      () => hapusTemplate({ id: d.id, idLomba, jenis, path: d.pathLama, url: d.url, lebar: d.lebar, tinggi: d.tinggi, tataLetak: d.tataLetak }),
      'Template dihapus.'
    );
    if (r) setDraf((s) => ({ ...s, [jenis]: drafKosong() }));
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <Card className="flex flex-wrap items-end gap-4">
          <label className="min-w-64 flex-1">
            <span className="text-sm font-semibold text-ink">Lomba</span>
            <select className={cx(INPUT, 'mt-1.5')} value={idLomba} onChange={(e) => gantiLomba(Number(e.target.value))}>
              {!lomba.length && <option value={0}>Belum ada lomba</option>}
              {lomba.map((l) => <option key={l.id} value={l.id}>{l.judul}</option>)}
            </select>
          </label>
          <div className="flex gap-2">
            {JENIS.map((j) => (
              <button key={j.kode} type="button" onClick={() => { setJenis(j.kode); setTerpilih('nama'); }}
                className={cx('ui-press inline-flex h-11 items-center gap-2 rounded-xl border-2 px-4 text-sm font-semibold', jenis === j.kode ? 'border-navy bg-soft/60 text-navy' : 'border-line-soft text-muted')}>
                <j.ikon className="size-5" /> {j.label}
                {draf[j.kode].url && <i className="size-2 rounded-full bg-emerald-500" title="Ada template" />}
              </button>
            ))}
          </div>
          <p className="w-full text-sm text-muted">
            {d.id ? `Template ${labelJenis} aktif. Sertifikat ${labelJenis.toLowerCase()} lomba ini memakai desain di bawah.` : `Belum ada template ${labelJenis.toLowerCase()} — siswa mendapat sertifikat bawaan SIKARYA.`}
          </p>
        </Card>

        {memuat ? (
          <Kerangka baris={2} />
        ) : !d.url ? (
          <button type="button" onClick={pilihGambar} disabled={!idLomba}
            className="ui-press flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-white px-6 py-16 text-center hover:border-navy/40 hover:bg-soft/20 disabled:opacity-50">
            <IoCloudUploadOutline className="size-12 text-navy" />
            <b className="text-lg text-ink">Unggah desain sertifikat {labelJenis.toLowerCase()}</b>
            <small className="text-sm text-muted">PNG / JPG, maks. 5 MB. Disarankan ukuran A4 mendatar (mis. 3508 × 2480 px).</small>
            <small className="text-sm text-muted">Kosongkan bagian nama siswa pada desain.</small>
            {jenis === 'partisipasi' && draf.juara.url && (
              <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); pakaiDesainJuara(); }} onKeyDown={(e) => e.key === 'Enter' && (e.stopPropagation(), pakaiDesainJuara())}
                className="mt-2 text-sm font-bold text-navy underline">atau pakai desain yang sama dengan Juara</span>
            )}
          </button>
        ) : (
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <b className="block font-bold text-ink">Atur posisi tulisan</b>
                <small className="text-sm text-muted">Geser tulisan pada gambar. Klik untuk memilih.</small>
              </div>
              <div className="flex items-center gap-3">
                <small className="text-xs text-subtle">{d.lebar} × {d.tinggi} px</small>
                <Button variant="outline" size="sm" icon={IoImageOutline} onClick={pilihGambar}>Ganti gambar</Button>
              </div>
            </div>
            <div
              ref={kanvas}
              onPointerMove={geser}
              onPointerUp={lepas}
              onPointerCancel={lepas}
              className="relative w-full touch-none overflow-hidden rounded-xl border border-line-soft bg-surface select-none"
              style={{ containerType: 'inline-size', aspectRatio: d.lebar && d.tinggi ? `${d.lebar} / ${d.tinggi}` : '297 / 210' }}
            >
              <img src={d.url} alt="Template sertifikat" draggable={false} className="pointer-events-none absolute inset-0 size-full object-fill" />
              {isianAktif.map((i) => {
                const g = d.tataLetak[i.kode];
                return (
                  <span key={i.kode} onPointerDown={(e) => pegang(e, i.kode)}
                    className={cx('absolute -translate-x-1/2 -translate-y-1/2 cursor-grab rounded px-[0.35em] py-[0.2em] leading-tight whitespace-nowrap active:cursor-grabbing', terpilih === i.kode ? 'border-[1.5px] border-primary bg-primary/10 shadow-[0_0_0_2px_rgba(0,99,154,0.2)]' : 'border border-dashed border-navy/45 bg-white/35')}
                    style={{ left: `${g.x}%`, top: `${g.y}%`, fontSize: `${g.ukuran}cqw`, color: g.warna, fontWeight: g.tebal ? 700 : 400 }}>
                    {contoh(i.kode)}
                  </span>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        {d.url && !memuat ? (
          <>
            <Card className="space-y-3">
              <span className="text-xs font-bold tracking-wide text-subtle uppercase">Tulisan yang ditampilkan</span>
              <div className="flex flex-wrap gap-1.5">
                {ISIAN.map((i) => {
                  const on = d.tataLetak[i.kode].aktif;
                  return (
                    <button key={i.kode} type="button" onClick={() => alihIsian(i.kode)}
                      className={cx('ui-press inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold', on ? (terpilih === i.kode ? 'bg-navy text-white' : 'bg-soft text-navy') : 'bg-surface text-subtle')}>
                      {on && <IoCheckmarkCircle />} {i.label}
                    </button>
                  );
                })}
              </div>
            </Card>
            {gaya && (
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <b className="font-bold text-ink">{labelIsian(terpilih)}</b>
                  <small className="text-xs text-subtle">Posisi {gaya.x.toFixed(0)}%, {gaya.y.toFixed(0)}%</small>
                </div>
                <label className="block">
                  <span className="flex justify-between text-sm text-muted">Ukuran huruf <em className="font-semibold text-ink not-italic">{gaya.ukuran.toFixed(1)}</em></span>
                  <input type="range" min="0.8" max="8" step="0.1" value={gaya.ukuran} onChange={(e) => aturGaya({ ukuran: Number(e.target.value) })} className="mt-1 w-full accent-navy" />
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 rounded-xl border border-line-soft px-3 py-1.5 text-sm">
                    <input type="color" value={gaya.warna} onChange={(e) => aturGaya({ warna: e.target.value })} className="size-6 cursor-pointer rounded border-0 bg-transparent p-0" />
                    Warna
                  </label>
                  <button type="button" onClick={() => aturGaya({ tebal: !gaya.tebal })} className={cx('rounded-xl border px-3 py-1.5 text-sm', gaya.tebal ? 'border-navy bg-soft text-navy' : 'border-line-soft text-muted')}><b>B</b> Tebal</button>
                  <button type="button" onClick={() => aturGaya({ x: 50 })} className="rounded-xl border border-line-soft px-3 py-1.5 text-sm text-muted hover:text-navy">Tengahkan</button>
                </div>
              </Card>
            )}
            <Button size="lg" className="w-full" icon={IoSaveOutline} loading={menyimpan} disabled={!d.ubah} onClick={simpan}>{menyimpan ? 'Menyimpan...' : d.ubah ? 'Simpan template' : 'Tersimpan'}</Button>
            <Button variant="outline" className="w-full" icon={IoEyeOutline} onClick={lihatContoh}>Lihat contoh</Button>
            {d.id && <Button variant="danger" className="w-full" icon={IoTrashOutline} onClick={hapus}>Hapus template {labelJenis.toLowerCase()}</Button>}
          </>
        ) : (
          <Card className="space-y-3">
            <h3 className="flex items-center gap-2 font-bold text-ink"><IoInformationCircleOutline className="text-navy" /> Cara kerja</h3>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
              <li><b className="text-ink">Unggah</b> desain sertifikat kosong (PNG/JPG) yang sudah berisi logo, tanda tangan & stempel.</li>
              <li><b className="text-ink">Geser</b> tulisan contoh (nama, sekolah, predikat, …) ke posisi yang pas.</li>
              <li>Saat hasil diumumkan, siswa & guru <b className="text-ink">mengunduh</b> sertifikat dengan nama siswa masing-masing.</li>
            </ol>
          </Card>
        )}
      </aside>
    </div>
  );
}
