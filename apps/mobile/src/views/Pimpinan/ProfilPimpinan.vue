<template>
  <ion-page>
    <ion-content :fullscreen="true" class="profil-content">
      <div class="profil">
        <header class="topbar">
          <div class="topbar__brand">
            <div class="topbar__logo"><ion-icon :icon="businessOutline" /></div>
            <div class="topbar__text">
              <span class="topbar__eyebrow">SIKARYA Dikda Sulut</span>
              <h1 class="topbar__title">Executive Portal • Kepala Dinas</h1>
            </div>
          </div>
          <div class="topbar__actions">
            <button class="topbar__btn" type="button" aria-label="Kalender" @click="bukaAgenda"><ion-icon :icon="calendarOutline" /></button>
            <button class="topbar__btn" type="button" aria-label="Notifikasi" @click="bukaNotifikasi">
              <ion-icon :icon="notificationsOutline" />
              <i class="topbar__dot"></i>
            </button>
            <div class="topbar__avatar" role="button" aria-label="Menu akun" @click="bukaMenuAkun">{{ inisialAkun || '•' }}</div>
          </div>
        </header>

        <div class="body">
          <!-- Otoritas -->
          <section class="authority">
            <div class="authority__top">
              <span class="authority__label">Pimpinan • Dikda Prov. Sulut</span>
              <span class="authority__session"><i></i> Sesi Aktif</span>
            </div>
            <div class="authority__chips">
              <span class="chip chip--navy"><ion-icon :icon="shieldCheckmarkOutline" /> Akses Pemantauan</span>
              <span class="chip chip--amber"><ion-icon :icon="checkmarkCircleOutline" /> Baca-Saja</span>
            </div>
          </section>

          <!-- Kartu profil -->
          <section class="card profile">
            <div class="profile__top">
              <div class="profile__photo">
                <img v-if="pimpinan.photo" class="profile__img" :src="pimpinan.photo" :alt="pimpinan.name" />
                <span v-else class="profile__initial">{{ pimpinan.initial }}</span>
                <i class="profile__badge"><ion-icon :icon="ribbonOutline" /></i>
              </div>
              <div class="profile__info">
                <h2 class="profile__name">{{ pimpinan.name }}</h2>
                <b class="profile__role">{{ pimpinan.role }}</b>
                <span class="profile__status"><i></i> Aktif • Akses Pemantauan</span>
              </div>
            </div>
            <dl class="detail">
              <div v-for="d in detail" :key="d.label" class="detail__row" role="button" @click="salin(d)">
                <dt>{{ d.label }}</dt>
                <dd>{{ d.value }}</dd>
              </div>
            </dl>
          </section>

          <!-- Ringkasan -->
          <section>
            <div class="section-head">
              <h3 class="section-head__title"><ion-icon :icon="statsChartOutline" /> Ringkasan Pemantauan</h3>
              <span class="section-head__note">T.A. {{ tahunAjaran }}</span>
            </div>
            <div class="stats">
              <div v-for="s in stats" :key="s.label" class="stat" role="button" @click="buka(s.to)">
                <span class="stat__icon" :class="'stat__icon--' + s.tone"><ion-icon :icon="s.icon" /></span>
                <b class="stat__value">{{ s.value }}</b>
                <small class="stat__label">{{ s.label }}</small>
              </div>
            </div>
            <button class="audit" type="button" @click="buka(PIMPINAN_ROUTES.lomba)">
              <ion-icon class="audit__icon" :icon="clipboardOutline" />
              <span>Buka Pemantauan Lomba</span>
              <ion-icon :icon="arrowForwardOutline" />
            </button>
          </section>

          <!-- Kredensial -->
          <section>
            <div class="section-head">
              <h3 class="section-head__title"><ion-icon :icon="shieldOutline" /> Keamanan Akun</h3>
            </div>
            <div class="card security">
              <div class="cert">
                <div class="cert__head">
                  <span class="cert__icon"><ion-icon :icon="shieldCheckmarkOutline" /></span>
                  <div class="cert__text">
                    <b>Akun Pemantauan SIKARYA</b>
                    <small>Akses baca-saja • dibuat oleh admin</small>
                  </div>
                  <span class="cert__valid">Aktif</span>
                </div>
                <p class="cert__id">Login: <b>NIP {{ akun?.nomor || '-' }}</b></p>
                <button class="cert__sync" type="button" @click="infoAkses"><ion-icon :icon="shieldOutline" /> Tentang Hak Akses Pimpinan</button>
              </div>

              <div class="option option--pin">
                <span class="option__icon option__icon--amber"><ion-icon :icon="keypadOutline" /></span>
                <div class="option__text">
                  <b>Kata Sandi Akun</b>
                  <small>Dipakai untuk masuk ke Portal Eksekutif</small>
                </div>
                <button class="option__btn" type="button" @click="ubahSandi">Ubah</button>
              </div>
            </div>
          </section>

          <!-- Bantuan -->
          <section>
            <div class="section-head">
              <h3 class="section-head__title"><ion-icon :icon="headsetOutline" /> Bantuan</h3>
            </div>
            <div class="card help">
              <div v-for="h in help" :key="h.title" class="help__row" role="button" @click="bukaBantuanItem(h.key)">
                <span class="help__icon" :class="'help__icon--' + h.tone"><ion-icon :icon="h.icon" /></span>
                <div class="help__text">
                  <b>{{ h.title }}</b>
                  <small>{{ h.desc }}</small>
                </div>
                <ion-icon class="help__action" :icon="h.action" />
              </div>
            </div>
          </section>

          <button class="logout" type="button" @click="keluar"><ion-icon :icon="logOutOutline" /> Keluar dari Portal Eksekutif</button>
          <p class="version">SIKARYA DIKDA SULUT</p>
        </div>
      </div>
    </ion-content>
    <PimpinanTabbar />
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  businessOutline,
  calendarOutline,
  notificationsOutline,
  shieldCheckmarkOutline,
  checkmarkCircleOutline,
  ribbonOutline,
  statsChartOutline,
  documentOutline,
  trophyOutline,
  schoolOutline,
  clipboardOutline,
  arrowForwardOutline,
  shieldOutline,
  syncOutline,
  fingerPrintOutline,
  keypadOutline,
  headsetOutline,
  callOutline,
  bookOutline,
  downloadOutline,
  logOutOutline,
  mailOutline,
} from 'ionicons/icons';

