<template>
  <button
    type="button"
    class="lonceng"
    :class="{ 'lonceng--ada': jumlah > 0, 'lonceng--goyang': goyang }"
    :style="{ '--lonceng-warna': warna }"
    :aria-label="jumlah ? `Notifikasi, ${jumlah} belum dibaca` : 'Notifikasi'"
    @click="buka"
  >
    <ion-icon :icon="jumlah ? notifications : notificationsOutline" />
    <Transition name="lonceng-angka">
      <b v-if="jumlah" :key="label" class="lonceng__angka">{{ label }}</b>
    </Transition>
  </button>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonIcon, useIonRouter } from '@ionic/vue';
import { notifications, notificationsOutline } from 'ionicons/icons';
import { useNotifikasi } from '../composables/useNotifikasi';

withDefaults(defineProps<{ warna?: string }>(), { warna: '#003178' });

const ionRouter = useIonRouter();
const { belumDibaca } = useNotifikasi();

const jumlah = computed(() => belumDibaca.value);
const label = computed(() => (jumlah.value > 9 ? '9+' : String(jumlah.value)));

// Lonceng bergoyang singkat saat ada notifikasi baru.
const goyang = ref(false);
watch(jumlah, (baru, lama) => {
  if (baru > (lama ?? 0)) {
    goyang.value = false;
    requestAnimationFrame(() => (goyang.value = true));
    setTimeout(() => (goyang.value = false), 900);
  }
});

function buka() {
  ionRouter.navigate('/notifikasi', 'forward', 'push');
}
</script>

<style scoped>
.lonceng {
  position: relative;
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
  font-size: 24px;
  color: var(--lonceng-warna);
  cursor: pointer;
  transition: background 0.2s ease, transform 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.lonceng:active {
  transform: scale(0.92);
}

.lonceng--ada {
  background: color-mix(in srgb, var(--lonceng-warna) 9%, transparent);
}

.lonceng--goyang ion-icon {
  animation: lonceng-goyang 0.8s ease;
  transform-origin: 50% 8%;
}

.lonceng__angka {
  position: absolute;
  top: 3px;
  right: 2px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border: 2px solid #fff;
  border-radius: 999px;
  background: #e11d48;
  box-sizing: border-box;
  font-size: 10px;
  font-style: normal;
  font-weight: 800;
  line-height: 14px;
  text-align: center;
  color: #fff;
  box-shadow: 0 2px 6px rgba(225, 29, 72, 0.35);
}

.lonceng-angka-enter-active {
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
}

.lonceng-angka-leave-active {
  transition: transform 0.15s ease, opacity 0.15s ease;
}

.lonceng-angka-enter-from,
.lonceng-angka-leave-to {
  opacity: 0;
  transform: scale(0.3);
}

@keyframes lonceng-goyang {
  0%, 100% { transform: rotate(0); }
  15% { transform: rotate(16deg); }
  30% { transform: rotate(-14deg); }
  45% { transform: rotate(10deg); }
  60% { transform: rotate(-6deg); }
  75% { transform: rotate(3deg); }
}

@media (prefers-reduced-motion: reduce) {
  .lonceng--goyang ion-icon {
    animation: none;
  }
}
</style>
