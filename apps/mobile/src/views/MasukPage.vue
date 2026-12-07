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
          <div class="kepala__logo"><LogoSikarya /></div>
          <h1 class="kepala__judul">Masuk</h1>
          <p class="kepala__desc">Satu pintu untuk siswa, guru, juri, admin, dan pimpinan.</p>
        </header>

        <form class="kartu" novalidate @submit.prevent="kirim">
          <label class="label" for="nomor">Nomor induk</label>
          <div class="input" :class="{ 'input--galat': galat.nomor }">
            <ion-icon :icon="idCardOutline" />
            <input
              id="nomor"
              v-model="form.nomor"
              type="text"
              autocomplete="username"
              autocapitalize="characters"
              placeholder="NISN / NUPTK / NIP / ID"
              @input="galat.nomor = ''"
            />
          </div>
          <p class="petunjuk" :class="{ 'petunjuk--galat': galat.nomor }">
            {{ galat.nomor || petunjukNomor }}
          </p>

          <label class="label" for="sandi">Kata sandi</label>
          <div class="input" :class="{ 'input--galat': galat.sandi }">
            <ion-icon :icon="lockClosedOutline" />
            <input
              id="sandi"
              v-model="form.sandi"
              :type="lihatSandi ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="Kata sandi"
              @input="galat.sandi = ''"
            />
            <button type="button" class="mata" :aria-label="lihatSandi ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'" @click="lihatSandi = !lihatSandi">
              <ion-icon :icon="lihatSandi ? eyeOutline : eyeOffOutline" />
            </button>
          </div>
          <p v-if="galat.sandi" class="petunjuk petunjuk--galat">{{ galat.sandi }}</p>

          <div class="opsi">
            <label class="cek"><input v-model="form.ingat" type="checkbox" /> Ingat nomor saya</label>
            <a href="#" @click.prevent="lupa">Lupa kata sandi?</a>
          </div>

          <button class="tombol" type="submit" :disabled="memuat">
            {{ memuat ? 'Memeriksa akun...' : 'Masuk' }}
            <ion-icon v-if="!memuat" :icon="arrowForwardOutline" />
          </button>
        </form>

        <ul class="panduan" aria-label="Nomor yang dipakai tiap peran">
          <li><b>Siswa</b><span>NISN (10 digit)</span></li>
          <li><b>Guru</b><span>NUPTK (16 digit)</span></li>
          <li><b>Admin • Juri • Pimpinan</b><span>NIP / ID dari admin</span></li>
        </ul>

        <p class="daftar">
          Belum punya akun? <a href="/pilihakun" @click.prevent="go(ROUTES.register)">Daftar sekarang</a>
        </p>
        <p class="alt">
          <a href="/pilihlogin" @click.prevent="go('/pilihlogin')">Masuk dengan memilih peran</a>
        </p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter, useIonRouter } from '@ionic/vue';
import {
  arrowBackOutline, arrowForwardOutline, idCardOutline, lockClosedOutline, eyeOutline, eyeOffOutline,
} from 'ionicons/icons';
import LogoSikarya from '../components/LogoSikarya.vue';
import { useNav, ROUTES } from '../composables/useOnboarding';
import { useGuruAksi } from '../composables/useGuruAksi';
import { masuk, lupaSandi, rapikanNomor, LABEL_PERAN } from '../services/masukService';
import { PesanError } from '../lib/supabase';

const { go, back } = useNav();
const ionRouter = useIonRouter();
const { toast, formAlert, jalankan } = useGuruAksi();

const KUNCI_INGAT = 'sikarya:nomor-masuk';
const form = reactive({ nomor: '', sandi: '', ingat: true });
const galat = reactive({ nomor: '', sandi: '' });
const lihatSandi = ref(false);
const memuat = ref(false);

onIonViewWillEnter(() => {
  try {
    form.nomor = localStorage.getItem(KUNCI_INGAT) ?? form.nomor;
  } catch {
    /* abaikan */
  }
});

/** Petunjuk dinamis: tebak peran dari format nomor yang diketik. */
const petunjukNomor = computed(() => {
  const n = rapikanNomor(form.nomor);
  if (!n) return 'Siswa memakai NISN, guru memakai NUPTK, petugas memakai NIP / ID.';
  if (/^\d{10}$/.test(n)) return 'Terdeteksi NISN (siswa).';
  if (/^\d{16}$/.test(n)) return 'Terdeteksi NUPTK (guru).';
  if (/^\d{18}$/.test(n)) return 'Terdeteksi NIP (admin / juri / pimpinan).';
  return `${n.length} karakter`;
});

function periksa() {
  const n = rapikanNomor(form.nomor);
  galat.nomor = /^[A-Z0-9][A-Z0-9.-]{4,29}$/.test(n) ? '' : 'Masukkan NISN, NUPTK, atau NIP / ID yang valid.';
  galat.sandi = form.sandi ? '' : 'Kata sandi wajib diisi.';
  return !galat.nomor && !galat.sandi;
}

