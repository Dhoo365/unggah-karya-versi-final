<template>
  <Transition name="ad-latar">
    <div v-if="menuSamping.terbuka" class="ad-latar" @click="tutup"></div>
  </Transition>
  <Transition name="ad-laci">
    <aside v-if="menuSamping.terbuka" class="ad" role="dialog" aria-modal="true" :aria-label="'Menu ' + k.label">
      <!-- Profil -->
      <div class="ad__kepala">
        <button class="ad__tutup" type="button" aria-label="Tutup menu" @click="tutup">
          <ion-icon :icon="closeOutline" />
        </button>
        <div class="ad__avatar">{{ profil ? inisialNama(profil.nama) : '•' }}</div>
        <strong class="ad__nama">{{ profil?.nama || k.label }}</strong>
        <span class="ad__unit">{{ profil?.sub || k.portal }}</span>
        <dl v-if="profil?.data.length" class="ad__data">
          <div v-for="d in profil.data" :key="d.label"><dt>{{ d.label }}</dt><dd>{{ d.nilai }}</dd></div>
        </dl>
        <button class="ad__profil" type="button" @click="bukaProfil">
          <ion-icon :icon="personCircleOutline" /> Lihat &amp; ubah profil
          <ion-icon class="ad__panah" :icon="chevronForwardOutline" />
        </button>
      </div>

      <nav class="ad__nav">
        <template v-for="g in k.grup" :key="g.judul">
          <p class="ad__grup">{{ g.judul }}</p>
          <a
            v-for="m in g.menu"
            :key="m.label"
            href="#"
            class="ad__item"
            :class="{ 'ad__item--on': aktif(m) }"
            @click.prevent="pilih(m)"
          >
            <span class="ad__ikon" :class="'ad__ikon--' + (m.warna ?? 'biru')"><ion-icon :icon="m.icon" /></span>
            <span class="ad__teks">
              <b>{{ m.label }}</b>
              <small>{{ m.ket }}</small>
            </span>
            <i v-if="m.notif && belumDibaca" class="ad__jumlah">{{ belumDibaca > 99 ? '99+' : belumDibaca }}</i>
          </a>
        </template>
      </nav>

      <div class="ad__kaki">
        <div class="ad__versi"><span>{{ k.portal }}</span><b>SIKARYA</b></div>
        <button class="ad__keluar" type="button" @click="keluar">
          <ion-icon :icon="logOutOutline" /> {{ k.keluar }}
        </button>
      </div>
    </aside>
  </Transition>
</template>

<script setup lang="ts">
/**
 * Menu samping semua peran (satu komponen, isi menurut peran).
 * Dipasang sekali di App.vue dan dibuka lewat <AvatarAkun> di pojok kanan atas.
 */
import { computed, watch } from 'vue';
import { IonIcon, useBackButton, useIonRouter } from '@ionic/vue';
import { useRoute } from 'vue-router';
import { closeOutline, personCircleOutline, chevronForwardOutline, logOutOutline } from 'ionicons/icons';
import { menuSamping, profilMenu, tutupMenuSamping, inisialNama, type PeranMenu } from '../composables/useMenuSamping';
import { buatMenuPeran, type MenuItem } from '../composables/menuPeran';
import { useNotifikasi } from '../composables/useNotifikasi';
import { transisiTab } from '../composables/transisiHalaman';

const props = defineProps<{ peran: PeranMenu }>();

const route = useRoute();
const ionRouter = useIonRouter();
const { belumDibaca } = useNotifikasi();

// Dipanggil sekali saat komponen dibuat (App.vue memberi :key per peran).
const k = buatMenuPeran(props.peran);
const profil = computed(() => profilMenu(props.peran));

const aktif = (m: MenuItem) => !!m.to && route.path === m.to;

function tutup() {
  tutupMenuSamping();
}

function pilih(m: MenuItem) {
  tutup();
  if (m.aksi) return void m.aksi();
  if (!m.to || aktif(m)) return;
  if (m.tab) ionRouter.navigate(m.to, 'root', 'replace', transisiTab);
  else k.buka(m.to, m.label);
}

/** Tombol "Lihat & ubah profil": pakai item menu profil agar perilakunya sama (tab / halaman biasa). */
function bukaProfil() {
  const m = k.grup.flatMap((g) => g.menu).find((x) => x.to === k.profil);
  pilih(m ?? { label: 'Profil', ket: '', icon: '', to: k.profil });
}

function keluar() {
  tutup();
  void k.aksiKeluar();
}

