<template>
  <ion-page>
    <ion-content :fullscreen="true" class="notif-content">
      <ion-refresher slot="fixed" @ionRefresh="segarkan($event)">
        <ion-refresher-content pulling-text="Tarik untuk memuat ulang" refreshing-spinner="crescent" />
      </ion-refresher>

      <div class="notif">
        <header class="kepala">
          <button class="kepala__kembali" type="button" aria-label="Kembali" @click="kembali">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <div class="kepala__teks">
            <h1>Notifikasi</h1>
            <small>{{ belum ? `${belum} belum dibaca` : 'Semua sudah dibaca' }}</small>
          </div>
          <button class="kepala__aksi" type="button" :disabled="!belum" @click="tandaiSemua">
            <ion-icon :icon="checkmarkDoneOutline" /> Tandai semua
          </button>
        </header>

        <div class="saring" role="tablist">
          <button
            v-for="s in saringan"
            :key="s.key"
            type="button"
            role="tab"
            class="saring__item"
            :class="{ 'saring__item--aktif': filter === s.key }"
            :aria-selected="filter === s.key"
            @click="filter = s.key"
          >
            {{ s.label }}<b v-if="s.key === 'belum' && belum" class="saring__jumlah">{{ belum }}</b>
          </button>
        </div>

        <!-- Fitur belum aktif (migrasi belum dijalankan) -->
        <div v-if="belumAktif" class="kosong">
          <span class="kosong__ikon kosong__ikon--kuning"><ion-icon :icon="constructOutline" /></span>
          <b>Notifikasi belum aktif</b>
          <p>Admin perlu menjalankan pembaruan database notifikasi terlebih dahulu.</p>
        </div>

        <!-- Memuat -->
        <div v-else-if="memuat && !daftar.length" class="rangka">
          <div v-for="i in 5" :key="i" class="rangka__baris">
            <span class="rangka__bulat"></span>
            <span class="rangka__teks"><i></i><i></i></span>
          </div>
        </div>

        <!-- Kosong -->
        <div v-else-if="!tampil.length" class="kosong">
          <span class="kosong__ikon"><ion-icon :icon="notificationsOffOutline" /></span>
          <b>{{ filter === 'belum' ? 'Tidak ada notifikasi baru' : 'Belum ada notifikasi' }}</b>
          <p>Kabar tentang akun, karya, penilaian, dan pengumuman lomba akan muncul di sini.</p>
        </div>

        <!-- Daftar per kelompok waktu -->
        <template v-else>
          <section v-for="g in kelompok" :key="g.label" class="grup">
            <h2 class="grup__judul">{{ g.label }}</h2>
            <TransitionGroup name="notif-item" tag="div" class="grup__isi">
              <article
                v-for="n in g.isi"
                :key="n.id"
                class="item"
                :class="{ 'item--baru': !n.dibaca }"
                role="button"
                tabindex="0"
                @click="buka(n)"
                @keyup.enter="buka(n)"
              >
                <span class="item__ikon" :class="'item__ikon--' + n.jenis"><ion-icon :icon="ikon[n.jenis]" /></span>
                <div class="item__teks">
                  <b>{{ n.judul }}</b>
                  <p v-if="n.pesan">{{ n.pesan }}</p>
                  <small>{{ waktuRelatif(n.waktu) }}</small>
                </div>
                <i v-if="!n.dibaca" class="item__titik" aria-label="Belum dibaca"></i>
                <button class="item__menu" type="button" aria-label="Opsi" @click.stop="opsi(n)">
                  <ion-icon :icon="ellipsisVertical" />
                </button>
              </article>
            </TransitionGroup>
          </section>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { IonPage, IonContent, IonIcon, IonRefresher, IonRefresherContent, useIonRouter, onIonViewWillEnter } from '@ionic/vue';
import {
  arrowBackOutline,
  checkmarkDoneOutline,
  notificationsOffOutline,
  constructOutline,
  ellipsisVertical,
  informationCircleOutline,
  checkmarkCircleOutline,
  alertCircleOutline,
  closeCircleOutline,
} from 'ionicons/icons';
import { useRouter } from 'vue-router';

import { useGuruAksi } from '../composables/useGuruAksi';
import { useNotifikasi } from '../composables/useNotifikasi';
import {
  ambilNotifikasi, tandaiDibaca, hapusNotifikasi, FiturBelumAktif,
  type Notifikasi, type JenisNotifikasi,
} from '../services/notifikasiService';
import { supabase } from '../lib/supabase';

const ionRouter = useIonRouter();
const router = useRouter();
const { toast, pilihMenu } = useGuruAksi();
const { masukBaru, setBelumDibaca } = useNotifikasi();

const ikon: Record<JenisNotifikasi, string> = {
  info: informationCircleOutline,
  sukses: checkmarkCircleOutline,
  peringatan: alertCircleOutline,
  bahaya: closeCircleOutline,
};

