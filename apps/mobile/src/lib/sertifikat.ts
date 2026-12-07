/**
 * E-sertifikat lomba SIKARYA (juara & partisipasi).
 * Sertifikat diterbitkan otomatis oleh database saat hasil diumumkan (trigger `sertifikat_otomatis`);
 * di sini datanya diambil lewat RPC `data_sertifikat` lalu digambar sebagai halaman A4 landscape
 * yang siap dicetak / disimpan sebagai PDF.
 */
import { supabase, PesanError } from './supabase';
import {
  ambilTemplateUntuk, ISIAN, type JenisSertifikat, type KodeIsian, type TemplateSertifikat,
} from '../services/sertifikatService';

interface DataSertifikat {
  nomor: string;
  jenis: 'juara' | 'partisipasi';
  nama: string;
  nisn: string;
  sekolah: string;
  lomba: string;
  bidang: string;
  judul_karya: string | null;
  pembimbing: string | null;
  peringkat: number | null;
  nilai: number | null;
  tanggal: string;
  id_lomba?: number;
}

const esc = (t: unknown) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const LOGO = `<svg viewBox="0 0 48 48" width="64" height="64" aria-hidden="true"><defs>
<linearGradient id="u" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d63c9"/><stop offset="1" stop-color="#062456"/></linearGradient>
<linearGradient id="e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#f5a300"/></linearGradient></defs>
<rect x="1" y="1" width="46" height="46" rx="13" fill="url(#u)"/>
<g transform="translate(23.4 24.2) scale(1.16) translate(-24.6 -24)">
<path d="M31.5 15.2c-1.9-2.1-5-3.1-8-2.5-3.5.7-5.8 3.4-5 6.2.8 2.9 4.4 3.8 7.7 4.6 3.5.9 6.8 2.2 7.2 5.4.5 3.6-2.9 6.6-7.4 6.7-3.1.1-5.9-1-7.8-3.2" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M36.2 6.2l1.25 3.05 3.05 1.25-3.05 1.25-1.25 3.05-1.25-3.05-3.05-1.25 3.05-1.25z" fill="url(#e)"/>
<circle cx="16.2" cy="36" r="2.1" fill="url(#e)"/></g></svg>`;

function halaman(d: DataSertifikat): string {
  const juara = d.jenis === 'juara' && d.peringkat;
  const tanggal = new Date(d.tanggal).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar',
  });
  const tahun = new Date(d.tanggal).getFullYear();
  const predikat = juara ? `Juara ${d.peringkat}` : 'Peserta';
  const karya = d.judul_karya ? ` dengan karya berjudul <i>“${esc(d.judul_karya)}”</i>` : '';

  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<title>Sertifikat ${esc(d.nama)} - ${esc(d.nomor)}</title>
