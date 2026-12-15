/*
  Siswa › Daftar & Unggah Karya (versi mobile: SiswaUnggahKarya.vue)  —  /siswa/unggah?id=&bidang=
*/
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  IoAddOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoChevronDownOutline,
  IoCloseOutline,
  IoCloudUploadOutline,
  IoDocumentTextOutline,
  IoImageOutline,
  IoLayersOutline,
  IoLockClosedOutline,
  IoPeopleOutline,
  IoSaveOutline,
  IoSendOutline,
  IoSwapHorizontalOutline,
  IoTimeOutline,
  IoVideocamOutline,
} from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { RUTE } from '../rute.js';
import { AREA, BagianForm, INPUT, Isian, Kerangka, KotakCari } from '../ui.jsx';
import { useSiswa } from './aksiSiswa.js';
import { kirimKarya, ambilDaftarLomba, ambilAkunSiswa, ambilGuruPembimbing, ambilKaryaSaya } from '@sikarya/services/siswaService';
import { sedangUnggah, hariIniWita } from '@sikarya/lib/tahapanLomba';
import { fmtTanggal } from '@sikarya/lib/tanggal';
import { LABEL_JENIS_KARYA, labelPeserta, teksAnggota, acceptBerkas, butuhBerkas, cekBerkasKarya, ringkasJenis, POLA_VIDEO } from '@sikarya/lib/jenisKarya';

