<template>
  <ion-page>
    <ion-content :fullscreen="true" class="lupa-content">
      <div class="lupa">
        <div class="nav">
          <button class="nav__back" type="button" aria-label="Kembali" @click="keLogin">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <span class="nav__badge"><i class="nav__dot"></i> Portal Dewan Juri</span>
          <span class="nav__space"></span>
        </div>

        <header class="hero">
          <div class="hero__icon">
            <ion-icon :icon="mode === 'atur' ? keyOutline : mode === 'terkirim' ? mailOpenOutline : lockOpenOutline" />
          </div>
          <h1 class="hero__title">{{ judul }}</h1>
          <p class="hero__desc">{{ deskripsi }}</p>
        </header>

        <!-- 1. Minta tautan atur ulang -->
        <form v-if="mode === 'minta'" class="form" novalidate @submit.prevent="kirim">
          <div class="field">
            <label class="field__label" for="id-juri">NIP / NIDN / ID Juri</label>
            <div class="input">
              <ion-icon class="input__icon" :icon="idCardOutline" />
              <input
                id="id-juri"
                v-model="idJuri"
                class="input__control"
                type="text"
                autocomplete="username"
                placeholder="Contoh: JUR-MDO-01"
              />
            </div>
            <p class="field__hint">
              <ion-icon :icon="informationCircleOutline" /> Tautan dikirim ke email yang didaftarkan admin untuk akun juri Anda.
            </p>
          </div>

          <button class="submit" type="submit" :disabled="memuat || idJuri.trim().length < 5">
            {{ memuat ? 'Mengirim...' : 'Kirim Tautan Atur Ulang' }}
            <ion-icon v-if="!memuat" :icon="sendOutline" />
          </button>
        </form>

        <!-- 2. Tautan sudah dikirim -->
        <section v-else-if="mode === 'terkirim'" class="form">
          <div class="note">
            <ion-icon :icon="checkmarkCircle" />
            <div>
              <b>Periksa kotak masuk email Anda</b>
              <p>
                Jika ID <b>{{ idJuri.trim().toUpperCase() }}</b> terdaftar dan aktif, kami sudah mengirim tautan atur ulang kata sandi.
                Buka tautan itu di perangkat ini. Cek juga folder Spam.
              </p>
            </div>
          </div>
          <button class="submit" type="button" @click="keLogin">Kembali ke Halaman Masuk</button>
          <button class="link" type="button" :disabled="memuat" @click="kirim">Kirim ulang tautan</button>
        </section>

        <!-- 3. Datang dari tautan email: buat kata sandi baru -->
        <form v-else class="form" novalidate @submit.prevent="simpan">
          <div v-for="f in kolom" :key="f.key" class="field">
            <label class="field__label" :for="'pw-' + f.key">{{ f.label }}</label>
            <div class="input" :class="{ 'input--error': f.key === 'ulang' && tidakCocok }">
              <ion-icon class="input__icon" :icon="lockClosedOutline" />
              <input
                :id="'pw-' + f.key"
                v-model="sandi[f.key]"
                class="input__control"
                :type="lihat ? 'text' : 'password'"
                autocomplete="new-password"
                :placeholder="f.placeholder"
              />
              <button class="input__eye" type="button" :aria-label="lihat ? 'Sembunyikan' : 'Tampilkan'" @click="lihat = !lihat">
                <ion-icon :icon="lihat ? eyeOffOutline : eyeOutline" />
              </button>
            </div>
            <p v-if="f.key === 'ulang' && tidakCocok" class="field__error" role="alert">Konfirmasi belum sama dengan kata sandi baru.</p>
          </div>

          <ul class="rules">
            <li :class="{ ok: minimal8 }"><ion-icon :icon="minimal8 ? checkmarkCircle : ellipseOutline" /> Minimal 8 karakter</li>
            <li :class="{ ok: kombinasi }"><ion-icon :icon="kombinasi ? checkmarkCircle : ellipseOutline" /> Kombinasi huruf &amp; angka</li>
          </ul>

          <button class="submit" type="submit" :disabled="memuat || !bisaSimpan">
            {{ memuat ? 'Menyimpan...' : 'Simpan & Masuk' }}
            <ion-icon v-if="!memuat" :icon="arrowForwardOutline" />
          </button>
          <button class="link" type="button" @click="batalAtur">Batal</button>
        </form>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { IonPage, IonContent, IonIcon, useIonRouter, onIonViewWillEnter, onIonViewDidLeave } from '@ionic/vue';
