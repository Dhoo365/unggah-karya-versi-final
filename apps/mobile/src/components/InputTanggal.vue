<template>
  <div class="it-wrap">
  <button
    type="button"
    class="it"
    :class="{ 'it--kosong': !modelValue, 'it--galat': galat }"
    :disabled="disabled"
    @click="buka = true"
  >
    <ion-icon :icon="jenis === 'jam' ? timeOutline : calendarOutline" class="it__ikon" />
    <span class="it__teks">{{ tampil }}</span>
  </button>

  <ion-modal :is-open="buka" class="it-modal" @didDismiss="buka = false">
    <div class="it-kotak">
      <p class="it-judul">{{ judul || (jenis === 'jam' ? 'Pilih jam (WITA)' : 'Pilih tanggal') }}</p>
      <ion-datetime
        v-if="jenis === 'tanggal'"
        presentation="date"
        locale="id-ID"
        :first-day-of-week="1"
        :value="modelValue || undefined"
        :min="min"
        :max="max"
        @ionChange="pilih"
      />
      <ion-datetime
        v-else
        presentation="time"
        locale="id-ID"
        hour-cycle="h23"
        :value="nilaiJam"
        @ionChange="pilih"
      />
      <div class="it-aksi">
        <button v-if="modelValue && bolehKosong" type="button" class="it-btn it-btn--hapus" @click="setel('')">Kosongkan</button>
        <span class="it-spasi"></span>
        <button type="button" class="it-btn" @click="buka = false">Selesai</button>
      </div>
    </div>
  </ion-modal>
  </div>
</template>

<script setup lang="ts">
/**
 * Pemilih tanggal / jam berbentuk kalender.
 *  - jenis="tanggal": v-model "YYYY-MM-DD", tampil "dd/mm/yyyy".
 *  - jenis="jam"    : v-model "HH:MM" (24 jam), tampil "HH.MM WITA".
 */
import { computed, ref } from 'vue';
import { IonModal, IonDatetime, IonIcon } from '@ionic/vue';
import { calendarOutline, timeOutline } from 'ionicons/icons';

const props = withDefaults(
  defineProps<{
    modelValue: string;
    jenis?: 'tanggal' | 'jam';
    min?: string;
    max?: string;
    disabled?: boolean;
    galat?: boolean;
    judul?: string;
    placeholder?: string;
    bolehKosong?: boolean;
  }>(),
  { jenis: 'tanggal', bolehKosong: true },
);
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>();

const buka = ref(false);

const tampil = computed(() => {
  const v = props.modelValue;
  if (!v) return props.placeholder || (props.jenis === 'jam' ? 'Pilih jam' : 'dd/mm/yyyy');
  if (props.jenis === 'jam') return `${v.replace(':', '.')} WITA`;
  const [y, m, d] = v.split('-');
  return `${d}/${m}/${y}`;
});

// ion-datetime presentation="time" butuh tanggal lengkap; tanggal apa pun cukup.
const nilaiJam = computed(() => `2000-01-01T${props.modelValue || '23:59'}:00`);

function setel(v: string) {
  emit('update:modelValue', v);
  buka.value = false;
}

function pilih(e: CustomEvent) {
  const v = e.detail.value as string | string[] | null | undefined;
  const s = Array.isArray(v) ? v[0] : v;
  if (!s) return;
  if (props.jenis === 'jam') {
    const m = /T(\d{2}:\d{2})/.exec(s) ?? /^(\d{2}:\d{2})/.exec(s);
    if (m) emit('update:modelValue', m[1]);
    return;
  }
  setel(s.slice(0, 10));
}
</script>

<style scoped>
.it-wrap { min-width: 0; }
.it {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid #d5dbe5;
  border-radius: 10px;
  background: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  text-align: left;
  cursor: pointer;
}
.it:disabled { opacity: 0.6; cursor: not-allowed; background: #f1f5f9; }
.it--kosong .it__teks { color: #94a3b8; font-weight: 500; }
.it--galat { border-color: #dc2626; }
.it__ikon { flex: none; font-size: 16px; color: #003178; }
.it__teks { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

.it-modal {
  --width: min(340px, 92vw);
  --height: fit-content;
  --border-radius: 18px;
}
.it-kotak { padding: 14px 12px 12px; background: #fff; }
.it-judul { margin: 0 4px 6px; font-size: 14px; font-weight: 800; color: #0f172a; }
.it-kotak ion-datetime { --background: #fff; width: 100%; max-width: 100%; }
.it-aksi { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
.it-spasi { flex: 1; }
.it-btn {
  padding: 9px 16px;
  border: 0;
  border-radius: 10px;
  background: #003178;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
}
.it-btn--hapus { background: #f1f5f9; color: #475569; }
</style>