const daftar = ref<Notifikasi[]>([]);
const memuat = ref(true);
const belumAktif = ref(false);
const filter = ref<'semua' | 'belum'>('semua');

const belum = computed(() => daftar.value.filter((n) => !n.dibaca).length);
watch(belum, (n) => setBelumDibaca(n));

const saringan = [
  { key: 'semua' as const, label: 'Semua' },
  { key: 'belum' as const, label: 'Belum dibaca' },
];

async function muat() {
  memuat.value = true;
  try {
    daftar.value = await ambilNotifikasi();
    belumAktif.value = false;
    masukBaru.value = [];
  } catch (e) {
    if (e instanceof FiturBelumAktif) belumAktif.value = true;
    else toast(e instanceof Error ? e.message : 'Gagal memuat notifikasi.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

// Notifikasi realtime yang datang saat halaman terbuka langsung masuk ke daftar.
watch(masukBaru, (baru) => {
  const ada = new Set(daftar.value.map((n) => n.id));
  const tambahan = baru.filter((n) => !ada.has(n.id));
  if (tambahan.length) daftar.value = [...tambahan, ...daftar.value];
});

async function segarkan(e: CustomEvent) {
  await muat();
  (e.target as HTMLIonRefresherElement | null)?.complete();
}

const tampil = computed(() => (filter.value === 'belum' ? daftar.value.filter((n) => !n.dibaca) : daftar.value));

/** Kelompokkan per waktu: Hari ini / Kemarin / 7 hari terakhir / Lebih lama. */
const kelompok = computed(() => {
  const awalHari = new Date();
  awalHari.setHours(0, 0, 0, 0);
  const t0 = awalHari.getTime();
  const grup = [
    { label: 'Hari ini', isi: [] as Notifikasi[], min: t0 },
    { label: 'Kemarin', isi: [] as Notifikasi[], min: t0 - 86400000 },
    { label: '7 hari terakhir', isi: [] as Notifikasi[], min: t0 - 7 * 86400000 },
    { label: 'Lebih lama', isi: [] as Notifikasi[], min: -Infinity },
  ];
  for (const n of tampil.value) {
    const t = new Date(n.waktu).getTime();
    grup.find((g) => t >= g.min)!.isi.push(n);
  }
  return grup.filter((g) => g.isi.length);
});

function waktuRelatif(iso: string) {
  const detik = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (detik < 60) return 'Baru saja';
  if (detik < 3600) return `${Math.floor(detik / 60)} menit lalu`;
  if (detik < 86400) return `${Math.floor(detik / 3600)} jam lalu`;
  if (detik < 7 * 86400) return `${Math.floor(detik / 86400)} hari lalu`;
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

async function tandai(n: Notifikasi) {
  if (n.dibaca) return;
  n.dibaca = true; // langsung di layar
  try {
    await tandaiDibaca(n.id);
  } catch {
    n.dibaca = false;
  }
}

async function buka(n: Notifikasi) {
  await tandai(n);
  if (n.tautan && router.resolve(n.tautan).matched.length) ionRouter.navigate(n.tautan, 'forward', 'push');
}

async function tandaiSemua() {
  const sebelum = daftar.value.map((n) => n.dibaca);
  daftar.value.forEach((n) => (n.dibaca = true));
  try {
    await tandaiDibaca();
    toast('Semua notifikasi ditandai dibaca.', 'success');
  } catch (e) {
    daftar.value.forEach((n, i) => (n.dibaca = sebelum[i]));
    toast(e instanceof Error ? e.message : 'Gagal menandai notifikasi.', 'danger');
  }
}

async function opsi(n: Notifikasi) {
  const p = await pilihMenu(n.judul, [
    ...(n.dibaca ? [] : [{ text: 'Tandai sudah dibaca', value: 'baca' }]),
    { text: 'Hapus notifikasi', value: 'hapus', danger: true },
  ]);
  if (p === 'baca') await tandai(n);
  if (p === 'hapus') {
    const simpan = daftar.value;
    daftar.value = daftar.value.filter((x) => x.id !== n.id);
    try {
      await hapusNotifikasi(n.id);
    } catch (e) {
      daftar.value = simpan;
      toast(e instanceof Error ? e.message : 'Gagal menghapus notifikasi.', 'danger');
    }
  }
}

/** Kembali; jika dibuka langsung, ke beranda sesuai peran. */
async function kembali() {
  if (ionRouter.canGoBack()) return ionRouter.back();
  const { data } = await supabase.rpc('peran_saya');
  const beranda: Record<string, string> = {
    siswa: '/berandasiswa', guru: '/berandaguru', admin: '/beranda', juri: '/berandajuri', pimpinan: '/eksekutif',
  };
  ionRouter.navigate(beranda[String(data)] ?? '/', 'back', 'replace');
}
</script>

<style scoped>
.notif-content {
  --background: #f7f9fb;
}

.notif {
  min-height: 100%;
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 24px);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

/* ---------- Kepala ---------- */
.kepala {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 14px 12px;
  background: rgba(255, 255, 255, 0.92);
  -webkit-backdrop-filter: blur(16px);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid #e5e8ee;
}

.kepala__kembali {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: #f0f3f8;
  font-size: 20px;
  color: #003178;
  cursor: pointer;
}

.kepala__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.kepala__teks h1 {
  margin: 0;
  font-size: 19px;
  font-weight: 800;
  color: #003178;
}

.kepala__teks small {
  font-size: 12px;
  color: #64748b;
}

.kepala__aksi {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 10px;
  border: 0;
  border-radius: 10px;
  background: #e6efff;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  color: #003178;
  cursor: pointer;
}

.kepala__aksi:disabled {
  opacity: 0.45;
  cursor: default;
}

/* ---------- Saringan ---------- */
.saring {
  display: flex;
  gap: 8px;
  padding: 14px 16px 4px;
}

.saring__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1px solid #d8dee8;
  border-radius: 999px;
  background: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}

.saring__item--aktif {
  border-color: #003178;
  background: #003178;
  color: #fff;
}

.saring__jumlah {
  min-width: 18px;
  padding: 1px 6px;
  border-radius: 999px;
  background: #e11d48;
  font-size: 11px;
  color: #fff;
  text-align: center;
}

/* ---------- Kelompok & item ---------- */
.grup {
  padding: 10px 16px 0;
}

.grup__judul {
  margin: 8px 2px 8px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #94a3b8;
}

.grup__isi {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.item {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 8px 12px 12px;
  border: 1px solid #e5e8ee;
  border-radius: 16px;
  background: #fff;
  cursor: pointer;
  transition: background 0.25s ease, border-color 0.25s ease, transform 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.item--baru {
  border-color: #cfe0ff;
  background: linear-gradient(90deg, #f1f6ff, #fff 70%);
}

.item:active {
  transform: scale(0.985);
}

.item__ikon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  font-size: 21px;
}

.item__ikon--info { background: #e6efff; color: #0b57d0; }
.item__ikon--sukses { background: #e3f6ea; color: #1b7a3d; }
.item__ikon--peringatan { background: #fff4d6; color: #8a5a00; }
.item__ikon--bahaya { background: #fde8e8; color: #b3261e; }

.item__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.item__teks b {
  font-size: 14px;
  line-height: 19px;
  font-weight: 600;
  color: #334155;
}

.item--baru .item__teks b {
  font-weight: 800;
  color: #0f1d3a;
}

.item__teks p {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  font-size: 13px;
  line-height: 19px;
  color: #475569;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.item__teks small {
  font-size: 11px;
  color: #94a3b8;
}

.item__titik {
  position: absolute;
  top: 14px;
  right: 38px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e11d48;
  box-shadow: 0 0 0 3px #fde4ea;
}

.item__menu {
  display: flex;
  flex: none;
  padding: 4px;
  border: 0;
  background: transparent;
  font-size: 18px;
  color: #94a3b8;
  cursor: pointer;
}

/* Masuk / keluar item (ringan: opacity + transform) */
.notif-item-enter-active,
.notif-item-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.notif-item-enter-from {
  opacity: 0;
  transform: translateY(-8px);
}

.notif-item-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

/* ---------- Kosong & rangka memuat ---------- */
.kosong {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin: 48px 24px 0;
  text-align: center;
}

.kosong__ikon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 72px;
  height: 72px;
  margin-bottom: 8px;
  border-radius: 24px;
  background: #e6efff;
  font-size: 34px;
  color: #003178;
}

.kosong__ikon--kuning {
  background: #fff4d6;
  color: #8a5a00;
}

.kosong b {
  font-size: 16px;
  font-weight: 800;
}

.kosong p {
  max-width: 280px;
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: #64748b;
}

.rangka {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
}

.rangka__baris {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #e5e8ee;
}

.rangka__bulat,
.rangka__teks i {
  background: linear-gradient(90deg, #eef1f6 25%, #f7f9fc 50%, #eef1f6 75%);
  background-size: 200% 100%;
  animation: rangka-kilau 1.2s linear infinite;
}

.rangka__bulat {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: 12px;
}

.rangka__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  padding-top: 4px;
}

.rangka__teks i {
  height: 10px;
  border-radius: 6px;
}

.rangka__teks i:first-child {
  width: 70%;
}

.rangka__teks i:last-child {
  width: 45%;
}

@keyframes rangka-kilau {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}

@media (prefers-reduced-motion: reduce) {
  .rangka__bulat,
  .rangka__teks i {
    animation: none;
  }

  .notif-item-enter-active,
  .notif-item-leave-active {
    transition: none;
  }
}
</style>