import { useRoute } from 'vue-router';
import {
  arrowBackOutline,
  arrowForwardOutline,
  checkmarkCircle,
  ellipseOutline,
  eyeOffOutline,
  eyeOutline,
  idCardOutline,
  informationCircleOutline,
  keyOutline,
  lockClosedOutline,
  lockOpenOutline,
  mailOpenOutline,
  sendOutline,
} from 'ionicons/icons';

import { useJuriAksi, JURI_ROUTES } from '../../composables/useJuriAksi';
import { kirimResetSandi, aturSandiJuri, namaJuriSaya } from '../../services/juriService';
import { perluAturSandi, selesaiPemulihanSandi, supabase } from '../../lib/supabase';

const route = useRoute();
const ionRouter = useIonRouter();
const { toast, jalankan } = useJuriAksi();

type Mode = 'minta' | 'terkirim' | 'atur';
const mode = ref<Mode>('minta');
const idJuri = ref('');
const memuat = ref(false);

const judul = computed(() =>
  mode.value === 'atur' ? 'Buat Kata Sandi Baru' : mode.value === 'terkirim' ? 'Tautan Terkirim' : 'Lupa Kata Sandi',
);
const deskripsi = computed(() =>
  mode.value === 'atur'
    ? 'Masukkan kata sandi baru untuk akun juri Anda. Setelah disimpan, Anda langsung masuk ke Panel Juri.'
    : mode.value === 'terkirim'
      ? 'Ikuti tautan di email untuk membuat kata sandi baru.'
      : 'Masukkan ID juri Anda. Kami akan mengirim tautan untuk membuat kata sandi baru ke email terdaftar.',
);

/* ---------- Mode atur sandi (dari tautan email) ---------- */

const kolom = [
  { key: 'baru', label: 'Kata Sandi Baru', placeholder: 'Minimal 8 karakter' },
  { key: 'ulang', label: 'Ulangi Kata Sandi Baru', placeholder: 'Ketik ulang kata sandi baru' },
] as const;
const sandi = reactive({ baru: '', ulang: '' });
const lihat = ref(false);

const minimal8 = computed(() => sandi.baru.length >= 8);
const kombinasi = computed(() => /[A-Za-z]/.test(sandi.baru) && /\d/.test(sandi.baru));
const tidakCocok = computed(() => sandi.ulang.length > 0 && sandi.ulang !== sandi.baru);
const bisaSimpan = computed(() => minimal8.value && kombinasi.value && sandi.ulang === sandi.baru);

// Event PASSWORD_RECOVERY bisa datang sedikit setelah halaman tampil.
let berhenti: (() => void) | null = null;

onIonViewWillEnter(async () => {
  sandi.baru = '';
  sandi.ulang = '';
  const q = route.query.id;
  if (typeof q === 'string' && !idJuri.value) idJuri.value = q;

  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') mode.value = 'atur';
  });
  berhenti = () => data.subscription.unsubscribe();

  mode.value = (await perluAturSandi()) ? 'atur' : mode.value === 'atur' ? 'minta' : mode.value;
});

onIonViewDidLeave(() => {
  berhenti?.();
  berhenti = null;
});

async function kirim() {
  const id = idJuri.value.trim();
  if (id.length < 5 || memuat.value) return toast('Masukkan NIP / NIDN / ID Juri yang valid.', 'danger');
  memuat.value = true;
  try {
    const r = await jalankan('Mengirim tautan...', () => kirimResetSandi(id));
    if (r) {
      mode.value = 'terkirim';
      toast('Tautan atur ulang sudah diproses.', 'success');
    }
  } finally {
    memuat.value = false;
  }
}

async function simpan() {
  if (!bisaSimpan.value || memuat.value) return;
  memuat.value = true;
  try {
    // Jangan menulis kata sandi ke console atau log.
    const r = await jalankan('Menyimpan kata sandi...', () => aturSandiJuri(sandi.baru));
    if (!r) return;
    selesaiPemulihanSandi();
    sandi.baru = '';
    sandi.ulang = '';
    try {
      const nama = await namaJuriSaya();
      toast(`Kata sandi tersimpan. Selamat datang, ${nama}`, 'success');
      ionRouter.navigate(JURI_ROUTES.beranda, 'root', 'replace');
    } catch {
      await supabase.auth.signOut();
      toast('Kata sandi tersimpan. Silakan masuk.', 'success');
      keLogin();
    }
  } finally {
    memuat.value = false;
  }
}

async function batalAtur() {
  selesaiPemulihanSandi();
  await supabase.auth.signOut();
  mode.value = 'minta';
  keLogin();
}

