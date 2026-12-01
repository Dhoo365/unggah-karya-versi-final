/**
 * Cetak portofolio prestasi siswa: halaman HTML siap cetak yang dibuka di jendela baru,
 * lalu dialog cetak browser dipanggil (pilih "Simpan sebagai PDF" untuk mendapatkan berkas PDF).
 * Data diambil dari karya & sertifikat prestasi milik siswa sendiri (sudah dibatasi RLS).
 */
import { PesanError } from './supabase';

export interface BarisKarya {
  judulKarya: string;
  lomba: string;
  bidang: string;
  tahun: string;
  status: string;
  nilai: number | null;
  peringkat: number | null;
  /** Teks hasil siap pakai (menggantikan perhitungan dari status/nilai/peringkat). */
  hasilTeks?: string;
}

export interface BarisPrestasi {
  judul: string;
  tingkat: string;
  penyelenggara: string;
  tahun: string;
}

const esc = (t: unknown) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const LABEL_STATUS: Record<string, string> = {
  penjurian: 'Sedang dinilai',
  diumumkan: 'Hasil diumumkan',
};

const hasil = (k: BarisKarya) =>
  k.hasilTeks ? k.hasilTeks : k.peringkat ? `Juara ${k.peringkat}` : k.nilai != null ? `Nilai ${k.nilai}` : LABEL_STATUS[k.status] ?? k.status;

export function cetakPortofolio(
  siswa: { nama: string; nisn: string; sekolah: string; kelas?: string },
  karya: BarisKarya[],
  prestasi: BarisPrestasi[] = [],
) {
  if (!karya.length && !prestasi.length) {
    throw new PesanError('Belum ada karya atau prestasi untuk dicetak.');
  }
  const w = window.open('', '_blank');
  if (!w) throw new PesanError('Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.');

  const tanggal = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  const barisKarya = karya
    .map(
      (k, i) => `<tr><td>${i + 1}</td><td><b>${esc(k.judulKarya)}</b><br><small>${esc(k.bidang)}</small></td>
        <td>${esc(k.lomba)}</td><td>${esc(k.tahun)}</td><td>${esc(hasil(k))}</td></tr>`,
    )
    .join('');
  const barisPrestasi = prestasi
    .map(
      (p, i) => `<tr><td>${i + 1}</td><td><b>${esc(p.judul)}</b></td><td>${esc(p.tingkat)}</td>
        <td>${esc(p.penyelenggara)}</td><td>${esc(p.tahun)}</td></tr>`,
    )
    .join('');

  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8">
<title>Portofolio ${esc(siswa.nama)} - SIKARYA</title>
<style>
  *{box-sizing:border-box} body{font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;margin:32px;font-size:12px}
  header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #003178;padding-bottom:12px}
  h1{margin:0;font-size:20px;color:#003178} h2{font-size:14px;color:#003178;margin:22px 0 8px}
  .org{font-size:11px;color:#475569} dl{display:grid;grid-template-columns:120px 1fr;gap:4px 10px;margin:14px 0}
  dt{color:#475569} dd{margin:0;font-weight:600}
  table{width:100%;border-collapse:collapse} th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;vertical-align:top}
  th{background:#eef3fb;color:#003178} small{color:#64748b} .kosong{color:#64748b;font-style:italic}
  footer{margin-top:28px;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px}
  @media print{body{margin:14mm}}
</style></head><body>
<header><div><h1>Portofolio Prestasi Siswa</h1><div class="org">SIKARYA • Dinas Pendidikan Daerah Provinsi Sulawesi Utara • Kota Manado</div></div>
<div class="org">Dicetak ${esc(tanggal)}</div></header>
<dl><dt>Nama</dt><dd>${esc(siswa.nama)}</dd><dt>NISN</dt><dd>${esc(siswa.nisn)}</dd>
<dt>Sekolah</dt><dd>${esc(siswa.sekolah)}</dd>${siswa.kelas ? `<dt>Kelas</dt><dd>${esc(siswa.kelas)}</dd>` : ''}</dl>
<h2>Karya Lomba SIKARYA</h2>
${karya.length ? `<table><thead><tr><th>#</th><th>Karya</th><th>Lomba</th><th>Tahun</th><th>Hasil</th></tr></thead><tbody>${barisKarya}</tbody></table>` : '<p class="kosong">Belum ada karya.</p>'}
<h2>Prestasi Terverifikasi Admin</h2>
${prestasi.length ? `<table><thead><tr><th>#</th><th>Prestasi</th><th>Tingkat</th><th>Penyelenggara</th><th>Tahun</th></tr></thead><tbody>${barisPrestasi}</tbody></table>` : '<p class="kosong">Belum ada sertifikat prestasi yang terverifikasi.</p>'}
<footer>Dokumen ini dibuat otomatis dari data SIKARYA. Keaslian hasil lomba dapat dikonfirmasi ke Admin Dikda Sulut.</footer>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>
</body></html>`);
  w.document.close();
}
