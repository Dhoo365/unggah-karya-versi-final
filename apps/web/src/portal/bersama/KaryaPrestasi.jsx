/*
  Lampiran "karya yang dijuarai" pada sertifikat prestasi (opsional).
  - IsianKaryaPrestasi : bagian form siswa (berkas PDF/foto atau tautan + keterangan)
  - KartuKaryaPrestasi : ringkasan karya + tombol buka (dipakai siswa & admin)
  - useBukaKarya       : membuka karya — foto tampil di penampil gambar, PDF/tautan di tab baru
*/
import { useState } from 'react';
import {
  IoCloseOutline,
  IoCloudUploadOutline,
  IoDocumentTextOutline,
  IoImageOutline,
  IoLinkOutline,
  IoOpenOutline,
} from 'react-icons/io5';
import { Button } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { INPUT, LihatGambar } from '../ui.jsx';

export const MAKS_KARYA_MB = 20;
const FORMAT = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MB = 1024 * 1024;
const ukuran = (f) => (f.size / MB >= 1 ? (f.size / MB).toFixed(1) + ' MB' : Math.ceil(f.size / 1024) + ' KB');
const RE_TAUTAN = /^https?:\/\/\S+\.\S+/i;

export const karyaKosong = () => ({ aktif: false, jenis: 'berkas', berkas: null, tautan: '', keterangan: '' });

/** Pesan galat isian karya ('' = valid / tidak dilampirkan). */
export function galatKarya(k) {
  if (!k.aktif) return '';
  if (k.jenis === 'berkas') return k.berkas ? '' : 'Pilih berkas karya, atau matikan lampiran karya.';
  return RE_TAUTAN.test(k.tautan.trim()) ? '' : 'Tautan harus diawali http:// atau https://';
}

/** Nilai form → input service (null bila tidak dilampirkan). */
export const keInputKarya = (k) =>
  !k.aktif ? null : { jenis: k.jenis, berkas: k.jenis === 'berkas' ? k.berkas : null, tautan: k.jenis === 'tautan' ? k.tautan.trim() : '', keterangan: k.keterangan.trim() };

export function IsianKaryaPrestasi({ nilai, onChange, galat, opsional = true }) {
  const [pesan, setPesan] = useState('');
  const set = (p) => onChange({ ...nilai, ...p });

  const pilih = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = FORMAT.join(',');
    input.onchange = () => {
      const f = input.files?.[0];
      setPesan('');
      if (!f) return;
      if (!FORMAT.includes(f.type)) return setPesan('Format karya harus PDF, JPG, PNG, atau WEBP.');
      if (f.size > MAKS_KARYA_MB * MB) return setPesan(`Ukuran berkas karya maksimal ${MAKS_KARYA_MB} MB.`);
      set({ berkas: f });
    };
    input.click();
  };

  return (
    <div className={cx('rounded-2xl border p-4', nilai.aktif ? 'border-navy/25 bg-soft/25' : 'border-line-soft')}>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={nilai.aktif} onChange={(e) => set({ aktif: e.target.checked })} className="mt-0.5 size-4 shrink-0 accent-navy" />
        <span className="text-sm">
          <b className="text-ink">Lampirkan karya yang dijuarai</b> {opsional && <span className="text-subtle">(opsional)</span>}
          <small className="block text-xs text-muted">Foto, PDF, atau tautan (YouTube, Google Drive, dll.). Karya membantu admin saat kurasi talenta.</small>
        </span>
      </label>

      {nilai.aktif && (
        <div className="mt-4 space-y-3">
          <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-line-soft">
            {[
              ['berkas', 'Berkas (PDF / foto)', IoCloudUploadOutline],
              ['tautan', 'Tautan', IoLinkOutline],
            ].map(([k, l, I]) => (
              <button key={k} type="button" onClick={() => set({ jenis: k })} aria-pressed={nilai.jenis === k}
                className={cx('ui-press inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold', nilai.jenis === k ? 'bg-navy text-white' : 'text-muted hover:text-navy')}>
                <I className="size-4" /> {l}
              </button>
            ))}
          </div>

          {nilai.jenis === 'berkas' ? (
            nilai.berkas ? (
              <div className="flex items-center gap-3 rounded-xl border border-line-soft bg-white p-3">
                {nilai.berkas.type === 'application/pdf' ? <IoDocumentTextOutline className="size-6 text-navy" /> : <IoImageOutline className="size-6 text-navy" />}
                <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{nilai.berkas.name}</b><small className="text-xs text-muted">{ukuran(nilai.berkas)}</small></span>
                <Button variant="outline" size="sm" onClick={pilih}>Ganti</Button>
                <button type="button" aria-label="Hapus berkas karya" onClick={() => set({ berkas: null })} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
              </div>
            ) : (
              <button type="button" onClick={pilih} className={cx('ui-press flex w-full items-center gap-3 rounded-xl border-2 border-dashed bg-white p-4 text-left hover:bg-surface', galat || pesan ? 'border-red-300' : 'border-line')}>
                <IoCloudUploadOutline className="size-8 shrink-0 text-navy" />
                <span><b className="block text-sm text-ink">Pilih berkas karya</b><small className="text-xs text-muted">PDF, JPG, PNG, atau WEBP • maks. {MAKS_KARYA_MB} MB</small></span>
              </button>
            )
          ) : (
            <input className={INPUT} type="url" inputMode="url" value={nilai.tautan} maxLength={500} placeholder="https://youtu.be/... atau https://drive.google.com/..." onChange={(e) => set({ tautan: e.target.value })} />
          )}
          <input className={INPUT} value={nilai.keterangan} maxLength={300} placeholder="Judul / keterangan singkat karya (opsional)" onChange={(e) => set({ keterangan: e.target.value })} />
          {(pesan || galat) && <small className="block text-xs font-medium text-red-600">{pesan || galat}</small>}
        </div>
      )}
    </div>
  );
}