<style>
  @page{size:A4 landscape;margin:0}
  *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  html,body{margin:0;background:#e9edf3}
  body{font-family:Georgia,'Times New Roman',serif;color:#0f172a}
  .lembar{width:297mm;height:210mm;margin:0 auto;padding:10mm;background:#fff;position:relative;overflow:hidden}
  .bingkai{height:100%;border:3px solid #003178;outline:1.5px solid #f5a300;outline-offset:-9px;padding:12mm 18mm;
    display:flex;flex-direction:column;align-items:center;text-align:center;position:relative;
    background:radial-gradient(circle at 0 0,rgba(0,49,120,.07),transparent 40%),radial-gradient(circle at 100% 100%,rgba(245,163,0,.10),transparent 42%)}
  .kepala{display:flex;align-items:center;gap:12px;font-family:'Segoe UI',Arial,sans-serif}
  .kepala b{display:block;color:#003178;font-size:13pt;letter-spacing:.5px}
  .kepala small{color:#475569;font-size:9pt}
  h1{margin:9mm 0 1mm;font-size:34pt;letter-spacing:6px;color:#003178}
  .sub{font-family:'Segoe UI',Arial,sans-serif;font-size:11pt;letter-spacing:3px;color:${juara ? '#b7791f' : '#0b4aa8'};font-weight:700}
  .nomor{font-family:'Segoe UI',Arial,sans-serif;font-size:9pt;color:#64748b;margin-top:2mm}
  .untuk{margin-top:7mm;font-size:12pt;color:#475569}
  .nama{margin:2mm 0 1mm;font-size:28pt;font-weight:700;color:#0f172a;border-bottom:1.5px solid #cbd5e1;padding:0 12mm 2mm}
  .identitas{font-family:'Segoe UI',Arial,sans-serif;font-size:10pt;color:#475569}
  .isi{margin-top:6mm;max-width:210mm;font-size:13pt;line-height:1.6}
  .predikat{display:inline-block;margin:0 4px;padding:1px 12px;border-radius:999px;font-family:'Segoe UI',Arial,sans-serif;
    font-weight:800;font-size:12pt;background:${juara ? '#fff4d6' : '#e8f0fc'};color:${juara ? '#92600a' : '#003178'};border:1px solid ${juara ? '#f5c451' : '#b8cdf0'}}
  .kaki{margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:flex-end;font-family:'Segoe UI',Arial,sans-serif;font-size:9.5pt}
  .verif{text-align:left;color:#64748b;max-width:95mm;line-height:1.5}
  .ttd{text-align:center;min-width:80mm;color:#0f172a}
  .ttd .garis{margin:18mm auto 1mm;width:62mm;border-bottom:1px solid #0f172a}
  .medali{position:absolute;right:20mm;top:16mm;width:26mm;height:26mm;border-radius:50%;display:${juara ? 'flex' : 'none'};
    align-items:center;justify-content:center;background:radial-gradient(circle at 35% 30%,#ffe9a8,#f5a300 70%);color:#5c3b00;
    font-family:'Segoe UI',Arial,sans-serif;font-weight:900;font-size:20pt;box-shadow:0 0 0 3px #fff,0 0 0 5px #f5c451}
  .alat{position:fixed;top:10px;right:10px;font-family:'Segoe UI',Arial,sans-serif}
  .alat button{padding:10px 16px;border:0;border-radius:10px;background:#003178;color:#fff;font-weight:700;cursor:pointer}
  @media print{html,body{background:#fff}.alat{display:none}}
</style></head><body>
<div class="alat"><button onclick="window.print()">Cetak / Simpan PDF</button></div>
<div class="lembar"><div class="bingkai">
  <div class="medali">${juara ? esc(d.peringkat) : ''}</div>
  <div class="kepala">${LOGO}<div style="text-align:left"><b>DINAS PENDIDIKAN DAERAH PROVINSI SULAWESI UTARA</b>
    <small>SIKARYA • Lomba &amp; Talenta Pelajar Tingkat Kota Manado</small></div></div>
  <h1>SERTIFIKAT</h1>
  <div class="sub">${juara ? 'PENGHARGAAN JUARA' : 'PARTISIPASI'}</div>
  <div class="nomor">Nomor: ${esc(d.nomor)}</div>
  <div class="untuk">Diberikan kepada</div>
  <div class="nama">${esc(d.nama)}</div>
  <div class="identitas">NISN ${esc(d.nisn)} • ${esc(d.sekolah)}</div>
  <div class="isi">
    ${juara ? 'atas prestasinya meraih' : 'atas partisipasinya sebagai'} <span class="predikat">${esc(predikat)}</span>
    pada bidang <b>${esc(d.bidang)}</b> dalam <b>${esc(d.lomba)}</b> tingkat Kota Manado${String(d.lomba).includes(String(tahun)) ? '' : ` tahun ${tahun}`}${karya}.
    ${juara ? 'Semoga prestasi ini menjadi motivasi untuk terus berkarya.' : 'Terima kasih atas semangat dan karya yang telah ditampilkan.'}
  </div>
  <div class="kaki">
    <div class="verif">${d.pembimbing ? `Guru pembimbing: <b>${esc(d.pembimbing)}</b><br>` : ''}
      Diterbitkan otomatis oleh SIKARYA. Keaslian sertifikat dapat dikonfirmasi ke Admin Dikda Sulut dengan menyebutkan nomor di atas.</div>
    <div class="ttd">Manado, ${esc(tanggal)}<br>Kepala Dinas Pendidikan Daerah<br>Provinsi Sulawesi Utara
      <div class="garis"></div><small>Ditandatangani secara elektronik melalui SIKARYA</small></div>
  </div>
</div></div>
</body></html>`;
}

/* ---------- Sertifikat dari template admin ---------- */

const fmtTanggalPanjang = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' });

/** Teks tiap isian untuk satu sertifikat. */
function teksIsian(d: DataSertifikat): Record<KodeIsian, string> {
  const juara = d.jenis === 'juara' && d.peringkat;
  return {
    nama: d.nama,
    sekolah: d.sekolah,
    predikat: juara ? `Juara ${d.peringkat}` : 'Peserta',
    bidang: d.bidang ? `Bidang ${d.bidang}` : '',
    lomba: d.lomba,
    karya: d.judul_karya ? `“${d.judul_karya}”` : '',
    nomor: `No. ${d.nomor}`,
    tanggal: `Manado, ${fmtTanggalPanjang(d.tanggal)}`,
  };
}

/** Halaman cetak: gambar template + tulisan di posisi yang diatur admin. */
function halamanTemplate(t: TemplateSertifikat, teks: Record<KodeIsian, string>, judul: string): string {
  const lebarMm = t.lebar >= t.tinggi ? 297 : 210;
  const tinggiMm = +((lebarMm * t.tinggi) / t.lebar).toFixed(2);
  const isian = ISIAN.map(({ kode }) => {
    const gaya = t.tataLetak[kode];
    const isi = teks[kode];
    if (!gaya?.aktif || !isi) return '';
    const ukuran = ((gaya.ukuran / 100) * lebarMm).toFixed(2);
    return `<div class="isian" style="left:${gaya.x}%;top:${gaya.y}%;font-size:${ukuran}mm;color:${esc(gaya.warna)};font-weight:${gaya.tebal ? 700 : 400}">${esc(isi)}</div>`;
  }).join('');
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<title>${esc(judul)}</title>
<style>
  @page{size:${lebarMm}mm ${tinggiMm}mm;margin:0}
  *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  html,body{margin:0;background:#e9edf3}
  .lembar{position:relative;width:${lebarMm}mm;height:${tinggiMm}mm;margin:0 auto;overflow:hidden;background:#fff}
  .lembar img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill}
  .isian{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;line-height:1.15;
    font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif;text-align:center}
  .alat{position:fixed;top:10px;right:10px;font-family:'Segoe UI',Arial,sans-serif;z-index:2}
  .alat button{padding:10px 16px;border:0;border-radius:10px;background:#003178;color:#fff;font-weight:700;cursor:pointer}
  @media print{html,body{background:#fff}.alat{display:none}}
</style></head><body>
<div class="alat"><button onclick="window.print()">Cetak / Simpan PDF</button></div>
<div class="lembar"><img src="${esc(t.url)}" alt="">${isian}</div>
</body></html>`;
}

/** Pratinjau template untuk admin dengan data contoh. */
export function bukaContohTemplate(t: TemplateSertifikat, jenis: JenisSertifikat) {
  const w = window.open('', '_blank');
  if (!w) throw new PesanError('Jendela pratinjau diblokir browser. Izinkan pop-up lalu coba lagi.');
  const teks = Object.fromEntries(ISIAN.map((i) => [i.kode, i.contoh])) as Record<KodeIsian, string>;
  if (jenis === 'partisipasi') teks.predikat = 'Peserta';
  w.document.open();
  w.document.write(halamanTemplate(t, teks, 'Contoh sertifikat'));
  w.document.close();
}

/**
 * Buka sertifikat di jendela baru. Jendela dibuka lebih dulu (sinkron dengan klik)
 * agar tidak diblokir browser, lalu diisi setelah data selesai dimuat.
 */
export async function bukaSertifikat(idSertifikat: number | string): Promise<void> {
  const w = window.open('', '_blank');
  if (!w) throw new PesanError('Jendela sertifikat diblokir browser. Izinkan pop-up lalu coba lagi.');
  w.document.write('<p style="font-family:sans-serif;padding:24px;color:#475569">Menyiapkan sertifikat…</p>');

  const { data, error } = await supabase.rpc('data_sertifikat', { p_id: Number(idSertifikat) });
  if (error || !data) {
    w.close();
    throw new PesanError('Sertifikat tidak ditemukan atau hasil lomba belum diumumkan.');
  }
  const d = data as DataSertifikat;
  // Pakai template buatan admin bila lomba ini punya; selain itu sertifikat bawaan.
  const t = d.id_lomba ? await ambilTemplateUntuk(d.id_lomba, d.jenis) : null;
  w.document.open();
  w.document.write(t ? halamanTemplate(t, teksIsian(d), `Sertifikat ${d.nama} - ${d.nomor}`) : halaman(d));
  w.document.close();
}
