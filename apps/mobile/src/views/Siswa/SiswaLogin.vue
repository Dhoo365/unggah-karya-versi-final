<template>
  <ion-page>
    <ion-content :fullscreen="true" class="lg-content">
      <div class="lg">
        <!-- Top bar -->
        <header class="topbar">
          <button class="icon-btn" type="button" aria-label="Kembali" @click="goBack">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <div class="topbar__text">
            <span>SIKARYA DIKDA SULUT</span>
            <strong>Login Siswa</strong>
          </div>
        </header>

        <main class="body">
          <!-- Hero -->
          <section class="hero">
            <div class="hero__logo">
              <LogoSikarya varian="ubin" />
            </div>
            <span class="pill">
              <ion-icon :icon="shieldCheckmarkOutline" />
              PORTAL RESMI SISWA
            </span>
            <h1 class="hero__title">Masuk Akun Siswa</h1>
            <p class="hero__desc">
              Portal Peserta Lomba &amp; Talenta Pelajar <span>Kota Manado</span>
            </p>
          </section>

          <!-- Form -->
          <form class="card" novalidate @submit.prevent="submit">
            <div class="field">
              <label class="label" for="nisn">NISN (Nomor Induk Siswa Nasional)</label>
              <div class="input" :class="{ 'input--error': errors.nisn }">
                <ion-icon class="input__icon" :icon="idCardOutline" />
                <input
                  id="nisn"
                  v-model="form.nisn"
                  type="text"
                  inputmode="numeric"
                  maxlength="10"
                  autocomplete="username"
                  placeholder="Contoh: 0071234567"
                  @input="onNisnInput"
                />
              </div>
              <div class="hint">
                <span class="hint__text" :class="{ 'hint__text--error': errors.nisn }">
                  <ion-icon :icon="informationCircleOutline" />
                  {{ errors.nisn || '10 digit angka NISN' }}
                </span>
                <span class="hint__count">{{ form.nisn.length }}/10</span>
              </div>
            </div>

            <div class="field">
              <label class="label" for="pass">Kata Sandi</label>
              <div class="input" :class="{ 'input--error': errors.password }">
                <ion-icon class="input__icon" :icon="lockClosedOutline" />
                <input
                  id="pass"
                  v-model="form.password"
                  :type="showPass ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="Masukkan kata sandi akun"
                  @input="errors.password = ''"
                />
                <button
                  class="eye"
                  type="button"
                  :aria-label="showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  @click="showPass = !showPass"
                >
                  <ion-icon :icon="showPass ? eyeOutline : eyeOffOutline" />
                </button>
              </div>
              <p v-if="errors.password" class="error">{{ errors.password }}</p>
            </div>

            <div class="options">
              <label class="check">
                <input v-model="form.remember" type="checkbox" />
                <span>Ingat NISN Saya</span>
              </label>
              <a class="forgot" href="#" @click.prevent="forgot">Lupa Kata Sandi?</a>
            </div>

            <button class="cta" type="submit" :disabled="loading">
              {{ loading ? 'Memproses...' : 'Masuk ke Beranda Lomba' }}
              <ion-icon v-if="!loading" :icon="arrowForwardOutline" />
            </button>
          </form>

          <!-- Bawah -->
          <p class="register">
            Belum punya akun?
            <a href="#" @click.prevent="toRegister">
              Daftar Akun Siswa Sekarang <ion-icon :icon="openOutline" />
            </a>
          </p>

          <p class="help" role="button" @click="hubungiOperator">
            <ion-icon :icon="helpBuoyOutline" />
            <span>Butuh bantuan? Hubungi Guru Pembimbing Sekolah.</span>
          </p>
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  arrowBackOutline,
  arrowForwardOutline,
  eyeOffOutline,
  eyeOutline,
  helpBuoyOutline,
  idCardOutline,
  informationCircleOutline,
  lockClosedOutline,
  openOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';

import { useSiswaAksi, SISWA_ROUTES, TUJUAN_STATUS } from '../../composables/useSiswaAksi';
import { loginSiswa } from '../../services/siswaService';
import LogoSikarya from '../../components/LogoSikarya.vue';

const { kembali, ganti, buka, jalankan, toast, lupaSandi, hubungiOperator } = useSiswaAksi();

const REMEMBER_KEY = 'sikarya_remember_nisn'; // hanya NISN yang disimpan, BUKAN kata sandi

const form = reactive({ nisn: '', password: '', remember: false });
const errors = reactive({ nisn: '', password: '' });
const showPass = ref(false);
const loading = ref(false);

onIonViewWillEnter(() => {
  form.password = '';
  try {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      form.nisn = saved;
      form.remember = true;
    }
  } catch {
    /* storage tidak tersedia */
  }
});

function onNisnInput() {
  form.nisn = form.nisn.replace(/\D/g, '').slice(0, 10);
  errors.nisn = '';
}

function validate() {
  errors.nisn = form.nisn.length === 10 ? '' : 'NISN harus 10 digit angka';
  errors.password = form.password ? '' : 'Kata sandi wajib diisi';
  return !errors.nisn && !errors.password;
}

async function submit() {
  if (loading.value || !validate()) return;
  loading.value = true;
  try {
    const r = await jalankan('Memverifikasi akun...', () => loginSiswa(form.nisn, form.password));
    if (!r) return;
    try {
      if (form.remember) localStorage.setItem(REMEMBER_KEY, form.nisn);
      else localStorage.removeItem(REMEMBER_KEY);
    } catch {
      /* abaikan */
    }
    form.password = '';
    if (r.status === 'aktif') toast(`Selamat datang, ${r.nama}`, 'success');
    // Arahkan sesuai status akun: aktif → beranda, menunggu / perbaikan / ditolak → halaman status
    ganti(TUJUAN_STATUS[r.status]);
  } finally {
    loading.value = false;
  }
}

