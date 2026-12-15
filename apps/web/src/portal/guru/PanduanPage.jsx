/*
  Guru › Panduan (versi mobile: GuruPanduan.vue)  —  /guru/panduan
*/
import { useState } from 'react';
import { IoBookOutline, IoCheckboxOutline, IoClipboardOutline, IoDocumentTextOutline, IoDownloadOutline, IoEyeOutline, IoLogoYoutube, IoShieldCheckmarkOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { KotakCari } from '../ui.jsx';
import { useGuru } from './aksiGuru.js';
import { ambilUrlDokumen, URL_YOUTUBE_DIKDA } from '@sikarya/services/guruService';

const DOKUMEN = [
  { id: 1, icon: IoDocumentTextOutline, tone: 'blue', tag: 'Juknis Resmi', judul: 'Juknis FLS3N Jenjang Dikmen & Diksus Kota Manado 2026', deskripsi: 'Petunjuk pelaksanaan festival dan lomba seni siswa tingkat Kota Manado.' },
  { id: 2, icon: IoClipboardOutline, tone: 'amber', tag: 'Dokumen Wajib', judul: 'Format Pakta Integritas Orisinalitas Karya & Bebas Plagiarisme', deskripsi: 'Surat pernyataan bermeterai wajib diunggah bersama berkas karya siswa.' },
  { id: 3, icon: IoCheckboxOutline, tone: 'purple', tag: 'Standar Juri', judul: 'Pedoman Penilaian & Rubrik Skor Dewan Juri', deskripsi: 'Kriteria pembobotan teknis, kebaruan ide, dan orisinalitas karya.' },
];
function unduhUrl(url, nama) {
  const el = document.createElement('a');
  el.href = url;
  el.download = nama;
  el.target = '_blank';
  el.rel = 'noopener';
  el.click();
}

export default function PanduanPage() {
  const a = useGuru();
  const [q, setQ] = useState('');
  const kata = q.trim().toLowerCase();
  const tampil = DOKUMEN.filter((d) => !kata || [d.judul, d.deskripsi, d.tag].some((x) => x.toLowerCase().includes(kata)));
  const buku = async (unduh) => {
    const url = await a.jalankan(unduh ? 'Menyiapkan unduhan...' : 'Membuka buku saku...', () => ambilUrlDokumen('buku-saku-guru'));
    if (!url) return;
    if (unduh) unduhUrl(url, 'Buku-Saku-Guru-Pembimbing.pdf');
    else a.bukaUrl(url);
  };
  const unduh = async (d) => {
    const url = await a.jalankan('Menyiapkan dokumen...', () => ambilUrlDokumen('regulasi', d.id));
    if (url) unduhUrl(url, `${d.judul}.pdf`);
  };

  return (
    <div className="space-y-6">
      <section className="grid gap-6 overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-primary p-6 text-white sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-gold px-3 py-1 text-xs font-bold text-gold-ink">Pedoman Utama</span>
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">Edisi 2026/2027 • Versi 2.1</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"><IoShieldCheckmarkOutline /> Terverifikasi Dikda</span>
          </div>
          <h2 className="mt-4 text-2xl font-extrabold sm:text-3xl">Buku Saku Guru Pembimbing Lomba Siswa 2026/2027</h2>
          <p className="mt-2 max-w-2xl text-white/75">Edisi resmi Dinas Pendidikan Daerah Prov. Sulut. Panduan teknis pendampingan kurasi karya siswa jenjang SMA, SMK, dan SLB.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="gold" icon={IoEyeOutline} onClick={() => buku(false)}>Baca Sekarang</Button>
            <Button variant="white" icon={IoDownloadOutline} onClick={() => buku(true)}>Unduh PDF</Button>
          </div>
        </div>
        <IoBookOutline className="hidden size-40 text-white/15 lg:block" />
      </section>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-ink">Daftar Regulasi & Instrumen Lomba</h2>
          <p className="text-sm text-muted">{tampil.length} berkas tersedia • diunggah admin</p>
        </div>
        <KotakCari value={q} onChange={setQ} placeholder="Cari regulasi atau instrumen lomba..." className="w-full max-w-sm" />
      </div>
      {!tampil.length ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Tidak ada dokumen yang cocok dengan pencarian.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {tampil.map((d) => (
            <Card key={d.id} as="article" className="flex flex-col gap-3">
              <div className="flex items-center justify-between"><Pill tone={d.tone} icon={d.icon}>{d.tag}</Pill><small className="text-xs font-bold text-red-600">PDF</small></div>
              <h3 className="font-bold text-ink">{d.judul}</h3>
              <p className="text-sm text-muted">{d.deskripsi}</p>
              <Button variant="soft" size="sm" icon={IoDownloadOutline} className="mt-auto w-fit" onClick={() => unduh(d)}>Unduh</Button>
            </Card>
          ))}
        </div>
      )}

      <Card className="flex flex-wrap items-center gap-4">
        <IoLogoYoutube className="size-10 shrink-0 text-red-600" />
        <div className="min-w-0 flex-1">
          <b className="block text-ink">Perlu panduan video tutorial?</b>
          <p className="text-sm text-muted">Tonton video tata cara verifikasi karya di kanal YouTube resmi Dikda Sulut.</p>
        </div>
        <Button variant="outline" onClick={() => a.bukaUrl(URL_YOUTUBE_DIKDA)}>Buka YouTube Dikda</Button>
      </Card>
    </div>
  );
}
