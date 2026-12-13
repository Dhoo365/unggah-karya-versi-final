/**
 * Menampilkan halaman HTML (sertifikat, portofolio, contoh template) di lapisan layar penuh
 * di dalam aplikasi, bukan di tab baru.
 *
 * Tab baru (window.open + document.write) tampil kosong bila aplikasi berjalan di webview
 * atau panel pratinjau editor, karena tab itu dibuka di browser lain yang tidak terhubung.
 * Iframe `srcdoc` selalu berada di halaman yang sama, jadi isinya pasti tampil, dan
 * gambar `blob:` (template yang belum disimpan) tetap terbaca.
 */

export interface LapisanHalaman {
  /** Ganti isi lapisan dengan dokumen HTML lengkap. */
  isi(html: string): void;
  tutup(): void;
}

const GAYA = `
.lh{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;background:rgba(15,23,42,.72);
  font-family:'Plus Jakarta Sans','Segoe UI',Arial,sans-serif}
.lh__alat{display:flex;align-items:center;gap:8px;padding:10px 12px;padding-top:calc(env(safe-area-inset-top,0px) + 10px);
  background:#003178;color:#fff}
.lh__judul{flex:1;min-width:0;font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lh__btn{border:0;border-radius:10px;padding:9px 14px;font:inherit;font-weight:700;font-size:13px;cursor:pointer}
.lh__btn--pri{background:#fff;color:#003178}
.lh__btn--line{background:transparent;color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7)}
.lh__btn:disabled{opacity:.5;cursor:default}
.lh__bingkai{flex:1;min-height:0;border:0;width:100%;background:#e9edf3}
`;

function pasangGaya() {
  if (document.getElementById('lh-gaya')) return;
  const s = document.createElement('style');
  s.id = 'lh-gaya';
  s.textContent = GAYA;
  document.head.appendChild(s);
}

/** Tombol cetak bawaan halaman disembunyikan; lapisan punya tombolnya sendiri. */
const sembunyikanAlat = (html: string) => html.replace('</head>', '<style>.alat{display:none!important}</style></head>');

const MEMUAT = `<!doctype html><html><body style="margin:0;font-family:'Segoe UI',Arial,sans-serif;color:#475569">
<p style="padding:24px">Menyiapkan dokumen…</p></body></html>`;

export function bukaLapisanHalaman(judul: string, html?: string): LapisanHalaman {
  pasangGaya();
  const akar = document.createElement('div');
  akar.className = 'lh';
  akar.setAttribute('role', 'dialog');
  akar.setAttribute('aria-modal', 'true');
  akar.setAttribute('aria-label', judul);

  const alat = document.createElement('div');
  alat.className = 'lh__alat';
  const teks = document.createElement('span');
  teks.className = 'lh__judul';
  teks.textContent = judul;
  const cetak = document.createElement('button');
  cetak.type = 'button';
  cetak.className = 'lh__btn lh__btn--pri';
  cetak.textContent = 'Cetak / Simpan PDF';
  cetak.disabled = true;
  const tombolTutup = document.createElement('button');
  tombolTutup.type = 'button';
  tombolTutup.className = 'lh__btn lh__btn--line';
  tombolTutup.textContent = 'Tutup';
  alat.append(teks, cetak, tombolTutup);

  const bingkai = document.createElement('iframe');
  bingkai.className = 'lh__bingkai';
  bingkai.title = judul;

  // Halaman selebar kertas A4 dikecilkan agar muat di layar (hanya tampilan; cetak tetap ukuran asli).
  bingkai.addEventListener('load', () => {
    const doc = bingkai.contentDocument;
    if (!doc?.documentElement) return;
    const lebar = doc.documentElement.scrollWidth;
    const ruang = bingkai.clientWidth;
    if (lebar > ruang + 2) {
      const s = doc.createElement('style');
      s.media = 'screen';
      s.textContent = `html{zoom:${(ruang / lebar).toFixed(3)}}`;
      doc.head.appendChild(s);
    }
  });

  akar.append(alat, bingkai);
  document.body.appendChild(akar);

  let siap = false;
  const isi = (h: string) => {
    siap = true;
    cetak.disabled = false;
    bingkai.srcdoc = sembunyikanAlat(h);
  };
  const tutup = () => {
    document.removeEventListener('keydown', tombolEsc);
    akar.remove();
  };
  function tombolEsc(e: KeyboardEvent) {
    if (e.key === 'Escape') tutup();
  }
  document.addEventListener('keydown', tombolEsc);
  tombolTutup.addEventListener('click', tutup);
  cetak.addEventListener('click', () => {
    if (!siap) return;
    bingkai.contentWindow?.focus();
    bingkai.contentWindow?.print();
  });

  if (html) isi(html);
  else bingkai.srcdoc = MEMUAT;
  return { isi, tutup };
}