const IKON_JENIS = { dokumen: IoDocumentTextOutline, gambar: IoImageOutline, video: IoVideocamOutline };
const MAKS_KATA = 200;
const MAKS_KARYA_MB = 20;
const KUNCI_DRAF = 'sikarya_draf_karya';
const formKosong = () => ({ namaTim: '', anggota: [], idGuru: 0, videoUrl: '', sinopsis: '', judulKarya: '' });
const formatBatas = (iso) => (iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA' : 'Belum ditentukan');
const ukuran = (b) => (b / 1024 / 1024).toFixed(1) + ' MB';
const inisial = (nama) => nama.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

export default function UnggahKaryaPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [siap, setSiap] = useState(false);
  const [akun, setAkun] = useState(null);
  const [lomba, setLomba] = useState(null); // { id, idBidang, tag, title, deadline, periode, jenisKarya, jenisPeserta, minAnggota, maksAnggota }
  const [adaPilihanLain, setAdaPilihanLain] = useState(false);
  const [tutup, setTutup] = useState(null); // { judul, pesan, keKarya }
  const [daftarGuru, setDaftarGuru] = useState([]);
  const [bukaGuru, setBukaGuru] = useState(false);
  const [cariGuru, setCariGuru] = useState('');
  const [f, setF] = useState(formKosong);
  const [karyaFile, setKaryaFile] = useState(null);
  const [pratinjau, setPratinjau] = useState('');
  const [berkasFile, setBerkasFile] = useState([null, null, null]);
  const [mengirim, setMengirim] = useState(false);
  const jenjangRef = useRef('');

  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const minTim = lomba?.minAnggota ?? 1;
  const maksTim = lomba?.maksAnggota ?? 10;
  const rapikanAnggota = (form, l) => {
    if (!l || l.jenisPeserta !== 'tim') return { ...form, anggota: [] };
    const lain = form.anggota.slice(0, (l.maksAnggota ?? 10) - 1);
    while (1 + lain.length < (l.minAnggota ?? 1)) lain.push('');
    return { ...form, anggota: lain };
  };
  const hapusKarya = () => {
    setKaryaFile(null);
    setPratinjau((u) => {
      if (u) URL.revokeObjectURL(u);
      return '';
    });
  };
  useEffect(() => () => pratinjau && URL.revokeObjectURL(pratinjau), [pratinjau]);

  const terapkanBidang = (l, idBidang) => {
    const b = l.bidang.find((x) => x.id === idBidang) ?? l.bidang[0];
    const baru = {
      id: l.id, idBidang: b.id, tag: [l.kategori, b.nama].filter(Boolean).join(' • '), title: l.nama, deadline: formatBatas(l.batas),
      periode: l.jadwal.mulaiUnggah && l.jadwal.batasUnggah ? `${fmtTanggal(l.jadwal.mulaiUnggah, true)} – ${fmtTanggal(l.jadwal.batasUnggah, true)}` : formatBatas(l.batas),
      jenisKarya: b.jenisKarya, jenisPeserta: b.jenisPeserta, minAnggota: b.minAnggota, maksAnggota: b.maksAnggota,
    };
    setLomba((lama) => {
      if (lama?.idBidang !== b.id) hapusKarya();
      return baru;
    });
    // Draf isian dari perangkat ini (bila untuk bidang yang sama)
    let form = formKosong();
    try {
      const d = JSON.parse(localStorage.getItem(KUNCI_DRAF) ?? 'null');
      if (d && d.idBidang === b.id) form = { ...form, ...d.form, anggota: Array.isArray(d.form?.anggota) ? d.form.anggota : [] };
    } catch {
      /* abaikan */
    }
    setF((p) => rapikanAnggota({ ...form, idGuru: form.idGuru || p.idGuru }, baru));
  };

  /** Pilih lomba (dari ?id= atau dari daftar) lalu bidangnya. */
  const muatLomba = async (paksaPilih = false) => {
    let id = paksaPilih ? 0 : Number(params.get('id') ?? 0);
    const hasil = await a.jalankan('Memuat daftar lomba...', () => Promise.all([ambilDaftarLomba(), ambilKaryaSaya().catch(() => [])]));
    if (!hasil) return false;
    const [semua, karyaSaya] = hasil;
    const jenjang = jenjangRef.current;
    const sudah = new Set(karyaSaya.map((k) => k.idBidang));
    const daftar = semua
      .filter((l) => sedangUnggah(l.jadwal) && (!jenjang || !l.jenjang.length || l.jenjang.includes(jenjang)))
      .map((l) => ({ ...l, bidang: l.bidang.filter((b) => !sudah.has(b.id)) }))
      .filter((l) => l.bidang.length);
    setAdaPilihanLain(daftar.reduce((n, l) => n + l.bidang.length, 0) > 1);
    setTutup(null);

    const idBidangQ = paksaPilih ? 0 : Number(params.get('bidang') ?? 0);
    if (id && idBidangQ) {
      const target = semua.find((l) => l.id === id);
      const b = target?.bidang.find((x) => x.id === idBidangQ);
      if (!target || !b) {
        a.toast('Lomba atau bidang tersebut tidak ditemukan.', 'danger');
        return false;
      }
      if (sudah.has(b.id)) {
        setTutup({ judul: 'Karya untuk bidang ini sudah dikirim', pesan: `Anda sudah mengirim karya untuk ${b.nama} (${target.nama}). Pantau status dan hasilnya di menu Karya Saya.`, keKarya: true });
        return true;
      }
      if (!sedangUnggah(target.jadwal)) {
        setTutup({
          judul: 'Periode unggah lomba ini tidak sedang dibuka',
          pesan: target.jadwal.mulaiUnggah && target.jadwal.mulaiUnggah > hariIniWita() ? `Unggah karya ${target.nama} dibuka ${fmtTanggal(target.jadwal.mulaiUnggah)}.` : `Periode unggah karya ${target.nama} sudah ditutup.`,
        });
        return true;
      }
      if (jenjang && target.jenjang.length && !target.jenjang.includes(jenjang)) {
        setTutup({ judul: 'Lomba bukan untuk jenjang Anda', pesan: `${target.nama} tidak dibuka untuk jenjang sekolah Anda.` });
        return true;
      }
      terapkanBidang(target, b.id);
      return true;
    }
    if (!daftar.length) {
      const hari = hariIniWita();
      const berikut = semua.map((l) => ({ l, mulai: l.jadwal.mulaiUnggah || l.jadwal.mulaiDaftar })).filter((x) => x.mulai && x.mulai > hari).sort((x, y) => x.mulai.localeCompare(y.mulai))[0];
      const semuaTerkirim = semua.some((l) => sedangUnggah(l.jadwal));
      setTutup({
        judul: 'Belum ada periode unggah karya yang dibuka',
        keKarya: semuaTerkirim,
        pesan: semuaTerkirim
          ? 'Anda sudah mengirim karya untuk semua bidang lomba yang sedang dibuka. Pantau hasilnya di menu Karya Saya.'
          : berikut
            ? `Unggah karya berikutnya dibuka ${fmtTanggal(berikut.mulai)} untuk ${berikut.l.nama}.`
            : 'Saat ini tidak ada lomba yang sedang menerima karya. Anda akan mendapat notifikasi saat lomba baru dibuka.',
      });
      return true;
    }
    if (id && !daftar.some((l) => l.id === id)) {
      a.toast('Periode unggah lomba tersebut tidak sedang dibuka. Pilih lomba lain.', 'warning');
      id = 0;
    }
    if (!id) {
      if (daftar.length === 1) id = daftar[0].id;
      else {
        const p = await a.pilihRadio('Pilih Lomba', daftar.map((l) => ({ label: l.nama, value: String(l.id) })), 'Lanjut');
        if (!p) return false;
        id = Number(p);
      }
    }
    const l = daftar.find((x) => x.id === id);
    if (!l) {
      a.toast('Lomba tidak ditemukan.', 'danger');
      return false;
    }
    const dariQuery = paksaPilih ? undefined : l.bidang.find((b) => String(b.id) === String(params.get('bidang') ?? ''));
    let idBidang = dariQuery?.id ?? l.bidang[0].id;
    if (!dariQuery && l.bidang.length > 1) {
      const p = await a.pilihRadio('Pilih Bidang Lomba', l.bidang.map((b) => ({ label: `${b.nama} — ${ringkasJenis(b.jenisKarya)}`, value: String(b.id) })), 'Lanjut');
      if (!p) return false;
      idBidang = Number(p);
    }
    terapkanBidang(l, idBidang);
    return true;
  };

  useEffect(() => {
    (async () => {
      const ak = await a.jalankan('Memuat data akun...', ambilAkunSiswa);
      if (!ak) return navigate(RUTE.siswa.beranda, { replace: true });
      setAkun(ak);
      jenjangRef.current = ak.jenjang ?? '';
      if (!(await muatLomba())) return navigate(RUTE.siswa.lomba, { replace: true });
      setSiap(true);
      if (ak.status !== 'aktif') a.toast('Akun Anda belum diverifikasi. Karya belum dapat dikirim.', 'warning');
      try {
        const g = await ambilGuruPembimbing();
        setDaftarGuru(g);
        setF((p) => ({ ...p, idGuru: g.length === 1 ? g[0].id : g.some((x) => x.id === p.idGuru) ? p.idGuru : 0 }));
      } catch {
        setDaftarGuru([]);
      }
    })();
  }, [params.get('id'), params.get('bidang')]); // eslint-disable-line react-hooks/exhaustive-deps

  const perluBerkas = lomba ? butuhBerkas(lomba.jenisKarya) : false;
  const perluVideo = !!lomba?.jenisKarya.includes('video');
  const tim = lomba?.jenisPeserta === 'tim';
  const jumlahKata = f.sinopsis.trim().split(/\s+/).filter(Boolean).length;
  const guruTerpilih = daftarGuru.find((g) => g.id === f.idGuru) ?? null;
  const guruTampil = [...daftarGuru].sort((x, y) => x.nama.localeCompare(y.nama)).filter((g) => !cariGuru.trim() || `${g.nama} ${g.mapel}`.toLowerCase().includes(cariGuru.trim().toLowerCase()));
  const berkas = [
    { name: tim ? 'Kartu Pelajar Seluruh Anggota Tim' : 'Kartu Pelajar', badge: 'Wajib' },
    { name: 'Surat Pengantar Sekolah', badge: 'Wajib' },
    { name: 'Surat Pernyataan Orisinalitas', badge: 'Bermeterai' },
  ];
  const berkasLengkap = berkasFile.every(Boolean);

  const pilihKarya = async () => {
    const file = await a.pilihBerkas(acceptBerkas(lomba.jenisKarya), MAKS_KARYA_MB);
    if (!file) return;
    const salah = cekBerkasKarya(file, lomba.jenisKarya, MAKS_KARYA_MB);
    if (salah) return a.toast(salah, 'danger');
    hapusKarya();
    setKaryaFile(file);
    if (file.type.startsWith('image/')) setPratinjau(URL.createObjectURL(file));
  };
  const pilihAdministrasi = async (i) => {
    const file = await a.pilihBerkas('application/pdf', 5);
    if (!file) return;
    if (file.type !== 'application/pdf') return a.toast('Berkas harus berformat PDF.', 'danger');
    setBerkasFile((l) => l.map((x, j) => (j === i ? file : x)));
  };

  const cekForm = () => {
    if (!lomba?.idBidang) return 'Data lomba belum dimuat.';
    if (tim && f.namaTim.trim().length < 3) return 'Nama tim wajib diisi.';
    if (tim) {
      const nama = f.anggota.map((x) => x.trim());
      if (nama.some((x) => x.length < 3)) return 'Isi nama lengkap setiap anggota tim (hapus baris yang tidak dipakai).';
      const jml = 1 + nama.length;
      if (jml < minTim || jml > maksTim) return `Jumlah anggota tim harus ${teksAnggota(lomba.minAnggota, lomba.maksAnggota) || `${minTim}–${maksTim} orang`}, termasuk ketua.`;
      const kecil = [akun?.nama ?? '', ...nama].map((x) => x.toLowerCase());
      if (new Set(kecil).size !== kecil.length) return 'Ada nama anggota tim yang sama.';
    }
    if (!f.idGuru) return 'Pilih guru pembimbing.';
    if (f.judulKarya.trim().length < 5) return 'Judul karya minimal 5 karakter.';
    if (perluBerkas && !karyaFile) return 'Pilih berkas karya terlebih dahulu.';
    if (perluVideo && !POLA_VIDEO.test(f.videoUrl.trim())) return 'Tautan video harus dari YouTube atau Google Drive (https://).';
    if (jumlahKata < 20) return 'Deskripsi karya minimal 20 kata.';
    if (jumlahKata > MAKS_KATA) return `Deskripsi karya maksimal ${MAKS_KATA} kata.`;
    const kurang = berkas.find((_, i) => !berkasFile[i]);
    if (kurang) return `Pilih berkas "${kurang.name}" terlebih dahulu.`;
    return '';
  };
  const simpanDraf = () => {
    try {
      localStorage.setItem(KUNCI_DRAF, JSON.stringify({ idBidang: lomba?.idBidang, form: f }));
      a.toast('Draf isian tersimpan di perangkat ini (berkas perlu dipilih ulang).', 'success');
    } catch {
      a.toast('Draf tidak dapat disimpan di perangkat ini.', 'warning');
    }
  };
  const kirim = async () => {
    if (mengirim) return;
    const err = cekForm();
    if (err) return a.toast(err, 'danger');
    if (!(await a.konfirmasi('Kirim karya ke penjurian?', `"${f.judulKarya.trim()}" untuk ${lomba.title}. Setelah dikirim, karya tidak dapat diubah.`, 'Kirim'))) return;
    setMengirim(true);
    try {
      const r = await a.jalankan(
        'Mengunggah karya...',
        () =>
          kirimKarya({
            idBidang: lomba.idBidang, namaTim: f.namaTim.trim(), anggota: tim ? f.anggota.map((x) => x.trim()) : [], idGuru: f.idGuru,
            videoUrl: perluVideo ? f.videoUrl.trim() : '', sinopsis: f.sinopsis.trim(), judulKarya: f.judulKarya.trim(),
            karya: perluBerkas ? karyaFile : null, berkas: berkas.map((b, i) => ({ nama: b.name, file: berkasFile[i] })),
          }),
        'Karya berhasil dikirim ke penjurian.'
      );
      if (!r) return;
      try {
        localStorage.removeItem(KUNCI_DRAF);
      } catch {
        /* abaikan */
      }
      hapusKarya();
      navigate(RUTE.siswa.karya, { replace: true });
    } finally {
      setMengirim(false);
    }
  };

  if (!siap && !tutup) return <Kerangka baris={3} />;

  if (tutup)
    return (
      <Card className="mx-auto max-w-xl space-y-4 p-10 text-center">
        <IoLockClosedOutline className="mx-auto size-12 text-subtle" />
        <h2 className="text-xl font-bold text-ink">{tutup.judul}</h2>
        <p className="text-sm text-muted">{tutup.pesan}</p>
        {tutup.keKarya ? <Button onClick={() => navigate(RUTE.siswa.karya)}>Lihat Karya Saya</Button> : <Button onClick={() => navigate(RUTE.siswa.lomba)}>Lihat Daftar Lomba</Button>}
      </Card>
    );

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        {/* Info lomba */}
        <section className="rounded-3xl bg-gradient-to-br from-navy to-primary p-6 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"><IoLayersOutline /> {lomba.tag || 'Lomba'}</span>
          <h2 className="mt-3 text-2xl font-bold">{lomba.title}</h2>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/80">
            <span className="inline-flex items-center gap-1.5"><IoCalendarOutline /> Periode unggah: {lomba.periode}</span>
            <span className="inline-flex items-center gap-1.5"><IoTimeOutline /> Batas akhir: {lomba.deadline}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-navy"><IoPeopleOutline /> {labelPeserta(lomba.jenisPeserta, lomba.minAnggota, lomba.maksAnggota)}</span>
            {lomba.jenisKarya.map((j) => { const I = IKON_JENIS[j]; return <span key={j} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"><I /> {LABEL_JENIS_KARYA[j]}</span>; })}
            {adaPilihanLain && <button type="button" onClick={() => muatLomba(true)} className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-gold hover:underline"><IoSwapHorizontalOutline /> Ganti lomba / bidang</button>}
          </div>
        </section>

        <BagianForm no={1} judul="Data Peserta" sub={tim ? `Lomba beregu${teksAnggota(lomba.minAnggota, lomba.maksAnggota) ? ` (${teksAnggota(lomba.minAnggota, lomba.maksAnggota)} per tim)` : ''}: isi nama tim & anggota` : 'Lomba perorangan'}>
          {tim && (
            <>
              <Isian label="Nama Tim / Kelompok" wajib>
                <input className={INPUT} value={f.namaTim} maxLength={100} placeholder="Contoh: Paduan Suara SMAN 7 Manado" onChange={(e) => set('namaTim', e.target.value)} />
              </Isian>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-ink">Anggota Tim <i className="text-red-600 not-italic">*</i></span>
                  <small className="text-xs text-muted">{1 + f.anggota.length}{lomba.maksAnggota ? ` / ${lomba.maksAnggota}` : ''} orang</small>
                </div>
                <div className="mt-1.5 space-y-2">
                  <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg bg-navy text-xs font-bold text-white">1</span><input className={INPUT} value={`${akun?.nama || 'Anda'} (ketua)`} readOnly /></div>
                  {f.anggota.map((x, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-soft text-xs font-bold text-navy">{i + 2}</span>
                      <input className={INPUT} value={x} maxLength={100} placeholder={`Nama lengkap anggota ${i + 2}`} onChange={(e) => setF((p) => ({ ...p, anggota: p.anggota.map((y, j) => (j === i ? e.target.value : y)) }))} />
                      {1 + f.anggota.length > minTim && (
                        <button type="button" aria-label={`Hapus anggota ${i + 2}`} onClick={() => setF((p) => ({ ...p, anggota: p.anggota.filter((_, j) => j !== i) }))} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
                      )}
                    </div>
                  ))}
                </div>
                {1 + f.anggota.length < maksTim && <Button variant="ghost" size="sm" icon={IoAddOutline} className="mt-2" onClick={() => setF((p) => ({ ...p, anggota: [...p.anggota, ''] }))}>Tambah anggota</Button>}
                <small className="mt-1 block text-xs text-subtle">{teksAnggota(lomba.minAnggota, lomba.maksAnggota) ? `Ketentuan lomba: ${teksAnggota(lomba.minAnggota, lomba.maksAnggota)} per tim, termasuk Anda sebagai ketua.` : 'Anda tercatat sebagai ketua tim.'}</small>
              </div>
            </>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Isian label="Asal Sekolah"><input className={INPUT} value={akun?.sekolah ?? ''} readOnly /></Isian>
            <div className="relative">
              <span className="text-sm font-semibold text-ink">Guru Pembimbing <i className="text-red-600 not-italic">*</i></span>
              <button type="button" disabled={!daftarGuru.length} aria-expanded={bukaGuru} onClick={() => { setBukaGuru(!bukaGuru); setCariGuru(''); }}
                className={cx(INPUT, 'mt-1.5 flex items-center justify-between text-left')}>
                <span className={cx('truncate', !guruTerpilih && 'text-subtle')}>{guruTerpilih ? `${guruTerpilih.nama}${guruTerpilih.mapel ? ` (${guruTerpilih.mapel})` : ''}` : daftarGuru.length ? 'Pilih guru pembimbing' : 'Belum ada guru aktif di sekolah Anda'}</span>
                <IoChevronDownOutline className="shrink-0 text-subtle" />
              </button>
              {bukaGuru && (
                <div className="ui-drop absolute inset-x-0 top-full z-20 mt-2 space-y-2 rounded-2xl border border-line-soft bg-white p-2 shadow-xl">
                  <KotakCari value={cariGuru} onChange={setCariGuru} placeholder="Cari nama atau mapel guru..." />
                  <div className="max-h-60 overflow-y-auto">
                    {guruTampil.map((g) => (
                      <button key={g.id} type="button" onClick={() => { set('idGuru', g.id); setBukaGuru(false); }} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left', f.idGuru === g.id ? 'bg-soft' : 'hover:bg-surface')}>
                        <span className="grid size-8 place-items-center rounded-full bg-soft text-xs font-bold text-navy">{inisial(g.nama)}</span>
                        <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{g.nama}</b><small className="text-xs text-muted">{g.mapel || 'Guru'}</small></span>
                        {f.idGuru === g.id && <IoCheckmarkCircle className="text-navy" />}
                      </button>
                    ))}
                    {!guruTampil.length && <p className="p-3 text-sm text-muted">Guru dengan kata "{cariGuru}" tidak ditemukan.</p>}
                  </div>
                </div>
              )}
              <small className="mt-1 block text-xs text-subtle">NIP/NUPTK guru diisi otomatis dari data akun guru.</small>
            </div>
          </div>
        </BagianForm>

        <BagianForm no={2} judul="Karya" sub={`Bentuk karya: ${ringkasJenis(lomba.jenisKarya)}`}>
          <Isian label="Judul Karya" wajib>
            <input className={INPUT} value={f.judulKarya} maxLength={255} placeholder="Judul karya Anda" onChange={(e) => set('judulKarya', e.target.value)} />
          </Isian>
          {perluBerkas && (
            <div>
              <span className="text-sm font-semibold text-ink">Berkas Karya <i className="text-red-600 not-italic">*</i></span>
              <button type="button" onClick={pilihKarya} className="ui-press mt-1.5 flex w-full items-center gap-4 rounded-2xl border-2 border-dashed border-line p-4 text-left hover:border-navy/40 hover:bg-soft/20">
                {pratinjau ? <img src={pratinjau} alt="Pratinjau karya" className="size-16 rounded-xl object-cover" /> : <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-soft text-navy"><IoCloudUploadOutline className="size-7" /></span>}
                <span className="min-w-0">
                  <b className="block truncate text-sm text-ink">{karyaFile ? karyaFile.name : 'Pilih berkas karya'}</b>
                  <small className="text-xs text-muted">{karyaFile ? `${ukuran(karyaFile.size)} • klik untuk mengganti` : `${ringkasJenis(lomba.jenisKarya.filter((j) => j !== 'video'))} • maks. ${MAKS_KARYA_MB} MB`}</small>
                </span>
              </button>
            </div>
          )}
          {perluVideo && (
            <Isian label="Tautan Video Karya (YouTube / Google Drive)" wajib bantuan='Atur akses video ke "Tidak Publik (Unlisted)" atau "Siapa saja yang memiliki tautan".'>
              <input type="url" className={INPUT} value={f.videoUrl} placeholder="https://" onChange={(e) => set('videoUrl', e.target.value)} />
            </Isian>
          )}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-ink">{lomba.jenisKarya.includes('dokumen') ? 'Ringkasan / Pengantar Karya' : 'Deskripsi Karya'} <i className="text-red-600 not-italic">*</i></span>
              <small className={cx('text-xs font-semibold', jumlahKata > MAKS_KATA ? 'text-red-600' : jumlahKata >= 20 ? 'text-emerald-600' : 'text-subtle')}>{jumlahKata} / {MAKS_KATA} Kata</small>
            </div>
            <textarea rows={6} className={cx(AREA, 'mt-1.5')} value={f.sinopsis} placeholder="Ceritakan ide, makna, atau proses pembuatan karya (min. 20 kata)" onChange={(e) => set('sinopsis', e.target.value)} />
          </div>
        </BagianForm>

        <BagianForm no={3} judul="Berkas Administrasi" sub="Format PDF, maks. 5 MB per berkas">
          <div className="space-y-2">
            {berkas.map((b, i) => (
              <div key={b.name} className="flex flex-wrap items-center gap-3 rounded-xl border border-line-soft p-3">
                <span className={cx('grid size-10 shrink-0 place-items-center rounded-lg text-[10px] font-bold', berkasFile[i] ? 'bg-emerald-100 text-emerald-700' : 'bg-red-50 text-red-600')}>{berkasFile[i] ? <IoCheckmarkCircle className="size-5" /> : 'PDF'}</span>
                <div className="min-w-0 flex-1">
                  <b className="text-sm text-ink">{b.name}</b> <Pill tone={b.badge === 'Wajib' ? 'red' : 'amber'} className="ml-1">{b.badge}</Pill>
                  <p className="truncate text-xs text-muted">{berkasFile[i] ? `${berkasFile[i].name} • ${ukuran(berkasFile[i].size)}` : 'Belum ada berkas dipilih'}</p>
                </div>
                <Button variant={berkasFile[i] ? 'outline' : 'soft'} size="sm" onClick={() => pilihAdministrasi(i)}>{berkasFile[i] ? 'Ganti' : 'Pilih'}</Button>
              </div>
            ))}
          </div>
          <p className={cx('text-xs', berkasLengkap ? 'font-semibold text-emerald-700' : 'text-subtle')}>
            {berkasLengkap ? 'Seluruh berkas administrasi sudah dipilih.' : 'Format surat orisinalitas dapat diunduh dari Dokumen Resmi di menu Profil.'}
          </p>
        </BagianForm>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        <Card className="space-y-2">
          <b className="block text-sm font-bold text-ink">Kelengkapan</b>
          {[
            ['Data peserta', !!f.idGuru && (!tim || (f.namaTim.trim().length >= 3 && f.anggota.every((x) => x.trim().length >= 3)))],
            ['Judul karya', f.judulKarya.trim().length >= 5],
            perluBerkas && ['Berkas karya', !!karyaFile],
            perluVideo && ['Tautan video', POLA_VIDEO.test(f.videoUrl.trim())],
            ['Deskripsi (20–200 kata)', jumlahKata >= 20 && jumlahKata <= MAKS_KATA],
            ['Berkas administrasi', berkasLengkap],
          ].filter(Boolean).map(([l, ok]) => (
            <p key={l} className="flex items-center gap-2 text-sm"><IoCheckmarkCircle className={cx('size-5', ok ? 'text-emerald-600' : 'text-line')} /><span className={ok ? 'text-ink' : 'text-muted'}>{l}</span></p>
          ))}
        </Card>
        <Button size="lg" className="w-full" icon={IoSendOutline} loading={mengirim} disabled={jumlahKata > MAKS_KATA || !lomba.idBidang} onClick={kirim}>{mengirim ? 'Mengirim Karya...' : 'Kirim Karya ke Penjurian'}</Button>
        <Button variant="soft" className="w-full" icon={IoSaveOutline} onClick={simpanDraf}>Simpan Draf Isian</Button>
        <Button variant="ghost" className="w-full" onClick={() => navigate(RUTE.siswa.lomba)}>Kembali ke Daftar Lomba</Button>
      </aside>
    </div>
  );
}
