/* Potongan tampilan halaman profil, dipakai semua peran. */
import { IoChevronForwardOutline, IoLogOutOutline } from 'react-icons/io5';
import { Card } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';

/** Kartu identitas: inisial/foto, nama, label peran, daftar data. */
export function KartuProfil({ inisial, foto, nama, label, ikonLabel: Ikon, data = [], aksi, children }) {
  return (
    <Card className="overflow-hidden p-0">
      <div className="relative h-24 bg-navy">
        <i className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.18),transparent_55%)]" />
      </div>
      <div className="-mt-12 space-y-4 px-6 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {foto ? (
            <img src={foto} alt={`Foto ${nama}`} className="size-24 rounded-2xl object-cover ring-4 ring-white" />
          ) : (
            <div className="grid size-24 place-items-center rounded-2xl bg-soft text-3xl font-bold text-navy ring-4 ring-white">{inisial}</div>
          )}
          {aksi}
        </div>
        <div>
          <h2 className="text-2xl font-bold text-ink">{nama}</h2>
          {label && (
            <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-soft px-3 py-1 text-xs font-semibold text-navy">
              {Ikon && <Ikon className="size-4" />} {label}
            </span>
          )}
        </div>
        {data.length > 0 && (
          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.filter(Boolean).map(([k, v]) => (
              <div key={k} className="min-w-0 rounded-xl bg-surface px-4 py-3">
                <dt className="text-xs text-subtle">{k}</dt>
                <dd className="truncate font-semibold text-ink" title={typeof v === 'string' ? v : undefined}>{v || '-'}</dd>
              </div>
            ))}
          </dl>
        )}
        {children}
      </div>
    </Card>
  );
}

/** Kelompok tombol baris (Keamanan, Pengaturan, Dokumen, ...). */
export function GrupAksi({ judul, sub, items, className }) {
  return (
    <section className={cx('space-y-2', className)}>
      {judul && <h3 className="text-sm font-bold tracking-wide text-subtle uppercase">{judul}</h3>}
      {sub && <p className="text-sm text-muted">{sub}</p>}
      <Card className="divide-y divide-line-soft p-0">
        {items.filter(Boolean).map((it) => (
          <button key={it.label} type="button" onClick={it.onClick} disabled={it.disabled}
            className="flex w-full items-center gap-4 px-5 py-4 text-left first:rounded-t-2xl last:rounded-b-2xl hover:bg-surface/60 disabled:opacity-50">
            <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', it.tone === 'danger' ? 'bg-red-50 text-red-600' : it.tone === 'green' ? 'bg-emerald-50 text-emerald-700' : 'bg-soft text-navy')}>
              {it.icon && <it.icon className="size-5" />}
            </span>
            <span className="min-w-0 flex-1">
              <b className={cx('block text-sm font-semibold', it.tone === 'danger' ? 'text-red-700' : 'text-ink')}>{it.label}</b>
              {it.ket && <small className="block text-xs text-muted">{it.ket}</small>}
            </span>
            {it.akhir ?? <IoChevronForwardOutline className="size-4 shrink-0 text-subtle" />}
          </button>
        ))}
      </Card>
    </section>
  );
}

export function TombolKeluar({ onClick, label = 'Keluar dari Portal' }) {
  return (
    <button type="button" onClick={onClick}
      className="ui-press flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-5 py-3.5 text-sm font-bold text-red-700 hover:bg-red-50">
      <IoLogOutOutline className="size-5" /> {label}
    </button>
  );
}
