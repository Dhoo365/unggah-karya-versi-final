/*
  Admin › Kriteria & Rubrik (versi mobile: AdminKriteria.vue)  —  /admin/kriteria
*/
import { useCallback, useEffect, useState } from 'react';
import {
  IoAddOutline,
  IoCopyOutline,
  IoCreateOutline,
  IoDocumentTextOutline,
  IoEllipsisVertical,
  IoFlagOutline,
  IoLockClosedOutline,
  IoLockOpenOutline,
  IoPeopleOutline,
  IoRibbonOutline,
  IoSettingsOutline,
  IoShieldCheckmarkOutline,
  IoSwapHorizontalOutline,
  IoTrashOutline,
  IoWarningOutline,
} from 'react-icons/io5';
import { Dropdown } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { Kerangka } from '../ui.jsx';
import { simpanKriteria, salinRubrik, ambilUrlDokumenAdmin, ambilBidangRubrik, ambilRubrik, bukaKunciRubrik } from '@sikarya/services/adminService';
import { PesanError } from '@sikarya/lib/supabase';

const tahunIni = new Date().getFullYear();
const KOSONG = { id: 0, nama: 'Belum ada bidang lomba', jenjang: 'Buat lomba & bidang di Dashboard', juri: 0, peserta: 0, terkunci: true, jumlahKriteria: 0 };
const WARNA = [
  { bar: 'bg-navy', chip: 'bg-navy text-white' },
  { bar: 'bg-sky-500', chip: 'bg-sky-100 text-sky-800' },
  { bar: 'bg-amber-400', chip: 'bg-amber-100 text-amber-900' },
];
const warna = (i) => WARNA[i % WARNA.length];
const no = (i) => String(i + 1).padStart(2, '0');

