<template>
  <section v-if="daftar.length" ref="akar" class="pt" aria-label="Pengumuman terbaru">
    <div class="pt__kepala">
      <h2><ion-icon :icon="megaphoneOutline" /> Pengumuman</h2>
      <button type="button" class="pt__semua" @click="buka()">Lihat semua <ion-icon :icon="chevronForwardOutline" /></button>
    </div>
    <button v-for="p in daftar" :key="p.id" type="button" class="pt__item" @click="buka(p.id)">
      <span class="pt__ikon"><ion-icon :icon="p.tautanRapat ? videocamOutline : p.lampiran ? documentTextOutline : megaphoneOutline" /></span>
      <span class="pt__teks">
        <b>{{ p.judul }}</b>
        <small>{{ fmtTanggal(p.waktu) }}<template v-if="baru(p.waktu)"> • <i>Baru</i></template></small>
      </span>
      <ion-icon class="pt__panah" :icon="chevronForwardOutline" />
    </button>
  </section>
  <span v-else ref="akar" hidden></span>
</template>

<script setup lang="ts">
/**
 * Ringkasan 2 pengumuman terbaru untuk beranda siswa, juri, dan pimpinan.
 * Isi sudah disaring RLS sesuai penerima (migrasi 28). Tersembunyi bila kosong.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { IonIcon, useIonRouter } from '@ionic/vue';
import { megaphoneOutline, chevronForwardOutline, videocamOutline, documentTextOutline } from 'ionicons/icons';
import { ambilPengumumanGuru, type PengumumanGuru } from '../services/guruService';
import { fmtTanggal } from '../lib/tanggal';
import { hariIniWita } from '../lib/tahapanLomba';

const props = defineProps<{ /** Halaman daftar lengkap, mis. '/juripengumuman'. */ ke: string }>();

const ionRouter = useIonRouter();
const daftar = ref<PengumumanGuru[]>([]);
const akar = ref<HTMLElement | null>(null);

const baru = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 24 * 3600 * 1000;

async function muat() {
  try {
    const hariIni = hariIniWita();
    daftar.value = (await ambilPengumumanGuru()).filter((p) => !p.tampilSampai || p.tampilSampai >= hariIni).slice(0, 2);
  } catch (e) {
    console.error(e); // bagian pelengkap: diam saja bila gagal
  }
}

function buka(id?: number) {
  ionRouter.navigate(id ? `${props.ke}?id=${id}` : props.ke, 'forward', 'push');
}

// Ionic menyimpan halaman: muat ulang setiap kali halaman induk dibuka lagi.
let halaman: Element | null = null;
onMounted(() => {
  muat();
  halaman = akar.value?.closest('.ion-page') ?? null;
  halaman?.addEventListener('ionViewWillEnter', muat);
});
onBeforeUnmount(() => halaman?.removeEventListener('ionViewWillEnter', muat));
</script>

<style scoped>
.pt { display: flex; flex-direction: column; gap: 8px; margin: 4px 0 18px; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; }
.pt__kepala { display: flex; align-items: center; justify-content: space-between; }
.pt__kepala h2 { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 17px; font-weight: 800; color: #191c1e; }
.pt__kepala h2 ion-icon { font-size: 18px; color: #b45309; }
.pt__semua { display: inline-flex; align-items: center; gap: 2px; padding: 0; border: 0; background: none; font: inherit; font-size: 12.5px; font-weight: 700; color: #003178; cursor: pointer; }
.pt__item { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px; border: 1px solid #f3d98a; border-radius: 14px; background: #fffbf0; font: inherit; text-align: left; cursor: pointer; }
.pt__ikon { display: grid; flex: none; place-items: center; width: 36px; height: 36px; border-radius: 10px; background: #fff1c9; font-size: 18px; color: #b45309; }
.pt__teks { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.pt__teks b { overflow: hidden; font-size: 13.5px; line-height: 18px; color: #191c1e; text-overflow: ellipsis; white-space: nowrap; }
.pt__teks small { font-size: 11.5px; color: #64748b; }
.pt__teks i { font-style: normal; font-weight: 700; color: #047857; }
.pt__panah { flex: none; font-size: 16px; color: #94a3b8; }
</style>
