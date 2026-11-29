/**
 * Animasi ringan untuk SIKARYA (dipakai semua halaman lewat useGuruAksi).
 *
 * Semua animasi hanya memakai transform & opacity (dijalankan GPU), jadi tetap ringan di HP.
 * Jika HP memakai pengaturan "kurangi gerakan", animasi otomatis dipersingkat.
 */
import { createAnimation } from '@ionic/vue';
import type { Animation } from '@ionic/vue';

const kurangiGerak = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const durasi = (ms: number) => (kurangiGerak() ? 1 : ms);

/** Ambil elemen di dalam overlay Ionic (sebagian memakai shadow DOM, sebagian tidak). */
function cari(base: HTMLElement, sel: string): Element {
  return (base.shadowRoot?.querySelector(sel) ?? base.querySelector(sel)) as Element;
}

const PEGAS = 'cubic-bezier(0.34, 1.4, 0.64, 1)'; // sedikit memantul
const HALUS = 'cubic-bezier(0.4, 0, 0.2, 1)';

/* ---------- Kartu dialog (alert & loading) ---------- */

export function masukKartu(base: HTMLElement): Animation {
  const backdrop = createAnimation().addElement(cari(base, 'ion-backdrop')).fromTo('opacity', '0.01', 'var(--backdrop-opacity)');
  const kartu = createAnimation()
    .addElement(cari(base, '.alert-wrapper, .loading-wrapper'))
    .keyframes([
      { offset: 0, opacity: '0', transform: 'translateY(24px) scale(0.92)' },
      { offset: 1, opacity: '1', transform: 'translateY(0) scale(1)' },
    ]);
  return createAnimation().addElement(base).easing(PEGAS).duration(durasi(380)).addAnimation([backdrop, kartu]);
}

export function keluarKartu(base: HTMLElement): Animation {
  const backdrop = createAnimation().addElement(cari(base, 'ion-backdrop')).fromTo('opacity', 'var(--backdrop-opacity)', '0');
  const kartu = createAnimation()
    .addElement(cari(base, '.alert-wrapper, .loading-wrapper'))
    .fromTo('opacity', '1', '0')
    .fromTo('transform', 'scale(1)', 'scale(0.94)');
  return createAnimation().addElement(base).easing(HALUS).duration(durasi(180)).addAnimation([backdrop, kartu]);
}

/* ---------- Menu dari bawah (action sheet) ---------- */

export function masukSheet(base: HTMLElement): Animation {
  const backdrop = createAnimation().addElement(cari(base, 'ion-backdrop')).fromTo('opacity', '0.01', 'var(--backdrop-opacity)');
  const sheet = createAnimation()
    .addElement(cari(base, '.action-sheet-wrapper'))
    .fromTo('transform', 'translateY(100%)', 'translateY(0%)');
  return createAnimation()
    .addElement(base)
    .easing('cubic-bezier(0.22, 1.2, 0.36, 1)')
    .duration(durasi(420))
    .addAnimation([backdrop, sheet]);
}

export function keluarSheet(base: HTMLElement): Animation {
  const backdrop = createAnimation().addElement(cari(base, 'ion-backdrop')).fromTo('opacity', 'var(--backdrop-opacity)', '0');
  const sheet = createAnimation()
    .addElement(cari(base, '.action-sheet-wrapper'))
    .fromTo('transform', 'translateY(0%)', 'translateY(100%)');
  return createAnimation().addElement(base).easing(HALUS).duration(durasi(240)).addAnimation([backdrop, sheet]);
}

/* ---------- Toast ---------- */

export function masukToast(base: HTMLElement): Animation {
  return createAnimation()
    .addElement(cari(base, '.toast-wrapper'))
    .easing(PEGAS)
    .duration(durasi(420))
    .keyframes([
      { offset: 0, opacity: '0', transform: 'translateY(120%) scale(0.9)' },
      { offset: 1, opacity: '1', transform: 'translateY(0) scale(1)' },
    ]);
}

