/*
  Admin › Verifikasi Data (versi mobile: AdminVerifikasi.vue + PanelValidasiSertifikat.vue)
  /admin/verifikasi?tab=guru|karya|sertifikat|edit
*/
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  IoAlertCircleOutline,
  IoCheckmarkCircle,
  IoCheckmarkDoneOutline,
  IoChevronBackOutline,
  IoChevronForwardOutline,
  IoCloseCircleOutline,
  IoCloseOutline,
  IoCreateOutline,
  IoDocumentAttachOutline,
  IoDocumentTextOutline,
  IoLayersOutline,
  IoLinkOutline,
  IoPersonOutline,
  IoRefreshOutline,
  IoRibbonOutline,
  IoSchoolOutline,
  IoSwapVerticalOutline,
  IoTimeOutline,
  IoTrophyOutline,
  IoInformationCircleOutline,
} from 'react-icons/io5';
import { Dropdown } from '../../components/feedback/index.js';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { Kerangka, KotakCari } from '../ui.jsx';
import {
  ambilGuruMenunggu,
  verifikasiAkunGuru,
  ambilKaryaMenunggu,
  validasiKarya,
  ambilUrlBerkasAdmin,
  ambilPengajuanEdit,
  putuskanEditKarya,
  validasiPrestasi,
  tolakPrestasi,
  validasiMassal,
  ambilSertifikatAdmin,
  urlKaryaPrestasiAdmin,
} from '@sikarya/services/adminService';
import { namaBerkas, PesanError } from '@sikarya/lib/supabase';
import DetailLombaModal from './DetailLombaModal.jsx';
import { KartuKaryaPrestasi, useBukaKarya } from '../bersama/KaryaPrestasi.jsx';

