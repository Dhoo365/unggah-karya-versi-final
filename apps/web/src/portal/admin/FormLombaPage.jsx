/*
  Admin › Buat / Ubah Lomba (versi mobile: AdminFormLomba.vue)
  /admin/lomba/baru  atau  /admin/lomba/:id
*/
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  IoAddOutline,
  IoCheckmarkCircle,
  IoCloseOutline,
  IoCloudUploadOutline,
  IoDocumentTextOutline,
  IoImageOutline,
  IoInformationCircleOutline,
  IoMedalOutline,
  IoPeopleOutline,
  IoSaveOutline,
  IoSendOutline,
  IoSparklesOutline,
  IoTrashOutline,
  IoWarningOutline,
} from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { Kerangka, KotakCari } from '../ui.jsx';
import {
  ambilLombaAdmin,
  ambilDaftarJuri,
  buatLomba,
  ubahLomba,
  aturStatusLomba,
  simpanBidang,
  hapusBidangLomba,
  tugaskanJuri,
  hapusPenugasan,
  LABEL_PENUGASAN,
  ambilRubrik,
  simpanKriteria,
  unggahJuknis,
  unggahPoster,
  urlDokumenLomba,
  JENJANG_LOMBA,
} from '@sikarya/services/adminService';
import { namaBerkas } from '@sikarya/lib/supabase';
import { LABEL_JENIS_KARYA, LABEL_JENIS_PESERTA } from '@sikarya/lib/jenisKarya';
import { TAHAPAN, JADWAL_KOSONG, daftarTahap, cekUrutanJadwal, hariIniWita } from '@sikarya/lib/tahapanLomba';

const KATEGORI = ['Seni & Budaya', 'Sains & Riset', 'Literasi & Bahasa', 'Teknologi & Digital', 'Olahraga', 'Kewirausahaan'];
const LABEL_STATUS = {
  draf: 'Draf (belum dipublikasikan)',
  dibuka: 'Dipublikasikan — pendaftaran & unggah karya',
  ditutup: 'Tahap penjurian',
  selesai: 'Selesai — hasil diumumkan',
};

let kunciUrut = 0;
const bidangBaru = () => ({
  kunci: `b${++kunciUrut}`, nama: '', deskripsi: '', jenisPeserta: 'perorangan', jenisKarya: ['dokumen'], peserta: 0,
  minAnggota: null, maksAnggota: null, juri: [], kriteria: [], kriteriaAsal: '[]',
});
const kosong = () => ({
  judul: '', kategori: '', deskripsi: '', jenjang: JENJANG_LOMBA.map((j) => j.kode),
  kuota: '', kuotaTotal: '', jadwal: { ...JADWAL_KOSONG }, syarat: '', bidang: [bidangBaru()],
});
const totalBobot = (b) => b.kriteria.reduce((n, k) => n + (Number(k.bobot) || 0), 0);
const rubrikJson = (b) =>
  JSON.stringify(b.kriteria.map((k) => ({ id: k.id ?? null, judul: k.judul.trim(), bobot: Number(k.bobot) || 0, min: k.min, singkat: k.singkat, indikator: k.indikator })));
const angka = (v) => (v === '' || v === null || !(Number(v) > 0) ? null : Math.floor(Number(v)));
const angkaAnggota = (v) => {
  const n = Number(v);
  return v === '' || v === null || !Number.isInteger(n) || n < 1 || n > 10 ? null : n;
};
const geser = (tgl, hari) => {
  const d = new Date(`${tgl}T12:00:00+08:00`);
  d.setDate(d.getDate() + hari);
  return d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
};
const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

// gaya input
const INPUT = 'h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-navy focus:ring-4 focus:ring-soft disabled:bg-surface disabled:text-subtle';
const AREA = 'w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-navy focus:ring-4 focus:ring-soft disabled:bg-surface';

function Chip({ on, disabled, onClick, children }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      className={cx('ui-press inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-semibold disabled:opacity-50', on ? 'border-navy bg-soft/60 text-navy' : 'border-line-soft text-muted hover:border-line')}
    >
      {on && <IoCheckmarkCircle className="size-4" />} {children}
    </button>
  );
}

function Bagian({ id, no, judul, sub, opsional, children }) {
  return (
    <Card id={`bagian-${id}`} as="section" className="scroll-mt-24 space-y-4">
      <div>
        <h2 className="flex items-center gap-3 text-lg font-bold text-ink">
          <span className="grid size-8 place-items-center rounded-full bg-navy text-sm text-white">{no}</span>
          {judul}
          {opsional && <small className="text-xs font-medium text-subtle">opsional</small>}
        </h2>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {children}
    </Card>
  );
}