export default function KriteriaPage() {
  const a = useAksi();
  const [daftarBidang, setDaftarBidang] = useState([]);
  const [bidang, setBidang] = useState(KOSONG);
  const [terkunci, setTerkunci] = useState(true);
  const [kriteria, setKriteria] = useState([]);
  const [belumDisimpan, setBelumDisimpan] = useState(false);
  const [memuat, setMemuat] = useState(true);

  const muat = useCallback(async (idPilih) => {
    try {
      const daftar = await ambilBidangRubrik();
      setDaftarBidang(daftar);
      const b = daftar.find((x) => x.id === idPilih) ?? daftar[0] ?? KOSONG;
      setBidang(b);
      if (b.id) {
        const data = await ambilRubrik(b.id);
        const k = data.map((x) => ({ id: x.id ?? null, weight: x.bobot, min: x.min, title: x.judul, short: x.singkat || x.judul.split(' ').slice(0, 2).join(' '), indicator: x.indikator }));
        setKriteria(k);
        // Rubrik kosong langsung masuk mode edit.
        setTerkunci(b.terkunci && k.length > 0);
      } else {
        setKriteria([]);
        setTerkunci(true);
      }
      setBelumDisimpan(false);
      return true;
    } catch (e) {
      console.error(e);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat rubrik.', 'danger');
      return null;
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const total = kriteria.reduce((s, c) => s + c.weight, 0);
  const seimbang = total === 100;

  /** Rubrik yang terkunci harus dibuka dulu sebelum diubah. */
  const pastikanBisaEdit = async () => {
    if (!terkunci) return true;
    const ok = await a.konfirmasi('Buka kunci rubrik?', 'Rubrik sedang aktif dipakai juri. Perubahan baru berlaku setelah Anda menyimpan & mengunci ulang.', 'Buka Kunci');
    if (!ok) return false;
    const r = await a.jalankan('Membuka kunci...', () => bukaKunciRubrik(bidang.id));
    if (r) setTerkunci(false);
    return !!r;
  };
  const lihatSk = async () => {
    const url = await a.jalankan('Membuka SK...', () => ambilUrlDokumenAdmin('sk-regulasi-penilaian'));
    if (url) a.bukaUrl(url);
  };

  const gantiBidang = async (id) => {
    if (id === bidang.id) return;
    if (!terkunci && belumDisimpan && !(await a.konfirmasi('Ganti bidang?', 'Perubahan rubrik yang belum disimpan akan hilang.', 'Ganti', true))) return;
    const r = await a.jalankan('Memuat rubrik...', () => muat(id));
    if (r) a.toast(`Menampilkan rubrik: ${daftarBidang.find((b) => b.id === id)?.nama ?? ''}`);
  };

  const ubahKe = (i, perubahan) => {
    setKriteria((l) => l.map((c, j) => (j === i ? { ...c, ...perubahan } : c)));
    setBelumDisimpan(true);
  };

  const ubahBobot = async (i) => {
    const c = kriteria[i];
    if (!(await pastikanBisaEdit())) return;
    const d = await a.formAlert(
      `Ubah Bobot ${no(i)}`,
      [
        { name: 'bobot', type: 'number', label: 'Bobot (%)', value: c.weight, min: 1, max: 100 },
        { name: 'min', type: 'number', label: 'Passing grade (10–100)', value: c.min, min: 10, max: 100 },
      ],
      'Simpan',
      (v) => (!(Number(v.bobot) >= 1 && Number(v.bobot) <= 100) ? 'Bobot harus 1–100%.' : !(Number(v.min) >= 10 && Number(v.min) <= 100) ? 'Passing grade harus 10–100 poin.' : ''),
      'Total semua bobot harus tepat 100%.'
    );
    if (!d) return;
    ubahKe(i, { weight: Number(d.bobot), min: Number(d.min) });
    const baru = total - c.weight + Number(d.bobot);
    if (baru !== 100) a.toast(`Total bobot sekarang ${baru}%. Sesuaikan kriteria lain hingga 100%.`, 'warning');
  };

  const ubahTeks = async (i) => {
    const c = kriteria[i];
    if (!(await pastikanBisaEdit())) return;
    const d = await a.formAlert(
      'Ubah Kriteria',
      [
        { name: 'judul', type: 'text', label: 'Nama kriteria', value: c.title },
        { name: 'singkat', type: 'text', label: 'Nama singkat (untuk legenda)', value: c.short },
        { name: 'indikator', type: 'textarea', label: 'Indikator kurasi', value: c.indicator },
      ],
      'Simpan',
      (v) => ((v.judul ?? '').trim().length < 5 ? 'Nama kriteria minimal 5 karakter.' : '')
    );
    if (!d) return;
    ubahKe(i, { title: d.judul.trim(), short: (d.singkat ?? '').trim() || d.judul.trim().split(' ').slice(0, 2).join(' '), indicator: (d.indikator ?? '').trim() });
  };

  const hapus = async (i) => {
    const c = kriteria[i];
    if (kriteria.length <= 1) return a.toast('Rubrik minimal memiliki 1 kriteria.', 'warning');
    if (!(await pastikanBisaEdit())) return;
    if (!(await a.konfirmasi('Hapus kriteria?', `"${c.title}" (${c.weight}%) akan dihapus dari rubrik.`, 'Hapus', true))) return;
    setKriteria((l) => l.filter((_, j) => j !== i));
    setBelumDisimpan(true);
    const baru = total - c.weight;
    a.toast(`Kriteria dihapus. Total bobot sekarang ${baru}%.`, baru === 100 ? 'success' : 'warning');
  };

  const tambah = async () => {
    if (!bidang.id) return a.toast('Belum ada bidang lomba. Buat lomba & bidangnya di Dashboard.', 'warning');
    if (!(await pastikanBisaEdit())) return;
    const sisa = Math.max(0, 100 - total);
    const d = await a.formAlert(
      'Tambah Kriteria Baru',
      [
        { name: 'judul', type: 'text', label: 'Nama kriteria', placeholder: 'Mis. Orisinalitas Gagasan' },
        { name: 'singkat', type: 'text', label: 'Nama singkat (untuk legenda)', placeholder: 'Mis. Orisinalitas' },
        { name: 'bobot', type: 'number', label: `Bobot (%) — sisa ${sisa}%`, value: sisa || '', min: 1, max: 100 },
        { name: 'min', type: 'number', label: 'Passing grade (10–100)', value: 70, min: 10, max: 100 },
        { name: 'indikator', type: 'textarea', label: 'Indikator kurasi', placeholder: 'Apa yang dinilai juri pada kriteria ini' },
      ],
      'Tambah',
      (v) => {
        if ((v.judul ?? '').trim().length < 5) return 'Nama kriteria minimal 5 karakter.';
        if (!(Number(v.bobot) >= 1 && Number(v.bobot) <= 100)) return 'Bobot harus 1–100%.';
        if (!(Number(v.min) >= 10 && Number(v.min) <= 100)) return 'Passing grade harus 10–100 poin.';
        if ((v.indikator ?? '').trim().length < 10) return 'Indikator minimal 10 karakter.';
        return '';
      }
    );
    if (!d) return;
    setKriteria((l) => [
      ...l,
      { id: null, weight: Number(d.bobot), min: Number(d.min), title: d.judul.trim(), short: (d.singkat ?? '').trim() || d.judul.trim().split(' ').slice(0, 2).join(' '), indicator: d.indikator.trim() },
    ]);
    setBelumDisimpan(true);
    const baru = total + Number(d.bobot);
    if (baru !== 100) a.toast(`Kriteria ditambahkan (belum disimpan). Total bobot sekarang ${baru}%.`, 'warning');
    else a.toast('Total bobot sudah 100%. Tekan "Simpan & Kunci Rubrik" agar rubrik tersimpan.', 'success');
  };

  const simpanKunci = async () => {
    if (!seimbang) return a.toast(`Total bobot harus tepat 100% (sekarang ${total}%).`, 'warning');
    const data = kriteria.map((c) => ({ id: c.id, judul: c.title, singkat: c.short, bobot: c.weight, min: c.min, indikator: c.indicator }));
    const r = await a.jalankan('Menyimpan rubrik...', () => simpanKriteria(bidang.id, data), 'Rubrik disimpan & dikunci.');
    if (r) muat(bidang.id);
  };

  const salin = async () => {
    if (!terkunci) return a.toast('Simpan & kunci rubrik terlebih dahulu sebelum menyalin.', 'warning');
    if (!bidang.id || !kriteria.length) return a.toast('Belum ada rubrik untuk disalin.', 'warning');
    const lain = daftarBidang.filter((b) => b.id !== bidang.id);
    if (!lain.length) return a.toast('Tidak ada bidang lomba lain.', 'warning');
    const ke = await a.pilihRadio('Salin Rubrik ke...', lain.map((b) => ({ label: b.nama, value: String(b.id) })), 'Lanjut');
    if (!ke) return;
    const tujuan = lain.find((b) => String(b.id) === ke);
    if (!(await a.konfirmasi('Salin rubrik?', `${kriteria.length} kriteria dari bidang ini akan menimpa rubrik "${tujuan.nama}".`, 'Salin'))) return;
    const r = await a.jalankan('Menyalin rubrik...', () => salinRubrik(bidang.id, tujuan.id), `Rubrik berhasil disalin ke ${tujuan.nama}.`);
    if (r) setDaftarBidang(await ambilBidangRubrik());
  };

  if (memuat) return <Kerangka baris={4} />;

  return (
    <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
      {/* Daftar bidang */}
      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        <Card className="space-y-3 bg-navy text-white">
          <div className="flex items-center justify-between">
            <Pill tone="amber" icon={IoShieldCheckmarkOutline}>Regulasi {tahunIni}</Pill>
            <Dropdown
              trigger={({ toggle }) => <button type="button" aria-label="Pengaturan rubrik" onClick={toggle} className="ui-press grid size-9 place-items-center rounded-lg bg-white/10 hover:bg-white/20"><IoSettingsOutline className="size-5" /></button>}
              items={[
                terkunci ? { label: 'Buka Kunci Rubrik', icon: IoLockOpenOutline, onClick: pastikanBisaEdit } : { label: 'Simpan & Kunci Rubrik', icon: IoLockClosedOutline, onClick: simpanKunci },
                { label: 'Lihat SK Regulasi Penilaian', icon: IoDocumentTextOutline, onClick: lihatSk },
              ]}
            />
          </div>
          <h2 className="font-bold">Format Standar Penilaian Resmi TA {tahunIni}/{tahunIni + 1}</h2>
          <p className="text-sm text-white/75">
            Skala baku <b className="text-white">10 - 100 poin</b> rujukan Puspresnas Kemendikbudristek untuk sinkronisasi ke Pangkalan Talenta Daerah. Berdasarkan SK Dikda Sulut.
          </p>
        </Card>
        <Card className="p-2">
          <p className="px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-subtle uppercase">Bidang lomba</p>
          {!daftarBidang.length && <p className="px-3 py-4 text-sm text-muted">Belum ada bidang lomba. Buat lomba & bidangnya di Dashboard.</p>}
          <div className="max-h-[50vh] space-y-1 overflow-y-auto">
            {daftarBidang.map((b) => (
              <button key={b.id} type="button" onClick={() => gantiBidang(b.id)}
                className={cx('flex w-full items-start gap-2 rounded-xl px-3 py-2.5 text-left', b.id === bidang.id ? 'bg-soft text-navy' : 'hover:bg-surface')}>
                <IoRibbonOutline className={cx('mt-0.5 size-4 shrink-0', b.id === bidang.id ? 'text-navy' : 'text-subtle')} />
                <span className="min-w-0">
                  <b className="block text-sm font-semibold">{b.nama}</b>
                  <small className="text-xs text-muted">{b.jumlahKriteria ? `${b.jumlahKriteria} kriteria` : 'belum ada rubrik'}</small>
                </span>
              </button>
            ))}
          </div>
        </Card>
      </aside>

      <div className="min-w-0 space-y-6">
        {/* Bidang terpilih + bobot */}
        <Card className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="text-xs font-bold tracking-wide text-subtle uppercase">Kategori & Cabang Terpilih</span>
              <h2 className="text-xl font-bold text-ink">{bidang.nama}</h2>
              <p className="text-sm text-muted">{bidang.jenjang}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Pill tone="blue" icon={IoPeopleOutline}>{bidang.juri} Juri Terverifikasi</Pill>
                <Pill tone="gray" icon={IoFlagOutline}>{bidang.peserta} Peserta</Pill>
              </div>
            </div>
            <Pill tone={terkunci ? 'green' : 'amber'} icon={terkunci ? IoLockClosedOutline : IoLockOpenOutline}>{terkunci ? 'Rubrik Terkunci & Aktif' : 'Mode Edit (Belum Dikunci)'}</Pill>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-ink">Akumulasi Bobot Kriteria</h3>
              <span className={cx('text-sm font-bold', seimbang ? 'text-emerald-700' : 'text-amber-700')}>
                {total}% {seimbang ? 'Terdistribusi (Seimbang)' : total > 100 ? 'Melebihi 100%' : 'Belum 100%'}
              </span>
            </div>
            <div className="mt-3 flex h-4 overflow-hidden rounded-full bg-surface">
              {kriteria.map((c, i) => <div key={i} className={cx('h-full border-r-2 border-white last:border-0', warna(i).bar)} style={{ width: `${Math.min(c.weight, 100)}%` }} title={`${c.short} ${c.weight}%`} />)}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {kriteria.map((c, i) => (
                <li key={i} className="inline-flex items-center gap-1.5 text-xs text-muted"><i className={cx('size-2.5 rounded-full', warna(i).bar)} /><b className="text-ink">{c.weight}%</b> {c.short}</li>
              ))}
            </ul>
          </div>
        </Card>

        {/* Rincian */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">Rincian Komponen Penilaian</h2>
          <small className="text-sm text-muted">{kriteria.length} Parameter</small>
        </div>
        {!kriteria.length && (
          <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">
            {bidang.id ? 'Bidang ini belum memiliki rubrik. Tekan "Tambah Kriteria" untuk mulai menyusun.' : 'Belum ada bidang lomba. Buat lomba & bidangnya di Dashboard.'}
          </p>
        )}
        <div className="grid gap-4 lg:grid-cols-2">
          {kriteria.map((c, i) => (
            <Card key={i} as="article" className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className={cx('grid size-11 shrink-0 place-items-center rounded-xl text-sm font-bold', warna(i).chip)}>{no(i)}</span>
                <div className="min-w-0 flex-1">
                  <span className="text-xs font-bold text-subtle">Sub-Bobot: {c.weight}%</span>
                  <h3 className="font-bold text-ink">{c.title}</h3>
                </div>
                <Dropdown
                  trigger={({ toggle }) => <button type="button" aria-label={`Menu ${c.title}`} onClick={toggle} className="ui-press grid size-9 place-items-center rounded-lg text-muted hover:bg-surface"><IoEllipsisVertical className="size-5" /></button>}
                  items={[
                    { label: 'Ubah Bobot & Passing Grade', icon: IoSwapHorizontalOutline, onClick: () => ubahBobot(i) },
                    { label: 'Ubah Nama & Indikator', icon: IoCreateOutline, onClick: () => ubahTeks(i) },
                    { divider: true },
                    { label: 'Hapus Kriteria', icon: IoTrashOutline, tone: 'danger', onClick: () => hapus(i) },
                  ]}
                />
              </div>
              <p className="text-sm text-muted"><b className="text-ink">Indikator Kurasi:</b> {c.indicator || '-'}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2">
                <span className="text-xs text-muted">Batas Lulus (Passing Grade): <b className="text-ink">Min. {c.min} Poin</b></span>
                <Button variant="ghost" size="sm" onClick={() => ubahBobot(i)}>Ubah Bobot</Button>
              </div>
            </Card>
          ))}
        </div>

        {/* Aksi */}
        <Card className="space-y-3">
          {belumDisimpan && !terkunci && (
            <p className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900"><IoWarningOutline /> Perubahan rubrik belum tersimpan. Tekan "Simpan & Kunci Rubrik" agar tersimpan ke database.</p>
          )}
          <div className="flex flex-wrap gap-2">
            {!terkunci && (
              <Button icon={IoLockClosedOutline} disabled={!seimbang} onClick={simpanKunci}>{seimbang ? 'Simpan & Kunci Rubrik' : `Total bobot harus 100% (sekarang ${total}%)`}</Button>
            )}
            <Button variant="soft" icon={IoAddOutline} onClick={tambah}>Tambah Kriteria Baru</Button>
            <Button variant="outline" icon={IoCopyOutline} onClick={salin}>Salin Rubrik ke Cabang Lain</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