import PimpinanTabbar from './PimpinanTabbar.vue';
import { usePimpinanAksi, PIMPINAN_ROUTES } from '../../composables/usePimpinanAksi';
import { ambilAkunPimpinan, ambilDasbor, inisialNama, HOTLINE_IT, type AkunPimpinan, type Dasbor } from '../../services/pimpinanService';
import { gantiSandiAkun, PesanError } from '../../lib/supabase';

const {
  bukaAgenda, bukaNotifikasi, bukaMenuAkun, buka, bukaUrl, keluar, jalankan, toast, formAlert, info, inisialAkun,
} = usePimpinanAksi();

const akun = ref<AkunPimpinan | null>(null);
const dasbor = ref<Dasbor | null>(null);

async function muat() {
  try {
    const [a, d] = await Promise.all([ambilAkunPimpinan(), ambilDasbor()]);
    akun.value = a;
    dasbor.value = d;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat profil.', 'danger');
  }
}

onIonViewWillEnter(muat);

const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();

const pimpinan = computed(() => ({
  name: akun.value?.nama ?? '',
  role: akun.value?.jabatan || 'Pimpinan',
  initial: inisialNama(akun.value?.nama ?? ''),
  photo: '',
}));

const detail = computed(() => [
  { label: 'NIP', value: akun.value?.nomor || '-' },
  { label: 'Satuan Kerja', value: akun.value?.unit || '-' },
  { label: 'Email', value: akun.value?.email || '-' },
]);

