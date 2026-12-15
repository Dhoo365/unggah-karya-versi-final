/*
  Admin › Kelola Dewan Juri (versi mobile: AdminJuri.vue)  —  /admin/juri
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoAddOutline,
  IoBanOutline,
  IoBodyOutline,
  IoCheckmarkCircle,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoCloudUploadOutline,
  IoColorPaletteOutline,
  IoCreateOutline,
  IoDocumentTextOutline,
  IoEllipsisHorizontalCircleOutline,
  IoEllipsisVertical,
  IoFlaskOutline,
  IoHammerOutline,
  IoHourglassOutline,
  IoIdCardOutline,
  IoMailOutline,
  IoMusicalNotesOutline,
  IoPricetagOutline,
  IoRefreshOutline,
  IoRemoveCircleOutline,
  IoRibbonOutline,
  IoShieldCheckmarkOutline,
  IoShieldOutline,
  IoSwapVerticalOutline,
} from 'react-icons/io5';
import { Dropdown, Modal } from '../../components/feedback/index.js';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { INPUT, Isian, KotakCari, Status, useData } from '../ui.jsx';
import {
  ubahJuri,
  aturStatusJuri,
  kirimUlangPakta,
  tugaskanJuri,
  hapusPenugasan,
  ambilDaftarJuri,
  ambilBidangUntukPenugasan,
  LABEL_PENUGASAN,
} from '@sikarya/services/adminService';
import { statusDokumenResmi, unggahDokumenResmi, urlDokumenResmi } from '@sikarya/lib/dokumenResmi';

const KATEGORI = [
  { key: 'tari', label: 'Seni Tari', ket: 'Tari kreasi, tari tradisional, koreografi', icon: IoBodyOutline },
  { key: 'musik', label: 'Musik & Vokal', ket: 'Menyanyi solo, paduan suara, instrumen', icon: IoMusicalNotesOutline },
  { key: 'kriya', label: 'Kriya & Vokasi', ket: 'Kriya, desain, poster, film, karya vokasi', icon: IoColorPaletteOutline },
  { key: 'kir', label: 'KIR', ket: 'Karya ilmiah remaja & penelitian', icon: IoFlaskOutline },
  { key: 'lainnya', label: 'Lainnya', ket: 'Bidang di luar kategori di atas', icon: IoEllipsisHorizontalCircleOutline },
];
const labelKategori = (k) => KATEGORI.find((x) => x.key === k)?.label ?? 'Lainnya';
const inisial = (nama) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();
const fmtTgl = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' });
const SARAN_PERAN = ['Ketua Dewan Juri', 'Anggota Dewan Juri', 'Juri Tamu'];
const IKON_STATUS = { diterima: IoCheckmarkCircleOutline, menunggu: IoHourglassOutline, ditolak: IoCloseCircleOutline };
const TONE_STATUS = { diterima: 'green', menunggu: 'amber', ditolak: 'red' };
const URUT_STATUS = { menunggu: 0, ditolak: 1, diterima: 2 };
const bidangDari = (label) => label.split(' — ').slice(1).join(' — ') || label;
const lombaDari = (label) => (label.includes(' — ') ? label.split(' — ')[0] : '');

/** Bentuk kartu untuk tampilan. */
function keKartu(j) {
  const aktif = j.status === 'aktif';
  const chips = [];
  if (!aktif) chips.push({ label: 'Nonaktif', tone: 'gray', icon: IoBanOutline });
  else if (!j.paktaDisetujui) chips.push({ label: 'Menunggu Aktivasi & Pakta', tone: 'amber', icon: IoRemoveCircleOutline });
  else if (j.tugas.some((t) => t.status === 'diterima')) chips.push({ label: 'Aktif Menilai', tone: 'green', icon: IoCheckmarkCircleOutline });
  else if (j.tugas.some((t) => t.status === 'menunggu')) chips.push({ label: 'Menunggu Jawaban Juri', tone: 'amber', icon: IoHourglassOutline });
  else chips.push({ label: 'Siap Tugas (Cadangan)', tone: 'blue', icon: IoShieldOutline });
  for (const t of j.tugas)
    chips.push({
      label: `${t.label} • ${LABEL_PENUGASAN[t.status]}`,
      tone: t.status === 'diterima' ? 'blue' : t.status === 'menunggu' ? 'amber' : 'red',
      icon: t.status === 'diterima' ? IoRibbonOutline : t.status === 'menunggu' ? IoHourglassOutline : IoCloseCircleOutline,
    });
  if (j.bidangKeahlian) chips.push({ label: j.bidangKeahlian, tone: 'gray', icon: IoDocumentTextOutline });
  return {
    id: j.id,
    data: j,
    kategori: j.kategori,
    initial: inisial(j.nama),
    avatarTone: aktif && j.paktaDisetujui ? 'blue' : 'amber',
    name: j.nama,
    role: j.peran || `Juri ${labelKategori(j.kategori)}`,
    meta: [j.nomor ? `ID: ${j.nomor}` : '', j.instansi ? `Instansi: ${j.instansi}` : ''].filter(Boolean).join(' • '),
    chips,
    warning: aktif && !j.paktaDisetujui ? 'Undangan akun dikirim ke email juri' : '',
    sk: j.nomorSk ? `SK Penugasan: ${j.nomorSk}` : 'SK penugasan belum dicatat',
  };
}