function keLogin() {
  ionRouter.navigate(JURI_ROUTES.login, 'back', 'replace');
}
</script>

<style scoped>
.lupa-content {
  --background: #f7f9fb;
}

.lupa {
  min-height: 100%;
  padding: calc(env(safe-area-inset-top, 0px) + 14px) 24px 32px;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

:where(.lupa) h1,
:where(.lupa) p,
:where(.lupa) ul {
  margin: 0;
}

/* Navigasi */
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav__back {
  display: flex;
  width: 32px;
  padding: 0;
  border: 0;
  background: none;
  font-size: 28px;
  color: #0b3d91;
  cursor: pointer;
}

.nav__space {
  width: 32px;
}

.nav__badge {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #64748b;
}

.nav__dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #f5b400;
}

/* Hero */
.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 28px;
  text-align: center;
}

.hero__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 88px;
  height: 88px;
  border-radius: 26px;
  background: #fff;
  font-size: 42px;
  color: #003178;
  box-shadow: 0 0 40px rgba(47, 123, 224, 0.18), 0 4px 14px rgba(15, 23, 42, 0.08);
}

.hero__title {
  margin-top: 20px !important;
  font-size: 28px;
  line-height: 34px;
  font-weight: 800;
  color: #003178;
  letter-spacing: -0.5px;
}

.hero__desc {
  margin-top: 10px !important;
  padding: 0 4px;
  font-size: 14px;
  line-height: 23px;
  color: #475569;
}

/* Form */
.form {
  margin-top: 28px;
}

.field {
  margin-bottom: 18px;
}

.field__label {
  display: block;
  margin-bottom: 10px;
  font-size: 15px;
  font-weight: 700;
}

.field__hint {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 10px !important;
  font-size: 12px;
  line-height: 18px;
  color: #64748b;
}

.field__hint ion-icon {
  flex: none;
  font-size: 15px;
  margin-top: 1px;
}

.field__error {
  margin-top: 8px !important;
  font-size: 12px;
  font-weight: 600;
  color: #b3261e;
}

.input {
  display: flex;
  align-items: center;
  gap: 14px;
  height: 60px;
  padding: 0 18px;
  border: 1px solid #c3c6d4;
  border-radius: 16px;
  background: #fff;
}

.input:focus-within {
  border-color: #003178;
  box-shadow: 0 0 0 1px #003178;
}

.input--error,
.input--error:focus-within {
  border-color: #b3261e;
  box-shadow: 0 0 0 1px #b3261e;
}

.input__icon {
  flex: none;
  font-size: 22px;
  color: #64748b;
}

.input__control {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  font: inherit;
  font-size: 14px;
  color: #191c1e;
}

.input__control::placeholder {
  color: #94a3b8;
}

.input__eye {
  display: flex;
  padding: 0;
  border: 0;
  background: none;
  font-size: 24px;
  color: #64748b;
  cursor: pointer;
}

/* Ketentuan sandi */
.rules {
  display: grid;
  gap: 8px;
  padding: 14px 16px;
  margin-bottom: 4px;
  border-radius: 14px;
  background: #eef2f7;
  list-style: none;
}

.rules li {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #64748b;
}

.rules li.ok {
  color: #1b7a3d;
  font-weight: 600;
}

.rules ion-icon {
  font-size: 17px;
}

/* Catatan terkirim */
.note {
  display: flex;
  gap: 14px;
  padding: 18px;
  border: 1px solid #b7e1c4;
  border-radius: 18px;
  background: #ecf8f0;
}

.note > ion-icon {
  flex: none;
  font-size: 26px;
  color: #1b7a3d;
}

.note b {
  font-size: 15px;
}

.note p {
  margin-top: 6px !important;
  font-size: 13px;
  line-height: 21px;
  color: #334155;
}

/* Tombol */
.submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  height: 58px;
  margin-top: 22px;
  border: 0;
  border-radius: 16px;
  background: #003178;
  font-family: inherit;
  font-size: 16px;
  font-weight: 800;
  color: #fff;
  box-shadow: 0 8px 18px rgba(0, 49, 120, 0.28);
  cursor: pointer;
  transition: transform 0.15s ease;
}

.submit:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  box-shadow: none;
}

.submit:not(:disabled):active {
  transform: scale(0.98);
}

.submit ion-icon {
  font-size: 20px;
}

.link {
  display: block;
  margin: 16px auto 0;
  padding: 6px 10px;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: 14px;
  font-weight: 700;
  color: #00639a;
  cursor: pointer;
}

.link:disabled {
  opacity: 0.5;
}
</style>