const stats = computed(() => {
  const d = dasbor.value;
  const s = d?.sekolah ?? [];
  const ikut = s.filter((x) => x.karya > 0).length;
  return [
    { value: String(d?.lombaTotal ?? 0), label: 'Lomba Terpantau', icon: documentOutline, tone: 'blue', to: PIMPINAN_ROUTES.lomba },
    { value: String((d?.sertifikatValid ?? 0) + (d?.sertifikatPemenang ?? 0)), label: 'Sertifikat Sah', icon: trophyOutline, tone: 'amber', to: PIMPINAN_ROUTES.prestasi },
    { value: s.length ? `${Math.round((ikut / s.length) * 100)}%` : '0%', label: 'Sekolah Berkarya', icon: schoolOutline, tone: 'sky', to: PIMPINAN_ROUTES.lomba },
  ];
});

async function salin(d: { label: string; value: string }) {
  try {
    await navigator.clipboard.writeText(d.value);
    toast(`${d.label} disalin.`, 'success');
  } catch {
    toast(`${d.label}: ${d.value}`);
  }
}

/* ---------- Keamanan akun ---------- */

async function ubahSandi() {
  const d = await formAlert(
    'Ubah Kata Sandi',
    [
      { name: 'lama', type: 'password', placeholder: 'Kata sandi lama' },
      { name: 'baru', type: 'password', placeholder: 'Kata sandi baru (min. 8 karakter)' },
      { name: 'ulang', type: 'password', placeholder: 'Ulangi kata sandi baru' },
    ],
    'Simpan',
    (v) => {
      if (!v.lama) return 'Isi kata sandi lama.';
      if ((v.baru ?? '').length < 8) return 'Kata sandi baru minimal 8 karakter.';
      if (v.baru === v.lama) return 'Kata sandi baru harus berbeda.';
      if (v.baru !== v.ulang) return 'Konfirmasi kata sandi tidak sama.';
      return '';
    },
  );
  if (!d) return;
  await jalankan('Menyimpan kata sandi...', () => gantiSandiAkun(d.lama, d.baru), 'Kata sandi diperbarui.');
}

function infoAkses() {
  info(
    'Akses Pemantauan',
    'Akun pimpinan bersifat baca-saja: Anda dapat memantau lomba, progres juri, partisipasi sekolah, dan bank talenta. Perubahan data dilakukan oleh admin SIKARYA.',
  );
}

/* ---------- Bantuan ---------- */

const help = [
  { key: 'hotline', title: 'Hotline Tim Teknis IT Dikda', desc: 'Layanan prioritas sekretariat', icon: headsetOutline, tone: 'blue', action: callOutline },
  { key: 'panduan', title: 'Panduan Portal Pimpinan', desc: 'Cara membaca data pemantauan', icon: bookOutline, tone: 'blue', action: arrowForwardOutline },
];

function bukaBantuanItem(key: string) {
  if (key === 'hotline') bukaUrl(HOTLINE_IT);
  else
    info(
      'Panduan Portal Pimpinan',
      'Beranda: ringkasan kinerja & lomba yang perlu perhatian. Pantau Lomba: progres validasi berkas dan penilaian juri per lomba. Prestasi: bank talenta dan rekomendasi hasil kurasi admin. Semua angka diambil langsung dari database SIKARYA; tekan "Muat Ulang" untuk data terbaru.',
    );
}
</script>

<style scoped>
.profil-content {
  --background: #f4f7fb;
}

.profil {
  min-height: 100%;
  background: #f4f7fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.profil ion-icon {
  flex-shrink: 0;
}

:where(.profil) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.profil) h1, :where(.profil) h2, :where(.profil) h3, :where(.profil) p, :where(.profil) dl, :where(.profil) dd {
  margin: 0;
}

/* Top bar */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 14px 10px;
  background: #fff;
}

.topbar__brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.topbar__logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  background: #003178;
  font-size: 22px;
  color: #fff;
}

.topbar__text {
  min-width: 0;
}

.topbar__eyebrow {
  display: block;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.3px;
  text-transform: uppercase;
  color: #00639a;
}

