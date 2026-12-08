<template>
  <header class="app-topbar">
    <div class="app-topbar__brand">
      <button v-if="kembali" class="app-topbar__kembali" type="button" aria-label="Kembali" @click="$emit('kembali')">
        <ion-icon :icon="arrowBack" />
      </button>
      <button v-else-if="peran" class="app-topbar__menu" type="button" aria-label="Buka menu" @click="bukaMenuSamping(peran)">
        <ion-icon :icon="menuOutline" />
      </button>
      <div v-else class="app-topbar__logo logo-wadah"><LogoSikarya varian="ubin" ukuran="100%" /></div>
      <div class="app-topbar__teks">
        <h1 class="app-topbar__judul">{{ judul }}</h1>
        <p v-if="subjudul" class="app-topbar__sub">
          <i class="app-topbar__titik" aria-hidden="true"></i>{{ subjudul }}
        </p>
      </div>
    </div>

    <div class="app-topbar__aksi">
      <slot />
      <TombolNotifikasi v-if="notifikasi" />
      <slot name="akhir" />
    </div>
  </header>
</template>

<script setup lang="ts">
/**
 * Header seragam untuk halaman utama (tab) semua role:
 * logo SIKARYA • judul + subjudul • tombol aksi (slot) • lonceng notifikasi.
 * Tombol aksi tambahan memakai kelas `app-topbar__btn` agar bentuknya sama.
 */
import { IonIcon } from '@ionic/vue';
import { arrowBack, menuOutline } from 'ionicons/icons';
import { bukaMenuSamping, type PeranMenu } from '../composables/useMenuSamping';
import LogoSikarya from './LogoSikarya.vue';
import TombolNotifikasi from './TombolNotifikasi.vue';

withDefaults(
  defineProps<{ judul?: string; subjudul?: string; notifikasi?: boolean; kembali?: boolean; peran?: PeranMenu }>(),
  { judul: 'SIKARYA Dikda Sulut', subjudul: '', notifikasi: true, kembali: false },
);
defineEmits<{ kembali: [] }>();
</script>

<style scoped>
.app-topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 60px;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 14px 10px 16px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: saturate(1.4) blur(10px);
  -webkit-backdrop-filter: saturate(1.4) blur(10px);
  border-bottom: 1px solid #e3e7ee;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.app-topbar__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.app-topbar__menu {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 1px solid #e3e7ee;
  border-radius: 12px;
  background: #f2f5fa;
  font-size: 24px;
  color: #003178;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.app-topbar__menu:active { transform: scale(0.94); }

.app-topbar__logo {
  flex: none;
  width: 38px;
  height: 38px;
}

.app-topbar__teks {
  min-width: 0;
}

.app-topbar__judul {
  margin: 0;
  overflow: hidden;
  font-size: 17px;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.2px;
  color: #003178;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.app-topbar__sub {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 2px 0 0;
  overflow: hidden;
  font-size: 12px;
  font-weight: 600;
  color: #5b6474;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.app-topbar__titik {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f5a300;
}

.app-topbar__aksi {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
}

.app-topbar__kembali,
.app-topbar__aksi :slotted(.app-topbar__btn) {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: transparent;
  font-size: 23px;
  color: #003178;
  cursor: pointer;
  transition: background-color 0.18s ease, transform 0.12s ease;
}

.app-topbar__kembali {
  margin-left: -8px;
}

.app-topbar__kembali:active,
.app-topbar__aksi :slotted(.app-topbar__btn:active) {
  background: #e8eef8;
  transform: scale(0.94);
}

.app-topbar__aksi :slotted(.app-topbar__avatar) {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-left: 4px;
  padding: 0;
  border: 2px solid #dbe6f7;
  border-radius: 50%;
  background: #e8f0fc;
  font-size: 13px;
  font-weight: 800;
  color: #003178;
  cursor: pointer;
}

@media (hover: hover) {
  .app-topbar__kembali:hover,
  .app-topbar__aksi :slotted(.app-topbar__btn:hover) {
    background: #f0f4fa;
  }
}
</style>
