<template>
  <label class="kotak-cari">
    <ion-icon class="kotak-cari__ikon" :icon="searchOutline" aria-hidden="true" />
    <input
      class="kotak-cari__input" type="search" :value="modelValue" :placeholder="placeholder" :aria-label="placeholder"
      enterkeyhint="search" @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <button v-if="modelValue" type="button" class="kotak-cari__hapus" aria-label="Hapus pencarian" @click="emit('update:modelValue', '')">
      <ion-icon :icon="closeCircle" />
    </button>
  </label>
</template>

<script setup lang="ts">
/** Kotak pencarian sederhana dengan tombol hapus. */
import { IonIcon } from '@ionic/vue';
import { searchOutline, closeCircle } from 'ionicons/icons';

defineProps<{ modelValue: string; placeholder: string }>();
const emit = defineEmits<{ 'update:modelValue': [string] }>();
</script>

<style scoped>
.kotak-cari { position: relative; display: flex; align-items: center; }
.kotak-cari__ikon { position: absolute; left: 14px; font-size: 20px; color: #434652; pointer-events: none; }
.kotak-cari__input {
  width: 100%; height: 48px; box-sizing: border-box; padding: 0 44px;
  border: 1px solid #c3c6d4; border-radius: 14px; background: #fff;
  font: inherit; font-size: 14px; color: #191c1e; outline: none; -webkit-appearance: none; appearance: none;
}
.kotak-cari__input::-webkit-search-cancel-button { display: none; }
.kotak-cari__input::placeholder { color: rgba(67, 70, 82, 0.7); }
.kotak-cari__input:focus { border-color: #00639a; box-shadow: 0 0 0 1px #00639a; }
.kotak-cari__hapus {
  position: absolute; right: 8px; display: flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; border: 0; background: none; font-size: 20px; color: #94a3b8; cursor: pointer;
}
</style>
