/**
 * Menutup layar pembuka (#splash di index.html) setelah aplikasi siap.
 * Layar pembuka selalu tampil cukup lama agar animasi logo & teks selesai tergambar,
 * lalu memberi sinyal `sikarya:splash-selesai` agar logo di halaman pertama ikut beranimasi.
 */
export function tutupSplash() {
  const el = document.getElementById('splash');
  if (!el) return;

  const kurangiGerak = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Lama minimal sejak halaman mulai dimuat: guratan logo selesai ±1,35 dtk, teks ±1,7 dtk.
  const minimal = kurangiGerak ? 300 : 1900;
  const sisa = Math.max(0, minimal - performance.now());

  setTimeout(() => {
    el.classList.add('splash--keluar');
    // Logo di halaman yang baru terlihat diputar ulang animasinya.
    window.dispatchEvent(new Event('sikarya:splash-selesai'));
    setTimeout(() => el.remove(), 600);
  }, sisa);
}
