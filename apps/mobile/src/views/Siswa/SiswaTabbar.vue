<template>
  <ion-footer class="ion-no-border">
    <nav class="bottom-nav" aria-label="Navigasi Utama">
      <button
        v-for="t in tabs"
        :key="t.to"
        type="button"
        class="bottom-nav__item"
        :class="{ 'bottom-nav__item--active': aktif(t) }"
        :aria-current="aktif(t) ? 'page' : undefined"
        @click="pindah(t)"
      >
        <span class="bottom-nav__pill">
          <ion-icon :icon="aktif(t) ? t.iconActive : t.icon" />
        </span>
        <small>{{ t.label }}</small>
      </button>
    </nav>
  </ion-footer>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router';
import { IonFooter, IonIcon, useIonRouter } from '@ionic/vue';
import {
  homeOutline,
  home,
  cloudUploadOutline,
  cloudUpload,
  folderOutline,
  folder,
  personOutline,
  person,
} from 'ionicons/icons';
import { SISWA_ROUTES } from '../../composables/useSiswaAksi';

const route = useRoute();
const ionRouter = useIonRouter();

interface Tab {
  label: string;
  to: string;
  icon: string;
  iconActive: string;
  /** Halaman lain yang juga menandai tab ini aktif. */
  juga?: string[];
}

const tabs: Tab[] = [
  { label: 'Beranda', to: SISWA_ROUTES.beranda, icon: homeOutline, iconActive: home },
  { label: 'Unggah Karya', to: SISWA_ROUTES.unggah, icon: cloudUploadOutline, iconActive: cloudUpload },
  { label: 'Karya Saya', to: SISWA_ROUTES.hasil, icon: folderOutline, iconActive: folder, juga: [SISWA_ROUTES.validasi, '/validasisertifikat'] },
  { label: 'Profil', to: SISWA_ROUTES.profil, icon: personOutline, iconActive: person, juga: [SISWA_ROUTES.ubahSandi] },
];

const aktif = (t: Tab) => route.path === t.to || !!t.juga?.includes(route.path);

function pindah(t: Tab) {
  if (route.path === t.to) return;
  // Tab utama: ganti halaman tanpa menumpuk riwayat.
  ionRouter.navigate(t.to, 'root', 'replace');
}
</script>

<style scoped>
.bottom-nav {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 8px 8px calc(env(safe-area-inset-bottom, 0px) + 8px);
  background: #fff;
  border-top: 1px solid #dfe2e8;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.04);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
}

.bottom-nav__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: #50545d;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.bottom-nav__item:active {
  transform: scale(0.95);
}

.bottom-nav__pill {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 30px;
  border-radius: 999px;
  transition: background 0.15s ease, color 0.15s ease;
}

.bottom-nav__pill ion-icon {
  font-size: 20px;
}

.bottom-nav__item small {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
}

.bottom-nav__item--active {
  color: #003178;
}

.bottom-nav__item--active .bottom-nav__pill {
  background: #38a3f1;
  color: #fff;
}

.bottom-nav__item--active small {
  font-weight: 800;
}
</style>