.topbar__title {
  overflow: hidden;
  font-size: 15px;
  line-height: 20px;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.topbar__btn {
  position: relative;
  display: flex;
  font-size: 22px;
  color: #434652;
}

.topbar__dot {
  position: absolute;
  top: 0;
  right: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e5383b;
}

.topbar__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 2px solid #b6d0f2;
  border-radius: 50%;
  background: #d9e8fb;
  font-size: 11px;
  font-weight: 800;
  color: #003178;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 0 14px 28px;
}

/* Otoritas */
.authority {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 8px;
}

.authority__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.authority__label {
  max-width: 190px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  line-height: 14px;
  text-transform: uppercase;
  color: #003178;
}

.authority__session {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border: 1px solid #b6d0f2;
  border-radius: 999px;
  background: #cfe3fb;
  font-size: 11px;
  font-weight: 600;
  line-height: 14px;
  color: #002b4d;
}

.authority__session i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
}

.authority__chips {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.chip ion-icon {
  font-size: 16px;
}

.chip--navy {
  background: #003178;
  color: #fff;
}

.chip--amber {
  border: 1px solid #f3d98a;
  background: #fdeab8;
  color: #5b3a00;
}

/* Kartu */
.card {
  border: 1px solid #e6e9ee;
  border-radius: 22px;
  background: #fff;
}

.profile {
  padding: 16px;
  background: linear-gradient(145deg, #ffffff 55%, #e8f1fb 100%);
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.06);
}

.profile__top {
  display: flex;
  gap: 14px;
}

.profile__photo {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 78px;
  height: 78px;
  flex: none;
  border-radius: 16px;
  background: linear-gradient(135deg, #5b7db3, #003178);
}

.profile__img {
  width: 100%;
  height: 100%;
  border-radius: 16px;
  object-fit: cover;
}

.profile__initial {
  font-size: 24px;
  font-weight: 800;
  color: #fff;
}

.profile__badge {
  position: absolute;
  right: -6px;
  bottom: -6px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 3px solid #fff;
  border-radius: 50%;
  background: #f5b400;
  font-size: 15px;
  color: #fff;
}

.profile__info {
  flex: 1;
  min-width: 0;
}

.profile__name {
  overflow: hidden;
  font-size: 19px;
  line-height: 26px;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile__role {
  display: block;
  margin-top: 2px;
  font-size: 13px;
  line-height: 18px;
  color: #00639a;
}

.profile__status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #00639a;
}

.profile__status i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
}

.detail {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  margin-top: 16px !important;
  border: 1px solid #e6e9ee;
  border-radius: 14px;
  background: #f1f4f8;
}

.detail__row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
}

.detail__row dt {
  flex: none;
  color: #64748b;
}

.detail__row dd {
  font-weight: 600;
  text-align: right;
}

/* Section head */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.section-head__title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 800;
}

.section-head__title ion-icon {
  font-size: 20px;
  color: #003178;
}

.section-head__note {
  font-size: 12px;
  font-weight: 700;
  color: #00639a;
}

.section-head__muted {
  font-size: 12px;
  color: #475569;
}

/* Statistik */
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 16px 6px;
  border: 1px solid #e6e9ee;
  border-radius: 20px;
  background: #fff;
}

.stat__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin-bottom: 8px;
  border-radius: 50%;
  font-size: 20px;
}

.stat__icon--blue {
  background: #d9e8fb;
  color: #003178;
}

.stat__icon--amber {
  background: #fde8b8;
  color: #92400e;
}

.stat__icon--sky {
  background: #cfe3fb;
  color: #00639a;
}

.stat__value {
  font-size: 24px;
  line-height: 28px;
  font-weight: 800;
}

.stat__label {
  font-size: 12px;
  color: #475569;
}

.audit {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 14px 16px;
  margin-top: 12px;
  border-radius: 14px;
  background: #e6eaf0 !important;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  color: #003178 !important;
}

.audit span {
  flex: 1;
}

.audit ion-icon {
  font-size: 20px;
}

/* Kredensial */
.security {
  padding: 14px;
}

.cert {
  padding: 14px;
  border: 1px solid #e6e9ee;
  border-radius: 18px;
  background: #f1f4f8;
}

.cert__head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.cert__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 12px;
  background: #003178;
  font-size: 24px;
  color: #fff;
}

