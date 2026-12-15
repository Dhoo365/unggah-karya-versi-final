/* Kerangka halaman di luar portal: pendaftaran & status akun (siswa / guru). */
import { Link } from 'react-router-dom';
import { IoArrowBackOutline, IoHelpCircleOutline } from 'react-icons/io5';
import { cx } from '../../lib/cx.js';

export default function HalamanAkun({ kembali, labelKembali = 'Kembali', judul, sub, label, ikonLabel: Ikon, nada = 'navy', status, onBantuan, lebar = 'max-w-3xl', children }) {
  return (
    <div className="min-h-dvh bg-surface">
      <header className="sticky top-0 z-30 border-b border-line-soft bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-3">
            {kembali && (
              <Link to={kembali} className="grid size-10 place-items-center rounded-xl text-muted hover:bg-surface hover:text-navy" aria-label={labelKembali}>
                <IoArrowBackOutline className="size-5" />
              </Link>
            )}
            <Link to="/" className="flex items-center gap-2.5">
              <img src="/assets/Logo.png" alt="" className="size-9 rounded-lg object-contain" />
              <span className="leading-tight">
                <b className="block text-sm font-extrabold tracking-wide text-navy">SIKARYA Dikda Sulut</b>
                <small className="block text-[11px] font-semibold tracking-wider text-subtle uppercase">Kota Manado</small>
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            {status}
            {onBantuan && (
              <button type="button" onClick={onBantuan} className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted hover:bg-surface hover:text-navy">
                <IoHelpCircleOutline className="size-5" /> <span className="hidden sm:inline">Bantuan</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className={cx('mx-auto space-y-6 px-5 py-10', lebar)}>
        {(judul || label) && (
          <section className="text-center">
            {label && (
              <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide uppercase', { navy: 'bg-soft text-navy', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', green: 'bg-emerald-100 text-emerald-800' }[nada])}>
                {Ikon && <Ikon className="size-4" />} {label}
              </span>
            )}
            {judul && <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{judul}</h1>}
            {sub && <p className="mx-auto mt-2 max-w-2xl text-muted">{sub}</p>}
          </section>
        )}
        {children}
        <footer className="pt-4 text-center text-xs text-subtle">© {new Date().getFullYear()} Dinas Pendidikan Daerah Provinsi Sulawesi Utara • Sistem Informasi Karya & Talenta Siswa (SIKARYA)</footer>
      </main>
    </div>
  );
}

/** Kolom sandi dengan tombol tampil/sembunyi + meter kekuatan (opsional). */
export function kekuatanSandi(p) {
  if (!p) return { level: 0, label: '' };
  let skor = 0;
  if (p.length >= 8) skor++;
  if (/[a-zA-Z]/.test(p) && /\d/.test(p)) skor++;
  if (p.length >= 12 || /[^a-zA-Z0-9]/.test(p)) skor++;
  const level = Math.max(1, skor);
  return { level, label: ['', 'Lemah', 'Sedang', 'Kuat'][level] };
}
