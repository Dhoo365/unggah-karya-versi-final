/*
  Admin › Tambah Juri Baru (versi mobile: AdminJuriBaru.vue)  —  /admin/juri/baru
*/
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoBodyOutline,
  IoCheckmarkCircle,
  IoColorPaletteOutline,
  IoCopyOutline,
  IoEllipsisHorizontalCircleOutline,
  IoFlaskOutline,
  IoMailOutline,
  IoMusicalNotesOutline,
  IoPersonAddOutline,
  IoPeopleOutline,
} from 'react-icons/io5';
import { Button, Card } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { BagianForm, INPUT, Isian, salinTeks } from '../ui.jsx';
import { tambahJuri } from '@sikarya/services/adminService';

const KATEGORI = [
  { key: 'tari', label: 'Seni Tari', ket: 'Tari tradisional & kreasi', icon: IoBodyOutline },
  { key: 'musik', label: 'Musik & Vokal', ket: 'Solo, paduan suara, instrumen', icon: IoMusicalNotesOutline },
  { key: 'kriya', label: 'Kriya & Vokasi', ket: 'Kerajinan, desain, vokasi', icon: IoColorPaletteOutline },
  { key: 'kir', label: 'KIR', ket: 'Karya ilmiah remaja', icon: IoFlaskOutline },
  { key: 'lainnya', label: 'Lainnya', ket: 'Bidang di luar daftar', icon: IoEllipsisHorizontalCircleOutline },
];
const labelKategori = (k) => KATEGORI.find((x) => x.key === k)?.label ?? 'Lainnya';
const PERAN = ['Ketua Dewan Juri', 'Anggota Dewan Juri', 'Juri Tamu'];
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const kosong = () => ({ kategori: '', nama: '', email: '', nip: '', instansi: '', bidang: '', peran: '' });