export default function JuriPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const { data, memuat, galat, muatUlang } = useData(ambilDaftarJuri, [], []);
  const juriDb = data ?? [];
  const [query, setQuery] = useState('');
  const [aktif, setAktif] = useState('semua');
  const [urut, setUrut] = useState('default');
  const [panelId, setPanelId] = useState(null);
  const [edit, setEdit] = useState(null);
  const [galatEdit, setGalatEdit] = useState('');

  /* ---------- SK penugasan ---------- */
  const [sk, setSk] = useState({ ada: false, tanggal: '' });
  const muatSk = async () => {
    try {
      const s = (await statusDokumenResmi())['sk-dewan-juri'];
      setSk({ ada: !!s?.ada, tanggal: s?.diperbarui ? fmtTgl(s.diperbarui) : '' });
    } catch {
      setSk({ ada: false, tanggal: '' });
    }
  };
  useEffect(() => {
    muatSk();
  }, []);
  const unggahSk = async () => {
    const file = await a.pilihBerkas('application/pdf', 10);
    if (!file) return;
    const r = await a.jalankan('Mengunggah SK...', () => unggahDokumenResmi('sk-dewan-juri', file), 'SK penugasan dewan juri berhasil diunggah.');
    if (r) muatSk();
  };
  const lihatSk = async () => {
    const url = await a.jalankan('Membuka SK...', () => urlDokumenResmi('sk-dewan-juri'));
    if (url) a.bukaUrl(url);
  };

  const juri = juriDb.map(keKartu);
  const filters = [
    { key: 'semua', label: 'Semua', count: juri.length },
    ...KATEGORI.filter((k) => k.key !== 'lainnya' || juri.some((j) => j.kategori === 'lainnya')).map((k) => ({ ...k, count: juri.filter((j) => j.kategori === k.key).length })),
  ];
  const q = query.trim().toLowerCase();
  let tampil = juri.filter(
    (j) => (aktif === 'semua' || j.kategori === aktif) && (!q || `${j.name} ${j.role} ${j.meta} ${j.data.email} ${j.chips.map((c) => c.label).join(' ')}`.toLowerCase().includes(q))
  );
  if (urut === 'nama') tampil = [...tampil].sort((x, y) => x.name.localeCompare(y.name));

  const daftarAktif = juriDb.filter((j) => j.status === 'aktif');
  const bertugas = daftarAktif.filter((j) => j.tugas.length).length;
  const paktaValid = daftarAktif.filter((j) => j.paktaDisetujui).length;
  const persen = daftarAktif.length ? Math.round((paktaValid / daftarAktif.length) * 100) : 0;
  const stats = [
    { label: 'Juri Terdaftar', value: juriDb.length, unit: 'Personil', icon: IoIdCardOutline, tone: 'blue', note: `${daftarAktif.length} akun aktif` },
    { label: 'Juri Bertugas', value: bertugas, unit: 'Aktif', icon: IoHammerOutline, tone: 'sky', note: `Mencakup ${new Set(daftarAktif.map((j) => j.kategori)).size} Kategori` },
    { label: 'Juri Cadangan', value: daftarAktif.length - bertugas, unit: 'Siap Tugas', icon: IoShieldOutline, tone: 'gray', note: 'Belum ada penugasan' },
    { label: 'Pakta Integritas', value: `${persen}%`, unit: 'Valid', icon: IoShieldCheckmarkOutline, tone: 'green', note: persen === 100 ? 'Semua juri aktif sudah setuju' : `${daftarAktif.length - paktaValid} menunggu` },
  ];

  /* ---------- Aksi ---------- */
  const kirimUlang = async (j) => {
    const r = await a.jalankan('Mengirim ulang tautan...', () => kirimUlangPakta(j.id));
    if (r) a.toast(r.jenis === 'undangan' ? `Undangan akun dikirim ulang ke ${j.data.email}.` : `Tautan atur kata sandi dikirim ke ${j.data.email}.`, 'success');
  };
  const panel = juri.find((j) => j.id === panelId) ?? null;
  const hitung = (j, s) => j.data.tugas.filter((t) => t.status === s).length;
  const kirimUlangTugas = async (j, t) => {
    const r = await a.jalankan('Mengirim ulang permintaan...', () => tugaskanJuri(j.id, t.idBidang), `Permintaan dikirim ulang ke ${j.name}.`);
    if (r) muatUlang();
  };
  const cabutSatu = async (j, t) => {
    const diterima = t.status === 'diterima';
    const ok = await a.konfirmasi(
      diterima ? 'Cabut penugasan?' : 'Batalkan permintaan?',
      diterima ? `${j.name} tidak lagi menilai ${bidangDari(t.label)}. Nilai yang sudah diberikan tetap tersimpan bila ada.` : `Permintaan menilai ${bidangDari(t.label)} ke ${j.name} dibatalkan.`,
      diterima ? 'Cabut' : 'Batalkan',
      true
    );
    if (!ok) return;
    const r = await a.jalankan('Memproses...', () => hapusPenugasan(t.id), diterima ? 'Penugasan dicabut.' : 'Permintaan dibatalkan.');
    if (r) muatUlang();
  };
  const tambahTugas = async (j) => {
    if (j.data.status !== 'aktif') return a.toast('Aktifkan juri terlebih dahulu.', 'danger');
    const semua = await a.jalankan('Memuat bidang lomba...', ambilBidangUntukPenugasan);
    if (!semua) return;
    const sudah = new Set(j.data.tugas.filter((t) => t.status !== 'ditolak').map((t) => t.idBidang));
    const opsi = semua.filter((b) => !sudah.has(b.id)).map((b) => ({ label: b.label, value: String(b.id) }));
    if (!opsi.length) return a.info('Penugasan', 'Tidak ada bidang lomba lain yang bisa ditugaskan. Buat lomba & bidangnya di Dashboard.');
    const id = await a.pilihRadio(`Minta ${j.name} menilai`, opsi, 'Kirim Permintaan');
    if (!id) return;
    const label = opsi.find((o) => o.value === id)?.label ?? 'bidang lomba';
    const r = await a.jalankan('Mengirim permintaan...', () => tugaskanJuri(j.id, Number(id)), `Permintaan dikirim. ${j.name} perlu menyatakan bersedia untuk ${label}.`);
    if (r) muatUlang();
  };

  /* ---------- Ubah data / kategori ---------- */
  const ubah = (j, mode = 'data') => {
    setGalatEdit('');
    setEdit({ mode, j, nama: j.data.nama, peran: j.data.peran ?? '', instansi: j.data.instansi ?? '', bidang: j.data.bidangKeahlian ?? '', sk: j.data.nomorSk ?? '', kategori: j.kategori });
  };
  const setE = (k, v) => setEdit((e) => ({ ...e, [k]: v }));
  const adaPerubahan = (() => {
    if (!edit) return false;
    const d = edit.j.data;
    if (edit.mode === 'kategori') return edit.kategori !== edit.j.kategori;
    return edit.nama.trim() !== d.nama || edit.peran.trim() !== (d.peran ?? '') || edit.instansi.trim() !== (d.instansi ?? '') || edit.bidang.trim() !== (d.bidangKeahlian ?? '') || edit.sk.trim() !== (d.nomorSk ?? '');
  })();
  const simpanEdit = async () => {
    const e = edit;
    if (e.mode === 'data' && e.nama.trim().length < 3) return setGalatEdit('Nama juri wajib diisi (min. 3 huruf).');
    const data = e.mode === 'kategori' ? { kategori: e.kategori } : { nama: e.nama.trim(), peran: e.peran.trim(), instansi: e.instansi.trim(), bidang: e.bidang.trim(), nomorSk: e.sk.trim() };
    const r = await a.jalankan('Menyimpan...', () => ubahJuri(e.j.data, data), e.mode === 'kategori' ? `Kategori ${e.j.name} menjadi ${labelKategori(e.kategori)}.` : 'Data juri diperbarui.');
    if (!r) return;
    setEdit(null);
    muatUlang();
  };

  const nonaktifkan = async (j) => {
    const ok = await a.konfirmasi('Nonaktifkan juri?', `${j.name} tidak akan bisa masuk dan menilai karya lagi. Penilaian yang sudah masuk tetap tersimpan.`, 'Nonaktifkan', true);
    if (!ok) return;
    const r = await a.jalankan('Menonaktifkan juri...', () => aturStatusJuri(j.data, false), 'Juri dinonaktifkan.');
    if (r) muatUlang();
  };
  const aktifkan = async (j) => {
    const r = await a.jalankan('Mengaktifkan juri...', () => aturStatusJuri(j.data, true), 'Juri diaktifkan kembali.');
    if (r) muatUlang();
  };
  const menuItems = (j) => {
    const on = j.data.status === 'aktif';
    return [
      { label: 'Permintaan menilai', icon: IoRibbonOutline, onClick: () => setPanelId(j.id) },
      { label: 'Ubah Data', icon: IoCreateOutline, onClick: () => ubah(j) },
      { label: 'Ubah Kategori', icon: IoPricetagOutline, onClick: () => ubah(j, 'kategori') },
      {
        label: 'Status Pakta Integritas',
        icon: IoShieldCheckmarkOutline,
        onClick: () =>
          a.info(
            'Pakta Integritas',
            j.data.paktaDisetujui
              ? `${j.name} menyetujui pakta integritas pada ${fmtTgl(j.data.paktaDisetujui)}.`
              : `${j.name} belum menyetujui pakta integritas. Pakta disetujui juri saat pertama kali masuk ke aplikasi.`
          ),
      },
      ...(on && !j.data.paktaDisetujui ? [{ label: 'Kirim Ulang Undangan', icon: IoMailOutline, onClick: () => kirimUlang(j) }] : []),
      { divider: true },
      on ? { label: 'Nonaktifkan Juri', icon: IoBanOutline, tone: 'danger', onClick: () => nonaktifkan(j) } : { label: 'Aktifkan Kembali', icon: IoRefreshOutline, onClick: () => aktifkan(j) },
    ];
  };

  return (
    <div className="space-y-6">
      {/* Statistik */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wide text-subtle uppercase">{s.label}</span>
              <Pill tone={s.tone} icon={s.icon} className="px-2" />
            </div>
            <p><b className="text-3xl font-bold text-ink">{s.value}</b> <span className="text-sm text-muted">{s.unit}</span></p>
            <p className="text-xs text-muted">{s.note}</p>
          </Card>
        ))}
      </section>

      {/* SK + tambah */}
      <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card className="flex flex-wrap items-center gap-4 py-4">
          <span className="grid size-11 place-items-center rounded-xl bg-soft text-navy"><IoDocumentTextOutline className="size-6" /></span>
          <div className="min-w-0 flex-1">
            <b className="block font-bold text-ink">SK Penugasan Dewan Juri</b>
            <small className="text-sm text-muted">{sk.ada ? `Sudah diunggah${sk.tanggal ? ` • ${sk.tanggal}` : ''}` : 'Belum diunggah'}</small>
          </div>
          {sk.ada ? (
            <div className="flex gap-2">
              <Button variant="soft" size="sm" onClick={lihatSk}>Lihat</Button>
              <Button variant="outline" size="sm" onClick={unggahSk}>Ganti</Button>
            </div>
          ) : (
            <Button variant="soft" size="sm" icon={IoCloudUploadOutline} onClick={unggahSk}>Unggah PDF</Button>
          )}
        </Card>
        <Button size="lg" icon={IoAddOutline} className="h-full min-h-12" onClick={() => navigate(RUTE.admin.juriBaru)}>Tambah Juri Baru</Button>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={query} onChange={setQuery} placeholder="Cari nama juri, NIP, atau keahlian..." className="min-w-64 flex-1" />
        <Dropdown
          trigger={({ toggle }) => <Button variant="outline" icon={IoSwapVerticalOutline} onClick={toggle}>{urut === 'nama' ? 'Nama A–Z' : 'Terbaru'}</Button>}
          items={[
            { label: 'Terbaru ditambahkan', onClick: () => setUrut('default') },
            { label: 'Nama A–Z', onClick: () => setUrut('nama') },
          ]}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f.key} type="button" onClick={() => setAktif(f.key)}
            className={cx('ui-press rounded-full px-4 py-2 text-sm font-semibold', aktif === f.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>
            {f.label} ({f.count})
          </button>
        ))}
      </div>

      <Status memuat={memuat} galat={galat} kosong={!juri.length} ulang={muatUlang} pesanKosong='Belum ada juri. Tekan "Tambah Juri Baru" untuk mengundang juri.'>
        {!tampil.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Tidak ada juri yang cocok dengan pencarian / filter.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {tampil.map((j) => (
              <Card key={j.id} as="article" className={cx('flex flex-col gap-4', j.data.status !== 'aktif' && 'opacity-75')}>
                <div className="flex items-start gap-3">
                  <Avatar initials={j.initial} tone={j.avatarTone} />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-ink">{j.name}</h3>
                    <b className="block text-sm font-semibold text-navy">{j.role}</b>
                    <p className="text-xs text-muted">{j.meta}</p>
                  </div>
                  <Dropdown
                    trigger={({ toggle }) => (
                      <button type="button" aria-label={`Menu ${j.name}`} onClick={toggle} className="ui-press grid size-9 place-items-center rounded-lg text-muted hover:bg-surface"><IoEllipsisVertical className="size-5" /></button>
                    )}
                    items={menuItems(j)}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {j.chips.map((c) => <Pill key={c.label} tone={c.tone} icon={c.icon} className="max-w-full truncate">{c.label}</Pill>)}
                </div>
                {j.warning ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    <span className="inline-flex items-center gap-1.5"><IoMailOutline /> {j.warning}</span>
                    <button type="button" className="font-bold underline" onClick={() => kirimUlang(j)}>Kirim Ulang</button>
                  </div>
                ) : j.data.paktaDisetujui ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                    <span className="inline-flex items-center gap-1.5 font-semibold"><IoCheckmarkCircle /> Pakta Integritas Valid</span>
                    <span className="text-xs">Disetujui {fmtTgl(j.data.paktaDisetujui)}</span>
                  </div>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3">
                  <span className="text-xs text-muted">{j.sk}</span>
                  <Button variant="soft" size="sm" icon={IoRibbonOutline} onClick={() => setPanelId(j.id)}>
                    Permintaan Menilai{j.data.tugas.length ? ` (${j.data.tugas.length})` : ''}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Status>

      {/* Panel permintaan menilai */}
      <Modal
        open={!!panel}
        onClose={() => setPanelId(null)}
        title={panel?.name ?? ''}
        subtitle={panel ? panel.data.bidangKeahlian || panel.data.instansi || 'Dewan juri' : ''}
        icon={IoRibbonOutline}
        size="lg"
        footer={
          panel && (
            <>
              <Button variant="ghost" onClick={() => setPanelId(null)}>Tutup</Button>
              <Button icon={IoAddOutline} onClick={() => tambahTugas(panel)}>Kirim permintaan baru</Button>
            </>
          )
        }
      >
        {panel && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              {[['diterima', 'Bersedia', 'text-emerald-700'], ['menunggu', 'Menunggu', 'text-amber-700'], ['ditolak', 'Menolak', 'text-red-700']].map(([s, l, c]) => (
                <div key={s} className="rounded-xl bg-surface p-3"><b className={cx('block text-2xl', c)}>{hitung(panel, s)}</b><span className="text-xs text-muted">{l}</span></div>
              ))}
            </div>
            <p className="text-sm text-muted">
              Juri menerima notifikasi untuk setiap permintaan dan menyatakan <b className="text-ink">bersedia</b> atau <b className="text-ink">menolak</b> dari berandanya. Hanya bidang yang disetujui yang bisa dinilai juri.
            </p>
            <div className="space-y-2">
              {!panel.data.tugas.length && <p className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">Belum ada permintaan menilai untuk juri ini.</p>}
              {[...panel.data.tugas].sort((x, y) => URUT_STATUS[x.status] - URUT_STATUS[y.status]).map((t) => {
                const Ikon = IKON_STATUS[t.status];
                return (
                  <article key={t.id} className="flex items-start gap-3 rounded-xl border border-line-soft p-3">
                    <Ikon className={cx('mt-0.5 size-5 shrink-0', { diterima: 'text-emerald-600', menunggu: 'text-amber-600', ditolak: 'text-red-600' }[t.status])} />
                    <div className="min-w-0 flex-1">
                      <b className="block text-sm font-semibold text-ink">{bidangDari(t.label)}</b>
                      <small className="block text-xs text-muted">{lombaDari(t.label)}</small>
                      <Pill tone={TONE_STATUS[t.status]} className="mt-1">{LABEL_PENUGASAN[t.status]}</Pill>
                      {t.status === 'ditolak' && t.alasan && <q className="mt-1 block text-xs text-red-800 italic">{t.alasan}</q>}
                    </div>
                    <div className="flex shrink-0 flex-col gap-1.5">
                      {t.status === 'ditolak' && <Button variant="soft" size="sm" onClick={() => kirimUlangTugas(panel, t)}>Kirim ulang</Button>}
                      <Button variant="danger" size="sm" onClick={() => cabutSatu(panel, t)}>{t.status === 'diterima' ? 'Cabut' : 'Batalkan'}</Button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </Modal>

      {/* Panel ubah data / kategori */}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.mode === 'kategori' ? 'Kategori Penilaian' : 'Ubah Data Juri'}
        subtitle={edit?.j.name}
        icon={edit?.mode === 'kategori' ? IoPricetagOutline : IoCreateOutline}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEdit(null)}>Batal</Button>
            <Button disabled={!adaPerubahan} onClick={simpanEdit}>Simpan</Button>
          </>
        }
      >
        {edit &&
          (edit.mode === 'data' ? (
            <div className="space-y-4">
              <Isian label="Nama lengkap & gelar" wajib galat={galatEdit}>
                <input className={INPUT} value={edit.nama} placeholder="mis. Dr. Benny Pinontoan, M.Sn." onChange={(e) => { setE('nama', e.target.value); setGalatEdit(''); }} />
              </Isian>
              <Isian label="Peran dalam dewan juri">
                <input className={INPUT} value={edit.peran} placeholder="mis. Ketua Dewan Juri" onChange={(e) => setE('peran', e.target.value)} />
              </Isian>
              <div className="-mt-2 flex flex-wrap gap-1.5">
                {SARAN_PERAN.map((s) => (
                  <button key={s} type="button" onClick={() => setE('peran', s)} className={cx('rounded-full px-3 py-1 text-xs font-semibold', edit.peran === s ? 'bg-navy text-white' : 'bg-surface text-muted hover:text-navy')}>{s}</button>
                ))}
              </div>
              <Isian label="Instansi / asal"><input className={INPUT} value={edit.instansi} placeholder="mis. Universitas Negeri Manado" onChange={(e) => setE('instansi', e.target.value)} /></Isian>
              <Isian label="Bidang keahlian"><input className={INPUT} value={edit.bidang} placeholder="mis. Seni Rupa & Desain" onChange={(e) => setE('bidang', e.target.value)} /></Isian>
              <Isian label="Nomor SK penugasan"><input className={INPUT} value={edit.sk} placeholder="mis. 800/DIKDA/SK/2026" onChange={(e) => setE('sk', e.target.value)} /></Isian>
              <p className="text-xs text-subtle">Email akun juri tidak dapat diubah dari sini.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted">Kategori dipakai untuk mengelompokkan juri dan memudahkan memilih juri saat membuat bidang lomba.</p>
              {KATEGORI.map((k) => {
                const on = edit.kategori === k.key;
                return (
                  <button key={k.key} type="button" onClick={() => setE('kategori', k.key)}
                    className={cx('ui-press flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left', on ? 'border-navy bg-soft/50' : 'border-line-soft hover:border-line')}>
                    <span className={cx('grid size-10 place-items-center rounded-lg', on ? 'bg-navy text-white' : 'bg-surface text-navy')}><k.icon className="size-5" /></span>
                    <span className="min-w-0 flex-1"><b className="block text-sm font-bold text-ink">{k.label}</b><small className="text-xs text-muted">{k.ket}</small></span>
                    {on && <IoCheckmarkCircle className="size-6 text-navy" />}
                  </button>
                );
              })}
            </div>
          ))}
      </Modal>
    </div>
  );
}
