<template>
  <ion-footer class="ion-no-border app-tabbar-footer">
    <nav
      class="tabbar"
      :class="{ 'tabbar--siap': siap, 'tabbar--padat': tabs.length >= 6 }"
      :style="gaya"
      :aria-label="label"
    >
      <!-- Indikator meluncur: berpindah dari tab sebelumnya ke tab aktif. -->
      <span
        v-show="indeks >= 0"
        class="tabbar__indikator"
        :style="{ transform: `translateX(${posisi * 100}%)` }"
        aria-hidden="true"
      >
        <span class="tabbar__pil"></span>
      </span>

      <button
        v-for="(t, i) in tabs"
        :key="t.to"
        type="button"
        class="tabbar__item"
        :class="{ 'tabbar__item--aktif': i === indeks, 'tabbar__item--tekan': ditekan === i }"
        :aria-current="i === indeks ? 'page' : undefined"
        :aria-label="t.label"
        @pointerdown="ditekan = i"
        @pointerup="ditekan = -1"
        @pointerleave="ditekan = -1"
        @pointercancel="ditekan = -1"
        @click="pindah(t, i)"
      >
        <span class="tabbar__ikon">
          <IkonTab v-if="t.svg" :nama="t.svg" :aktif="i === indeks" />
          <ion-icon v-else :icon="i === indeks ? t.iconActive ?? t.icon : t.icon" />
          <i v-if="t.badge" class="tabbar__badge">{{ typeof t.badge === 'number' ? (t.badge > 99 ? '99+' : t.badge) : '' }}</i>
        </span>
        <small class="tabbar__label">{{ t.label }}</small>
      </button>
    </nav>
  </ion-footer>
</template>

<script lang="ts">
/** Indeks tab terakhir per grup, agar indikator bisa meluncur dari posisi sebelumnya
 *  walaupun setiap halaman memasang tab bar-nya sendiri. */
const terakhir: Record<string, number> = {};
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { IonFooter, IonIcon, useIonRouter } from '@ionic/vue';
import { transisiTab } from '../composables/transisiHalaman';
import IkonTab, { type NamaIkonTab } from './IkonTab.vue';

export interface TabItem {
  label: string;
  to: string;
  icon: string;
  iconActive?: string;
  /** Ikon SVG duotone khusus (dipakai bila ada; `icon` jadi cadangan). */
  svg?: NamaIkonTab;
  /** Halaman lain yang juga menandai tab ini aktif. */
  juga?: string[];
  /** Titik (true) atau angka notifikasi. */
  badge?: boolean | number;
}

const props = withDefaults(
  defineProps<{
    tabs: TabItem[];
    /** Nama grup (mis. 'siswa') untuk mengingat posisi indikator antar-halaman. */
    grup: string;
    label?: string;
    /** Warna aksen utama (ikon & label aktif). */
    aksen?: string;
    /** Warna latar indikator (pil). */
    pil?: string;
    /** Warna ikon di atas pil. */
    ikonAktif?: string;
  }>(),
  { label: 'Navigasi utama', aksen: '#003178', pil: '#d6e6ff', ikonAktif: '#003178' },
);

const route = useRoute();
const ionRouter = useIonRouter();

const indeks = computed(() =>
  props.tabs.findIndex((t) => route.path === t.to || !!t.juga?.includes(route.path)),
);

// Mulai dari posisi tab sebelumnya, lalu meluncur ke tab aktif.
const posisi = ref(terakhir[props.grup] ?? Math.max(indeks.value, 0));
const siap = ref(false);
const ditekan = ref(-1);

onMounted(async () => {
  await nextTick();
  // Dua frame: pastikan posisi awal sudah dirender sebelum transisi dinyalakan.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      siap.value = true;
      if (indeks.value >= 0) {
        posisi.value = indeks.value;
        terakhir[props.grup] = indeks.value;
      }
    }),
  );
});