async function kirim() {
  if (memuat.value || !periksa()) return;
  memuat.value = true;
  try {
    const r = await masuk(form.nomor, form.sandi);
    try {
      if (form.ingat) localStorage.setItem(KUNCI_INGAT, rapikanNomor(form.nomor));
      else localStorage.removeItem(KUNCI_INGAT);
    } catch {
      /* abaikan */
    }
    form.sandi = '';
    if (r.aktif) toast(`Selamat datang, ${r.nama} (${LABEL_PERAN[r.peran]})`, 'success');
    ionRouter.navigate(r.tujuan, 'root', 'replace');
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal masuk. Periksa koneksi internet Anda.', 'danger');
  } finally {
    memuat.value = false;
  }
}

async function lupa() {
  const d = await formAlert(
    'Lupa Kata Sandi',
    [{ name: 'nomor', type: 'text', placeholder: 'NISN / NUPTK / NIP / ID', value: form.nomor }],
    'Kirim Tautan',
    (v) => (/^[A-Z0-9][A-Z0-9.-]{4,29}$/.test(rapikanNomor(v.nomor ?? '')) ? '' : 'Masukkan nomor induk yang valid.'),
    'Tautan atur ulang kata sandi dikirim ke email yang terdaftar untuk nomor ini.',
  );
  if (!d) return;
  await jalankan('Mengirim tautan...', () => lupaSandi(d.nomor), 'Jika nomor terdaftar, tautan sudah dikirim ke email Anda.');
}

const kembali = () => back(ROUTES.slides[2]);
</script>

<style scoped>
.masuk-content { --background: #f7f9fb; }
.masuk {
  min-height: 100%;
  padding: calc(env(safe-area-inset-top, 0px) + 14px) 20px calc(env(safe-area-inset-bottom, 0px) + 28px);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}
.nav { display: flex; align-items: center; justify-content: space-between; }
.nav__btn {
  display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; padding: 0;
  border: 0; border-radius: 12px; background: #fff; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  font-size: 20px; color: #003178; cursor: pointer;
}
.nav__spasi { width: 38px; }
.nav__badge {
  display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 800;
  letter-spacing: 0.6px; text-transform: uppercase; color: #64748b;
}
.nav__badge i { width: 8px; height: 8px; border-radius: 50%; background: #f5b400; }
.kepala { display: flex; flex-direction: column; align-items: center; margin-top: 18px; text-align: center; }
.kepala__logo {
  display: flex; align-items: center; justify-content: center; width: 76px; height: 76px; border-radius: 22px;
  background: #fff; box-shadow: 0 0 40px rgba(47, 123, 224, 0.18), 0 4px 14px rgba(15, 23, 42, 0.08);
}
.kepala__logo :deep(svg) { width: 48px; height: 48px; }
.kepala__judul { margin: 14px 0 0; font-size: 28px; font-weight: 800; color: #003178; }
.kepala__desc { margin: 6px 0 0; font-size: 14px; line-height: 21px; color: #475569; }

.kartu { display: flex; flex-direction: column; margin-top: 22px; padding: 18px; border-radius: 20px; background: #fff; box-shadow: 0 4px 18px rgba(15, 23, 42, 0.06); }
.label { margin: 10px 0 6px; font-size: 13px; font-weight: 700; color: #191c1e; }
.label:first-child { margin-top: 0; }
.input {
  display: flex; align-items: center; gap: 10px; height: 50px; padding: 0 14px;
  border: 1.5px solid #dfe3ec; border-radius: 14px; background: #f8fafc; color: #64748b;
}
.input:focus-within { border-color: #003178; background: #fff; }
.input--galat { border-color: #d93025; }
.input ion-icon { flex: none; font-size: 20px; }
.input input { flex: 1; min-width: 0; border: 0; background: none; font: inherit; font-size: 15px; color: #191c1e; outline: none; }
.mata { display: flex; padding: 4px; border: 0; background: none; color: #64748b; cursor: pointer; }
.petunjuk { margin: 6px 2px 0; font-size: 12px; color: #64748b; }
.petunjuk--galat { color: #d93025; font-weight: 600; }
.opsi { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; font-size: 13px; }
.cek { display: flex; align-items: center; gap: 6px; color: #434652; }
.opsi a { font-weight: 700; color: #00639a; text-decoration: none; }
.tombol {
  display: flex; align-items: center; justify-content: center; gap: 8px; height: 52px; margin-top: 18px;
  border: 0; border-radius: 14px; background: #003178; font: inherit; font-size: 16px; font-weight: 800; color: #fff; cursor: pointer;
}
.tombol:disabled { opacity: 0.6; }
.tombol ion-icon { font-size: 20px; }

.panduan { display: flex; flex-direction: column; gap: 6px; margin: 16px 0 0; padding: 12px 14px; border-radius: 14px; background: #eef3ff; list-style: none; }
.panduan li { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; }
.panduan b { color: #003178; }
.panduan span { color: #434652; }
.daftar, .alt { margin: 16px 0 0; text-align: center; font-size: 14px; color: #475569; }
.alt { margin-top: 8px; font-size: 12px; }
.daftar a, .alt a { font-weight: 800; color: #00639a; text-decoration: none; }
</style>
