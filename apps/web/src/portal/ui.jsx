/*
  Komponen & hook kecil yang dipakai bersama oleh halaman portal.
*/
import { useCallback, useEffect, useRef, useState } from 'react';
import { IoAlertCircleOutline, IoRefreshOutline, IoSearchOutline } from 'react-icons/io5';
import { Modal } from '../components/feedback/index.js';
import { Button } from '../components/ui/index.js';
import { cx } from '../lib/cx.js';
import { PesanError } from '@sikarya/lib/supabase';

/**
 * Muat data dari service. const { data, memuat, galat, muatUlang, setData } = useData(() => ambilX(), [dep])
 * Data lama tetap tampil saat memuat ulang (tidak berkedip).
 */
export function useData(fn, deps = [], awal = null) {
  const [data, setData] = useState(awal);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const urutan = useRef(0);
  const muatUlang = useCallback(async () => {
    const ke = ++urutan.current;
    setMemuat(true);
    try {
      const d = await fn();
      if (ke === urutan.current) {
        setData(d);
        setGalat('');
      }
      return d;
    } catch (e) {
      console.error(e);
      if (ke === urutan.current) setGalat(e instanceof PesanError ? e.message : 'Gagal memuat data. Periksa koneksi lalu coba lagi.');
      return null;
    } finally {
      if (ke === urutan.current) setMemuat(false);
    }
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muatUlang();
  }, [muatUlang]);
  return { data, setData, memuat, galat, muatUlang };
}

/** Status muat / galat / kosong. Tampilkan children jika data siap. */
export function Status({ memuat, galat, kosong, pesanKosong = 'Belum ada data.', ulang, children, ikon: Ikon = IoSearchOutline }) {
  if (galat)
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50/50 px-6 py-10 text-center">
        <IoAlertCircleOutline className="size-10 text-red-500" />
        <p className="max-w-md text-sm text-red-800">{galat}</p>
        {ulang && <Button variant="outline" size="sm" icon={IoRefreshOutline} onClick={ulang}>Coba lagi</Button>}
      </div>
    );
  if (memuat && kosong) return <Kerangka />;
  if (kosong)
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line bg-white px-6 py-12 text-center">
        <Ikon className="size-10 text-subtle" />
        <p className="max-w-md text-sm text-muted">{pesanKosong}</p>
      </div>
    );
  return children;
}

/** Kartu abu-abu berkedip saat memuat */
export function Kerangka({ baris = 3 }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat">
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-line-soft" />
      ))}
    </div>
  );
}

/** Tab / pilihan bersegmen: items [{ id, label, jumlah }] */
export function Segmen({ items, aktif, onChange, className }) {
  return (
    <div className={cx('flex flex-wrap gap-2', className)} role="tablist">
      {items.map((t) => {
        const on = t.id === aktif;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={cx(
              'ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold',
              on ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted hover:text-ink'
            )}
          >
            {t.label}
            {t.jumlah != null && <span className={cx('rounded-full px-1.5 text-xs', on ? 'bg-white/20' : 'bg-soft text-navy')}>{t.jumlah}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Kotak cari sederhana */
export function KotakCari({ value, onChange, placeholder = 'Cari...', className }) {
  return (
    <label className={cx('flex h-11 items-center gap-2 rounded-xl border border-line-soft bg-white px-3 focus-within:border-navy focus-within:ring-4 focus-within:ring-soft', className)}>
      <IoSearchOutline className="size-5 shrink-0 text-subtle" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none" />
    </label>
  );
}

/** Lihat gambar layar penuh (versi web LihatGambar.vue) */
export function LihatGambar({ src, judul, onClose }) {
  return (
    <Modal open={!!src} onClose={onClose} title={judul} size="xl">
      {src && <img src={src} alt={judul ?? ''} className="mx-auto max-h-[70vh] rounded-xl object-contain" />}
    </Modal>
  );
}

/** Warna pill berdasarkan nada mobile (tone-green, tone-amber, ...) */
export const NADA = {
  'tone-green': 'green',
  'tone-amber': 'amber',
  'tone-blue': 'blue',
  'tone-sky': 'sky',
  'tone-gray': 'gray',
  'tone-dim': 'gray',
  'tone-red': 'red',
  'tone-purple': 'purple',
  'tone-orange': 'orange',
};

export const fmtTgl = (iso, opsi = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { ...opsi, timeZone: 'Asia/Makassar' }) : '—';
export const fmtWaktu = (iso) =>
  iso ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA' : '—';

/** Baris judul bagian dengan aksi di kanan */
export function Judul({ judul, sub, aksi, className }) {
  return (
    <div className={cx('flex flex-wrap items-end justify-between gap-3', className)}>
      <div>
        <h2 className="text-lg font-bold text-ink">{judul}</h2>
        {sub && <p className="text-sm text-muted">{sub}</p>}
      </div>
      {aksi}
    </div>
  );
}

/* ---------- Isian formulir ---------- */
export const INPUT =
  'h-11 w-full rounded-xl border border-line bg-white px-3 text-sm outline-none focus:border-navy focus:ring-4 focus:ring-soft disabled:bg-surface disabled:text-subtle';
export const AREA =
  'w-full resize-none rounded-xl border border-line bg-white px-3 py-2.5 text-sm outline-none focus:border-navy focus:ring-4 focus:ring-soft disabled:bg-surface';

/** Label + kontrol + pesan galat/bantuan. */
export function Isian({ label, wajib, galat, bantuan, className, children }) {
  return (
    <label className={cx('block', className)}>
      <span className="text-sm font-semibold text-ink">
        {label}
        {wajib && <i className="text-red-600 not-italic"> *</i>}
      </span>
      <div className={cx('mt-1.5', galat && '[&_input]:border-red-400 [&_textarea]:border-red-400 [&_select]:border-red-400')}>{children}</div>
      {galat ? <small className="mt-1 block text-xs font-medium text-red-600">{galat}</small> : bantuan && <small className="mt-1 block text-xs text-subtle">{bantuan}</small>}
    </label>
  );
}

/** Kartu bernomor untuk formulir bertahap. */
export function BagianForm({ id, no, judul, sub, opsional, children, className }) {
  return (
    <section id={id} className={cx('min-w-0 scroll-mt-24 space-y-4 rounded-2xl border border-line-soft bg-white p-5 shadow-sm', className)}>
      <div>
        <h2 className="flex items-center gap-3 text-lg font-bold text-ink">
          {no && <span className="grid size-8 place-items-center rounded-full bg-navy text-sm text-white">{no}</span>}
          {judul}
          {opsional && <small className="text-xs font-medium text-subtle">opsional</small>}
        </h2>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {children}
    </section>
  );
}

export async function salinTeks(teks, toast, pesan = 'Disalin.') {
  try {
    await navigator.clipboard.writeText(teks);
    toast(pesan, 'success');
  } catch {
    toast(teks, 'primary');
  }
}
