<template>
  <Transition name="ad-latar">
    <div v-if="drawerAdmin" class="ad-latar" @click="tutup"></div>
  </Transition>
  <Transition name="ad-laci">
    <aside v-if="drawerAdmin" class="ad" role="dialog" aria-modal="true" aria-label="Menu admin">
      <!-- Profil -->
      <div class="ad__kepala">
        <button class="ad__tutup" type="button" aria-label="Tutup menu" @click="tutup">
          <ion-icon :icon="closeOutline" />
        </button>
        <div class="ad__avatar">{{ inisialAkun || '•' }}</div>
        <strong class="ad__nama">{{ akunAdmin?.nama || 'Administrator' }}</strong>
        <span class="ad__unit">{{ akunAdmin?.unit || 'Admin SIKARYA • Dikda Sulut' }}</span>
        <dl class="ad__data">
          <div v-if="akunAdmin?.nomor"><dt>NIP / ID</dt><dd>{{ akunAdmin.nomor }}</dd></div>
          <div v-if="akunAdmin?.email"><dt>Email</dt><dd>{{ akunAdmin.email }}</dd></div>
        </dl>
        <button class="ad__profil" type="button" @click="ke(ADMIN_ROUTES.profil, 'Profil admin')">
          <ion-icon :icon="personCircleOutline" /> Lihat &amp; ubah profil
          <ion-icon class="ad__panah" :icon="chevronForwardOutline" />
        </button>
      </div>

      <nav class="ad__nav">
        <template v-for="g in grup" :key="g.judul">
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
            <i v-if="m.jumlah" class="ad__jumlah">{{ m.jumlah > 99 ? '99+' : m.jumlah }}</i>
          </a>
        </template>
      </nav>

      <div class="ad__kaki">
        <div class="ad__versi"><span>Wilayah: Rayon Kota Manado</span><b>SIKARYA</b></div>
        <button class="ad__keluar" type="button" @click="keluar">
          <ion-icon :icon="logOutOutline" /> Keluar Portal Admin
        </button>
      </div>
    </aside>
  </Transition>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { IonIcon, useBackButton, useIonRouter } from '@ionic/vue';
import { useRoute } from 'vue-router';
import {
  closeOutline, personCircleOutline, chevronForwardOutline, logOutOutline, trophyOutline, peopleOutline,
  hammerOutline, clipboardOutline, ribbonOutline, shieldCheckmarkOutline, addCircleOutline, statsChartOutline,
  notificationsOutline, settingsOutline, helpCircleOutline, personAddOutline, megaphoneOutline,
} from 'ionicons/icons';
import { useAdminAksi, ADMIN_ROUTES, drawerAdmin, akunAdmin } from '../../composables/useAdminAksi';
import { useNotifikasi } from '../../composables/useNotifikasi';
import { transisiTab } from '../../composables/transisiHalaman';

type Menu = {
  label: string;
  ket: string;
  icon: string;
  to?: string;
  /** Halaman tab: pindah tanpa menumpuk riwayat. */
  tab?: boolean;
  aksi?: () => void;
  warna?: 'biru' | 'hijau' | 'emas' | 'ungu' | 'abu';
  jumlah?: number;
};

const route = useRoute();
const ionRouter = useIonRouter();
const { buka, bukaBantuan, keluar, inisialAkun } = useAdminAksi();
const { belumDibaca } = useNotifikasi();

const grup = computed<{ judul: string; menu: Menu[] }[]>(() => [
  {
    judul: 'Menu utama',
    menu: [
      { label: 'Kelola Lomba', ket: 'Lomba, tahapan & pengumuman', icon: trophyOutline, to: ADMIN_ROUTES.dashboard, tab: true },
      { label: 'Data Peserta', ket: 'Pendaftar, karya & sertifikat', icon: peopleOutline, to: ADMIN_ROUTES.peserta, tab: true },
      { label: 'Dewan Juri', ket: 'Akun & penugasan juri', icon: hammerOutline, to: ADMIN_ROUTES.juri, tab: true },
      { label: 'Kriteria & Rubrik', ket: 'Bobot penilaian per bidang', icon: clipboardOutline, to: ADMIN_ROUTES.kriteria, tab: true },
      { label: 'Kurasi Talenta', ket: 'Database talenta daerah', icon: ribbonOutline, to: ADMIN_ROUTES.talenta, tab: true },
    ],
  },
  {
    judul: 'Administrasi',
    menu: [
      { label: 'Verifikasi Data', ket: 'Akun guru, karya & sekolah', icon: shieldCheckmarkOutline, to: ADMIN_ROUTES.verifikasi, warna: 'hijau' },
      { label: 'Tambah Juri Baru', ket: 'Buat akun & kirim undangan', icon: personAddOutline, to: ADMIN_ROUTES.juriBaru, warna: 'hijau' },
      { label: 'Buat Pengumuman', ket: 'Info resmi untuk siswa & guru', icon: megaphoneOutline, to: ADMIN_ROUTES.pengumumanBaru, warna: 'hijau' },
      { label: 'Buat Lomba Baru', ket: 'Isi jadwal, juknis & bidang', icon: addCircleOutline, to: ADMIN_ROUTES.lombaBaru, warna: 'hijau' },
      { label: 'Laporan Rekapitulasi', ket: 'Sekolah berprestasi & tren', icon: statsChartOutline, to: ADMIN_ROUTES.laporan, warna: 'emas' },
      { label: 'Notifikasi', ket: 'Kabar terbaru untuk admin', icon: notificationsOutline, to: ADMIN_ROUTES.notifikasi, warna: 'emas', jumlah: belumDibaca.value },
    ],
  },
  {
    judul: 'Akun',
    menu: [
      { label: 'Profil & Keamanan', ket: 'Data diri, unit & kata sandi', icon: settingsOutline, to: ADMIN_ROUTES.profil, warna: 'abu' },
      { label: 'Pusat Bantuan', ket: 'Hubungi helpdesk Dikda Sulut', icon: helpCircleOutline, aksi: bukaBantuan, warna: 'abu' },
    ],
  },
]);

const aktif = (m: Menu) => !!m.to && route.path === m.to;

function tutup() {
  drawerAdmin.value = false;
}

function pilih(m: Menu) {
  tutup();
  if (m.aksi) return m.aksi();
  if (!m.to || aktif(m)) return;
  if (m.tab) ionRouter.navigate(m.to, 'root', 'replace', transisiTab);
  else buka(m.to, m.label);
}

function ke(to: string, nama: string) {
  tutup();
  if (route.path !== to) buka(to, nama);
}

// Tutup otomatis saat pindah halaman / keluar dari area admin.
watch(() => route.path, tutup);

// Tombol kembali Android menutup menu lebih dulu.
useBackButton(150, (lanjut) => {
  if (drawerAdmin.value) tutup();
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