const TABS = [
  { key: 'guru', label: 'Akun Guru', icon: IoPersonOutline },
  { key: 'karya', label: 'Berkas Karya', icon: IoLayersOutline },
  { key: 'sertifikat', label: 'Sertifikat', icon: IoRibbonOutline },
  { key: 'edit', label: 'Edit Karya', icon: IoCreateOutline },
];
const inisial = (nama) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();
const fmtWaktu = (iso) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';
const fmtTgl = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
function waktuRelatif(iso) {
  if (!iso) return '-';
  const menit = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (menit < 60) return `${Math.max(menit, 1)} mnt lalu`;
  const jam = Math.round(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.round(jam / 24);
  if (hari === 1) return 'Kemarin';
  if (hari < 7) return `${hari} hari lalu`;
  return fmtTgl(iso);
}
const LABEL_KOLOM = { judul: 'Judul karya', deskripsi: 'Deskripsi', tautan_video: 'Tautan', nama_tim: 'Nama tim', anggota_tim: 'Anggota tim', nama_guru: 'Guru pembimbing' };
const teksNilai = (v) => (Array.isArray(v) ? v.join(', ') : String(v ?? ''));
const daftarUbah = (p) =>
  Object.keys(p.dataBaru).filter((k) => LABEL_KOLOM[k]).map((k) => ({ kunci: k, label: LABEL_KOLOM[k], lama: teksNilai(p.dataLama[k]), baru: teksNilai(p.dataBaru[k]) }));

function Data({ items }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
      {items.filter(Boolean).map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-subtle">{k}</dt>
          <dd className="font-medium break-words text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Kosong({ children }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
      <IoCheckmarkDoneOutline className="size-10 text-emerald-500" />
      <p className="text-sm text-muted">{children}</p>
    </div>
  );
}

function Keputusan({ items }) {
  return (
    <div className="flex flex-wrap justify-end gap-2 border-t border-line-soft pt-4">
      {items.map(([label, variant, icon, onClick]) => (
        <Button key={label} variant={variant} size="sm" icon={icon} onClick={onClick}>{label}</Button>
      ))}
    </div>
  );
}

export default function VerifikasiPage() {
  const a = useAksi();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'guru';
  const gantiTab = (t) => setParams({ tab: t }, { replace: true });

  const [memuat, setMemuat] = useState(true);
  const [guru, setGuru] = useState([]);
  const [karya, setKarya] = useState([]);
  const [pengajuan, setPengajuan] = useState([]);
  const [jumlahSertifikat, setJumlahSertifikat] = useState(0);
  const [cari, setCari] = useState('');
  const [filterLomba, setFilterLomba] = useState('');
  const [detailLomba, setDetailLomba] = useState(null); // { idLomba, idBidang }
  const bukaLomba = (idLomba, idBidang = null) =>
    idLomba ? setDetailLomba({ idLomba, idBidang }) : a.toast('Data lomba untuk karya ini tidak ditemukan.', 'warning');

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const [g, k, pe] = await Promise.all([ambilGuruMenunggu(), ambilKaryaMenunggu(), ambilPengajuanEdit()]);
      setGuru(g);
      setKarya(k);
      setPengajuan(pe);
    } catch (e) {
      console.error(e);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat data verifikasi.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const cocok = (...teks) => {
    const q = cari.trim().toLowerCase();
    return !q || teks.some((x) => (x ?? '').toLowerCase().includes(q));
  };
  const guruTampil = guru.filter((g) => cocok(g.nama, g.nuptk, g.sekolah, g.mapel, g.email));
  const pengajuanTampil = pengajuan.filter((p) => cocok(p.nama, p.nisn, p.sekolah, p.judulKarya, p.lomba, p.bidang));
  const lombaKarya = [...new Map(karya.filter((k) => k.idLomba).map((k) => [k.idLomba, k.lomba])).entries()].map(([id, nama]) => ({ id, nama, n: karya.filter((k) => k.idLomba === id).length }));
  const karyaTampil = karya.filter((k) => cocok(k.judul, k.siswa, k.nisn, k.sekolah, k.lomba, k.bidang, k.namaTim) && (!filterLomba || String(k.idLomba) === filterLomba));
  const hasilCari = tab === 'guru' ? guruTampil.length : tab === 'edit' ? pengajuanTampil.length : karyaTampil.length;
  const jumlah = { guru: guru.length, karya: karya.length, sertifikat: jumlahSertifikat, edit: pengajuan.length };

  const bukaBerkas = async (path) => {
    const url = await a.jalankan('Membuka berkas...', () => ambilUrlBerkasAdmin(path));
    if (url) a.bukaUrl(url);
  };
  const bukaTautan = (url) => (/^https?:\/\//i.test(url) ? a.bukaUrl(url) : a.toast('Tautan video tidak valid.', 'danger'));
  const mintaCatatan = (judul, pesan) =>
    a.formAlert(judul, [{ name: 'catatan', type: 'textarea', placeholder: 'Tuliskan alasan / bagian yang harus diperbaiki' }], 'Kirim', (v) => ((v.catatan ?? '').trim().length < 5 ? 'Catatan minimal 5 karakter.' : ''), pesan);

  const putuskanGuru = async (g, keputusan) => {
    let catatan = '';
    if (keputusan === 'aktif') {
      if (!(await a.konfirmasi('Setujui akun guru?', `${g.nama} (${g.sekolah}) akan dapat masuk dengan NUPTK.`, 'Setujui'))) return;
    } else {
      const d = await mintaCatatan(
        keputusan === 'perbaikan' ? 'Minta Perbaikan' : 'Tolak Pengajuan',
        keputusan === 'perbaikan' ? 'Guru akan melihat catatan ini dan dapat mengirim koreksi.' : 'Pengajuan ditolak permanen. Catatan ditampilkan kepada guru.'
      );
      if (!d) return;
      catatan = d.catatan.trim();
    }
    const sukses = { aktif: 'Akun guru disetujui.', perbaikan: 'Permintaan perbaikan dikirim.', ditolak: 'Pengajuan ditolak.' }[keputusan];
    const r = await a.jalankan('Menyimpan keputusan...', () => verifikasiAkunGuru(g.id, keputusan, catatan), sukses);
    if (r) setGuru((l) => l.filter((x) => x.id !== g.id));
  };

  const putuskanKarya = async (k, keputusan) => {
    let catatan = '';
    if (keputusan === 'valid') {
      if (!(await a.konfirmasi('Nyatakan berkas valid?', `"${k.judul}" akan diteruskan ke dewan juri.`, 'Valid'))) return;
    } else {
      const d = await mintaCatatan(
        keputusan === 'revisi' ? 'Minta Revisi Berkas' : 'Tolak Karya',
        keputusan === 'revisi' ? 'Siswa / guru dapat mengunggah ulang berkas setelah membaca catatan ini.' : 'Karya ditolak dan tidak akan dinilai.'
      );
      if (!d) return;
      catatan = d.catatan.trim();
    }
    const sukses = { valid: 'Berkas karya dinyatakan valid.', revisi: 'Permintaan revisi dikirim.', ditolak: 'Karya ditolak.' }[keputusan];
    const r = await a.jalankan('Menyimpan hasil validasi...', () => validasiKarya(k.id, keputusan, catatan), sukses);
    if (r) setKarya((l) => l.filter((x) => x.id !== k.id));
  };

  const putuskanEdit = async (p, setuju) => {
    let catatan = '';
    if (setuju) {
      if (!(await a.konfirmasi('Setujui perubahan?', `Data karya "${p.judulKarya}" milik ${p.nama} akan langsung diperbarui.`, 'Setujui'))) return;
    } else {
      const d = await a.formAlert('Tolak Pengajuan', [{ name: 'catatan', type: 'textarea', placeholder: 'Alasan penolakan (dikirim ke siswa)' }], 'Tolak', (v) => ((v.catatan ?? '').trim().length < 3 ? 'Tuliskan alasan penolakan.' : ''));
      if (!d) return;
      catatan = d.catatan.trim();
    }
    const r = await a.jalankan('Menyimpan keputusan...', () => putuskanEditKarya(p.id, setuju, catatan), setuju ? 'Perubahan disetujui; data karya diperbarui.' : 'Pengajuan ditolak.');
    if (r) setPengajuan((l) => l.filter((x) => x.id !== p.id));
  };

  return (
    <div className="space-y-5">
      {/* Tab */}
      <nav className="grid grid-cols-2 gap-2 rounded-2xl border border-line-soft bg-white p-1.5 shadow-sm md:grid-cols-4" role="tablist">
        {TABS.map((t) => {
          const on = tab === t.key;
          return (
            <button key={t.key} type="button" role="tab" aria-selected={on} onClick={() => gantiTab(t.key)}
              className={cx('ui-press flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold', on ? 'bg-navy text-white' : 'text-muted hover:bg-surface hover:text-navy')}>
              <t.icon className="size-[18px]" /> {t.label}
              {jumlah[t.key] > 0 && <b className={cx('rounded-full px-2 text-xs', on ? 'bg-white/20' : 'bg-red-100 text-red-700')}>{jumlah[t.key]}</b>}
            </button>
          );
        })}
      </nav>

      <div className={cx(tab !== 'sertifikat' && 'hidden')}>
        <PanelSertifikat onJumlah={setJumlahSertifikat} />
      </div>

      {tab !== 'sertifikat' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <KotakCari value={cari} onChange={setCari} className="min-w-64 flex-1" placeholder={tab === 'guru' ? 'Cari nama guru, NUPTK, atau sekolah...' : 'Cari nama siswa, NISN, sekolah, judul, atau lomba...'} />
            {tab === 'karya' && lombaKarya.length > 0 && (
              <div className="flex gap-2">
                <select value={filterLomba} onChange={(e) => setFilterLomba(e.target.value)} className="h-11 max-w-72 rounded-xl border border-line-soft bg-white px-3 text-sm font-semibold text-ink" aria-label="Filter lomba">
                  <option value="">Semua lomba ({karya.length})</option>
                  {lombaKarya.map((l) => <option key={l.id} value={l.id}>{l.nama} ({l.n})</option>)}
                </select>
                {filterLomba && <Button variant="soft" icon={IoInformationCircleOutline} className="h-11" onClick={() => bukaLomba(Number(filterLomba))}>Detail lomba</Button>}
              </div>
            )}
            <Button variant="outline" icon={IoRefreshOutline} loading={memuat} onClick={muat}>Muat ulang</Button>
          </div>
          <p className="text-sm text-muted">
            {tab === 'guru' && 'Guru yang disetujui dapat masuk dengan NUPTK dan memverifikasi akun siswa di sekolahnya.'}
            {tab === 'karya' && 'Karya yang dinyatakan valid akan masuk ke antrean penilaian dewan juri.'}
            {tab === 'edit' && 'Siswa mengajukan koreksi data karya yang sudah dikirim. Setujui untuk langsung memperbarui data karya, atau tolak dengan alasan.'}
          </p>
          {cari.trim() && !hasilCari && jumlah[tab] > 0 && <p className="rounded-xl bg-surface p-4 text-center text-sm text-muted">Tidak ada data yang cocok dengan “{cari.trim()}”.</p>}

          {/* ===== Akun guru ===== */}
          {tab === 'guru' &&
            (memuat && !guru.length ? <Kerangka /> : !guru.length ? <Kosong>Tidak ada pengajuan akun guru yang menunggu.</Kosong> : (
              <div className="grid gap-4 xl:grid-cols-2">
                {guruTampil.map((g) => (
                  <Card key={g.id} as="article" className="ui-enter space-y-4">
                    <div className="flex items-start gap-3">
                      <Avatar initials={inisial(g.nama)} />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-ink">{g.nama}</h3>
                        <p className="text-sm text-muted">NUPTK {g.nuptk}{g.mapel && ` • ${g.mapel}`}</p>
                      </div>
                      <Pill tone="amber" icon={IoTimeOutline}>Menunggu</Pill>
                    </div>
                    <Data items={[
                      ['Sekolah', `${g.sekolah}${g.jenjang ? ` (${g.jenjang})` : ''}`],
                      ['NIK', g.nik || '-'],
                      ['Email', g.email || '-'],
                      ['WhatsApp', g.wa || '-'],
                      g.nomorSk && ['No. SK', g.nomorSk],
                      ['Diajukan', fmtWaktu(g.diajukan)],
                    ]} />
                    {g.catatanGuru && <p className="rounded-xl bg-surface p-3 text-sm"><b>Catatan guru:</b> {g.catatanGuru}</p>}
                    {g.lokasiSk ? (
                      <Button variant="soft" size="sm" icon={IoDocumentAttachOutline} onClick={() => bukaBerkas(g.lokasiSk)}>Lihat SK Pembimbing / Surat Tugas</Button>
                    ) : (
                      <p className="flex items-center gap-1.5 text-sm text-amber-700"><IoAlertCircleOutline /> Guru belum mengunggah SK.</p>
                    )}
                    <Keputusan items={[
                      ['Tolak', 'danger', IoCloseCircleOutline, () => putuskanGuru(g, 'ditolak')],
                      ['Perbaikan', 'outline', IoCreateOutline, () => putuskanGuru(g, 'perbaikan')],
                      ['Setujui', 'primary', IoCheckmarkCircle, () => putuskanGuru(g, 'aktif')],
                    ]} />
                  </Card>
                ))}
              </div>
            ))}

          {/* ===== Berkas karya ===== */}
          {tab === 'karya' &&
            (memuat && !karya.length ? <Kerangka /> : !karya.length ? <Kosong>Tidak ada berkas karya yang menunggu validasi.</Kosong> : (
              <div className="grid gap-4 xl:grid-cols-2">
                {karyaTampil.map((k) => (
                  <Card key={k.id} as="article" className="ui-enter space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-navy"><IoLayersOutline className="size-6" /></span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-ink">{k.judul}</h3>
                        <button type="button" onClick={() => bukaLomba(k.idLomba, k.idBidang)} title="Lihat detail lomba"
                          className="group inline-flex flex-wrap items-center gap-1 text-left text-sm text-muted hover:text-navy">
                          <span>{k.lomba} — {k.bidang}</span>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-navy group-hover:underline"><IoInformationCircleOutline className="size-4" /> Detail lomba</span>
                        </button>
                      </div>
                      <Pill tone="amber" icon={IoTimeOutline}>Menunggu</Pill>
                    </div>
                    <Data items={[
                      ['Siswa', `${k.siswa}${k.nisn ? ` (${k.nisn})` : ''}`],
                      ['Sekolah', k.sekolah],
                      k.namaTim && ['Tim', `${k.namaTim} • ${1 + k.anggotaTim.length} orang`],
                      k.anggotaTim.length > 0 && ['Anggota', `${k.siswa} (ketua), ${k.anggotaTim.join(', ')}`],
                      k.pembimbing && ['Pembimbing', k.pembimbing],
                      ['Diunggah', `${k.pengunggah} • ${fmtWaktu(k.diunggah)}`],
                    ]} />
                    {k.deskripsi && <p className="rounded-xl bg-surface p-3 text-sm whitespace-pre-line text-muted">{k.deskripsi}</p>}
                    <div className="flex flex-wrap gap-2">
                      {k.berkas.map((b) => (
                        <Button key={b.path} variant="soft" size="sm" icon={IoDocumentTextOutline} onClick={() => bukaBerkas(b.path)}>{b.nama}</Button>
                      ))}
                      {k.tautanVideo && <Button variant="soft" size="sm" icon={IoLinkOutline} onClick={() => bukaTautan(k.tautanVideo)}>Tautan video</Button>}
                      {!k.berkas.length && !k.tautanVideo && <p className="text-sm text-amber-700">Tidak ada berkas terlampir.</p>}
                    </div>
                    <Keputusan items={[
                      ['Tolak', 'danger', IoCloseCircleOutline, () => putuskanKarya(k, 'ditolak')],
                      ['Revisi', 'outline', IoCreateOutline, () => putuskanKarya(k, 'revisi')],
                      ['Valid', 'primary', IoCheckmarkCircle, () => putuskanKarya(k, 'valid')],
                    ]} />
                  </Card>
                ))}
              </div>
            ))}

          {/* ===== Pengajuan perubahan data karya ===== */}
          {tab === 'edit' &&
            (memuat && !pengajuan.length ? <Kerangka /> : !pengajuan.length ? <Kosong>Tidak ada pengajuan perubahan data karya.</Kosong> : (
              <div className="grid gap-4 xl:grid-cols-2">
                {pengajuanTampil.map((p) => (
                  <Card key={p.id} as="article" className="ui-enter space-y-4">
                    <div className="flex items-start gap-3">
                      <Avatar initials={inisial(p.nama)} tone="purple" />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-ink">{p.nama}</h3>
                        <p className="text-sm text-muted">{p.sekolah}{p.nisn && ` • NISN ${p.nisn}`}</p>
                      </div>
                      <Pill tone="amber" icon={IoTimeOutline}>Menunggu</Pill>
                    </div>
                    <Data items={[
                      ['Karya', p.judulKarya],
                      ['Lomba', [p.lomba, p.bidang].filter(Boolean).join(' • ') || '-'],
                      ['Diajukan', fmtWaktu(p.dibuat)],
                    ]} />
                    {p.idLomba && <Button variant="ghost" size="sm" icon={IoInformationCircleOutline} onClick={() => bukaLomba(p.idLomba, p.idBidang)}>Detail lomba</Button>}
                    <ul className="divide-y divide-line-soft overflow-hidden rounded-xl border border-line-soft">
                      {daftarUbah(p).map((u) => (
                        <li key={u.kunci} className="grid gap-2 p-3 text-sm sm:grid-cols-[120px_1fr_1fr]">
                          <span className="font-semibold text-ink">{u.label}</span>
                          <span className="rounded-lg bg-red-50 px-2 py-1 text-red-900"><small className="block text-[10px] font-bold uppercase opacity-70">Sebelum</small>{u.lama || '(kosong)'}</span>
                          <span className="rounded-lg bg-emerald-50 px-2 py-1 text-emerald-900"><small className="block text-[10px] font-bold uppercase opacity-70">Menjadi</small>{u.baru || '(kosong)'}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm"><b>Alasan siswa:</b> {p.alasan}</p>
                    <Keputusan items={[
                      ['Tolak', 'danger', IoCloseCircleOutline, () => putuskanEdit(p, false)],
                      ['Setujui', 'primary', IoCheckmarkCircle, () => putuskanEdit(p, true)],
                    ]} />
                  </Card>
                ))}
              </div>
            ))}
        </div>
      )}
      <DetailLombaModal idLomba={detailLomba?.idLomba ?? null} idBidang={detailLomba?.idBidang ?? null} onClose={() => setDetailLomba(null)} />
    </div>
  );
}

/* ================= Validasi sertifikat prestasi ================= */
const LABEL_URUT = { lama: 'Terlama dulu', baru: 'Terbaru dulu', nama: 'Nama A–Z' };
const PER_HALAMAN = 10;

function PanelSertifikat({ onJumlah }) {
  const a = useAksi();
  const [tab, setTab] = useState('menunggu');
  const [query, setQuery] = useState('');
  const [filterSekolah, setFilterSekolah] = useState('');
  const [urutan, setUrutan] = useState('lama');
  const [halaman, setHalaman] = useState(1);
  const [sibuk, setSibuk] = useState(null);
  const [semua, setSemua] = useState({ menunggu: [], valid: [] });
  const [memuat, setMemuat] = useState(true);
  const { buka: bukaKarya, penampil: penampilKarya } = useBukaKarya(urlKaryaPrestasiAdmin);

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const d = await ambilSertifikatAdmin();
      setSemua(d);
      onJumlah(d.menunggu.length);
    } catch (e) {
      console.error(e);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat sertifikat prestasi.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);
  useEffect(() => setHalaman(1), [tab, query, filterSekolah, urutan]);

  const cocok = (s) => {
    const q = query.trim().toLowerCase();
    return (!filterSekolah || s.sekolah === filterSekolah) && (!q || `${s.nama} ${s.nisn} ${s.sekolah} ${s.lomba} ${s.judul} ${s.penyelenggara}`.toLowerCase().includes(q));
  };
  const urutkan = (list) => {
    const l = [...list];
    if (urutan === 'nama') return l.sort((x, y) => x.nama.localeCompare(y.nama));
    const arah = urutan === 'lama' ? 1 : -1;
    return l.sort((x, y) => arah * (x.diunggah || '').localeCompare(y.diunggah || ''));
  };
  const menungguTampil = urutkan(semua.menunggu.filter(cocok));
  const validTampil = urutkan(semua.valid.filter(cocok));
  const aktif = tab === 'menunggu' ? menungguTampil : validTampil;
  const jumlahHalaman = Math.max(1, Math.ceil(aktif.length / PER_HALAMAN));
  const hal = Math.min(halaman, jumlahHalaman);
  const potong = aktif.slice((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN);
  const daftarSekolah = [...new Set([...semua.menunggu, ...semua.valid].map((s) => s.sekolah))].sort();

  const bukaBerkas = async (path) => {
    if (!path) return a.toast('Berkas sertifikat tidak ditemukan.', 'warning');
    const url = await a.jalankan('Membuka berkas...', () => ambilUrlBerkasAdmin(path));
    if (url) a.bukaUrl(url);
  };
  const validasi = async (s) => {
    if (!(await a.konfirmasi('Validasi sertifikat?', `Prestasi ${s.nama} (${s.lomba}) dinyatakan valid dan masuk portofolio siswa.`, 'Validasi'))) return;
    setSibuk(s.id);
    const r = await a.jalankan('Memvalidasi...', () => validasiPrestasi(s.id), `Prestasi ${s.nama} tervalidasi.`);
    setSibuk(null);
    if (r) muat();
  };
  const tolak = async (s, jenis) => {
    const d = await a.formAlert(
      jenis === 'perbaikan' ? 'Minta Perbaikan' : 'Tolak Sertifikat',
      [{ name: 'alasan', type: 'textarea', placeholder: 'Tulis alasan yang akan dibaca siswa...' }],
      'Kirim',
      (v) => ((v.alasan ?? '').trim().length < 10 ? 'Alasan minimal 10 karakter.' : ''),
      `${s.nama} • ${s.lomba}`
    );
    if (!d) return;
    setSibuk(s.id);
    const r = await a.jalankan('Menyimpan hasil pemeriksaan...', () => tolakPrestasi(s.id, d.alasan.trim(), jenis), jenis === 'perbaikan' ? 'Permintaan perbaikan dikirim ke siswa.' : 'Sertifikat ditolak.');
    setSibuk(null);
    if (r) muat();
  };
  const validasiSemua = async () => {
    const list = menungguTampil;
    if (!list.length) return;
    const ok = await a.konfirmasi('Validasi semua?', `${list.length} sertifikat yang sedang tampil (sesuai pencarian / filter) akan divalidasi sekaligus. Pastikan semua berkas sudah diperiksa.`, `Validasi ${list.length} Sertifikat`);
    if (!ok) return;
    const r = await a.jalankan('Memproses validasi...', () => validasiMassal(list.map((s) => s.id)));
    if (!r) return;
    a.toast(`${r.jumlah} sertifikat berhasil divalidasi.`, 'success');
    muat();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={query} onChange={setQuery} placeholder="Cari nama, NISN, sekolah, atau lomba..." className="min-w-64 flex-1" />
        <Dropdown
          trigger={({ toggle }) => <Button variant="outline" icon={IoSchoolOutline} onClick={toggle}>{filterSekolah ? 'Sekolah: 1 dipilih' : 'Semua sekolah'}</Button>}
          panelClassName="w-72 max-h-80 overflow-y-auto p-1.5"
          items={[{ label: 'Semua Sekolah', onClick: () => setFilterSekolah('') }, ...daftarSekolah.map((s) => ({ label: s, onClick: () => setFilterSekolah(s) }))]}
        />
        <Dropdown
          trigger={({ toggle }) => <Button variant="outline" icon={IoSwapVerticalOutline} onClick={toggle}>{LABEL_URUT[urutan]}</Button>}
          items={Object.keys(LABEL_URUT).map((k) => ({ label: LABEL_URUT[k], onClick: () => setUrutan(k) }))}
        />
      </div>
      {filterSekolah && (
        <span className="inline-flex items-center gap-2 rounded-full bg-soft px-3 py-1 text-sm font-semibold text-navy">
          {filterSekolah}
          <button type="button" aria-label="Hapus filter sekolah" onClick={() => setFilterSekolah('')}><IoCloseOutline className="size-4" /></button>
        </span>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {[['menunggu', 'Menunggu', menungguTampil.length], ['valid', 'Tervalidasi', validTampil.length]].map(([k, l, n]) => (
            <button key={k} type="button" onClick={() => setTab(k)}
              className={cx('ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold', tab === k ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted')}>
              {l} <b className={cx('rounded-full px-1.5 text-xs', tab === k ? 'bg-white/20' : 'bg-soft text-navy')}>{n}</b>
            </button>
          ))}
        </div>
        {tab === 'menunggu' && menungguTampil.length > 1 && (
          <Button variant="soft" size="sm" icon={IoCheckmarkDoneOutline} onClick={validasiSemua}>Validasi semua yang tampil ({menungguTampil.length})</Button>
        )}
      </div>
      <p className="text-sm text-muted">{tab === 'menunggu' ? 'Sertifikat prestasi luar SIKARYA yang diajukan siswa, perlu diperiksa sesuai urutan.' : 'Sertifikat yang sudah dinyatakan valid (50 terbaru).'}</p>

      {tab === 'menunggu' ? (
        memuat && !semua.menunggu.length ? <Kerangka /> : !semua.menunggu.length ? (
          <Kosong><b className="block text-ink">Semua pengajuan sudah diperiksa</b>Pengajuan sertifikat baru dari siswa akan muncul di sini.</Kosong>
        ) : !menungguTampil.length ? (
          <p className="rounded-xl bg-surface p-4 text-center text-sm text-muted">Tidak ada pengajuan yang cocok dengan pencarian / filter.</p>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {potong.map((s) => (
              <Card key={s.id} as="article" className="ui-enter space-y-3">
                <header className="flex items-start gap-3">
                  <Avatar initials={inisial(s.nama)} tone="sky" />
                  <div className="min-w-0 flex-1">
                    <b className="block font-bold text-ink">{s.nama}</b>
                    <small className="text-sm text-muted">{s.sekolah}{s.nisn && ` • NISN ${s.nisn}`}</small>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-subtle"><IoTimeOutline /> {waktuRelatif(s.diunggah)}</span>
                </header>
                <div className="rounded-xl bg-surface p-3">
                  <div className="mb-1 flex flex-wrap gap-1.5">
                    {s.peringkat && <Pill tone="amber" icon={IoTrophyOutline}>{s.peringkat}</Pill>}
                    {s.tingkat && <Pill tone="blue">{s.tingkat}</Pill>}
                  </div>
                  <b className="block text-ink">{s.lomba}</b>
                  {s.judul && s.judul !== s.lomba && <small className="block text-sm text-muted">{s.judul}</small>}
                  <small className="block text-xs text-subtle">
                    {s.penyelenggara && `Penyelenggara: ${s.penyelenggara}`}
                    {s.penyelenggara && s.tanggal && ' • '}
                    {s.tanggal && fmtTgl(s.tanggal)}
                  </small>
                </div>
                {s.path ? (
                  <button type="button" onClick={() => bukaBerkas(s.path)} className="ui-press flex w-full items-center gap-3 rounded-xl border border-line-soft p-3 text-left hover:bg-surface">
                    <IoDocumentAttachOutline className="size-6 shrink-0 text-navy" />
                    <span className="min-w-0"><b className="block truncate text-sm text-ink">{namaBerkas(s.path) || 'Berkas sertifikat'}</b><small className="text-xs text-muted">Klik untuk memeriksa berkas</small></span>
                  </button>
                ) : (
                  <p className="flex items-center gap-1.5 text-sm text-amber-700"><IoAlertCircleOutline /> Siswa tidak melampirkan berkas sertifikat.</p>
                )}
                {s.karya ? (
                  <KartuKaryaPrestasi karya={s.karya} onBuka={() => bukaKarya(s.karya, `${s.nama} — ${s.lomba}`)} className="border-navy/20 bg-soft/30" />
                ) : (
                  <p className="text-xs text-subtle">Siswa tidak melampirkan karya juara (opsional).</p>
                )}
                <div className="flex flex-wrap justify-end gap-2 border-t border-line-soft pt-3">
                  <Dropdown
                    align="left"
                    trigger={({ toggle }) => <Button variant="outline" size="sm" disabled={sibuk === s.id} onClick={toggle}>Revisi / Tolak</Button>}
                    items={[
                      { label: 'Minta perbaikan (siswa unggah ulang)', icon: IoCreateOutline, onClick: () => tolak(s, 'perbaikan') },
                      { label: 'Tolak sertifikat', icon: IoCloseCircleOutline, tone: 'danger', onClick: () => tolak(s, 'ditolak') },
                    ]}
                  />
                  <Button size="sm" icon={IoCheckmarkCircle} loading={sibuk === s.id} onClick={() => validasi(s)}>Validasi</Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : memuat && !semua.valid.length ? <Kerangka /> : !semua.valid.length ? (
        <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">Belum ada sertifikat yang divalidasi.</p>
      ) : !validTampil.length ? (
        <p className="rounded-xl bg-surface p-4 text-center text-sm text-muted">Tidak ada data yang cocok dengan pencarian / filter.</p>
      ) : (
        <Card className="divide-y divide-line-soft p-0">
          {potong.map((s) => (
            <article key={s.id} className="flex items-center gap-3 px-5 py-3">
              <Avatar initials={inisial(s.nama)} tone="green" size="sm" />
              <div className="min-w-0 flex-1">
                <b className="block text-sm font-semibold text-ink">{s.nama} <small className="font-normal text-muted">• {s.sekolah}</small></b>
                <span className="text-xs text-muted">{[s.peringkat, s.lomba].filter(Boolean).join(' · ')}{s.tingkat && ` (${s.tingkat})`}</span>
              </div>
              {s.karya && <Button variant="soft" size="sm" onClick={() => bukaKarya(s.karya, `${s.nama} — ${s.lomba}`)}>Karya</Button>}
              {s.path && <Button variant="ghost" size="sm" onClick={() => bukaBerkas(s.path)}>Sertifikat</Button>}
            </article>
          ))}
        </Card>
      )}

      {jumlahHalaman > 1 && (
        <nav className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" icon={IoChevronBackOutline} disabled={hal === 1} onClick={() => setHalaman(hal - 1)}>Sebelumnya</Button>
          <span className="text-sm font-semibold text-muted">{hal} / {jumlahHalaman}</span>
          <Button variant="outline" size="sm" iconRight={IoChevronForwardOutline} disabled={hal === jumlahHalaman} onClick={() => setHalaman(hal + 1)}>Berikutnya</Button>
        </nav>
      )}
      {penampilKarya}
    </div>
  );
}
