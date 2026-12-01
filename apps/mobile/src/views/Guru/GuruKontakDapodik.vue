<template>
  <ion-page>
    <ion-content :fullscreen="true" class="peserta-content">
      <div class="page">

        <header class="bar">
          <div class="brand">
            <button class="icon-btn" type="button" aria-label="Kembali" @click="tutup">
              <ion-icon :icon="arrowBack" />
            </button>

            <div class="brand__text">
              <strong>Kontak &amp; Data Diri</strong>
              <span>SIKARYA Dikda Sulut • Akun Pendidik</span>
            </div>
          </div>
        </header>

        <main class="main">

          <!-- Status verifikasi akun -->
          <section class="sync-card">
            <div class="sync-card__icon">
              <ion-icon :icon="shieldCheckmarkOutline" />
            </div>

            <div>
              <strong>{{ guru.status === 'disetujui' ? 'Akun Terverifikasi Admin Dikda Sulut' : 'Akun Menunggu Verifikasi Admin' }}</strong>

              <span class="status status-info">
                <ion-icon :icon="checkmarkCircleOutline" />
                {{ guru.mapel || 'Guru Pembimbing' }}
              </span>

              <p>
                Data pokok dikunci setelah diperiksa Admin Dikda Sulut berdasarkan SK Penugasan Anda.
              </p>
            </div>
          </section>

          <!-- Data pokok (terkunci) -->
          <section class="panel">
            <div class="panel__head">
              <h2>
                <ion-icon :icon="lockClosedOutline" />
                Data Pokok Guru (Terkunci)
              </h2>
              <span class="status status-muted">Hanya-<br />Baca</span>
            </div>

            <div class="field">
              <label for="nama">
                Nama Lengkap &amp; Gelar <ion-icon :icon="lockClosedOutline" class="lock" />
              </label>
              <div class="input input--locked">
                <input id="nama" :value="guru.nama" readonly aria-readonly="true" />
                <ion-icon :icon="idCardOutline" class="input__trail" />
              </div>
            </div>

            <div class="field">
              <label for="nip">
                NUPTK / PegID <ion-icon :icon="lockClosedOutline" class="lock" />
              </label>
              <div class="input input--locked">
                <input id="nip" :value="guru.nuptk" readonly aria-readonly="true" />
                <ion-icon :icon="keypadOutline" class="input__trail" />
              </div>
            </div>

            <div class="field">
              <label for="sekolah">
                Satuan Pendidikan Induk <ion-icon :icon="lockClosedOutline" class="lock" />
              </label>
              <div class="input input--locked">
                <ion-icon :icon="schoolOutline" class="input__lead input__lead--blue" />
                <input id="sekolah" :value="guru.sekolah" readonly aria-readonly="true" />
                <small>{{ guru.kota }}</small>
              </div>
            </div>

            <div class="note">
              <ion-icon :icon="informationCircleOutline" />
              <p>
                Perubahan Nama, NUPTK, atau Sekolah Induk hanya dapat dilakukan oleh Admin
                Dikda Sulut. Hubungi admin jika ada data yang keliru.
              </p>
            </div>
          </section>

          <!-- Kontak mandiri -->
          <section class="panel">
            <div class="panel__head panel__head--line">
              <h2 class="blue">
                <ion-icon :icon="personCircleOutline" />
                Informasi Kontak Mandiri
              </h2>
              <span class="editable">Dapat Diubah</span>
            </div>

            <div class="field">
              <div class="label-row">
                <label for="email">Email Akun Belajar.id</label>
                <span class="tag tag--sso">
                  <ion-icon :icon="shieldCheckmarkOutline" /> Terhubung SSO
                </span>
              </div>

              <div class="input" :class="{ 'input--error': emailSalah }">
                <ion-icon :icon="mailOutline" class="input__lead" />
                <input
                  id="email"
                  v-model.trim="form.email"
                  type="email"
                  autocomplete="email"
                  inputmode="email"
                />
              </div>
              <p v-if="emailSalah" class="error" role="alert">Format email belum benar.</p>
              <p class="help">Digunakan untuk notifikasi verifikasi karya dan penjurian lomba.</p>
            </div>

            <div class="field">
              <div class="label-row">
                <label for="wa">Nomor WhatsApp / Seluler Aktif</label>
              </div>

              <div class="input" :class="{ 'input--error': teleponSalah }">
                <ion-icon :icon="callOutline" class="input__lead" />
                <input
                  id="wa"
                  v-model.trim="form.telepon"
                  type="tel"
                  autocomplete="tel"
                  inputmode="tel"
                />
              </div>
              <p v-if="teleponSalah" class="error" role="alert">
                Masukkan nomor seluler Indonesia yang valid (contoh: +62 812-3456-7890).
              </p>
              <p class="help">Diperlukan untuk koordinasi teknis penganugerahan karya guru.</p>
            </div>
          </section>

          <div class="actions">
            <button type="button" class="btn-validate" :disabled="!bisaSimpan || menyimpan" :aria-busy="menyimpan" @click="simpan">
              <ion-icon :icon="saveOutline" />
              {{ menyimpan ? 'Menyimpan...' : 'Simpan Perubahan Kontak' }}
            </button>
          </div>

          <p v-if="tersimpan" class="saved" role="status">
            <ion-icon :icon="checkmarkCircle" />
            Perubahan kontak berhasil disimpan.
          </p>

          <footer class="foot">
            Dinas Pendidikan Daerah Provinsi Sulawesi Utara • Kota Manado
          </footer>

        </main>
      </div>
    </ion-content>
  </ion-page>
