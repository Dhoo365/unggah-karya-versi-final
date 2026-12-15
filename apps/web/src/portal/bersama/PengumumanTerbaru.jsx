/* Ringkasan 2 pengumuman terbaru untuk beranda siswa, guru, juri, pimpinan. Tersembunyi bila kosong. */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IoChevronForwardOutline, IoMegaphoneOutline } from 'react-icons/io5';
import { Card } from '../../components/ui/index.js';
import { ambilPengumumanGuru } from '@sikarya/services/guruService';
import { fmtTanggal } from '@sikarya/lib/tanggal';
import { hariIniWita } from '@sikarya/lib/tahapanLomba';

const baru = (iso) => Date.now() - new Date(iso).getTime() < 7 * 24 * 3600 * 1000;

export default function PengumumanTerbaru({ ke, jumlah = 2, className }) {
  const [daftar, setDaftar] = useState([]);
  useEffect(() => {
    const hariIni = hariIniWita();
    ambilPengumumanGuru()
      .then((d) => setDaftar(d.filter((p) => !p.tampilSampai || p.tampilSampai >= hariIni).slice(0, jumlah)))
      .catch((e) => console.error(e)); // bagian pelengkap: diam saja bila gagal
  }, [jumlah]);
  if (!daftar.length) return null;
  return (
    <Card className={className}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 font-bold text-ink"><IoMegaphoneOutline className="text-navy" /> Pengumuman Terbaru</h2>
        <Link to={ke} className="inline-flex items-center text-sm font-bold text-navy hover:underline">Lihat semua <IoChevronForwardOutline /></Link>
      </div>
      <div className="space-y-2">
        {daftar.map((p) => (
          <Link key={p.id} to={`${ke}?id=${p.id}`} className="flex items-start gap-3 rounded-xl p-3 hover:bg-surface">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-soft text-navy"><IoMegaphoneOutline /></span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm text-ink">{p.judul}</b>
              <small className="line-clamp-1 text-xs text-muted">{p.isi || p.ringkasan}</small>
            </span>
            <small className="shrink-0 text-xs text-subtle">{baru(p.waktu) ? <span className="font-bold text-emerald-600">Baru</span> : fmtTanggal(p.waktu, true)}</small>
          </Link>
        ))}
      </div>
    </Card>
  );
}
