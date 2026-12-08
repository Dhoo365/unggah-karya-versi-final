<template>
  <Teleport to="body">
    <Transition name="lg-fade">
      <div v-if="src" class="lg" role="dialog" aria-modal="true" :aria-label="judul || 'Lihat gambar'" @click="tutup">
        <div class="lg__atas" @click.stop>
          <span class="lg__judul">{{ judul }}</span>
          <a class="lg__tombol" :href="src" target="_blank" rel="noopener" aria-label="Buka di tab baru">
            <ion-icon :icon="openOutline" />
          </a>
          <button class="lg__tombol" type="button" aria-label="Tutup" @click="tutup">
            <ion-icon :icon="closeOutline" />
          </button>
        </div>
        <img class="lg__img" :src="src" :alt="judul || 'Gambar'" @click.stop />
        <p class="lg__bantu">Ketuk di luar gambar untuk menutup</p>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
/** Penampil gambar layar penuh (mis. poster lomba). Tampil bila `src` terisi. */
import { onBeforeUnmount, watch } from 'vue';
import { IonIcon } from '@ionic/vue';
import { closeOutline, openOutline } from 'ionicons/icons';

const props = defineProps<{ src: string; judul?: string }>();
const emit = defineEmits<{ (e: 'tutup'): void }>();

const tutup = () => emit('tutup');

// Tombol kembali Android / Esc menutup penampil.
const tanganiKembali = (e: Event) => {
  (e as CustomEvent).detail?.register?.(200, tutup);
};
const tanganiEsc = (e: KeyboardEvent) => {
  if (e.key === 'Escape') tutup();
};
watch(
  () => props.src,
  (v) => {
    if (v) {
      document.addEventListener('ionBackButton', tanganiKembali);
      document.addEventListener('keydown', tanganiEsc);
    } else {
      document.removeEventListener('ionBackButton', tanganiKembali);
      document.removeEventListener('keydown', tanganiEsc);
    }
  },
);
onBeforeUnmount(() => {
  document.removeEventListener('ionBackButton', tanganiKembali);
  document.removeEventListener('keydown', tanganiEsc);
});
</script>

<style scoped>
.lg {
  position: fixed;
  inset: 0;
  z-index: 30000;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: calc(env(safe-area-inset-top) + 56px) 16px calc(env(safe-area-inset-bottom) + 20px);
  background: rgba(8, 15, 30, 0.92);
}
.lg__atas {
  position: absolute;
  top: calc(env(safe-area-inset-top) + 10px);
  left: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.lg__judul {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 700;
  color: #fff;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.lg__tombol {
  display: grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  font-size: 20px;
  color: #fff;
  cursor: pointer;
}
.lg__img {
  max-width: 100%;
  max-height: 100%;
  min-height: 0;
  border-radius: 10px;
  object-fit: contain;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
}
.lg__bantu { margin: 0; font-size: 11px; color: rgba(255, 255, 255, 0.6); }
.lg-fade-enter-active,
.lg-fade-leave-active { transition: opacity 0.18s ease; }
.lg-fade-enter-from,
.lg-fade-leave-to { opacity: 0; }
</style>
