/*
  /masuk  : pilih peran untuk masuk (versi mobile: PilihLoginPage)
  /daftar : pilih jenis akun yang akan didaftarkan (versi mobile: PilihAkunPage)
*/
import { Link } from 'react-router-dom';
import {
  IoArrowBackOutline,
  IoArrowForwardOutline,
  IoBarChartOutline,
  IoHammerOutline,
  IoRibbonOutline,
  IoShieldCheckmarkOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { RUTE } from '../rute.js';

const MASUK = [
  { to: RUTE.siswa.login, icon: IoTrophyOutline, judul: 'Siswa', isi: 'Daftar lomba, kirim karya, pantau hasil & sertifikat.', warna: 'from-sky-500 to-primary' },
  { to: RUTE.guru.login, icon: IoRibbonOutline, judul: 'Guru Pembimbing', isi: 'Kelola siswa binaan dan unggah karya atas nama siswa.', warna: 'from-emerald-500 to-teal-600' },
  { to: RUTE.juri.login, icon: IoHammerOutline, judul: 'Dewan Juri', isi: 'Nilai karya peserta sesuai rubrik dan kunci nilai.', warna: 'from-amber-500 to-orange-600' },
  { to: RUTE.admin.login, icon: IoShieldCheckmarkOutline, judul: 'Admin Dinas', isi: 'Kelola lomba, juri, verifikasi data & pengumuman.', warna: 'from-navy to-navy-dark' },
  { to: RUTE.pimpinan.login, icon: IoBarChartOutline, judul: 'Pimpinan', isi: 'Pantau lomba, juri, dan prestasi sekolah.', warna: 'from-violet-500 to-purple-700' },
];
const DAFTAR = [
  { to: RUTE.siswa.daftar, icon: IoTrophyOutline, judul: 'Daftar sebagai Siswa', isi: 'Siswa SMA/SMK/SLB dengan NISN aktif. Akun diverifikasi guru pembimbing.', warna: 'from-sky-500 to-primary' },
  { to: RUTE.guru.daftar, icon: IoRibbonOutline, judul: 'Daftar sebagai Guru', isi: 'Guru pembimbing dengan NUPTK & SK penugasan. Akun diverifikasi Admin Dinas.', warna: 'from-emerald-500 to-teal-600' },
];

export default function PilihPeranPage({ mode = 'masuk' }) {
  const daftar = mode === 'daftar';
  const opsi = daftar ? DAFTAR : MASUK;
  return (
    <div className="min-h-dvh bg-surface">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/assets/Logo.png" alt="" className="size-10 rounded-xl bg-white object-contain p-1 shadow-sm" />
          <b className="text-lg font-extrabold tracking-wide text-navy">SIKARYA</b>
        </Link>
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-navy">
          <IoArrowBackOutline className="size-4" /> Beranda
        </Link>
      </header>
      <main className="mx-auto max-w-6xl px-5 pt-6 pb-16 sm:px-8">
        <span className="text-xs font-bold tracking-widest text-secondary">PORTAL RESMI SIKARYA</span>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{daftar ? 'Buat Akun Baru' : 'Masuk ke Portal'}</h1>
        <p className="mt-2 max-w-xl text-muted">
          {daftar ? 'Pilih jenis akun yang ingin Anda daftarkan.' : 'Pilih peran Anda untuk masuk ke SIKARYA Dikda Sulut.'}
        </p>
        <div className={`mt-8 grid gap-5 ${daftar ? 'md:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
          {opsi.map((o, i) => (
            <Link
              key={o.to}
              to={o.to}
              className="ui-enter group flex flex-col gap-4 rounded-3xl border border-line-soft bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-navy/30 hover:shadow-lg"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <span className={`grid size-14 place-items-center rounded-2xl bg-gradient-to-br text-white ${o.warna}`}><o.icon className="size-7" /></span>
              <div>
                <b className="block text-lg font-bold text-ink">{o.judul}</b>
                <p className="mt-1 text-sm text-muted">{o.isi}</p>
              </div>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-navy">
                {daftar ? 'Daftar' : 'Masuk'} <IoArrowForwardOutline className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-muted">
          {daftar ? (
            <>Sudah punya akun? <Link to={RUTE.masuk} className="font-bold text-navy hover:underline">Masuk di sini</Link></>
          ) : (
            <>Belum punya akun? <Link to={RUTE.daftar} className="font-bold text-navy hover:underline">Daftar sekarang</Link></>
          )}
        </p>
      </main>
    </div>
  );
}
