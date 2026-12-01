<template>
  <ion-page>
    <ion-content :fullscreen="true" class="masuk-content">
      <div class="masuk">
        <div class="nav">
          <button class="nav__btn" type="button" aria-label="Kembali" @click="kembali">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <span class="nav__badge"><i></i> Portal Resmi SIKARYA</span>
          <span class="nav__spasi"></span>
        </div>

        <header class="kepala">
          <div class="kepala__logo">
            <LogoSikarya />
          </div>
          <h1 class="kepala__judul">Masuk ke Portal</h1>
          <p class="kepala__desc">Pilih peran Anda untuk masuk ke SIKARYA Dikda Sulut.</p>
        </header>

        <div class="daftar">
          <button
            v-for="(p, i) in peran"
            :key="p.key"
            type="button"
            class="peran"
            :class="['peran--' + p.warna, { 'peran--dipilih': dipilih === p.key }]"
            :style="{ '--i': i }"
            @click="pilih(p)"
          >
            <span class="peran__ikon"><ion-icon :icon="p.ikon" /></span>
            <span class="peran__teks">
              <b>{{ p.nama }}</b>
              <small>{{ p.desc }}</small>
            </span>
            <span class="peran__masuk">
              <small>{{ p.login }}</small>
              <ion-icon :icon="chevronForwardOutline" />
            </span>
          </button>
        </div>

        <p class="daftar-baru">
          Belum punya akun?
          <a href="/pilihakun" @click.prevent="keDaftar">Daftar sekarang</a>
        </p>

        <p class="catatan">
          <ion-icon :icon="lockClosedOutline" />
          Akun admin, juri, dan pimpinan dibuat oleh admin SIKARYA.
        </p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonPage, IonContent, IonIcon } from '@ionic/vue';
import {
  arrowBackOutline,
  chevronForwardOutline,
  lockClosedOutline,
  schoolOutline,
  peopleOutline,
  hammerOutline,
  shieldCheckmarkOutline,
  briefcaseOutline,
} from 'ionicons/icons';
import { useNav, ROUTES } from '../composables/useOnboarding';
import LogoSikarya from '../components/LogoSikarya.vue';

const { go, back } = useNav();

type Peran = { key: string; nama: string; desc: string; login: string; ikon: string; warna: string; tujuan: string };

const peran: Peran[] = [
  { key: 'siswa', nama: 'Siswa', desc: 'Peserta lomba & unggah karya', login: 'NISN', ikon: schoolOutline, warna: 'biru', tujuan: '/siswalogin' },
  { key: 'guru', nama: 'Guru Pembimbing', desc: 'Verifikasi & dampingi siswa', login: 'NUPTK', ikon: peopleOutline, warna: 'kuning', tujuan: '/loginguru' },
  { key: 'juri', nama: 'Dewan Juri', desc: 'Penilaian karya lomba', login: 'ID Juri', ikon: hammerOutline, warna: 'langit', tujuan: '/loginjuri' },
  { key: 'admin', nama: 'Admin Dikda', desc: 'Kelola lomba & verifikasi', login: 'NIP / ID', ikon: shieldCheckmarkOutline, warna: 'navy', tujuan: '/adminlogin' },
  { key: 'pimpinan', nama: 'Pimpinan', desc: 'Pemantauan & laporan', login: 'NIP', ikon: briefcaseOutline, warna: 'emas', tujuan: '/loginpimpinan' },
];

const dipilih = ref<string | null>(null);

function pilih(p: Peran) {
  dipilih.value = p.key;
  setTimeout(() => {
    go(p.tujuan);
    dipilih.value = null;
  }, 120);
}

const kembali = () => back(ROUTES.slides[2]);
const keDaftar = () => go(ROUTES.register);
</script>

<style scoped>
.masuk-content {
  --background: #f7f9fb;
}

.masuk {
  min-height: 100%;
  padding: calc(env(safe-area-inset-top, 0px) + 14px) 20px calc(env(safe-area-inset-bottom, 0px) + 28px);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

/* ---------- Navigasi ---------- */
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  font-size: 20px;
  color: #003178;
  cursor: pointer;
}

.nav__spasi {
  width: 38px;
}

.nav__badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #64748b;
}

.nav__badge i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f5b400;
}

/* ---------- Kepala ---------- */
.kepala {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 22px;
  text-align: center;
}

.kepala__logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 84px;
  height: 84px;
  border-radius: 24px;
  background: #fff;
  box-shadow: 0 0 40px rgba(47, 123, 224, 0.18), 0 4px 14px rgba(15, 23, 42, 0.08);
}

.kepala__logo svg {
  width: 52px;
  height: 52px;
}

.kepala__judul {
  margin: 18px 0 0;
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.5px;
  color: #003178;
}

.kepala__desc {
  margin: 8px 0 0;
  font-size: 14px;
  line-height: 22px;
  color: #475569;
}

/* ---------- Daftar peran ---------- */
.daftar {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 26px;
}

.peran {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 14px;
  border: 1px solid #e2e6ee;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  font: inherit;
  text-align: left;
  color: inherit;
  cursor: pointer;
  animation: peran-masuk 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  animation-delay: calc(var(--i) * 50ms + 80ms);
  transition: transform 0.15s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.peran:active,
.peran--dipilih {
  transform: scale(0.98);
  border-color: var(--warna);
  box-shadow: 0 6px 18px color-mix(in srgb, var(--warna) 22%, transparent);
}

.peran--biru { --warna: #0b57d0; --latar: #e6efff; }
.peran--kuning { --warna: #b45309; --latar: #fff1d6; }
.peran--langit { --warna: #0284c7; --latar: #e0f2fe; }
.peran--navy { --warna: #003178; --latar: #e3e9f6; }
.peran--emas { --warna: #8a6100; --latar: #fff4cf; }

.peran__ikon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--latar);
  font-size: 24px;
  color: var(--warna);
}

.peran__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.peran__teks b {
  font-size: 15px;
  font-weight: 800;
  color: #0f1d3a;
}

.peran__teks small {
  font-size: 12px;
  color: #64748b;
}

.peran__masuk {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  color: var(--warna);
}

.peran__masuk small {
  padding: 3px 8px;
  border-radius: 999px;
  background: var(--latar);
  font-size: 10px;
  font-weight: 800;
}

.peran__masuk ion-icon {
  font-size: 18px;
}

/* ---------- Bawah ---------- */
.daftar-baru {
  margin: 22px 0 0;
  font-size: 14px;
  text-align: center;
  color: #475569;
}

.daftar-baru a {
  font-weight: 800;
  color: #00639a;
  text-decoration: none;
}

.catatan {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: 14px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

@keyframes peran-masuk {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .peran {
    animation: none;
  }
}
</style>
