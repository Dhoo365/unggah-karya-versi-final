<template>
  <Teleport to="body">
    <div v-if="modelValue" class="pb" role="dialog" aria-modal="true" :aria-label="judul" @click.self="tutup">
      <div class="pb__lembar">
        <div class="pb__head">
          <div class="pb__teks">
            <small v-if="label" class="pb__label">{{ label }}</small>
            <h2 class="pb__judul">{{ judul }}</h2>
            <p v-if="sub" class="pb__sub">{{ sub }}</p>
          </div>
          <button type="button" class="pb__tutup" aria-label="Tutup" @click="tutup"><ion-icon :icon="closeOutline" /></button>
        </div>
        <slot name="atas" />
        <div class="pb__isi"><slot /></div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
/** Popup lembar bawah sederhana (baca-saja) untuk halaman pimpinan. Tutup: tombol ✕, area gelap, atau Escape. */
import { onBeforeUnmount, watch } from 'vue';
import { IonIcon } from '@ionic/vue';
import { closeOutline } from 'ionicons/icons';

const props = defineProps<{ modelValue: boolean; judul: string; sub?: string; label?: string }>();
const emit = defineEmits<{ 'update:modelValue': [boolean] }>();

const tutup = () => emit('update:modelValue', false);
const tombol = (e: KeyboardEvent) => { if (e.key === 'Escape') tutup(); };

watch(() => props.modelValue, (buka) => {
  if (buka) document.addEventListener('keydown', tombol);
  else document.removeEventListener('keydown', tombol);
});
onBeforeUnmount(() => document.removeEventListener('keydown', tombol));
</script>

<style>
.pb {
  position: fixed; inset: 0; z-index: 30000; display: flex; align-items: flex-end; justify-content: center;
  background: rgba(15, 23, 42, 0.45); font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
  animation: pb-redup 0.18s ease-out;
}
.pb__lembar {
  width: 100%; max-width: 560px; max-height: 88vh; display: flex; flex-direction: column;
  padding: 18px 16px calc(env(safe-area-inset-bottom, 0px) + 18px); border-radius: 22px 22px 0 0; background: #fff;
  animation: pb-naik 0.22s ease-out;
}
.pb__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.pb__teks { min-width: 0; }
.pb__label { display: block; margin-bottom: 2px; font-size: 11px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; color: #00639a; }
.pb__judul { margin: 0; font-size: 18px; line-height: 24px; font-weight: 800; color: #0b2a5b; }
.pb__sub { margin: 2px 0 0; font-size: 12px; color: #64748b; }
.pb__tutup {
  display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; flex: none;
  border: 0; border-radius: 50%; background: #eef2f7; font-size: 22px; color: #334155; cursor: pointer;
}
.pb__isi { overflow-y: auto; margin-top: 6px; padding-right: 6px; scrollbar-gutter: stable; }

/* Unsur isi yang dipakai bersama */
.pb .pb-pilih { display: flex; gap: 8px; overflow-x: auto; margin: 14px 0 4px; padding-bottom: 4px; scrollbar-width: none; }
.pb .pb-chip {
  flex: none; padding: 8px 14px; border: 1px solid #d5dbe5; border-radius: 999px; background: #fff;
  font: inherit; font-size: 12px; font-weight: 700; color: #434652; white-space: nowrap; cursor: pointer;
}
.pb .pb-chip.aktif { border-color: #0b2a5b; background: #0b2a5b; color: #fff; }
.pb .pb-bagian { margin: 16px 0 8px; font-size: 13px; font-weight: 800; color: #0b2a5b; }
.pb .pb-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pb .pb-angka { padding: 10px; border-radius: 12px; background: #f4f6f9; }
.pb .pb-angka b { display: block; font-size: 20px; line-height: 1.1; color: #003178; }
.pb .pb-angka small { display: block; margin-top: 2px; font-size: 11px; color: #64748b; }
.pb .pb-angka--merah b { color: #b91c1c; }
.pb .pb-angka--hijau b { color: #047857; }
.pb .pb-baris { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 0; border-bottom: 1px solid #eef1f5; font-size: 13px; }
.pb .pb-baris:last-child { border-bottom: 0; }
.pb .pb-baris span { color: #64748b; }
.pb .pb-baris b { min-width: 0; text-align: right; overflow-wrap: anywhere; }
.pb .pb-trek { height: 8px; margin-top: 8px; border-radius: 999px; overflow: hidden; background: #e2e6ec; }
.pb .pb-isian { height: 100%; border-radius: 999px; background: #00639a; }
.pb .pb-ket { display: block; margin-top: 5px; font-size: 11px; color: #64748b; }
.pb .pb-status { flex: none; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.pb .pb-status--hijau { background: #d1fae5; color: #047857; }
.pb .pb-status--kuning { background: #fdeab8; color: #7a4f00; }
.pb .pb-status--biru { background: #dbeafe; color: #003178; }
.pb .pb-status--abu { background: #eef2f7; color: #475569; }
.pb .pb-status--merah { background: #fde1de; color: #b91c1c; }
.pb .pb-kartu { padding: 12px; margin-bottom: 8px; border: 1px solid #e6e9ee; border-radius: 14px; }
.pb .pb-kosong { padding: 8px 0; font-size: 13px; color: #64748b; }
.pb .pb-tombol {
  display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 46px; margin-top: 14px;
  border: 0; border-radius: 14px; background: #003178; font: inherit; font-size: 13px; font-weight: 700; color: #fff; cursor: pointer;
}

@keyframes pb-redup { from { opacity: 0; } }
@keyframes pb-naik { from { transform: translateY(40px); opacity: 0.6; } }
@media (prefers-reduced-motion: reduce) { .pb, .pb__lembar { animation: none; } }
</style>