// Halaman yang tetap tersimpan (cache Ionic) tidak di-mount ulang: ikuti perubahan rute.
watch(indeks, (i) => {
  if (i >= 0 && siap.value) {
    posisi.value = i;
    terakhir[props.grup] = i;
  }
});

const gaya = computed(() => ({
  '--tab-n': String(props.tabs.length),
  '--tab-aksen': props.aksen,
  '--tab-pil': props.pil,
  '--tab-ikon-aktif': props.ikonAktif,
}));

function pindah(t: TabItem, i: number) {
  ditekan.value = -1;
  if (i === indeks.value) return;
  terakhir[props.grup] = indeks.value >= 0 ? indeks.value : i;
  try {
    navigator.vibrate?.(8);
  } catch {
    /* tidak didukung */
  }
  // Tab utama: pudar silang singkat (tanpa geser) & tanpa menumpuk riwayat.
  ionRouter.navigate(t.to, 'root', 'replace', transisiTab);
}
</script>

<style scoped>
.app-tabbar-footer {
  background: transparent;
}

.tabbar {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--tab-n), minmax(0, 1fr));
  padding: 8px 6px calc(env(safe-area-inset-bottom, 0px) + 8px);
  background: rgba(255, 255, 255, 0.94);
  -webkit-backdrop-filter: saturate(180%) blur(18px);
  backdrop-filter: saturate(180%) blur(18px);
  border-top: 1px solid rgba(15, 23, 42, 0.06);
  box-shadow: 0 -6px 24px rgba(15, 23, 42, 0.07);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
}

/* ---------- Indikator meluncur ---------- */
.tabbar__indikator {
  position: absolute;
  top: 8px;
  left: 6px;
  width: calc((100% - 12px) / var(--tab-n));
  height: 34px;
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.tabbar--siap .tabbar__indikator {
  transition: transform 0.42s cubic-bezier(0.34, 1.4, 0.64, 1);
}

.tabbar__pil {
  width: min(64px, 88%);
  height: 100%;
  border-radius: 999px;
  background: var(--tab-pil);
  box-shadow: 0 4px 12px color-mix(in srgb, var(--tab-aksen) 18%, transparent);
}

/* ---------- Item ---------- */
.tabbar__item {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: #6b7280;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.18s ease;
}

.tabbar__item--tekan {
  transform: scale(0.9);
}

.tabbar__item:focus-visible {
  outline: none;
}

.tabbar__item:focus-visible .tabbar__ikon {
  box-shadow: 0 0 0 2px var(--tab-aksen);
}

.tabbar__ikon {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  max-width: 100%;
  height: 34px;
  border-radius: 999px;
  font-size: 23px;
  transition: color 0.25s ease, transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.tabbar__item--aktif .tabbar__ikon {
  color: var(--tab-ikon-aktif);
  transform: translateY(-1px) scale(1.08);
}

.tabbar__label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.1px;
  transition: color 0.25s ease, font-weight 0.25s ease;
}

.tabbar--padat .tabbar__label { font-size: 10px; letter-spacing: 0; }

.tabbar__item--aktif .tabbar__label {
  color: var(--tab-aksen);
  font-weight: 800;
}

/* ---------- Badge ---------- */
.tabbar__badge {
  position: absolute;
  top: 3px;
  right: calc(50% - 20px);
  min-width: 9px;
  height: 9px;
  padding: 0 4px;
  border: 2px solid #fff;
  border-radius: 999px;
  background: #e11d48;
  color: #fff;
  font-size: 9px;
  font-style: normal;
  font-weight: 800;
  line-height: 9px;
  box-sizing: content-box;
}

.tabbar__badge:not(:empty) {
  top: 0;
  height: 14px;
  line-height: 14px;
}

/* ---------- Gerak minimal ---------- */
@media (prefers-reduced-motion: reduce) {
  .tabbar--siap .tabbar__indikator,
  .tabbar__ikon,
  .tabbar__item,
  .tabbar__label {
    transition: none;
  }
}
</style>
