<template>
  <ion-page>
    <ion-content :fullscreen="true" class="lg-content">
      <div class="lg">
        <!-- Top bar -->
        <header class="topbar">
          <button class="icon-btn" type="button" aria-label="Kembali" @click="goBack">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <span class="topbar__badge"><ion-icon :icon="shieldCheckmarkOutline" /></span>
          <strong class="topbar__title">Login Guru Pembimbing</strong>
        </header>

        <main class="body">
          <!-- Hero -->
          <section class="hero">
            <div class="hero__logo">
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <rect x="2" y="2" width="36" height="36" rx="9" fill="#dbeafe" />
                <path d="M9 31 L20 9 L25 19 L18 31 Z" fill="#1d4f9c" />
                <path d="M18 31 L25 19 L32 31 Z" fill="#2f7be0" />
                <path d="M22 8 L31 6 L28 14 Z" fill="#f5b800" />
                <circle cx="29" cy="21" r="2.6" fill="#f5b800" />
              </svg>
              <span class="hero__badge"><ion-icon :icon="ribbonOutline" /></span>
            </div>
            <span class="pill">
              <ion-icon :icon="shieldCheckmarkOutline" />
              PORTAL RESMI GURU PEMBIMBING
            </span>
            <h1 class="hero__title">Masuk Akun Guru</h1>
            <p class="hero__desc">Portal Pembina Lomba &amp; Verifikator Karya Siswa Wilayah Kota Manado</p>
          </section>

          <!-- Form -->
          <form class="card" novalidate @submit.prevent="submit">
            <div class="field">
              <label class="label" for="nuptk">NUPTK / PegID Dapodik <i>*</i></label>
              <div class="input" :class="{ 'input--error': errors.nuptk }">
                <ion-icon class="input__icon" :icon="idCardOutline" />
                <input
                  id="nuptk"
                  v-model="form.nuptk"
                  type="text"
                  inputmode="numeric"
                  maxlength="16"
                  autocomplete="username"
                  placeholder="16 Digit NUPTK / NIK / PegID"
                  @input="onNuptkInput"
                />
              </div>
              <p class="hint" :class="{ 'hint--error': errors.nuptk }">
                <ion-icon :icon="informationCircleOutline" />
                {{ errors.nuptk || '16 digit NUPTK atau NIK/PegID terdaftar di Dapodik' }}
              </p>
            </div>

            <div class="field">
              <label class="label" for="pass">Kata Sandi Akun <i>*</i></label>
              <div class="input" :class="{ 'input--error': errors.password }">
                <ion-icon class="input__icon" :icon="lockClosed" />
                <input
                  id="pass"
                  v-model="form.password"
                  :type="showPass ? 'text' : 'password'"
                  autocomplete="current-password"
                  placeholder="Masukkan kata sandi"
                />
                <button
                  class="eye"
                  type="button"
                  :aria-label="showPass ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'"
                  @click="showPass = !showPass"
                >
                  <ion-icon :icon="showPass ? eyeOffOutline : eyeOutline" />
                </button>
              </div>
              <p v-if="errors.password" class="hint hint--error">{{ errors.password }}</p>
            </div>

            <div class="options">
              <label class="check">
                <input v-model="form.remember" type="checkbox" />
                <span>Ingat Akun Saya</span>
              </label>
              <a class="forgot" href="#" @click.prevent="forgot">Lupa Kata Sandi?</a>
            </div>

            <button class="cta" type="submit" :disabled="loading">
              {{ loading ? 'Memproses...' : 'Masuk ke Dashboard Guru' }}
              <ion-icon v-if="!loading" :icon="arrowForwardOutline" />
            </button>

            <div class="divider"><span>ATAU MASUK CEPAT</span></div>

            <button class="google" type="button" @click="loginGoogle">
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>
              Masuk dengan Akun Google
            </button>
          </form>

          <!-- Status pengajuan -->
          <button class="status" type="button" @click="toStatus">
            <span class="status__icon"><ion-icon :icon="searchOutline" /></span>
            <span class="status__text">
              <strong>Status Pengajuan Akun?</strong>
              <span>Cek verifikasi admin Cabdin Manado</span>
            </span>
            <span class="status__go"><ion-icon :icon="chevronForwardOutline" /></span>
          </button>

          <!-- Daftar -->
          <div class="register">
            <p>Belum punya akun guru?</p>
            <a href="#" @click.prevent="toRegister">
              Daftar Akun Guru Pembimbing <ion-icon :icon="openOutline" />
            </a>
          </div>

          <aside class="help">
            <ion-icon :icon="helpCircleOutline" />
            <p>
              Kendala validasi NUPTK atau penugasan sekolah? Hubungi <b>Admin Cabdin Wilayah Manado</b> atau
              Operator Dapodik sekolah Anda.
            </p>
          </aside>
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue';
import { useGuruAksi, GURU_ROUTES } from '../../composables/useGuruAksi';
import { loginGuru, kirimResetSandiGuru } from '../../services/guruService';
import {
  arrowBackOutline,
  arrowForwardOutline,
  chevronForwardOutline,
  eyeOffOutline,
  eyeOutline,
  helpCircleOutline,
  idCardOutline,
  informationCircleOutline,
  lockClosed,
  openOutline,
  ribbonOutline,
  searchOutline,
  shieldCheckmarkOutline,
} from 'ionicons/icons';