export default function JuriBaruPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const [f, setF] = useState(kosong);
  const [galat, setGalat] = useState({});
  const [menyimpan, setMenyimpan] = useState(false);
  const [hasil, setHasil] = useState(null);

  const set = (k) => (e) => {
    const v = typeof e === 'string' ? e : e.target.value;
    setF((p) => ({ ...p, [k]: v }));
    setGalat((g) => ({ ...g, [k]: '' }));
  };
  const nip = f.nip.replace(/\s/g, '');
  const bantuNip = !nip
    ? 'Jika dikosongkan, ID login dibuat otomatis (mis. JUR-MDO-07).'
    : /^\d{18}$/.test(nip)
      ? 'NIP 18 digit — dipakai sebagai ID login juri.'
      : /^\d{10}$/.test(nip)
        ? 'NIDN 10 digit — dipakai sebagai ID login juri.'
        : `${nip.length} digit`;
  const adaIsian = Object.values(f).some(Boolean);

  const periksa = () => {
    const g = {
      kategori: f.kategori ? '' : 'Pilih bidang penilaian juri.',
      nama: f.nama.trim().length >= 3 ? '' : 'Nama juri wajib diisi (min. 3 huruf).',
      email: POLA_EMAIL.test(f.email.trim()) ? '' : 'Email juri tidak valid.',
      nip: !nip || /^\d{10}$|^\d{18}$/.test(nip) ? '' : 'NIP 18 digit atau NIDN 10 digit.',
      instansi: f.instansi.trim() ? '' : 'Instansi wajib diisi.',
      bidang: f.bidang.trim() ? '' : 'Bidang keahlian wajib diisi.',
    };
    setGalat(g);
    return !Object.values(g).some(Boolean);
  };

  const simpan = async (e) => {
    e?.preventDefault();
    if (menyimpan) return;
    if (!periksa()) return a.toast('Periksa kembali isian yang ditandai merah.', 'warning');
    const data = { nama: f.nama.trim(), email: f.email.trim(), nip, instansi: f.instansi.trim(), bidang: f.bidang.trim(), peran: f.peran.trim(), kategori: f.kategori };
    setMenyimpan(true);
    try {
      const r = await a.jalankan('Membuat akun juri...', () => tambahJuri(data));
      if (r) setHasil({ nomor: r.nomor, ...data });
    } finally {
      setMenyimpan(false);
    }
  };

  const ulang = () => {
    setF(kosong());
    setGalat({});
    setHasil(null);
  };
  const tutup = async () => {
    if (!hasil && adaIsian && !(await a.konfirmasi('Batalkan penambahan juri?', 'Isian yang sudah diketik tidak disimpan.', 'Batalkan', true))) return;
    navigate(RUTE.admin.juri);
  };

  if (hasil)
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Card className="ui-enter space-y-5 p-8 text-center">
          <IoCheckmarkCircle className="ui-check mx-auto size-16 text-emerald-500" />
          <div>
            <h2 className="text-2xl font-bold text-ink">Juri berhasil ditambahkan</h2>
            <p className="mt-2 text-sm text-muted">
              Undangan akun dikirim ke <b className="text-ink">{hasil.email}</b>. Juri mengatur kata sandi dari email tersebut, lalu masuk dengan ID di bawah ini.
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-soft/60 px-5 py-4 text-left">
            <div>
              <span className="text-xs font-bold tracking-wide text-subtle uppercase">ID login juri</span>
              <b className="block font-mono text-xl text-navy">{hasil.nomor}</b>
            </div>
            <Button variant="white" icon={IoCopyOutline} onClick={() => salinTeks(hasil.nomor, a.toast, 'ID login disalin.')}>Salin</Button>
          </div>
          <dl className="grid gap-3 text-left text-sm sm:grid-cols-2">
            {[
              ['Nama', hasil.nama],
              ['Bidang penilaian', labelKategori(hasil.kategori)],
              ['Keahlian', hasil.bidang],
              ['Instansi', hasil.instansi],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-line-soft p-3">
                <dt className="text-xs text-subtle">{k}</dt>
                <dd className="font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <div className="flex flex-wrap justify-center gap-3">
          <Button variant="outline" icon={IoPersonAddOutline} onClick={ulang}>Tambah juri lain</Button>
          <Button icon={IoPeopleOutline} onClick={() => navigate(RUTE.admin.juri)}>Ke daftar juri</Button>
        </div>
      </div>
    );

  return (
    <form noValidate onSubmit={simpan} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-6">
        <p className="flex gap-3 rounded-2xl border border-navy/15 bg-soft/40 p-4 text-sm text-muted">
          <IoMailOutline className="size-5 shrink-0 text-navy" />
          <span>Akun juri dibuat oleh admin. Juri akan menerima <b className="text-ink">email undangan</b> untuk mengatur kata sandi, lalu bisa langsung menilai karya pada bidang yang ditugaskan.</span>
        </p>

        <BagianForm no={1} judul="Bidang Penilaian" sub="Menentukan karya lomba mana yang bisa ditugaskan kepada juri ini.">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {KATEGORI.map((k) => {
              const on = f.kategori === k.key;
              return (
                <button key={k.key} type="button" onClick={() => set('kategori')(k.key)} aria-pressed={on}
                  className={cx('ui-press flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-center', on ? 'border-navy bg-soft/60' : 'border-line-soft hover:border-line')}>
                  <span className={cx('grid size-11 place-items-center rounded-xl', on ? 'bg-navy text-white' : 'bg-surface text-navy')}><k.icon className="size-6" /></span>
                  <b className="text-sm font-bold text-ink">{k.label}</b>
                  <small className="text-xs text-muted">{k.ket}</small>
                </button>
              );
            })}
          </div>
          {galat.kategori && <p className="text-xs font-medium text-red-600">{galat.kategori}</p>}
        </BagianForm>

        <BagianForm no={2} judul="Data Diri & Akun">
          <Isian label="Nama lengkap & gelar" wajib galat={galat.nama}>
            <input className={INPUT} value={f.nama} maxLength={120} placeholder="Mis. Dr. Maria Lumenta, M.Sn." onChange={set('nama')} />
          </Isian>
          <div className="grid gap-4 sm:grid-cols-2">
            <Isian label="Email" wajib galat={galat.email} bantuan="Undangan dan tautan atur kata sandi dikirim ke email ini.">
              <input type="email" className={INPUT} value={f.email} placeholder="nama@contoh.com" onChange={set('email')} />
            </Isian>
            <Isian label="NIP / NIDN" galat={galat.nip} bantuan={bantuNip}>
              <input inputMode="numeric" className={INPUT} value={f.nip} maxLength={22} placeholder="Kosongkan jika tidak ada" onChange={set('nip')} />
            </Isian>
          </div>
        </BagianForm>

        <BagianForm no={3} judul="Keahlian & Instansi">
          <div className="grid gap-4 sm:grid-cols-2">
            <Isian label="Instansi / asal" wajib galat={galat.instansi}>
              <input className={INPUT} value={f.instansi} maxLength={150} placeholder="Mis. Universitas Negeri Manado" onChange={set('instansi')} />
            </Isian>
            <Isian label="Bidang keahlian" wajib galat={galat.bidang}>
              <input className={INPUT} value={f.bidang} maxLength={150} placeholder="Mis. Tari Kreasi Minahasa" onChange={set('bidang')} />
            </Isian>
          </div>
          <Isian label="Peran dalam dewan juri">
            <input className={INPUT} value={f.peran} maxLength={80} list="daftar-peran" placeholder="Opsional, mis. Ketua Dewan Juri" onChange={set('peran')} />
            <datalist id="daftar-peran">{PERAN.map((p) => <option key={p} value={p} />)}</datalist>
          </Isian>
        </BagianForm>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        <Card className="space-y-3">
          <h3 className="font-bold text-ink">Setelah disimpan</h3>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
            <li>Juri menerima email undangan dan mengatur kata sandi.</li>
            <li>Juri masuk lewat portal <b className="text-ink">Dewan Juri</b> dengan ID login.</li>
            <li>Tugaskan juri ke bidang lomba dari halaman <b className="text-ink">Kelola Dewan Juri</b>.</li>
          </ol>
        </Card>
        <Button type="submit" size="lg" className="w-full" icon={IoPersonAddOutline} loading={menyimpan}>{menyimpan ? 'Menyimpan...' : 'Tambah & Kirim Undangan'}</Button>
        <Button variant="ghost" className="w-full" onClick={tutup}>Batal</Button>
      </aside>
    </form>
  );
}