export default function FormLombaPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const { id: param } = useParams();
  const idLomba = param && param !== 'baru' ? Number(param) : 0;

  const [f, setF] = useState(kosong);
  const ubah = (fn) => setF((p) => { const n = structuredClone(p); fn(n); return n; });
  const [lama, setLama] = useState(null);
  const [juriDb, setJuriDb] = useState([]);
  const [bidangDihapus, setBidangDihapus] = useState([]);
  const [posterFile, setPosterFile] = useState(null);
  const [juknisFile, setJuknisFile] = useState(null);
  const [posterLokal, setPosterLokal] = useState('');
  const [memuat, setMemuat] = useState(!!idLomba);
  const [galat, setGalat] = useState('');
  const [juriSehari, setJuriSehari] = useState(true);
  const [bukaJuri, setBukaJuri] = useState(null); // kunci bidang yang dropdown jurinya terbuka
  const [cariJuri, setCariJuri] = useState('');

  const muat = useCallback(async () => {
    setGalat('');
    setBidangDihapus([]);
    setPosterFile(null);
    setJuknisFile(null);
    setPosterLokal('');
    if (!idLomba) {
      setLama(null);
      setF(kosong());
      setJuriSehari(true);
      setJuriDb(await ambilDaftarJuri().catch(() => []));
      return;
    }
    setMemuat(true);
    try {
      const [l, j] = await Promise.all([ambilLombaAdmin(idLomba), ambilDaftarJuri().catch(() => [])]);
      if (!l) {
        a.toast('Lomba tidak ditemukan.', 'danger');
        return navigate(RUTE.admin.beranda);
      }
      setLama(l);
      setJuriDb(j);
      const bidang = await Promise.all(
        l.bidang.map(async (b) => {
          const r = await ambilRubrik(b.id).catch(() => []);
          const x = {
            kunci: `b${++kunciUrut}`, id: b.id, nama: b.nama, deskripsi: b.deskripsi, jenisPeserta: b.jenisPeserta,
            jenisKarya: [...b.jenisKarya], peserta: b.peserta, minAnggota: b.minAnggota, maksAnggota: b.maksAnggota,
            juri: j.filter((u) => u.status === 'aktif' && u.tugas.some((t) => t.idBidang === b.id && t.status !== 'ditolak')).map((u) => u.id),
            kriteria: r.map((k) => ({ id: k.id, judul: k.judul, bobot: k.bobot, min: k.min, singkat: k.singkat, indikator: k.indikator })),
          };
          return { ...x, kriteriaAsal: rubrikJson(x) };
        })
      );
      setF({
        judul: l.judul, kategori: l.kategori, deskripsi: l.deskripsi, jenjang: [...l.jenjang],
        kuota: l.kuota ?? '', kuotaTotal: l.kuotaTotal ?? '', jadwal: { ...l.jadwal }, syarat: l.syarat.join('\n'), bidang,
      });
      setJuriSehari(!l.jadwal.selesaiPenjurian || l.jadwal.selesaiPenjurian === l.jadwal.mulaiPenjurian);
    } catch (e) {
      a.toast(a.pesanGalat(e, 'Gagal memuat data lomba.'), 'danger');
    } finally {
      setMemuat(false);
    }
  }, [idLomba]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    muat();
  }, [muat]);
  useEffect(() => () => posterLokal && URL.revokeObjectURL(posterLokal), [posterLokal]);

  /* ---------- Aturan perubahan (cermin aturan database) ---------- */
  const kunciSelesai = lama?.status === 'selesai';
  const kunciPeserta = !!lama && lama.status !== 'draf' && lama.terisi > 0;
  const kunciBidang = lama?.status === 'ditutup' || lama?.status === 'selesai';
  const aturan = !lama || lama.status === 'draf'
    ? ['Semua data masih bisa diubah karena lomba belum dipublikasikan.']
    : kunciSelesai
      ? ['Lomba sudah selesai: hanya deskripsi dan poster yang bisa diubah.']
      : !kunciPeserta
        ? ['Lomba sudah dipublikasikan tetapi belum ada peserta: data masih bisa diubah.', 'Perubahan jadwal, juknis, dan kuota akan dikirim sebagai notifikasi.']
        : [
            'Tanggal boleh diundur (mis. memperpanjang pendaftaran), tetapi tidak boleh dimajukan ke tanggal yang sudah lewat atau dikosongkan.',
            'Kuota hanya boleh dinaikkan. Jenjang hanya boleh ditambah.',
            'Bidang baru boleh ditambah; bidang yang sudah memiliki peserta tidak bisa dihapus dan bentuk karyanya dikunci.',
            'Juknis boleh diganti. Peserta & guru pembimbing otomatis menerima notifikasi setiap ada perubahan.',
          ];
  const minTanggal = (k) => {
    if (!kunciPeserta || !lama) return undefined;
    const awal = lama.jadwal[k];
    const hari = hariIniWita();
    return awal && awal < hari ? awal : hari;
  };
  const keadaan = Object.fromEntries(daftarTahap(f.jadwal).map((t) => [t.kode, t.keadaan]));
  const galatJadwal = cekUrutanJadwal(f.jadwal, false);
  const durasi = (t) => {
    const x = f.jadwal[t.mulai];
    const y = f.jadwal[t.selesai];
    if (!x || !y || t.mulai === t.selesai || y < x) return '';
    return `${Math.round((Date.parse(y) - Date.parse(x)) / 86_400_000) + 1} hari`;
  };

  /* ---------- Kelengkapan ---------- */
  const lengkap = useMemo(() => {
    const isi = f.bidang.filter((b) => b.nama.trim());
    return {
      info: f.judul.trim().length >= 5 && f.jenjang.length > 0,
      jadwal: !cekUrutanJadwal(f.jadwal, true),
      kuota: true,
      bidang: isi.length > 0 && isi.length === f.bidang.length && isi.every((b) => b.jenisKarya.length),
      juknis: !!juknisFile || !!lama?.juknis,
    };
  }, [f, juknisFile, lama]);
  const BAGIAN = [
    { id: 'info', no: 1, label: 'Informasi', wajib: true },
    { id: 'jadwal', no: 2, label: 'Jadwal', wajib: true },
    { id: 'kuota', no: 3, label: 'Kuota', wajib: false },
    { id: 'bidang', no: 4, label: 'Bidang', wajib: true },
    { id: 'juknis', no: 5, label: 'Juknis', wajib: true },
  ];
  const jumlahLengkap = ['info', 'jadwal', 'bidang', 'juknis'].filter((k) => lengkap[k]).length;

  /* ---------- Jadwal ---------- */
  const aturJadwal = (k, v) =>
    ubah((n) => {
      n.jadwal[k] = v;
      if (k === 'mulaiPenjurian' && juriSehari) n.jadwal.selesaiPenjurian = v;
    });
  const aturJuriSehari = (v) => {
    setJuriSehari(v);
    ubah((n) => {
      if (v) n.jadwal.selesaiPenjurian = n.jadwal.mulaiPenjurian;
      else if (n.jadwal.mulaiPenjurian && n.jadwal.selesaiPenjurian <= n.jadwal.mulaiPenjurian) n.jadwal.selesaiPenjurian = '';
    });
  };
  const isiOtomatis = () =>
    ubah((n) => {
      const j = n.jadwal;
      j.mulaiDaftar ||= hariIniWita();
      j.batasDaftar ||= geser(j.mulaiDaftar, 21);
      j.mulaiUnggah ||= j.mulaiDaftar;
      j.batasUnggah ||= geser(j.mulaiUnggah, 28) < j.batasDaftar ? j.batasDaftar : geser(j.mulaiUnggah, 28);
      j.mulaiVerifikasi ||= j.mulaiUnggah;
      j.selesaiVerifikasi ||= geser(j.batasUnggah, 3);
      j.mulaiPenjurian ||= geser(j.batasUnggah, 4);
      j.selesaiPenjurian ||= juriSehari ? j.mulaiPenjurian : geser(j.mulaiPenjurian, 5);
      j.pengumuman ||= geser(j.selesaiPenjurian, 2);
    });

  /* ---------- Bidang, kriteria, juri ---------- */
  const ubahBidang = (i, fn) => ubah((n) => fn(n.bidang[i]));
  const hapusBidang = async (i) => {
    const b = f.bidang[i];
    if (f.bidang.length <= 1) return a.toast('Lomba minimal memiliki 1 bidang. Tambahkan bidang lain dulu bila ingin mengganti bidang ini.', 'danger');
    if (b.id) {
      if (!(await a.konfirmasi('Hapus bidang?', `Bidang "${b.nama}" beserta rubrik dan penugasan jurinya akan dihapus saat disimpan.`, 'Hapus', true))) return;
      setBidangDihapus((d) => [...d, b.id]);
    }
    ubah((n) => n.bidang.splice(i, 1));
  };
  const juriAktif = juriDb.filter((j) => j.status === 'aktif');
  const statusJuri = (b, idJuri) => (b.id ? juriDb.find((j) => j.id === idJuri)?.tugas.find((t) => t.idBidang === b.id)?.status : undefined);
  const daftarJuri = () => {
    const q = cariJuri.trim().toLowerCase();
    return juriAktif
      .filter((j) => !q || `${j.nama} ${j.bidangKeahlian} ${j.instansi}`.toLowerCase().includes(q))
      .sort((x, y) => x.nama.localeCompare(y.nama, 'id'));
  };
  const simpanJuriBidang = async (b) => {
    if (!b.id) return;
    const tersimpan = juriDb.flatMap((j) => j.tugas.filter((t) => t.idBidang === b.id).map((t) => ({ idJuri: j.id, idTugas: t.id, status: t.status })));
    for (const idJuri of b.juri) {
      const ada = tersimpan.find((t) => t.idJuri === idJuri);
      if (!ada || ada.status === 'ditolak') await tugaskanJuri(idJuri, b.id);
    }
    for (const t of tersimpan) if (t.status !== 'ditolak' && !b.juri.includes(t.idJuri)) await hapusPenugasan(t.idTugas);
  };

  /* ---------- Berkas ---------- */
  const posterUrl = posterLokal || (lama?.poster ? urlDokumenLomba(lama.poster) : '');
  const pilihPoster = async () => {
    const file = await a.pilihBerkas('image/jpeg,image/png', 5);
    if (!file) return;
    setPosterFile(file);
    setPosterLokal(URL.createObjectURL(file));
  };
  const pilihJuknis = async () => {
    if (kunciSelesai) return;
    const file = await a.pilihBerkas('application/pdf', 10);
    if (file) setJuknisFile(file);
  };

  /* ---------- Simpan ---------- */
  const validasi = (publikasi) => {
    if (f.judul.trim().length < 5) return 'Nama lomba minimal 5 karakter.';
    if (!f.jenjang.length) return 'Pilih minimal satu jenjang peserta.';
    const bidang = f.bidang.filter((b) => b.nama.trim());
    if (!bidang.length) return 'Tambahkan minimal satu bidang lomba.';
    if (f.bidang.some((b) => !b.nama.trim())) return 'Nama setiap bidang wajib diisi (hapus baris yang tidak dipakai).';
    const nama = bidang.map((b) => b.nama.trim().toLowerCase());
    if (new Set(nama).size !== nama.length) return 'Ada nama bidang yang sama.';
    if (bidang.some((b) => !b.jenisKarya.length)) return 'Setiap bidang wajib memiliki minimal satu bentuk karya.';
    for (const b of bidang) {
      if (!b.kriteria.length) {
        if (b.kriteriaAsal !== '[]') return `Bidang ${b.nama} minimal memiliki 1 kriteria penilaian.`;
        continue;
      }
      if (b.kriteria.some((k) => k.judul.trim().length < 3)) return `Nama setiap kriteria bidang ${b.nama} minimal 3 huruf (hapus baris yang tidak dipakai).`;
      if (b.kriteria.some((k) => !(Number(k.bobot) >= 1 && Number(k.bobot) <= 100))) return `Bobot setiap kriteria bidang ${b.nama} harus 1–100%.`;
      if (totalBobot(b) !== 100) return `Total bobot kriteria bidang ${b.nama} harus tepat 100% (sekarang ${totalBobot(b)}%).`;
    }
    for (const b of bidang.filter((x) => x.jenisPeserta === 'tim')) {
      const min = angkaAnggota(b.minAnggota);
      const maks = angkaAnggota(b.maksAnggota);
      const salah = (v, n) => v !== '' && v !== null && n === null;
      if (salah(b.minAnggota, min) || salah(b.maksAnggota, maks)) return `Jumlah anggota tim bidang ${b.nama} harus 1–10 orang.`;
      if (min && maks && min > maks) return `Jumlah anggota minimal bidang ${b.nama} tidak boleh lebih dari maksimalnya.`;
    }
    if ((f.kuota !== '' && !(Number(f.kuota) > 0)) || (f.kuotaTotal !== '' && !(Number(f.kuotaTotal) > 0))) return 'Kuota harus lebih dari 0 atau dikosongkan.';
    const j = cekUrutanJadwal(f.jadwal, publikasi || (!!lama && lama.status !== 'draf'));
    if (j) return j;
    if (publikasi && !juknisFile && !lama?.juknis) return 'Unggah juknis (PDF) sebelum mempublikasikan lomba.';
    return '';
  };

  const simpan = async (publikasi) => {
    const g = validasi(publikasi);
    setGalat(g);
    if (g) return a.toast(g, 'warning');
    if (publikasi && !(await a.konfirmasi('Publikasikan lomba?', 'Lomba akan tampil di portal sekolah, guru, dan siswa sesuai jenjang, dan mereka menerima notifikasi lomba baru.', 'Publikasikan'))) return;
    const data = {
      judul: f.judul.trim(), jenjang: [...f.jenjang], kategori: f.kategori.trim(), deskripsi: f.deskripsi.trim(),
      kuota: angka(f.kuota), kuotaTotal: angka(f.kuotaTotal), jadwal: { ...f.jadwal }, syarat: f.syarat,
    };
    let id = idLomba;
    const bidang = structuredClone(f.bidang);
    const r = await a.jalankan(
      'Menyimpan lomba...',
      async () => {
        if (id) await ubahLomba(id, data);
        else id = (await buatLomba(data)).id;
        for (const idB of bidangDihapus) await hapusBidangLomba(idB);
        setBidangDihapus([]);
        for (const b of bidang) {
          b.nama = b.nama.trim();
          const asal = lama?.bidang.find((x) => x.id === b.id);
          const berubah =
            !asal || asal.nama !== b.nama || asal.deskripsi !== b.deskripsi.trim() || asal.jenisPeserta !== b.jenisPeserta ||
            asal.jenisKarya.join() !== b.jenisKarya.join() || asal.minAnggota !== angkaAnggota(b.minAnggota) || asal.maksAnggota !== angkaAnggota(b.maksAnggota);
          if (berubah) b.id = (await simpanBidang(id, { ...b, minAnggota: angkaAnggota(b.minAnggota), maksAnggota: angkaAnggota(b.maksAnggota) })).id;
          await simpanJuriBidang(b);
          if (b.id && b.kriteria.length && rubrikJson(b) !== b.kriteriaAsal) {
            await simpanKriteria(b.id, b.kriteria.map((k) => ({ id: k.id ?? null, judul: k.judul.trim(), singkat: k.singkat, bobot: Number(k.bobot), min: k.min, indikator: k.indikator })));
          }
        }
        if (posterFile) await unggahPoster(id, posterFile);
        if (juknisFile) await unggahJuknis(id, juknisFile);
        if (publikasi) await aturStatusLomba(id, 'dibuka');
        return true;
      },
      publikasi ? 'Lomba dipublikasikan.' : 'Lomba disimpan.'
    );
    if (!r) {
      // Lomba baru sudah tersimpan sebagian: lanjutkan di mode ubah agar tidak membuat lomba ganda.
      if (id && !idLomba) navigate(RUTE.admin.lomba(id), { replace: true });
      else if (id) muat();
      return;
    }
    navigate(RUTE.admin.beranda);
  };

  if (memuat) return <Kerangka baris={4} />;

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-6">
        {/* Status & aturan */}
        <div className={cx('rounded-2xl border p-4 text-sm', idLomba ? 'border-navy/15 bg-soft/40' : 'border-line-soft bg-white')}>
          {idLomba ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-navy">Status: {LABEL_STATUS[lama?.status ?? 'draf']}</b>
                {lama?.terisi > 0 && <Pill tone="blue" icon={IoPeopleOutline}>{lama.terisi} peserta terdaftar</Pill>}
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">{aturan.map((x) => <li key={x}>{x}</li>)}</ul>
            </>
          ) : (
            <p className="text-muted">
              Lengkapi data di bawah lalu <b className="text-ink">Simpan Draf</b> untuk dilanjutkan nanti, atau <b className="text-ink">Publikasikan</b> agar lomba tampil di portal sekolah, guru, dan siswa.
            </p>
          )}
        </div>

        {/* 1. Informasi */}
        <Bagian id="info" no={1} judul="Informasi Lomba">
          <label className="block">
            <span className="text-sm font-semibold text-ink">Nama lomba <i className="text-red-600 not-italic">*</i></span>
            <input className={cx(INPUT, 'mt-1.5')} value={f.judul} maxLength={150} placeholder="Mis. FLS2N Kota Manado 2027" disabled={kunciSelesai} onChange={(e) => ubah((n) => (n.judul = e.target.value))} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-ink">Kategori</span>
              <input className={cx(INPUT, 'mt-1.5')} list="daftar-kategori" value={f.kategori} placeholder="Mis. Seni & Budaya" disabled={kunciSelesai} onChange={(e) => ubah((n) => (n.kategori = e.target.value))} />
              <datalist id="daftar-kategori">{KATEGORI.map((k) => <option key={k} value={k} />)}</datalist>
            </label>
            <div>
              <span className="text-sm font-semibold text-ink">Jenjang peserta <i className="text-red-600 not-italic">*</i></span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {JENJANG_LOMBA.map((j) => (
                  <Chip key={j.kode} on={f.jenjang.includes(j.kode)} disabled={kunciSelesai || (kunciPeserta && !!lama?.jenjang.includes(j.kode))} onClick={() => ubah((n) => (n.jenjang = toggle(n.jenjang, j.kode)))}>
                    {j.label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
          <label className="block">
            <span className="text-sm font-semibold text-ink">Deskripsi singkat</span>
            <textarea rows={3} maxLength={600} className={cx(AREA, 'mt-1.5')} value={f.deskripsi} placeholder="Tujuan dan gambaran umum lomba" onChange={(e) => ubah((n) => (n.deskripsi = e.target.value))} />
          </label>
          <div className="flex flex-wrap items-center gap-4 rounded-xl bg-surface p-3">
            {posterUrl ? (
              <img src={posterUrl} alt="Pratinjau poster lomba" className="h-28 w-20 rounded-lg object-cover ring-1 ring-line-soft" />
            ) : (
              <span className="grid h-28 w-20 place-items-center rounded-lg border-2 border-dashed border-line text-subtle"><IoImageOutline className="size-6" /></span>
            )}
            <div className="space-y-1">
              <b className="block text-sm font-semibold text-ink">Poster lomba</b>
              <small className="block text-xs text-muted">JPG/PNG, maks. 5 MB. Tampil di halaman lomba siswa & guru.</small>
              <Button variant="outline" size="sm" icon={IoImageOutline} onClick={pilihPoster}>{posterUrl ? 'Ganti poster' : 'Pilih gambar'}</Button>
            </div>
          </div>
        </Bagian>

        {/* 2. Jadwal */}
        <Bagian id="jadwal" no={2} judul="Tahapan & Jadwal" sub="Setiap tahap punya tanggal sendiri. Siswa hanya bisa mendaftar dan mengunggah karya di dalam periodenya.">
          <div className="space-y-3">
            {TAHAPAN.map((t, ti) => (
              <div key={t.kode} className={cx('rounded-xl border p-4', idLomba && keadaan[t.kode] === 'berjalan' ? 'border-emerald-300 bg-emerald-50/40' : 'border-line-soft')}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-md bg-navy text-xs font-bold text-white">{ti + 1}</span>
                  <b className="text-sm font-bold text-ink">{t.label}{t.wajib && <i className="text-red-600 not-italic"> *</i>}</b>
                  {idLomba && keadaan[t.kode] === 'berjalan' ? <Pill tone="green">Berjalan</Pill> : durasi(t) && <Pill tone="gray">{durasi(t)}</Pill>}
                </div>
                <small className="mt-1 block text-xs text-muted">{t.ket}</small>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {t.kode === 'pengumuman' ? (
                    <Tanggal label="Tanggal" value={f.jadwal.pengumuman} min={minTanggal('pengumuman')} disabled={kunciSelesai} onChange={(v) => aturJadwal('pengumuman', v)} />
                  ) : t.kode === 'penjurian' ? (
                    <>
                      <div className="sm:col-span-3 flex gap-2">
                        <Chip on={juriSehari} disabled={kunciSelesai} onClick={() => aturJuriSehari(true)}>1 hari</Chip>
                        <Chip on={!juriSehari} disabled={kunciSelesai} onClick={() => aturJuriSehari(false)}>Lebih dari 1 hari</Chip>
                      </div>
                      <Tanggal label={juriSehari ? 'Tanggal penjurian' : 'Mulai'} value={f.jadwal.mulaiPenjurian} min={minTanggal('mulaiPenjurian')} disabled={kunciSelesai} onChange={(v) => aturJadwal('mulaiPenjurian', v)} />
                      {!juriSehari && <Tanggal label="Selesai" value={f.jadwal.selesaiPenjurian} min={f.jadwal.mulaiPenjurian || minTanggal('selesaiPenjurian')} disabled={kunciSelesai} onChange={(v) => aturJadwal('selesaiPenjurian', v)} />}
                    </>
                  ) : (
                    <>
                      <Tanggal label="Mulai" value={f.jadwal[t.mulai]} min={minTanggal(t.mulai)} disabled={kunciSelesai} onChange={(v) => aturJadwal(t.mulai, v)} />
                      <Tanggal label={t.kode === 'unggah' ? 'Batas tanggal' : 'Selesai'} value={f.jadwal[t.selesai]} min={minTanggal(t.selesai)} disabled={kunciSelesai} onChange={(v) => aturJadwal(t.selesai, v)} />
                      {t.kode === 'unggah' && (
                        <label className="block">
                          <span className="text-xs font-semibold text-muted">Jam batas unggah (WITA)</span>
                          <input type="time" className={cx(INPUT, 'mt-1')} value={f.jadwal.jamBatasUnggah || '23:59'} disabled={kunciSelesai} onChange={(e) => aturJadwal('jamBatasUnggah', e.target.value || '23:59')} />
                        </label>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="soft" size="sm" icon={IoSparklesOutline} disabled={kunciSelesai} onClick={isiOtomatis}>Isi tanggal yang kosong otomatis</Button>
            {galatJadwal && <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700"><IoWarningOutline className="size-4" /> {galatJadwal}</span>}
          </div>
        </Bagian>

        {/* 3. Kuota */}
        <Bagian id="kuota" no={3} judul="Kuota Peserta" opsional>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-ink">Maks. per sekolah tiap bidang</span>
              <input type="number" min="1" className={cx(INPUT, 'mt-1.5')} placeholder="Bebas" value={f.kuota ?? ''} disabled={kunciSelesai} onChange={(e) => ubah((n) => (n.kuota = e.target.value))} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">Maks. total seluruh lomba</span>
              <input type="number" min="1" className={cx(INPUT, 'mt-1.5')} placeholder="Bebas" value={f.kuotaTotal ?? ''} disabled={kunciSelesai} onChange={(e) => ubah((n) => (n.kuotaTotal = e.target.value))} />
            </label>
          </div>
          <small className="block text-xs text-subtle">Kosongkan bila tidak dibatasi. Setelah ada peserta, kuota hanya boleh dinaikkan.</small>
        </Bagian>

        {/* 4. Bidang */}
        <Bagian id="bidang" no={4} judul="Bidang / Cabang Lomba" sub="Siswa memilih salah satu bidang saat mendaftar. Mis. lomba seni: Tari Kreasi, Vokal Solo, Lukis.">
          {f.bidang.map((b, i) => {
            const total = totalBobot(b);
            const dikunci = b.peserta > 0;
            return (
              <article key={b.kunci} className="space-y-4 rounded-2xl border border-line-soft bg-surface/40 p-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-sm font-bold text-white">{i + 1}</span>
                  <input className={INPUT} value={b.nama} maxLength={100} placeholder="Nama bidang, mis. Tari Kreasi" onChange={(e) => ubahBidang(i, (x) => (x.nama = e.target.value))} />
                  <button type="button" aria-label={`Hapus bidang ${b.nama || i + 1}`} disabled={dikunci || kunciBidang} onClick={() => hapusBidang(i)} className="ui-press grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-red-50 hover:text-red-600 disabled:opacity-40">
                    <IoTrashOutline className="size-5" />
                  </button>
                </div>
                {dikunci && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">{b.peserta} peserta — bentuk karya & jenis peserta dikunci.</p>}
                <textarea rows={2} maxLength={400} className={AREA} value={b.deskripsi} placeholder="Ketentuan singkat bidang (opsional)" onChange={(e) => ubahBidang(i, (x) => (x.deskripsi = e.target.value))} />

                <div className="grid gap-4 lg:grid-cols-2">
                  <div>
                    <span className="text-xs font-bold tracking-wide text-subtle uppercase">Peserta</span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {Object.entries(LABEL_JENIS_PESERTA).map(([k, label]) => (
                        <Chip key={k} on={b.jenisPeserta === k} disabled={dikunci} onClick={() => ubahBidang(i, (x) => {
                          x.jenisPeserta = k;
                          if (k === 'tim' && !x.minAnggota && !x.maksAnggota) { x.minAnggota = 1; x.maksAnggota = 5; }
                        })}>{label}</Chip>
                      ))}
                    </div>
                    {b.jenisPeserta === 'tim' && (
                      <div className="mt-3 flex flex-wrap items-end gap-2 text-sm">
                        <label><span className="text-xs text-muted">Minimal</span><input type="number" min="1" max="10" className={cx(INPUT, 'mt-1 w-20')} value={b.minAnggota ?? ''} disabled={dikunci} onChange={(e) => ubahBidang(i, (x) => (x.minAnggota = e.target.value))} /></label>
                        <span className="pb-3 text-muted">s.d.</span>
                        <label><span className="text-xs text-muted">Maksimal</span><input type="number" min="1" max="10" className={cx(INPUT, 'mt-1 w-20')} value={b.maksAnggota ?? ''} disabled={dikunci} onChange={(e) => ubahBidang(i, (x) => (x.maksAnggota = e.target.value))} /></label>
                        <span className="pb-3 text-muted">orang (termasuk ketua)</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-bold tracking-wide text-subtle uppercase">Bentuk karya</span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {Object.entries(LABEL_JENIS_KARYA).map(([k, label]) => (
                        <Chip key={k} on={b.jenisKarya.includes(k)} disabled={dikunci} onClick={() => ubahBidang(i, (x) => (x.jenisKarya = toggle(x.jenisKarya, k)))}>{label}</Chip>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Kriteria */}
                <div className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-line-soft">
                  <div className="flex items-center justify-between">
                    <b className="text-sm font-bold text-ink">Kriteria penilaian</b>
                    {b.kriteria.length > 0 && <Pill tone={total === 100 ? 'green' : 'amber'}>Total {total}%</Pill>}
                  </div>
                  {b.kriteria.map((k, ki) => (
                    <div key={ki} className="flex items-center gap-2">
                      <span className="w-5 text-center text-xs font-bold text-subtle">{ki + 1}</span>
                      <input className={INPUT} value={k.judul} maxLength={150} placeholder="Nama kriteria, mis. Orisinalitas" disabled={kunciSelesai} onChange={(e) => ubahBidang(i, (x) => (x.kriteria[ki].judul = e.target.value))} />
                      <span className="flex items-center gap-1">
                        <input type="number" min="1" max="100" className={cx(INPUT, 'w-20 text-center')} value={k.bobot} placeholder="0" disabled={kunciSelesai} onChange={(e) => ubahBidang(i, (x) => (x.kriteria[ki].bobot = e.target.value === '' ? '' : Number(e.target.value)))} />
                        <i className="text-sm text-muted not-italic">%</i>
                      </span>
                      <button type="button" aria-label={`Hapus kriteria ${ki + 1}`} disabled={kunciSelesai} onClick={() => ubahBidang(i, (x) => x.kriteria.splice(ki, 1))} className="ui-press grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600">
                        <IoCloseOutline className="size-5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex flex-wrap gap-2">
                    <Button variant="ghost" size="sm" icon={IoAddOutline} disabled={kunciSelesai || b.kriteria.length >= 20} onClick={() => ubahBidang(i, (x) => x.kriteria.push({ id: null, judul: '', bobot: Math.max(0, 100 - totalBobot(x)) || '', min: 0, singkat: '', indikator: '' }))}>
                      Tambah kriteria
                    </Button>
                    {b.kriteria.length > 1 && total !== 100 && (
                      <Button variant="ghost" size="sm" disabled={kunciSelesai} onClick={() => ubahBidang(i, (x) => {
                        const n = x.kriteria.length;
                        const dasar = Math.floor(100 / n);
                        x.kriteria.forEach((k, j) => (k.bobot = dasar + (j === 0 ? 100 - dasar * n : 0)));
                      })}>Bagi bobot rata</Button>
                    )}
                  </div>
                  <small className="block text-xs text-subtle">
                    {b.kriteria.length ? (total === 100 ? 'Bobot sudah 100%.' : `Total bobot harus tepat 100% (kurang ${100 - total}%).`) : 'Boleh dikosongkan dulu dan diatur nanti di menu Kriteria.'} Passing grade & indikator diatur di menu Kriteria.
                  </small>
                </div>

                {/* Juri */}
                <div className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-line-soft">
                  <b className="text-sm font-bold text-ink">Dewan juri bidang ini</b>
                  {!juriAktif.length ? (
                    <p className="text-sm text-muted">
                      Belum ada akun juri aktif. <button type="button" className="font-bold text-navy hover:underline" onClick={() => navigate(RUTE.admin.juriBaru)}>Tambah juri baru</button>
                    </p>
                  ) : (
                    <>
                      {b.juri.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {b.juri.map((id) => juriAktif.find((j) => j.id === id)).filter(Boolean).map((j) => (
                            <span key={j.id} className="inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-xs font-semibold text-navy">
                              {j.nama}
                              {statusJuri(b, j.id) && <i className="text-[10px] font-medium text-muted not-italic">• {LABEL_PENUGASAN[statusJuri(b, j.id)]}</i>}
                              <button type="button" aria-label={`Hapus juri ${j.nama}`} disabled={kunciSelesai} onClick={() => ubahBidang(i, (x) => (x.juri = toggle(x.juri, j.id)))} className="hover:text-red-600"><IoCloseOutline className="size-4" /></button>
                            </span>
                          ))}
                        </div>
                      )}
                      <Button variant="outline" size="sm" disabled={kunciSelesai} onClick={() => { setBukaJuri(bukaJuri === b.kunci ? null : b.kunci); setCariJuri(''); }}>
                        {b.juri.length ? `${b.juri.length} juri dipilih — ubah pilihan` : 'Pilih juri'}
                      </Button>
                      {bukaJuri === b.kunci && (
                        <div className="ui-drop space-y-2 rounded-xl border border-line-soft p-2">
                          <KotakCari value={cariJuri} onChange={setCariJuri} placeholder="Cari nama / keahlian juri" />
                          <div className="max-h-64 space-y-1 overflow-y-auto">
                            {daftarJuri().map((j) => {
                              const on = b.juri.includes(j.id);
                              return (
                                <button key={j.id} type="button" onClick={() => ubahBidang(i, (x) => (x.juri = toggle(x.juri, j.id)))} className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left', on ? 'bg-soft/60' : 'hover:bg-surface')}>
                                  <span className={cx('grid size-5 shrink-0 place-items-center rounded-md border-2', on ? 'border-navy bg-navy text-white' : 'border-line')}>{on && <IoCheckmarkCircle className="size-4" />}</span>
                                  <span className="min-w-0">
                                    <b className="block text-sm font-semibold text-ink">{j.nama}</b>
                                    <small className="text-xs text-muted">{j.bidangKeahlian || j.instansi || 'Dewan juri'}</small>
                                  </span>
                                </button>
                              );
                            })}
                            {!daftarJuri().length && <p className="p-3 text-sm text-muted">Tidak ada juri yang cocok.</p>}
                          </div>
                          <Button size="sm" className="w-full" onClick={() => setBukaJuri(null)}>Selesai</Button>
                        </div>
                      )}
                      <small className="block text-xs text-subtle">Permintaan menilai dikirim ke juri saat lomba disimpan.</small>
                    </>
                  )}
                </div>
              </article>
            );
          })}
          <Button variant="outline" icon={IoAddOutline} disabled={kunciBidang} onClick={() => ubah((n) => n.bidang.push(bidangBaru()))}>Tambah bidang</Button>
          {kunciBidang && <small className="block text-xs text-subtle">Lomba sudah masuk tahap penjurian/selesai: bidang tidak bisa ditambah atau dihapus.</small>}
        </Bagian>

        {/* 5. Juknis */}
        <Bagian id="juknis" no={5} judul="Persyaratan & Juknis">
          <label className="block">
            <span className="text-sm font-semibold text-ink">Persyaratan peserta (satu baris satu syarat)</span>
            <textarea rows={5} className={cx(AREA, 'mt-1.5')} value={f.syarat} disabled={kunciSelesai} placeholder={'Siswa aktif kelas X–XII\nDidampingi guru pembimbing\nKarya orisinal, belum pernah dilombakan'} onChange={(e) => ubah((n) => (n.syarat = e.target.value))} />
          </label>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-line p-4">
            <IoDocumentTextOutline className="size-8 shrink-0 text-navy" />
            <div className="min-w-0 flex-1">
              <b className="block truncate text-sm font-semibold text-ink">{juknisFile?.name || (lama?.juknis ? namaBerkas(lama.juknis) : 'Petunjuk teknis (juknis) belum dipilih')}</b>
              <small className="text-xs text-muted">{juknisFile ? 'Akan diunggah saat disimpan' : lama?.juknis ? 'Klik Ganti untuk mengganti' : 'PDF, maks. 10 MB • wajib sebelum publikasi'}</small>
            </div>
            {lama?.juknis && !juknisFile && <a href={urlDokumenLomba(lama.juknis)} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-navy hover:underline">Lihat</a>}
            <Button variant="outline" size="sm" icon={IoCloudUploadOutline} disabled={kunciSelesai} onClick={pilihJuknis}>{lama?.juknis || juknisFile ? 'Ganti' : 'Pilih PDF'}</Button>
          </div>
        </Bagian>

        {/* 6. Sertifikat */}
        <Card className="flex flex-wrap items-center gap-4">
          <IoMedalOutline className="size-8 text-amber-600" />
          <div className="min-w-0 flex-1">
            <b className="block font-bold text-ink">Sertifikat <small className="text-xs font-medium text-subtle">opsional</small></b>
            <small className="text-sm text-muted">Unggah desain sertifikat juara & partisipasi buatan dinas. Nama siswa ditempel otomatis saat diunduh.</small>
          </div>
          <Button variant="soft" disabled={!idLomba} onClick={() => navigate(`${RUTE.admin.sertifikat}?lomba=${idLomba}`)}>{idLomba ? 'Atur sertifikat' : 'Simpan lomba dulu'}</Button>
        </Card>
      </div>

      {/* ---------- Panel samping: kelengkapan & aksi ---------- */}
      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        <Card className="space-y-3">
          <b className="block text-sm font-bold text-ink">Kelengkapan data</b>
          <small className="block text-xs text-muted">{jumlahLengkap === 4 ? 'Siap dipublikasikan' : `${jumlahLengkap} dari 4 bagian wajib`}</small>
          <i className="block h-2 overflow-hidden rounded-full bg-surface"><i className="block h-full rounded-full bg-emerald-500 transition-[width]" style={{ width: `${(jumlahLengkap / 4) * 100}%` }} /></i>
          <div className="space-y-1">
            {BAGIAN.map((b) => {
              const ok = lengkap[b.id];
              return (
                <button key={b.id} type="button" onClick={() => document.getElementById(`bagian-${b.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface">
                  {ok && b.wajib ? <IoCheckmarkCircle className="size-5 text-emerald-600" /> : b.wajib ? <IoWarningOutline className="size-5 text-amber-600" /> : <IoInformationCircleOutline className="size-5 text-subtle" />}
                  <span className={ok && b.wajib ? 'text-ink' : 'text-muted'}>{b.no}. {b.label}</span>
                </button>
              );
            })}
          </div>
        </Card>
        {galat && <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">{galat}</p>}
        {!lama || lama.status === 'draf' ? (
          <>
            <Button size="lg" className="w-full" icon={IoSendOutline} onClick={() => simpan(true)}>Publikasikan</Button>
            <Button variant="soft" className="w-full" icon={IoSaveOutline} onClick={() => simpan(false)}>Simpan Draf</Button>
            <small className="block text-xs text-subtle">Draf belum terlihat oleh sekolah dan siswa. Setelah dipublikasikan, siswa & guru menerima notifikasi lomba baru.</small>
          </>
        ) : (
          <Button size="lg" className="w-full" icon={IoSaveOutline} onClick={() => simpan(false)}>Simpan Perubahan</Button>
        )}
        <Button variant="ghost" className="w-full" onClick={() => navigate(RUTE.admin.beranda)}>Batal</Button>
      </aside>
    </form>
  );
}

function Tanggal({ label, value, min, disabled, onChange }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-muted">{label}</span>
      <input type="date" className={cx(INPUT, 'mt-1')} value={value || ''} min={min} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
