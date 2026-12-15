/*
  Siswa › Validasi Sertifikat Prestasi (versi mobile: SiswaValidasiSertifikat.vue)  —  /siswa/prestasi
  Siswa mengajukan sertifikat prestasi dari luar SIKARYA untuk divalidasi admin,
  opsional bersama karya yang dijuarai (berkas PDF/foto atau tautan).
*/
import { useEffect, useState } from 'react';
import {
  IoAlertCircleOutline,
  IoBusinessOutline,
  IoCheckmarkCircle,
  IoCloseOutline,
  IoCloudUploadOutline,
  IoDocumentAttachOutline,
  IoEyeOutline,
  IoHourglassOutline,
  IoRefreshOutline,
  IoRibbonOutline,
  IoSchoolOutline,
  IoSendOutline,
  IoShieldCheckmarkOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { INPUT, Isian, Kerangka, KotakCari, LihatGambar } from '../ui.jsx';
import { useSiswa } from './aksiSiswa.js';
import { IsianKaryaPrestasi, KartuKaryaPrestasi, galatKarya, karyaKosong, keInputKarya, useBukaKarya } from '../bersama/KaryaPrestasi.jsx';
import {
  kirimSertifikat, unggahUlangSkSertifikat, ambilSertifikatPrestasi, ambilUrlDokumenSiswa, lampirkanKaryaPrestasi, urlKaryaPrestasi,
} from '@sikarya/services/siswaService';

const TINGKAT = [
  { value: 'kota', label: 'Tingkat Kota Manado', icon: IoCheckmarkCircle },
  { value: 'kecamatan', label: 'Antar Kecamatan', icon: IoBusinessOutline },
  { value: 'sekolah', label: 'Antar Sekolah', icon: IoSchoolOutline },
  { value: 'pekan', label: 'Pekan Prestasi Manado', icon: IoTrophyOutline },
];
const NAMA_TINGKAT = Object.fromEntries(TINGKAT.map((t) => [t.value, t.label]));
const tahunIni = new Date().getFullYear();
const DAFTAR_TAHUN = [0, 1, 2, 3].map((i) => String(tahunIni - i));
const STATUS = {
  valid: ['Disetujui', 'green', IoCheckmarkCircle],
  perbaikan: ['Perlu Perbaikan Berkas', 'red', IoAlertCircleOutline],
  ditolak: ['Tidak Disetujui', 'red', IoAlertCircleOutline],
  menunggu: ['Sedang Ditinjau', 'amber', IoHourglassOutline],
};
const MB = 1024 * 1024;
const ukuran = (f) => (f.size / MB >= 1 ? (f.size / MB).toFixed(1) + ' MB' : Math.ceil(f.size / 1024) + ' KB');
function formatTanggal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const hari = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (hari < 1) return 'Hari ini';
  if (hari < 2) return 'Kemarin';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
const fmtLengkap = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA' : '');
const kosong = () => ({ namaPrestasi: '', tingkat: 'kota', tahun: DAFTAR_TAHUN[0], penyelenggara: '', pernyataan: true });

export default function PrestasiPage() {
  const a = useSiswa();
  const [f, setF] = useState(kosong);
  const [berkas, setBerkas] = useState(null);
  const [pesanBerkas, setPesanBerkas] = useState('');
  const [dicoba, setDicoba] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const [daftar, setDaftar] = useState(null);
  const [cari, setCari] = useState('');
  const [detail, setDetail] = useState(null);
  const [gambar, setGambar] = useState({ src: '', judul: '' });
  const [karya, setKarya] = useState(karyaKosong);
  const [ubahKarya, setUbahKarya] = useState(null); // { s, nilai } saat melampirkan/mengganti karya dari detail
  const { buka: bukaKarya, penampil: penampilKarya } = useBukaKarya(urlKaryaPrestasi);

  const muat = async () => {
    const d = await ambilSertifikatPrestasi().catch((e) => {
      console.error(e);
      a.toast('Gagal memuat riwayat sertifikat.', 'danger');
      return null;
    });
    setDaftar(d ?? []);
  };
  useEffect(() => {
    muat();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const galat = {
    namaPrestasi: f.namaPrestasi.trim().length >= 5 ? '' : 'Nama prestasi wajib diisi (minimal 5 karakter).',
    penyelenggara: f.penyelenggara.trim().length >= 3 ? '' : 'Nama penyelenggara wajib diisi.',
    berkas: pesanBerkas || (berkas ? '' : 'Berkas sertifikat wajib diunggah.'),
    pernyataan: f.pernyataan ? '' : 'Pernyataan keaslian dokumen wajib dicentang.',
    karya: galatKarya(karya),
  };
  const tampil = (k) => (dicoba || (k === 'berkas' && pesanBerkas) ? galat[k] : '');
  const valid = Object.values(galat).every((e) => !e);

  const pilihSertifikat = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf,image/jpeg,image/png';
    input.onchange = () => {
      const file = input.files?.[0];
      setPesanBerkas('');
      if (!file) return;
      if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
        setBerkas(null);
        return setPesanBerkas('Format berkas harus PDF, JPG, atau PNG.');
      }
      if (file.size > 5 * MB) {
        setBerkas(null);
        return setPesanBerkas('Ukuran berkas maksimum 5 MB.');
      }
      setBerkas(file);
    };
    input.click();
  };

  const kirim = async (e) => {
    e.preventDefault();
    if (mengirim) return;
    setDicoba(true);
    if (!valid) return a.toast('Periksa kembali isian yang ditandai merah.', 'warning');
    setMengirim(true);
    try {
      const r = await a.jalankan(
        'Mengirim sertifikat...',
        () => kirimSertifikat({ namaPrestasi: f.namaPrestasi.trim(), tingkat: f.tingkat, tahun: f.tahun, penyelenggara: f.penyelenggara.trim(), berkas, karya: keInputKarya(karya) }),
        'Sertifikat terkirim untuk divalidasi.'
      );
      if (!r) return;
      setF(kosong());
      setBerkas(null);
      setKarya(karyaKosong());
      setDicoba(false);
      muat();
    } finally {
      setMengirim(false);
    }
  };

  const lihat = async (s) => {
    const url = await a.jalankan('Membuka sertifikat...', () => ambilUrlDokumenSiswa('sertifikat-prestasi', s.id));
    if (!url) return;
    if (/\.(jpe?g|png|webp|gif)$/i.test(s.namaFile ?? '') || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url)) setGambar({ src: url, judul: s.judul });
    else a.bukaUrl(url);
  };
  const unggahUlang = async (s) => {
    const file = await a.pilihBerkas('.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png', 5);
    if (!file) return;
    const r = await a.jalankan('Mengunggah SK...', () => unggahUlangSkSertifikat(s.id, file), 'SK terunggah. Menunggu peninjauan ulang.');
    if (r) {
      setDetail(null);
      muat();
    }
  };

  const selesaiKarya = () => {
    setUbahKarya(null);
    setDetail(null);
    muat();
  };
  const simpanKarya = async () => {
    if (!ubahKarya) return;
    const { s: srt, nilai } = ubahKarya;
    const g = galatKarya({ ...nilai, aktif: true });
    if (g) return a.toast(g, 'warning');
    if (await a.jalankan('Menyimpan karya...', () => lampirkanKaryaPrestasi(srt.id, keInputKarya({ ...nilai, aktif: true })), 'Karya tersimpan.')) selesaiKarya();
  };
  const hapusKarya = async (srt) => {
    if (!(await a.konfirmasi('Hapus lampiran karya?', 'Karya tidak lagi terlihat oleh admin saat kurasi talenta.', 'Hapus'))) return;
    if (await a.jalankan('Menghapus karya...', () => lampirkanKaryaPrestasi(srt.id, null), 'Lampiran karya dihapus.')) selesaiKarya();
  };

  const q = cari.trim().toLowerCase();
  const daftarTampil = (daftar ?? []).filter((s) => !q || [s.judul, NAMA_TINGKAT[s.tingkat] ?? s.tingkat, s.penyelenggara, STATUS[s.status]?.[0] ?? '', s.tahun ?? ''].some((x) => x.toLowerCase().includes(q)));

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <form noValidate onSubmit={kirim} className="min-w-0 space-y-5">
        <Card className="flex gap-3 border-navy/15 bg-soft/40">
          <IoShieldCheckmarkOutline className="size-6 shrink-0 text-navy" />
          <p className="text-sm text-muted"><b className="block text-ink">Validasi Sertifikat Prestasi</b>Ajukan sertifikat prestasi yang Anda raih di luar SIKARYA. Setelah divalidasi Admin Dikda Sulut, prestasi tercatat di portofolio resmi dan Pangkalan Talenta Daerah.</p>
        </Card>
        <Card className="space-y-5">
          <Isian label="Nama Prestasi / Lomba" wajib galat={tampil('namaPrestasi')}>
            <input className={INPUT} value={f.namaPrestasi} maxLength={200} placeholder="Mis. Juara 1 Lomba Baca Puisi Pelajar" onChange={(e) => set('namaPrestasi', e.target.value)} />
          </Isian>
          <div>
            <span className="text-sm font-semibold text-ink">Tingkat Prestasi <i className="text-red-600 not-italic">*</i></span>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
              {TINGKAT.map((t) => (
                <button key={t.value} type="button" onClick={() => set('tingkat', t.value)} aria-pressed={f.tingkat === t.value}
                  className={cx('ui-press flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left text-sm font-semibold', f.tingkat === t.value ? 'border-navy bg-soft/60 text-navy' : 'border-line-soft text-muted hover:border-line')}>
                  <t.icon className="size-5 shrink-0" /> {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
            <Isian label="Tahun" wajib>
              <select className={INPUT} value={f.tahun} onChange={(e) => set('tahun', e.target.value)}>{DAFTAR_TAHUN.map((t) => <option key={t}>{t}</option>)}</select>
            </Isian>
            <Isian label="Penyelenggara" wajib galat={tampil('penyelenggara')}>
              <input className={INPUT} value={f.penyelenggara} maxLength={200} placeholder="Mis. Dinas Pendidikan Kota Manado" onChange={(e) => set('penyelenggara', e.target.value)} />
            </Isian>
          </div>
          <div>
            <span className="text-sm font-semibold text-ink">Berkas Sertifikat <i className="text-red-600 not-italic">*</i></span>
            {berkas ? (
              <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-line-soft p-3">
                <IoDocumentAttachOutline className="size-6 text-navy" />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{berkas.name}</b><small className="text-xs text-muted">{ukuran(berkas)}</small></span>
                <Button variant="outline" size="sm" onClick={pilihSertifikat}>Ganti</Button>
                <button type="button" aria-label="Hapus berkas" onClick={() => setBerkas(null)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
              </div>
            ) : (
              <button type="button" onClick={pilihSertifikat}
                className={cx('ui-press mt-1.5 flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed p-8 text-center hover:bg-surface', tampil('berkas') ? 'border-red-300' : 'border-line')}>
                <IoCloudUploadOutline className="size-10 text-navy" />
                <b className="text-sm text-ink">Pilih berkas sertifikat</b>
                <small className="text-xs text-muted">PDF, JPG, atau PNG • maks. 5 MB</small>
              </button>
            )}
            {tampil('berkas') && <small className="mt-1 block text-xs font-medium text-red-600">{tampil('berkas')}</small>}
          </div>
          <IsianKaryaPrestasi nilai={karya} onChange={setKarya} galat={tampil('karya')} />
          <label className={cx('flex cursor-pointer gap-3 rounded-xl p-4 text-sm', tampil('pernyataan') ? 'bg-red-50 text-red-800' : 'bg-surface text-muted')}>
            <input type="checkbox" checked={f.pernyataan} onChange={(e) => set('pernyataan', e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-navy" />
            <span>Saya menyatakan sertifikat yang diunggah asli dan benar milik saya. Pemalsuan dokumen dapat dikenai sanksi diskualifikasi.</span>
          </label>
          <Button type="submit" size="lg" className="w-full" icon={IoSendOutline} loading={mengirim}>{mengirim ? 'Mengirim...' : 'Ajukan Validasi'}</Button>
        </Card>
      </form>

      <aside className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-ink">Riwayat Pengajuan</h2>
          <Button variant="ghost" size="sm" icon={IoRefreshOutline} onClick={muat}>Muat ulang</Button>
        </div>
        <KotakCari value={cari} onChange={setCari} placeholder="Cari sertifikat..." />
        {daftar === null ? (
          <Kerangka baris={2} />
        ) : !daftarTampil.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-sm text-muted">{daftar.length ? 'Tidak ada sertifikat yang cocok.' : 'Belum ada sertifikat yang diajukan.'}</p>
        ) : (
          <div className="space-y-3">
            {daftarTampil.map((s) => {
              const [label, tone, Ikon] = STATUS[s.status] ?? STATUS.menunggu;
              return (
                <button key={s.id} type="button" onClick={() => setDetail(s)} className="ui-press block w-full rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
                  <div className="flex items-center justify-between gap-2">
                    <Pill tone={tone} icon={Ikon}>{label}</Pill>
                    <small className="text-xs text-subtle">{formatTanggal(s.diunggahPada)}</small>
                  </div>
                  <b className="mt-2 block text-sm text-ink">{s.judul}</b>
                  <small className="block text-xs text-muted">{NAMA_TINGKAT[s.tingkat] ?? s.tingkat} • {s.penyelenggara}{s.tahun && ` • ${s.tahun}`}</small>
                  {s.status === 'valid' && <small className="mt-1 block text-xs font-semibold text-emerald-700">No. SP-{String(s.id).padStart(5, '0')}</small>}
                  {s.status === 'menunggu' && <small className="mt-1 block text-xs text-amber-700">Estimasi: 1–3 hari kerja verifikasi</small>}
                  {s.karya && <small className="mt-1 block text-xs font-semibold text-navy">+ Karya juara terlampir</small>}
                  {s.catatan && <small className="mt-1 line-clamp-2 block text-xs text-red-700">Catatan: {s.catatan}</small>}
                </button>
              );
            })}
          </div>
        )}
        <Card className="flex items-center gap-3 text-sm">
          <IoRibbonOutline className="size-6 shrink-0 text-navy" />
          <span className="flex-1 text-muted">Ada kendala dengan data sertifikat?</span>
          <Button variant="soft" size="sm" onClick={a.hubungiOperator}>Bantuan</Button>
        </Card>
      </aside>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.judul ?? ''} subtitle={detail ? (STATUS[detail.status] ?? STATUS.menunggu)[0] : ''} icon={IoRibbonOutline}
        footer={
          detail && (
            <>
              <Button variant="outline" icon={IoEyeOutline} onClick={() => lihat(detail)}>Lihat berkas</Button>
              {detail.status === 'perbaikan' && <Button icon={IoCloudUploadOutline} onClick={() => unggahUlang(detail)}>Unggah ulang berkas</Button>}
            </>
          )
        }>
        {detail && (
          <div className="space-y-4">
            <dl className="grid gap-3 rounded-xl bg-surface p-4 text-sm sm:grid-cols-2">
              {[
                ['Tingkat', NAMA_TINGKAT[detail.tingkat] ?? detail.tingkat],
                ['Tahun', detail.tahun],
                ['Penyelenggara', detail.penyelenggara],
                ['Diunggah', fmtLengkap(detail.diunggahPada)],
                ['Berkas', detail.namaFile],
                detail.status === 'valid' && ['Nomor validasi', `SP-${String(detail.id).padStart(5, '0')}`],
              ].filter(Boolean).map(([k, v]) => (
                <div key={k} className="min-w-0"><dt className="text-xs text-subtle">{k}</dt><dd className="truncate font-semibold text-ink">{v || '-'}</dd></div>
              ))}
            </dl>
            {detail.catatan && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-900"><b>Catatan Validator Dikda Sulut:</b> {detail.catatan}</p>}
            {detail.karya ? (
              <KartuKaryaPrestasi karya={detail.karya} onBuka={() => bukaKarya(detail.karya, detail.judul)} />
            ) : (
              <p className="rounded-xl border border-dashed border-line p-3 text-sm text-muted">Belum ada karya juara yang dilampirkan. Lampiran ini opsional.</p>
            )}
            {detail.status !== 'ditolak' && (
              <div className="flex flex-wrap gap-2">
                <Button variant="soft" size="sm" icon={IoCloudUploadOutline} onClick={() => setUbahKarya({ s: detail, nilai: { ...karyaKosong(), aktif: true } })}>
                  {detail.karya ? 'Ganti karya' : 'Lampirkan karya'}
                </Button>
                {detail.karya && <Button variant="ghost" size="sm" className="text-red-600" onClick={() => hapusKarya(detail)}>Hapus karya</Button>}
              </div>
            )}
          </div>
        )}
      </Modal>
      <LihatGambar src={gambar.src} judul={gambar.judul} onClose={() => setGambar({ src: '', judul: '' })} />
      {penampilKarya}

      <Modal open={!!ubahKarya?.nilai.aktif} onClose={() => setUbahKarya(null)} title={ubahKarya?.s.karya ? 'Ganti karya juara' : 'Lampirkan karya juara'} subtitle={ubahKarya?.s.judul} icon={IoCloudUploadOutline}
        footer={<><Button variant="ghost" onClick={() => setUbahKarya(null)}>Batal</Button><Button icon={IoSendOutline} onClick={simpanKarya}>Simpan karya</Button></>}>
        {ubahKarya && <IsianKaryaPrestasi nilai={ubahKarya.nilai} onChange={(n) => setUbahKarya((x) => ({ ...x, nilai: { ...n, aktif: true } }))} opsional={false} />}
      </Modal>
    </div>
  );
}