export function keluarToast(base: HTMLElement): Animation {
  return createAnimation()
    .addElement(cari(base, '.toast-wrapper'))
    .easing(HALUS)
    .duration(durasi(220))
    .fromTo('opacity', '1', '0')
    .fromTo('transform', 'translateY(0) scale(1)', 'translateY(40%) scale(0.96)');
}

/* ---------- Kartu sukses (perayaan) ---------- */

/**
 * Tampilkan kartu sukses dengan centang yang tergambar + percikan.
 * Tidak memblokir: halaman di belakang tetap bisa berpindah. Tutup otomatis, atau ketuk untuk menutup.
 */
export function rayakan(judul: string, pesan = '', lama = 1900) {
  if (typeof document === 'undefined') return;
  document.querySelector('.sk-rayakan')?.remove();

  const el = document.createElement('div');
  el.className = 'sk-rayakan';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');

  const percikan = Array.from({ length: 10 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
  el.innerHTML = `
    <div class="sk-rayakan__kartu">
      <div class="sk-rayakan__ikon">
        <span class="sk-rayakan__cincin"></span>
        <span class="sk-rayakan__percik">${percikan}</span>
        <svg viewBox="0 0 52 52" aria-hidden="true">
          <circle class="sk-rayakan__lingkar" cx="26" cy="26" r="24" />
          <path class="sk-rayakan__centang" d="M15 27l7.5 7.5L38 19" />
        </svg>
      </div>
      <b class="sk-rayakan__judul"></b>
      <p class="sk-rayakan__pesan"></p>
    </div>`;
  // Teks dipasang lewat textContent (aman dari HTML)
  (el.querySelector('.sk-rayakan__judul') as HTMLElement).textContent = judul;
  const p = el.querySelector('.sk-rayakan__pesan') as HTMLElement;
  if (pesan) p.textContent = pesan;
  else p.remove();

  const tutup = () => {
    if (!el.isConnected || el.classList.contains('sk-rayakan--keluar')) return;
    el.classList.add('sk-rayakan--keluar');
    setTimeout(() => el.remove(), 260);
  };
  el.addEventListener('click', tutup);
  document.body.appendChild(el);
  navigator.vibrate?.(18); // getar singkat (jika didukung)
  setTimeout(tutup, kurangiGerak() ? 1200 : lama);
}

/* ---------- Efek riak saat tombol ditekan ---------- */

const TARGET_RIAK = 'button, [role="button"], .tabs__item, a[href="#"]';

/** Pasang sekali di main.js: semua tombol mendapat efek riak ringan saat disentuh. */
export function pasangEfekSentuh() {
  if (typeof document === 'undefined' || kurangiGerak()) return;
  document.addEventListener(
    'pointerdown',
    (e) => {
      const t = (e.target as HTMLElement | null)?.closest?.(TARGET_RIAK) as HTMLElement | null;
      if (!t || (t as HTMLButtonElement).disabled || t.closest('[data-tanpa-riak], ion-alert, ion-action-sheet')) return;

      const kotak = t.getBoundingClientRect();
      if (kotak.width < 8 || kotak.height < 8) return;
      if (getComputedStyle(t).position === 'static') t.style.position = 'relative';

      // Tag khusus agar tidak terkena CSS halaman (mis. aturan `.tombol span`)
      const wadah = document.createElement('sk-riak');
      const bulat = document.createElement('sk-bulat');
      const ukuran = Math.max(kotak.width, kotak.height) * 2.2;
      bulat.style.width = bulat.style.height = `${ukuran}px`;
      bulat.style.left = `${e.clientX - kotak.left - ukuran / 2}px`;
      bulat.style.top = `${e.clientY - kotak.top - ukuran / 2}px`;
      wadah.appendChild(bulat);
      t.appendChild(wadah);
      setTimeout(() => wadah.remove(), 600);
    },
    { passive: true },
  );
}