const router = useRouter();
const ionRouter = useIonRouter();
const { jalankan, toast, formAlert } = useGuruAksi();

const REMEMBER_KEY = 'sikarya_remember_guru'; // hanya NUPTK yang disimpan, BUKAN kata sandi

const form = reactive({ nuptk: '', password: '', remember: false });
const errors = reactive({ nuptk: '', password: '' });
const showPass = ref(false);
const loading = ref(false);

onMounted(() => {
  try {
    const saved = localStorage.getItem(REMEMBER_KEY);
    if (saved) {
      form.nuptk = saved;
      form.remember = true;
    }
  } catch {
    /* storage tidak tersedia */
  }
});

function onNuptkInput() {
  form.nuptk = form.nuptk.replace(/\D/g, '').slice(0, 16);
  errors.nuptk = '';
}

function validate() {
  errors.nuptk = form.nuptk.length === 16 ? '' : 'NUPTK / NIK / PegID harus 16 digit angka';
  errors.password = form.password ? '' : 'Kata sandi wajib diisi';
  return !errors.nuptk && !errors.password;
}

async function submit() {
  if (loading.value || !validate()) return;
  loading.value = true;
  try {
    try {
      if (form.remember) localStorage.setItem(REMEMBER_KEY, form.nuptk);
      else localStorage.removeItem(REMEMBER_KEY);
    } catch {
      /* abaikan */
    }
    const r = await jalankan('Memverifikasi akun...', () => loginGuru(form.nuptk, form.password));
    if (!r) return;
    form.password = '';
    if (r.status === 'disetujui') toast(`Selamat datang, ${r.nama}`, 'success');
    // Arahkan sesuai status akun: disetujui → beranda, lainnya → halaman status
    const tujuan = {
      disetujui: GURU_ROUTES.beranda,
      menunggu: GURU_ROUTES.statusMenunggu,
      perbaikan: GURU_ROUTES.statusPerbaikan,
      ditolak: GURU_ROUTES.statusDitolak,
    }[r.status];
    ionRouter.navigate(tujuan, 'root', 'replace');
  } finally {
    loading.value = false;
  }
}

function loginGoogle() {
  toast('Login Google untuk guru belum tersedia. Silakan masuk dengan NUPTK.', 'warning');
}

async function forgot() {
  const isian = await formAlert(
    'Lupa Kata Sandi',
    [{ name: 'nuptk', type: 'text', placeholder: 'NUPTK (16 digit)', value: form.nuptk, attributes: { inputmode: 'numeric', maxlength: 16 } }],
    'Kirim Tautan',
    (d) => (/^\d{16}$/.test((d.nuptk ?? '').trim()) ? '' : 'NUPTK harus 16 digit angka.'),
    'Tautan atur ulang kata sandi akan dikirim ke email yang terdaftar.',
  );
  if (!isian) return;
  await jalankan(
    'Mengirim tautan...',
    () => kirimResetSandiGuru(isian.nuptk.trim()),
    'Jika NUPTK terdaftar, tautan atur ulang sudah dikirim ke email Anda.',
  );
}

function toStatus() {
  router.push(GURU_ROUTES.statusMenunggu);
}

function toRegister() {
  router.push(GURU_ROUTES.daftar);
}

function goBack() {
  router.back();
}
</script>

<style scoped>
.lg-content {
  --background: #f6f8fc;
}

.lg {
  --navy: #0b2a6b;
  --blue: #0b4a9f;
  min-height: 100%;
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 24px);
  background: #f6f8fc;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #0f172a;
}

/* ---------- Top bar ---------- */
.topbar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 18px 12px 18px;
  background: #fff;
  box-shadow: 0 1px 6px rgba(15, 23, 42, 0.06);
}
.icon-btn {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  background: none;
  color: #0f172a;
  font-size: 26px;
  cursor: pointer;
}
.topbar__badge {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 9px;
  background: var(--blue);
  color: #fff;
  font-size: 22px;
}
.topbar__title {
  font-size: 18px;
  font-weight: 500;
  color: #0f172a;
}

.body {
  padding: 0 16px;
}

