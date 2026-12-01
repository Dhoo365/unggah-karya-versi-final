<template>
  <svg
    ref="elRef"
    :key="putar"
    class="logo-sikarya"
    :class="['logo-sikarya--' + varian, { 'logo-sikarya--animasi': animasi }]"
    :width="ukuran"
    :height="ukuran"
    viewBox="0 0 48 48"
    role="img"
    aria-label="Logo SIKARYA"
  >
    <defs>
      <linearGradient :id="idUbin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1d63c9" />
        <stop offset="1" stop-color="#062456" />
      </linearGradient>
      <linearGradient :id="idGaris" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#2f7be0" />
        <stop offset="1" stop-color="#003178" />
      </linearGradient>
      <linearGradient :id="idEmas" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe08a" />
        <stop offset="1" stop-color="#f5a300" />
      </linearGradient>
    </defs>

    <!-- Ubin latar (varian ubin) -->
    <rect v-if="varian === 'ubin'" class="logo-sikarya__ubin" x="1" y="1" width="46" height="46" rx="13" :fill="`url(#${idUbin})`" />
    <rect v-if="varian === 'ubin'" x="1" y="1" width="46" height="23" rx="13" fill="#fff" opacity="0.07" />

    <g transform="translate(23.4 24.2) scale(1.16) translate(-24.6 -24)">
      <!-- Huruf S: guratan karya yang menanjak -->
      <path
        class="logo-sikarya__s"
        d="M31.5 15.2c-1.9-2.1-5-3.1-8-2.5-3.5.7-5.8 3.4-5 6.2.8 2.9 4.4 3.8 7.7 4.6 3.5.9 6.8 2.2 7.2 5.4.5 3.6-2.9 6.6-7.4 6.7-3.1.1-5.9-1-7.8-3.2"
        fill="none"
        :stroke="varian === 'warna' ? `url(#${idGaris})` : '#ffffff'"
        stroke-width="4.4"
        stroke-linecap="round"
        stroke-linejoin="round"
        pathLength="100"
      />

      <!-- Bintang prestasi -->
      <path
        class="logo-sikarya__bintang"
        d="M36.2 6.2l1.25 3.05 3.05 1.25-3.05 1.25-1.25 3.05-1.25-3.05-3.05-1.25 3.05-1.25z"
        :fill="`url(#${idEmas})`"
      />
      <!-- Titik awal guratan -->
      <circle class="logo-sikarya__titik" cx="16.2" cy="36" r="2.1" :fill="`url(#${idEmas})`" />
    </g>
  </svg>
</template>

<script lang="ts">
/** Penghitung di tingkat modul: setiap logo mendapat ID gradien unik (tidak direset per instance). */
let urut = 0;
</script>

<script setup lang="ts">
/**
 * Logo SIKARYA: huruf "S" berupa guratan karya yang menanjak ke bintang prestasi.
 * - varian "warna": guratan biru untuk latar terang
 * - varian "putih": guratan putih untuk latar gelap
 * - varian "ubin" : ikon aplikasi lengkap dengan ubin biru
 *
 * Animasi ringan: guratan tergambar, bintang muncul lalu berkilau pelan.
 * Animasi diputar ulang setiap kali halamannya tampil lagi (Ionic menyimpan halaman di memori)
 * dan setelah layar pembuka ditutup, supaya selalu terlihat.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = withDefaults(
  defineProps<{ varian?: 'warna' | 'putih' | 'ubin'; ukuran?: number | string; animasi?: boolean }>(),
  { varian: 'warna', ukuran: 40, animasi: true },
);

const id = `logo-sk-${++urut}`;
const idUbin = `${id}-u`;
const idGaris = `${id}-g`;
const idEmas = `${id}-e`;

const elRef = ref<SVGSVGElement | null>(null);
/** Mengganti nilai ini membuat ulang elemen SVG sehingga animasi CSS diputar dari awal. */
const putar = ref(0);

let pengamat: MutationObserver | null = null;
let halaman: HTMLElement | null = null;
let terakhir = 0;

const tersembunyi = (el: HTMLElement | null) =>
  !!el && (el.classList.contains('ion-page-hidden') || el.classList.contains('ion-page-invisible'));

function putarUlang() {
  if (!props.animasi) return;
  const kini = Date.now();
  if (kini - terakhir < 300) return; // cegah pemutaran ganda dari beberapa sinyal sekaligus
  terakhir = kini;
  putar.value++;
}

function saatSplashSelesai() {
  if (!tersembunyi(halaman)) putarUlang();
}

onMounted(() => {
  terakhir = Date.now();
  halaman = (elRef.value?.closest('.ion-page') as HTMLElement | null) ?? null;
  window.addEventListener('sikarya:splash-selesai', saatSplashSelesai);
  if (!halaman) return;

  // Halaman tersimpan Ionic: saat kelas "tersembunyi" dilepas, halaman tampil lagi -> putar ulang.
  let sebelumnya = tersembunyi(halaman);
  pengamat = new MutationObserver(() => {
    const kini = tersembunyi(halaman);
    if (sebelumnya && !kini) putarUlang();
    sebelumnya = kini;
  });
  pengamat.observe(halaman, { attributes: true, attributeFilter: ['class'] });
});

onBeforeUnmount(() => {
  pengamat?.disconnect();
  window.removeEventListener('sikarya:splash-selesai', saatSplashSelesai);
});
</script>

<style scoped>
.logo-sikarya {
  display: block;
  flex: none;
  overflow: visible;
}

.logo-sikarya__bintang,
.logo-sikarya__titik {
  transform-box: fill-box;
  transform-origin: center;
}

/* ---------- Animasi masuk ---------- */
.logo-sikarya--animasi .logo-sikarya__s {
  stroke-dasharray: 100;
  stroke-dashoffset: 100;
  animation: logo-gambar 0.9s cubic-bezier(0.65, 0, 0.35, 1) 0.15s forwards;
}

.logo-sikarya--animasi .logo-sikarya__titik {
  transform: scale(0);
  animation: logo-pop 0.35s cubic-bezier(0.34, 1.8, 0.64, 1) 0.1s forwards;
}

.logo-sikarya--animasi .logo-sikarya__bintang {
  transform: scale(0) rotate(-90deg);
  animation:
    logo-bintang 0.5s cubic-bezier(0.34, 1.8, 0.64, 1) 0.95s forwards,
    logo-kilau 3.2s ease-in-out 1.6s infinite;
}

@keyframes logo-gambar {
  to { stroke-dashoffset: 0; }
}

@keyframes logo-pop {
  to { transform: scale(1); }
}

@keyframes logo-bintang {
  to { transform: scale(1) rotate(0deg); }
}

/* Kilau pelan bintang (berulang, sangat ringan). */
@keyframes logo-kilau {
  0%, 70%, 100% { transform: scale(1) rotate(0deg); }
  80% { transform: scale(1.25) rotate(45deg); }
  90% { transform: scale(0.95) rotate(90deg); }
}

@media (prefers-reduced-motion: reduce) {
  .logo-sikarya--animasi .logo-sikarya__s,
  .logo-sikarya--animasi .logo-sikarya__titik,
  .logo-sikarya--animasi .logo-sikarya__bintang {
    animation: none;
    stroke-dashoffset: 0;
    transform: none;
  }
}
</style>