// Tutup otomatis saat pindah halaman.
watch(() => route.path, tutup);

// Tombol kembali Android menutup menu lebih dulu.
useBackButton(150, (lanjut) => {
  if (menuSamping.terbuka) tutup();
  else lanjut();
});
</script>

<style scoped>
.ad-latar {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(15, 23, 42, 0.45);
}

.ad {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 1001;
  display: flex;
  flex-direction: column;
  width: min(320px, 86vw);
  box-sizing: border-box;
  background: #f7f9fb;
  box-shadow: -12px 0 28px rgba(15, 23, 42, 0.2);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

/* Profil */
.ad__kepala {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: calc(env(safe-area-inset-top, 0px) + 18px) 18px 16px;
  background: linear-gradient(135deg, #003178 0%, #0d47a1 100%);
  color: #fff;
}

.ad__tutup {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + 12px);
  right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border: 0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 20px;
  color: #fff;
  cursor: pointer;
}

.ad__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: 3px solid rgba(255, 255, 255, 0.35);
  border-radius: 50%;
  background: #e8f0fc;
  font-size: 19px;
  font-weight: 800;
  color: #003178;
}

.ad__nama {
  margin-top: 10px;
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
}

.ad__unit {
  margin-top: 2px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.82);
}

.ad__data {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  margin: 12px 0 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
}

.ad__data:empty {
  display: none;
}

.ad__data div {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 11.5px;
}

.ad__data dt {
  color: rgba(255, 255, 255, 0.7);
}

.ad__data dd {
  margin: 0;
  overflow: hidden;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ad__profil {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-top: 12px;
  padding: 10px 12px;
  border: 0;
  border-radius: 12px;
  background: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: #003178;
  cursor: pointer;
}

.ad__profil ion-icon {
  font-size: 18px;
}

.ad__panah {
  margin-left: auto;
}

/* Navigasi */
.ad__nav {
  flex: 1;
  overflow-y: auto;
  padding: 6px 12px 12px;
}

.ad__grup {
  margin: 14px 8px 6px;
  font-size: 10.5px;
  font-weight: 800;
  letter-spacing: 0.7px;
  text-transform: uppercase;
  color: #737783;
}

.ad__item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
  transition: background 0.15s ease;
}

.ad__item:active {
  background: #e6e8ea;
}

.ad__item--on {
  background: #dbe7ff;
}

.ad__ikon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  font-size: 19px;
}

.ad__ikon--biru { background: #e3ecff; color: #003178; }
.ad__ikon--hijau { background: #dcfce7; color: #166534; }
.ad__ikon--emas { background: #fdf0c2; color: #7a5400; }
.ad__ikon--abu { background: #eceef1; color: #434652; }

.ad__item--on .ad__ikon {
  background: #003178;
  color: #fff;
}

.ad__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.ad__teks b {
  font-size: 13.5px;
  font-weight: 700;
  color: #191c1e;
}

.ad__teks small {
  overflow: hidden;
  font-size: 11px;
  color: #64748b;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ad__jumlah {
  flex: none;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 999px;
  background: #e11d48;
  box-sizing: border-box;
  font-size: 11px;
  font-style: normal;
  font-weight: 800;
  line-height: 20px;
  text-align: center;
  color: #fff;
}

/* Kaki */
.ad__kaki {
  padding: 12px 16px calc(env(safe-area-inset-bottom, 0px) + 14px);
  border-top: 1px solid #e0e3e8;
}

.ad__versi {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  padding: 6px 12px;
  border-radius: 8px;
  background: #eef1f5;
  font-size: 11px;
  color: #434652;
}

.ad__versi b {
  color: #00639a;
}

.ad__keluar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 44px;
  border: 1px solid #f3c4c0;
  border-radius: 12px;
  background: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: #ba1a1a;
  cursor: pointer;
}

.ad__keluar:active {
  background: #ffdad6;
}

/* Animasi */
.ad-latar-enter-active,
.ad-latar-leave-active {
  transition: opacity 0.22s ease;
}

.ad-latar-enter-from,
.ad-latar-leave-to {
  opacity: 0;
}

.ad-laci-enter-active,
.ad-laci-leave-active {
  transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.ad-laci-enter-from,
.ad-laci-leave-to {
  transform: translateX(100%);
}

@media (prefers-reduced-motion: reduce) {
  .ad-laci-enter-active,
  .ad-laci-leave-active,
  .ad-latar-enter-active,
  .ad-latar-leave-active {
    transition: none;
  }
}
</style>