.cert__text {
  flex: 1;
  min-width: 0;
}

.cert__text b {
  display: block;
  font-size: 15px;
}

.cert__text small {
  font-size: 12px;
  color: #475569;
}

.cert__valid {
  align-self: flex-start;
  padding: 2px 12px;
  border-radius: 999px;
  background: #d1fae5;
  font-size: 12px;
  font-weight: 700;
  color: #047857;
}

.cert__id {
  margin-top: 12px !important;
  font-family: 'JetBrains Mono', ui-monospace, 'Courier New', monospace;
  font-size: 11px;
  color: #475569;
}

.cert__id b {
  color: #191c1e;
}

.cert__sync {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  padding: 12px;
  margin-top: 12px;
  border-radius: 12px;
  background: #e2e7ee !important;
  font-size: 12px;
  font-weight: 600;
  color: #003178 !important;
}

.cert__sync ion-icon {
  font-size: 18px;
}

.option {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 4px 4px;
}

.option--pin {
  padding-top: 20px;
}

.option__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 14px;
  font-size: 24px;
}

.option__icon--blue {
  background: #d9e8fb;
  color: #003178;
}

.option__icon--amber {
  background: #fde0b0;
  color: #92400e;
}

.option__text {
  flex: 1;
  min-width: 0;
}

.option__text b {
  display: block;
  font-size: 14px;
  line-height: 20px;
}

.option__text small {
  display: block;
  font-size: 12px;
  line-height: 24px;
  color: #475569;
}

.option__btn {
  padding: 8px 14px;
  border-radius: 10px;
  background: #e6eaf0 !important;
  font-size: 12px;
  font-weight: 700;
  color: #003178 !important;
}

/* Switch */
.switch {
  position: relative;
  display: inline-block;
  width: 52px;
  height: 32px;
  flex: none;
}

.switch input {
  position: absolute;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.switch span {
  position: absolute;
  inset: 0;
  border: 2px solid #737783;
  border-radius: 999px;
  background: #e6e9ee;
  pointer-events: none;
  transition: background 0.2s ease, border-color 0.2s ease;
}

.switch span::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 5px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #737783;
  transform: translateY(-50%);
  transition: left 0.2s ease, width 0.2s ease, height 0.2s ease, background 0.2s ease;
}

.switch input:checked + span {
  border-color: #003178;
  background: #003178;
}

.switch input:checked + span::after {
  left: 23px;
  width: 24px;
  height: 24px;
  background: #fff;
}

/* Notifikasi */
.notif {
  padding: 8px 14px;
}

.notif__row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
}

.notif__text {
  flex: 1;
  min-width: 0;
}

.notif__text b {
  display: block;
  font-size: 13px;
  line-height: 18px;
}

.notif__text small {
  display: block;
  font-size: 12px;
  line-height: 17px;
  color: #475569;
}

/* Bantuan */
.help {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
}

.help__row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid #e6e9ee;
  border-radius: 16px;
  background: #f1f4f8;
}

.help__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 14px;
  background: #d9e8fb;
  font-size: 24px;
  color: #003178;
}

.help__text {
  flex: 1;
  min-width: 0;
}

.help__text b {
  display: block;
  font-size: 13px;
}

.help__text small {
  display: block;
  font-size: 12px;
  line-height: 22px;
  color: #475569;
}

.help__action {
  font-size: 20px;
  color: #475569;
}

/* Keluar */
.logout {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  padding: 18px;
  border-radius: 16px;
  background: #fcd7d4 !important;
  font-size: 14px;
  font-weight: 700;
  color: #93000a !important;
}

.logout ion-icon {
  font-size: 22px;
}

.version {
  font-size: 11px;
  text-align: center;
  color: #64748b;
}

.topbar__avatar,
.detail__row,
.stat,
.help__row {
  cursor: pointer;
}

.stat:active,
.help__row:active {
  opacity: 0.8;
}

.cert__sync:disabled {
  opacity: 0.7;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* === Perbaikan ukuran tombol (otomatis) === */
.option__btn { min-height: 34px; white-space: nowrap; }
</style>