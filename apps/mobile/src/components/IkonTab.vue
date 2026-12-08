<template>
  <svg class="ikon-tab" :class="{ 'ikon-tab--aktif': aktif }" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <!-- Isian lembut (duotone): muncul saat tab aktif -->
    <g class="ikon-tab__isi">
      <path v-for="(d, i) in data.isi" :key="'i' + i" :d="d" />
    </g>
    <!-- Garis utama -->
    <g class="ikon-tab__garis">
      <path v-for="(d, i) in data.garis" :key="'g' + i" :d="d" />
    </g>
    <!-- Titik aksen kecil (opsional) -->
    <circle v-if="data.titik" class="ikon-tab__titik" :cx="data.titik[0]" :cy="data.titik[1]" r="1.6" />
  </svg>
</template>

<script lang="ts">
/** Nama ikon yang tersedia untuk tab bar. */
export type NamaIkonTab =
  | 'beranda' | 'unggah' | 'folder' | 'profil' | 'grup' | 'piala' | 'palu'
  | 'papan' | 'tambah' | 'perisai' | 'medali' | 'antrean' | 'riwayat' | 'dasbor' | 'grafik';

interface DataIkon {
  garis: string[];
  isi: string[];
  titik?: [number, number];
}

const IKON: Record<NamaIkonTab, DataIkon> = {
  beranda: {
    garis: ['M3.5 10.5 12 3.5l8.5 7', 'M5.5 9v10.5a1 1 0 0 0 1 1H10v-5.5h4v5.5h3.5a1 1 0 0 0 1-1V9'],
    isi: ['M5.5 9 12 3.6 18.5 9v10.5a1 1 0 0 1-1 1H14V15h-4v5.5H6.5a1 1 0 0 1-1-1z'],
  },
  unggah: {
    garis: ['M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 8.6a4.2 4.2 0 0 1 .2 9.9', 'M12 12.5v8', 'm8.8 15.5 3.2-3.2 3.2 3.2'],
    isi: ['M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 8.6a4.2 4.2 0 0 1 .2 9.9z'],
  },
  folder: {
    garis: ['M3.5 7.5a2 2 0 0 1 2-2h3.8l2 2h7.2a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z', 'M3.5 10.5h17'],
    isi: ['M3.5 10.5h17v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'],
    titik: [15.5, 15.2],
  },
  profil: {
    garis: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
    isi: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0z'],
  },
  grup: {
    garis: [
      'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M2.8 20a6.2 6.2 0 0 1 12.4 0',
      'M15.5 4.4a3.5 3.5 0 0 1 0 6.3', 'M17.6 13.8a6 6 0 0 1 3.6 6.2',
    ],
    isi: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M2.8 20a6.2 6.2 0 0 1 12.4 0z'],
  },
  piala: {
    garis: [
      'M7.5 4h9v5a4.5 4.5 0 0 1-9 0z', 'M7.5 6H4.5v1.2A3.5 3.5 0 0 0 7.8 10.7', 'M16.5 6h3v1.2a3.5 3.5 0 0 1-3.3 3.5',
      'M12 13.5V17', 'M8.5 20.5h7', 'M9.5 17h5v3.5h-5z',
    ],
    isi: ['M7.5 4h9v5a4.5 4.5 0 0 1-9 0z'],
    titik: [12, 8],
  },
  palu: {
    garis: ['m13.6 3.6 6.8 6.8-2.6 2.6-6.8-6.8z', 'M12.3 9.7 3.8 18.2a1.6 1.6 0 0 0 2.2 2.2l8.5-8.5', 'M13 21h7.5'],
    isi: ['m13.6 3.6 6.8 6.8-2.6 2.6-6.8-6.8z'],
  },
  papan: {
    garis: [
      'M9 4.5H7.5a2 2 0 0 0-2 2v12.5a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2H15', 'M9 3.5h6v2.5H9z',
      'm9 12.5 1.8 1.8 3.7-3.8', 'M9 17.5h6',
    ],
    isi: ['M5.5 6.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12.5a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z'],
  },
  tambah: {
    garis: ['M7 3.5h10a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5z', 'M12 8v8', 'M8 12h8'],
    isi: ['M7 3.5h10a3.5 3.5 0 0 1 3.5 3.5v10a3.5 3.5 0 0 1-3.5 3.5H7A3.5 3.5 0 0 1 3.5 17V7A3.5 3.5 0 0 1 7 3.5z'],
  },
  perisai: {
    garis: ['M12 3.2 19 6v5.6c0 4.3-2.9 7.9-7 9.2-4.1-1.3-7-4.9-7-9.2V6z', 'm8.8 12.2 2.3 2.3 4.3-4.4'],
    isi: ['M12 3.2 19 6v5.6c0 4.3-2.9 7.9-7 9.2-4.1-1.3-7-4.9-7-9.2V6z'],
  },
  medali: {
    garis: [
      'M7.5 3.5h9', 'M7.5 3.5l2.9 6', 'M16.5 3.5l-2.9 6', 'M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z',
      'm12 12.3 1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z',
    ],
    isi: ['M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12z'],
  },
  antrean: {
    garis: ['M4 6h11', 'M4 11h7', 'M4 16h5', 'M14 12.5v7.5l6.2-3.75z'],
    isi: ['M14 12.5v7.5l6.2-3.75z'],
    titik: [18, 6],
  },
  riwayat: {
    garis: ['M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z', 'm8.3 12.2 2.6 2.6 4.8-5.2'],
    isi: ['M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z'],
  },
  dasbor: {
    garis: [
      'M4 5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
      'M13 5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v2.5a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1z',
      'M13 11.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1z',
      'M4 15a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
    ],
    isi: [
      'M4 5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
      'M13 11.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1z',
    ],
  },
  grafik: {
    garis: ['M4 20.5h16', 'M6 11.5h3V17H6z', 'M10.5 6.5h3V17h-3z', 'M15 9h3v8h-3z'],
    isi: ['M6 11.5h3V17H6z', 'M10.5 6.5h3V17h-3z', 'M15 9h3v8h-3z'],
  },
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ nama: NamaIkonTab; aktif?: boolean }>();
const data = computed(() => IKON[props.nama]);
</script>

<style scoped>
.ikon-tab {
  width: 1em;
  height: 1em;
  overflow: visible;
}

.ikon-tab__garis {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: stroke-width 0.25s ease;
}

.ikon-tab__isi {
  fill: currentColor;
  opacity: 0;
  transform: scale(0.55);
  transform-origin: 50% 60%;
  transition: opacity 0.25s ease, transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.ikon-tab__titik {
  fill: currentColor;
  opacity: 0;
  transform: scale(0);
  transform-origin: center;
  transform-box: fill-box;
  transition: opacity 0.2s ease 0.1s, transform 0.35s cubic-bezier(0.34, 1.8, 0.64, 1) 0.1s;
}

.ikon-tab--aktif .ikon-tab__garis {
  stroke-width: 2;
}

.ikon-tab--aktif .ikon-tab__isi {
  opacity: 0.28;
  transform: scale(1);
}

.ikon-tab--aktif .ikon-tab__titik {
  opacity: 1;
  transform: scale(1);
}

@media (prefers-reduced-motion: reduce) {
  .ikon-tab__garis,
  .ikon-tab__isi,
  .ikon-tab__titik {
    transition: none;
  }
}
</style>