function forgot() {
  lupaSandi(form.nisn);
}

function toRegister() {
  buka(SISWA_ROUTES.daftar, 'Pendaftaran siswa');
}

function goBack() {
  kembali(SISWA_ROUTES.portal);
}
</script>

<style scoped>
.lg-content {
  --background: #f7f9fb;
}

.lg {
  --navy: #002f78;
  --teal: #0b6a8a;
  min-height: 100%;
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 24px);
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #0f172a;
}

/* ---------- Top bar ---------- */
.topbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: calc(env(safe-area-inset-top, 0px) + 14px) 18px 12px 22px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(15, 23, 42, 0.05);
}
.icon-btn {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--navy);
  font-size: 26px;
  cursor: pointer;
}
.topbar__text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.topbar__text span {
  font-size: 11.5px;
  font-weight: 600;
  letter-spacing: 0.8px;
  color: var(--teal);
}
.topbar__text strong {
  font-size: 19px;
  font-weight: 800;
  color: var(--navy);
}

.body {
  padding: 0 20px;
}

/* ---------- Hero ---------- */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 28px;
  text-align: center;
}
.hero__logo {
  display: grid;
  place-items: center;
  width: 80px;
  height: 80px;
  border-radius: 24px;
  background: #fff;
  box-shadow: 0 6px 22px rgba(11, 74, 143, 0.14);
}
.hero__logo svg {
  width: 62px;
  height: 62px;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 16px;
  padding: 6px 18px;
  border-radius: 999px;
  background: #d3e5fb;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.4px;
  color: #1e293b;
}
.pill ion-icon {
  font-size: 15px;
  color: #1d5fb0;
}
.hero__title {
  margin: 16px 0 0;
  font-size: 28px;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.4px;
  color: var(--navy);
}
.hero__desc {
  max-width: 340px;
  margin: 10px 0 0;
  font-size: 13.5px;
  line-height: 1.5;
  color: #475569;
}
.hero__desc span {
  color: var(--teal);
}

/* ---------- Card ---------- */
.card {
  margin-top: 28px;
  padding: 24px 20px 20px;
  border-radius: 22px;
  background: #fff;
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.05);
}
.field {
  margin-bottom: 18px;
}
.label {
  display: block;
  margin-bottom: 10px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
}
.input {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 70px;
  padding: 0 18px;
  border: 1.5px solid transparent;
  border-radius: 18px;
  background: #eceef2;
  box-shadow: 0 2px 4px rgba(15, 23, 42, 0.06);
  transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
}
.input:focus-within {
  border-color: #2f7be0;
  background: #fff;
  box-shadow: 0 0 0 3px rgba(47, 123, 224, 0.15);
}
.input--error {
  border-color: #dc2626;
}
.input__icon {
  flex-shrink: 0;
  font-size: 24px;
  color: #475569;
}
.input input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  font-size: 16px;
  color: #0f172a;
}
.input input::placeholder {
  color: #334155;
  opacity: 0.9;
}
.eye {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: none;
  font-size: 26px;
  color: #334155;
  cursor: pointer;
}

.hint {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding: 0 6px;
  font-size: 12.5px;
  color: #64748b;
}
.hint__text {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.hint__text ion-icon {
  font-size: 15px;
}
.hint__text--error {
  color: #dc2626;
}
.error {
  margin: 8px 6px 0;
  font-size: 12.5px;
  color: #dc2626;
}

/* Options */
.options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}
.check {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: #475569;
  cursor: pointer;
}
.check input {
  width: 20px;
  height: 20px;
  margin: 0;
  accent-color: var(--navy);
}
.forgot {
  font-size: 13px;
  font-weight: 600;
  color: var(--navy);
  text-decoration: none;
}

/* CTA */
.cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 60px;
  margin-top: 24px;
  border: 0;
  border-radius: 14px;
  background: var(--navy);
  color: #fff;
  font: inherit;
  font-size: 16px;
  font-weight: 700;
  box-shadow: 0 6px 14px rgba(0, 47, 120, 0.25);
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.cta ion-icon {
  font-size: 20px;
}
.cta:active:not(:disabled) {
  transform: scale(0.99);
}
.cta:disabled {
  opacity: 0.75;
}

/* ---------- Bawah ---------- */
.register {
  margin: 28px 0 0;
  text-align: center;
  font-size: 15px;
  color: #334155;
}
.register a {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: 4px;
  font-weight: 600;
  color: #0b4a8f;
  text-decoration: none;
}
.register a ion-icon {
  font-size: 16px;
}
.help {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 12px;
  max-width: 340px;
  margin: 16px auto 0;
  font-size: 14px;
  line-height: 1.45;
  text-align: center;
  color: #64748b;
}
.help ion-icon {
  flex-shrink: 0;
  margin-top: 2px;
  font-size: 18px;
  color: #475569;
}

/* ---------- Focus ---------- */
.icon-btn:focus-visible,
.eye:focus-visible,
.cta:focus-visible,
.forgot:focus-visible,
.register a:focus-visible,
.check input:focus-visible {
  outline: 2px solid #2f7be0;
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .input {
    transition: none;
  }
}

.help {
  cursor: pointer;
}
</style>