</template>


<script setup lang="ts">

import { computed, onMounted, reactive, ref, watch } from 'vue';

import {
  IonPage,
  IonContent,
  IonIcon
} from '@ionic/vue';

import {
  arrowBack,
  shieldCheckmarkOutline,
  checkmarkCircleOutline,
  checkmarkCircle,
  lockClosedOutline,
  idCardOutline,
  keypadOutline,
  schoolOutline,
  informationCircleOutline,
  personCircleOutline,
  mailOutline,
  callOutline,
  saveOutline
} from 'ionicons/icons';

import { useGuruAksi, GURU_ROUTES } from '../../composables/useGuruAksi';
import { simpanKontak, ambilAkunGuru } from '../../services/guruService';
import { PesanError } from '../../lib/supabase';

const { kembali, konfirmasi, jalankan, toast } = useGuruAksi();

// Data pokok akun (hanya-baca, diverifikasi admin Dinas)
const guru = reactive({
  nama: '',
  nuptk: '',
  sekolah: '',
  kota: 'Kota Manado',
  mapel: '',
  status: 'menunggu' as string,
});

// Data kontak yang bisa diubah
const awal = reactive({ email: '', telepon: '' });

const form = reactive({ ...awal });

const tersimpan = ref(false);
const menyimpan = ref(false);

onMounted(async () => {
  try {
    const a = await ambilAkunGuru();
    Object.assign(guru, { nama: a.nama, nuptk: a.nuptk, sekolah: a.sekolah || '-', mapel: a.mapel, status: a.status });
    Object.assign(awal, { email: a.email, telepon: a.wa });
    Object.assign(form, awal);
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data akun.', 'danger');
  }
});

const emailSalah = computed(
  () => form.email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)
);

const teleponSalah = computed(() => {
  if (!form.telepon) return false;
  const angka = form.telepon.replace(/[\s-]/g, '');
  return !/^(\+62|62|0)8\d{8,11}$/.test(angka);
});

const berubah = computed(
  () =>
    form.email !== awal.email ||
    form.telepon !== awal.telepon
);

const bisaSimpan = computed(
  () =>
    berubah.value &&
    form.email.length > 0 &&
    form.telepon.length > 0 &&
    !emailSalah.value &&
    !teleponSalah.value
);

// Sembunyikan pesan "tersimpan" saat isian diubah lagi
watch(form, () => {
  if (berubah.value) tersimpan.value = false;
});

async function simpan() {
  if (!bisaSimpan.value || menyimpan.value) return;
  menyimpan.value = true;
  const data = { email: form.email, telepon: form.telepon, alamat: '' };
  const r = await jalankan('Menyimpan kontak...', () => simpanKontak(data), 'Perubahan kontak berhasil disimpan.');
  menyimpan.value = false;
  if (!r) return;
  Object.assign(awal, form);
  tersimpan.value = true;
}

/** Tombol kembali: tanya dulu jika ada perubahan yang belum disimpan. */
async function tutup() {
  if (berubah.value) {
    const ok = await konfirmasi('Buang perubahan?', 'Perubahan kontak yang belum disimpan akan hilang.', 'Buang', true);
    if (!ok) return;
  }
  kembali(GURU_ROUTES.profil);
}

</script>


<style scoped>

.peserta-content {
  --background: #f7f9fb;
}

.page {
  min-height: 100%;
  background: #f7f9fb;
  color: #191c1e;
  font-family:
    'Plus Jakarta Sans',
    system-ui,
    sans-serif;
}

ion-icon {
  flex: none;
  font-size: 20px;
}

button {
  border: 0;
  background: none;
  padding: 0;
  font-family: inherit;
  color: inherit;
  cursor: pointer;
}

h1,
h2,
p {
  margin: 0;
}

/* ---------- Header ---------- */

.bar {
  display: flex;
  align-items: center;

  padding:
    calc(env(safe-area-inset-top, 0px) + 8px)
    12px
    8px;

  background: #fff;
  border-bottom: 1px solid #d7dbe5;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .05);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand__text {
  display: flex;
  flex-direction: column;
}

.brand__text strong {
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
  color: #003178;
}

.brand__text span {
  font-size: 10px;
  color: #606572;
}

.icon-btn {
  display: flex;
  padding: 6px;
  color: #003178;
}

.icon-btn ion-icon {
  font-size: 24px;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 14px 28px;
}

/* ---------- Status ---------- */

.status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 10px;
  font-weight: 700;
  line-height: 14px;
}

.status ion-icon {
  font-size: 13px;
}