/* ---------- Hero ---------- */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 16px;
  text-align: center;
}
.hero__logo {
  position: relative;
  display: grid;
  place-items: center;
  width: 80px;
  height: 80px;
  border-radius: 22px;
  background: #fff;
  box-shadow: 0 4px 18px rgba(11, 74, 143, 0.12);
}
.hero__logo svg {
  width: 62px;
  height: 62px;
}
.hero__badge {
  position: absolute;
  right: -10px;
  bottom: -8px;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 2px solid #f6f8fc;
  border-radius: 50%;
  background: var(--navy);
  color: #fff;
  font-size: 15px;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin-top: 14px;
  padding: 7px 18px;
  border-radius: 999px;
  background: #d3e5fb;
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: 0.5px;
  color: #1e3a6b;
}
.pill ion-icon {
  font-size: 17px;
  color: #1d5fb0;
}
.hero__title {
  margin: 18px 0 0;
  font-size: 28px;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.5px;
  color: #0f172a;
}
.hero__desc {
  max-width: 320px;
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.5;
  color: #475569;
}

/* ---------- Card ---------- */
.card {
  margin-top: 28px;
  padding: 24px 16px 18px;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 2px 14px rgba(15, 23, 42, 0.05);
}
.field {
  margin-bottom: 16px;
}
.label {
  display: block;
  margin-bottom: 10px;
  font-size: 15px;
  font-weight: 500;
  color: #0f172a;
}
.label i {
  margin-left: 6px;
  font-style: normal;
  color: #dc2626;
}
.input {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 56px;
  padding: 0 18px 0 22px;
  border: 1.5px solid transparent;
  border-radius: 16px;
  background: #eceef2;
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
  font-size: 22px;
  color: var(--navy);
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
  color: #7b8494;
}
.eye {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  background: none;
  font-size: 24px;
  color: #475569;
  cursor: pointer;
}

.hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 10px 0 0 8px;
  font-size: 12.5px;
  color: #475569;
}
.hint ion-icon {
  flex-shrink: 0;
  font-size: 15px;
}
.hint--error {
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
  gap: 12px;
  font-size: 15px;
  color: #475569;
  cursor: pointer;
}
.check input {
  width: 22px;
  height: 22px;
  margin: 0;
  accent-color: var(--blue);
}
.forgot {
  font-size: 14.5px;
  font-weight: 600;
  color: #0b3d91;
  text-decoration: none;
}

/* CTA */
.cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 56px;
  margin-top: 24px;
  border: 0;
  border-radius: 14px;
  background: var(--blue);
  color: #fff;
  font: inherit;
  font-size: 16px;
  font-weight: 600;
  box-shadow: 0 6px 14px rgba(11, 74, 159, 0.25);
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

/* Divider */
.divider {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 18px 0 14px;
  font-size: 12.5px;
  letter-spacing: 0.8px;
  color: #64748b;
}
.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #dfe5ec;
}

.google {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  width: 100%;
  height: 56px;
  border: 0;
  border-radius: 14px;
  background: #f1f3f6;
  font: inherit;
  font-size: 16px;
  font-weight: 500;
  color: #0f172a;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.google svg {
  width: 24px;
  height: 24px;
}
.google:active {
  background: #e7eaef;
}

/* ---------- Status ---------- */
.status {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  margin-top: 18px;
  padding: 12px 14px 12px 12px;
  border: 0;
  border-radius: 16px;
  background: #deebfb;
  font: inherit;
  text-align: left;
  appearance: none;
  -webkit-appearance: none;
  cursor: pointer;
}
.status__icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: #fff;
  color: var(--blue);
  font-size: 22px;
}
.status__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  line-height: 1.3;
}
.status__text strong {
  font-size: 16px;
  font-weight: 500;
  color: #0f172a;
}
.status__text span {
  font-size: 14px;
  color: #334155;
}
.status__go {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #fff;
  color: var(--blue);
  font-size: 20px;
}

/* ---------- Daftar ---------- */
.register {
  margin-top: 26px;
  text-align: center;
}
.register p {
  margin: 0;
  font-size: 14.5px;
  color: #334155;
}
.register a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin-top: 12px;
  font-size: 17px;
  font-weight: 600;
  color: var(--navy);
  text-decoration: none;
}
.register a ion-icon {
  font-size: 18px;
}

/* ---------- Help ---------- */
.help {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin: 24px 12px 0;
  padding: 16px 18px;
  border-radius: 16px;
  background: #eceef2;
}
.help ion-icon {
  flex-shrink: 0;
  margin-top: 2px;
  font-size: 22px;
  color: #475569;
}
.help p {
  margin: 0;
  font-size: 14px;
  line-height: 1.55;
  color: #475569;
}
.help b {
  font-weight: 600;
  color: #0f172a;
}

/* ---------- Focus ---------- */
.icon-btn:focus-visible,
.eye:focus-visible,
.cta:focus-visible,
.google:focus-visible,
.status:focus-visible,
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
</style>