const jenisTampil = (k) =>
  k.jenis === 'tautan' ? ['Tautan', IoLinkOutline] : /\.pdf$/i.test(k.namaFile) ? ['PDF', IoDocumentTextOutline] : ['Foto', IoImageOutline];

/** Membuka karya: foto di penampil gambar, PDF & tautan di tab baru. `ambilUrl(karya)` dari service. */
export function useBukaKarya(ambilUrl) {
  const a = useAksi();
  const [gambar, setGambar] = useState({ src: '', judul: '' });
  const buka = async (karya, judul = 'Karya') => {
    if (!karya) return;
    const url = karya.jenis === 'tautan' ? karya.tautan : await a.jalankan('Membuka karya...', () => ambilUrl(karya));
    if (!url) return;
    if (karya.jenis === 'berkas' && /\.(jpe?g|png|webp|gif)$/i.test(karya.namaFile)) setGambar({ src: url, judul });
    else a.bukaUrl(url);
  };
  const penampil = <LihatGambar src={gambar.src} judul={gambar.judul} onClose={() => setGambar({ src: '', judul: '' })} />;
  return { buka, penampil };
}

/** Ringkasan karya + tombol buka. */
export function KartuKaryaPrestasi({ karya, onBuka, kecil = false, className }) {
  if (!karya) return null;
  const [jenis, Ikon] = jenisTampil(karya);
  const nama = karya.keterangan || (karya.jenis === 'tautan' ? karya.tautan : karya.namaFile);
  return (
    <div className={cx('flex items-center gap-3 rounded-xl border border-line-soft bg-white', kecil ? 'p-2' : 'p-3', className)}>
      <span className={cx('grid shrink-0 place-items-center rounded-lg bg-soft text-navy', kecil ? 'size-8' : 'size-10')}><Ikon className={kecil ? 'size-4' : 'size-5'} /></span>
      <span className="min-w-0 flex-1">
        <small className="block text-[11px] font-bold tracking-wide text-subtle uppercase">Karya juara • {jenis}</small>
        <b className="block truncate text-sm text-ink" title={nama}>{nama}</b>
      </span>
      <Button variant="soft" size="sm" icon={IoOpenOutline} onClick={onBuka}>{karya.jenis === 'tautan' ? 'Buka tautan' : 'Lihat'}</Button>
    </div>
  );
}