.status-info {
  background: #dce7ff;
  color: #0b4fa6;
}

.status-muted {
  padding: 6px 10px;
  border-radius: 8px;
  background: #eceff3;
  color: #50545d;
  font-weight: 600;
}

/* ---------- Kartu status verifikasi ---------- */

.sync-card {
  display: flex;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .04);
}

.sync-card__icon {
  width: 38px;
  height: 38px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #dce7ff;
  color: #003178;
}

.sync-card strong {
  display: block;
  font-size: 14px;
  line-height: 20px;
}

.sync-card .status {
  margin-top: 6px;
}

.sync-card p {
  margin-top: 6px;
  font-size: 11px;
  line-height: 16px;
  color: #3d4452;
}

/* ---------- Panel ---------- */

.panel {
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .04);
}

.panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eceef2;
}

.panel__head h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  line-height: 22px;
  font-weight: 800;
  color: #003178;
}

.panel__head h2 ion-icon {
  font-size: 22px;
}

.panel__head--line h2 {
  font-size: 15px;
}

.editable {
  flex: none;
  font-size: 11px;
  font-weight: 700;
  color: #0b4fa6;
}

/* ---------- Field ---------- */

.field {
  margin-top: 14px;
}

.field label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 7px;
  font-size: 11px;
  font-weight: 700;
  color: #3d4452;
}

.lock {
  font-size: 12px;
  color: #747985;
}

.label-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10px;
  font-weight: 700;
}

.tag ion-icon {
  font-size: 12px;
}

.tag--sso {
  color: #0b4fa6;
}

.tag--verified {
  padding: 3px 9px;
  border-radius: 20px;
  background: #dce7ff;
  color: #0b4fa6;
}

.input {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 50px;
  padding: 0 12px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #c3c9d6;
}

.input:focus-within {
  border-color: #00639a;
  box-shadow: 0 0 0 1px #00639a;
}

.input--locked {
  background: #eef0f4;
  border-color: #dfe2e8;
}

.input--locked:focus-within {
  border-color: #dfe2e8;
  box-shadow: none;
}

.input--error,
.input--error:focus-within {
  border-color: #ba1a1a;
  box-shadow: 0 0 0 1px #ba1a1a;
}

.input--area {
  align-items: flex-start;
  padding: 12px;
}

.input__lead {
  font-size: 22px;
  color: #565c69;
}

.input__lead--blue {
  color: #00639a;
}

.input__lead--top {
  margin-top: 2px;
}

.input__trail {
  font-size: 22px;
  color: #565c69;
}

.input input,
.input textarea {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: none;
  font-family: inherit;
  font-size: 14px;
  color: #191c1e;
}

.input input {
  height: 48px;
}

.input--locked input {
  font-weight: 600;
}

.input textarea {
  resize: none;
  line-height: 21px;
}

.input small {
  flex: none;
  font-size: 11px;
  color: #3d4452;
}

.btn-chip {
  flex: none;
  padding: 6px 11px;
  border-radius: 8px;
  background: #e8ebf0;
  color: #3d4452;
  font-size: 11px;
  font-weight: 700;
}

.help {
  margin-top: 6px;
  font-size: 11px;
  line-height: 16px;
  color: #50545d;
}

.error {
  margin-top: 6px;
  font-size: 11px;
  color: #ba1a1a;
}

.ok {
  margin-top: 6px;
  font-size: 11px;
  font-weight: 600;
  color: #087443;
}

/* ---------- Catatan ---------- */

.note {
  display: flex;
  gap: 10px;
  margin-top: 16px;
  padding: 14px;
  border-radius: 10px;
  background: #f0f2f5;
}

.note ion-icon {
  margin-top: 1px;
  color: #565c69;
}

.note p {
  font-size: 11px;
  line-height: 17px;
  color: #3d4452;
}

/* ---------- Tombol ---------- */

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.actions button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 50px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
}

.actions ion-icon {
  font-size: 22px;
}

.btn-validate {
  background: #0d47a1;
  color: #fff;
  box-shadow: 0 2px 4px rgba(0, 49, 120, .18);
}

.btn-validate:disabled {
  opacity: .45;
  cursor: not-allowed;
  box-shadow: none;
}

.btn-outline {
  border: 1px solid #c3c9d6;
  background: #fff;
  color: #0d47a1;
}

.btn-validate:focus-visible,
.btn-outline:focus-visible,
.btn-chip:focus-visible {
  outline: 2px solid #00639a;
  outline-offset: 2px;
}

.saved {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #087443;
}

.saved ion-icon {
  font-size: 18px;
}

.foot {
  padding: 0 8px;
  text-align: center;
  font-size: 11px;
  line-height: 16px;
  color: #747985;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}
.btn-outline:disabled,
.btn-chip:disabled {
  opacity: .55;
  cursor: not-allowed;
}

.spin {
  animation: putar 1s linear infinite;
}

@keyframes putar {
  to { transform: rotate(360deg); }
}

/* === Perbaikan ukuran tombol (otomatis) === */
.btn-chip { min-height: 32px; }
</style>