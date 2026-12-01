<template>
  <ion-page>
    <ion-content :fullscreen="true" class="peserta-content">
      <div class="page">

        <!-- Header -->
        <header class="bar">
          <div class="brand">
            <button class="icon-btn" type="button" aria-label="Kembali" @click="kembali()">
              <ion-icon :icon="arrowBack" />
            </button>

            <div class="brand__text">
              <strong>Hasil Lomba &amp; Prestasi</strong>
              <span>SIKARYA Dikda Sulut</span>
            </div>
          </div>

          <div class="bar__actions">
            <button class="icon-btn" type="button" aria-label="Dokumen" @click="menuDokumen">
              <ion-icon :icon="documentTextOutline" />
            </button>
            <button class="icon-btn" type="button" aria-label="Notifikasi" @click="bukaNotifikasi">
              <ion-icon :icon="notificationsOutline" />
            </button>
          </div>
        </header>

        <main class="main">

          <!-- Kartu Profil Siswa -->
          <section class="profile-card">
            <div class="profile-card__head">
              <span class="profile-card__avatar">{{ inisial(siswa.nama) }}</span>
              <div class="profile-card__info">
                <strong>{{ siswa.nama }}</strong>
                <small>NISN: {{ siswa.nisn }} • {{ siswa.sekolah }}</small>
              </div>
            </div>

            <div class="profile-card__stats">
              <div class="stat-box">
                <span class="stat-box__label">Total Capaian</span>
                <div class="stat-box__val">
                  <strong>{{ jumlahJuara }}</strong> <small>Prestasi Sah</small>
                </div>
              </div>

              <div class="stat-box">
                <span class="stat-box__label">Karya Terkirim</span>
                <div class="stat-box__val">
                  <strong>{{ karya.length }}</strong> <small>• {{ jumlahPenjurian }} penjurian</small>
                </div>
              </div>
            </div>

            <div class="profile-card__footer">
              <span>Terverifikasi TTE BSrE Dikda</span>
              <span class="badge-dapodik" role="button" @click="buka(SISWA_ROUTES.profil)">
                <ion-icon :icon="checkmarkCircle" />
                Sinkron Dapodik
              </span>
            </div>
          </section>

          <!-- Filter Tab -->
          <div class="filter-tabs" role="tablist" aria-label="Filter Lomba">
            <button
              type="button"
              role="tab"
              class="filter-btn"
              :class="{ 'filter-btn--active': filterAktif === 'semua' }"
              :aria-selected="filterAktif === 'semua'"
              @click="filterAktif = 'semua'"
            >
              <ion-icon :icon="checkmark" />
              Semua Lomba
            </button>

            <button
              type="button"
              role="tab"
              class="filter-btn"
              :class="{ 'filter-btn--active': filterAktif === 'diumumkan' }"
              :aria-selected="filterAktif === 'diumumkan'"
              @click="filterAktif = 'diumumkan'"
            >
              Diumumkan <span v-if="jumlahDiumumkan" class="filter-badge">{{ jumlahDiumumkan }}</span>
            </button>

            <button
              type="button"
              role="tab"
              class="filter-btn"
              :class="{ 'filter-btn--active': filterAktif === 'penjurian' }"
              :aria-selected="filterAktif === 'penjurian'"
              @click="filterAktif = 'penjurian'"
            >
              Dalam Penjurian
            </button>
          </div>

          <!-- Daftar Kartu Hasil Lomba -->
          <div class="achievement-list">
            <p v-if="memuat" class="ach-card__desc sk-memuat">Memuat karya Anda...</p>
            <p v-else-if="!karyaTampil.length" class="ach-card__desc">
              {{ karya.length ? 'Tidak ada karya pada filter ini.' : 'Belum ada karya yang dikirim. Unggah karya pertama Anda dari menu Unggah Karya.' }}
            </p>

            <article
              v-for="k in karyaTampil"
              :key="k.idKaryaLomba"
              class="ach-card"
              :class="{ 'ach-card--gold': k.status === 'diumumkan' && juara(k) }"
            >
              <div class="ach-card__top">
                <span v-if="k.status === 'diumumkan'" class="status" :class="juara(k) ? 'status-amber' : 'status-blue'">
                  <ion-icon :icon="juara(k) ? ribbonOutline : medalOutline" />
                  {{ labelHasil(k) }}
                </span>
                <span v-else class="status status-amber-light">
                  <ion-icon :icon="timeOutline" />
                  Dalam Penjurian
                </span>
                <small class="ach-card__meta-top">{{ [k.kategori, k.tahun].filter(Boolean).join(' • ') }}</small>
              </div>
              <h3>{{ k.lomba }}</h3>
              <p class="ach-card__desc">{{ k.bidang }} • Karya: "{{ k.judulKarya }}"</p>

              <template v-if="k.status === 'diumumkan'">
                <div v-if="k.nilai !== null" class="score-box">
                  <span class="score-box__label">Nilai Akhir Dewan Juri</span>
                  <strong class="score-box__val">{{ k.nilai }} <small>/ 100</small></strong>
                </div>
                <blockquote v-if="k.catatanJuri" class="quote-box">
                  <ion-icon :icon="chatboxEllipsesOutline" />
                  <p>"{{ k.catatanJuri }}"</p>
                </blockquote>
                <div v-if="juara(k)" class="ach-card__actions">
                  <button v-if="k.adaSk" type="button" class="btn-outline" @click="lihatSk(String(k.idLomba))">
                    <ion-icon :icon="documentTextOutline" />
                    Lihat SK
                  </button>
                  <button v-if="k.idSertifikat" type="button" class="btn-primary-sm" @click="unduhSertifikat(String(k.idSertifikat))">
                    <ion-icon :icon="cloudDownloadOutline" />
                    Unduh E-Sertifikat
                  </button>
                </div>
                <div v-else-if="k.idSertifikat" class="ach-card__actions ach-card__actions--single">
                  <button type="button" class="btn-light-blue" @click="unduhPartisipasi(String(k.idSertifikat))">
                    <ion-icon :icon="documentAttachOutline" />
                    Unduh Sertifikat Partisipasi (PDF)
                  </button>
                </div>
              </template>

              <template v-else>
                <div class="schedule-box">
                  <div class="schedule-box__icon">
                    <ion-icon :icon="calendarOutline" />
                  </div>
                  <div class="schedule-box__text">
                    <strong>Pengumuman Dijadwalkan:</strong>
                    <span>{{ formatPengumuman(k.tanggalPengumuman) }}</span>
                  </div>
                </div>
                <div class="pending-notice" role="button" @click="ingatkanPengumuman(k)">
                  <ion-icon :icon="hourglassOutline" />
                  <span>{{ pengingat.has(k.idKaryaLomba) ? 'Pengingat pengumuman aktif' : 'Hasil dan sertifikat belum dirilis dewan juri' }}</span>
                </div>
              </template>
            </article>
          </div>

          <!-- Banner SNBP & Beasiswa -->
          <section class="snbp-banner">
            <div class="snbp-banner__icon">
              <ion-icon :icon="schoolOutline" />
            </div>

            <div class="snbp-banner__text">
              <strong>Kebutuhan SNBP &amp; Beasiswa</strong>
              <p>
                Seluruh sertifikat telah dibubuhi QR Code Verifikasi BSrE sah dari Dinas Pendidikan
                Daerah Provinsi Sulawesi Utara.
              </p>
            </div>
          </section>

          <!-- Tombol Cetak Portofolio -->
          <button type="button" class="btn-cta-gold" @click="cetakPortofolio">
            <ion-icon :icon="printOutline" />
            <span>Cetak Portofolio Prestasi Resmi (PDF)</span>
          </button>

        </main>
      </div>
    </ion-content>
    <SiswaTabbar />
  </ion-page>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { ambilAkunSiswa, ambilKaryaSaya } from '../../services/siswaService';
import type { KaryaSaya } from '../../services/siswaService';
import { PesanError } from '../../lib/supabase';
import {
  arrowBack,
  documentTextOutline,
  notificationsOutline,
  checkmarkCircle,
  checkmark,
  ribbonOutline,
  medalOutline,
  chatboxEllipsesOutline,
  cloudDownloadOutline,
  documentAttachOutline,
  timeOutline,
  calendarOutline,
  hourglassOutline,
  schoolOutline,
  printOutline,
  cloudUploadOutline,
  folder,
  personOutline
} from 'ionicons/icons';

import { useSiswaAksi, SISWA_ROUTES } from '../../composables/useSiswaAksi';
import SiswaTabbar from './SiswaTabbar.vue';

const { kembali, ganti, buka, bukaNotifikasi, bukaDokumen, pilihMenu, konfirmasi, toast } = useSiswaAksi();

const filterAktif = ref<'semua' | 'diumumkan' | 'penjurian'>('semua');

const siswa = reactive({ nama: '', nisn: '', sekolah: '' });
const karya = ref<KaryaSaya[]>([]);
const memuat = ref(true);

const karyaTampil = computed(() =>
  filterAktif.value === 'semua' ? karya.value : karya.value.filter((k) => k.status === filterAktif.value),
);
const juara = (k: KaryaSaya) => k.peringkat !== null && k.peringkat >= 1 && k.peringkat <= 3;
const jumlahJuara = computed(() => karya.value.filter((k) => k.status === 'diumumkan' && juara(k)).length);
const jumlahDiumumkan = computed(() => karya.value.filter((k) => k.status === 'diumumkan').length);
const jumlahPenjurian = computed(() => karya.value.filter((k) => k.status === 'penjurian').length);

function labelHasil(k: KaryaSaya) {
  if (juara(k)) return `Juara ${k.peringkat}`;
  if (k.peringkat) return `Peringkat ${k.peringkat}`;
  return 'Peserta';
}

const formatPengumuman = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA'
    : 'Belum dijadwalkan';

onIonViewWillEnter(async () => {
  memuat.value = true;
  try {
    const [akun, daftar] = await Promise.all([ambilAkunSiswa(), ambilKaryaSaya()]);
    Object.assign(siswa, { nama: akun.nama, nisn: akun.nisn, sekolah: akun.sekolah });
    karya.value = daftar;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat karya Anda.', 'danger');
  } finally {
    memuat.value = false;
  }
});

function inisial(nama: string) {
  return nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function lihatSk(id: string) {
  bukaDokumen('sk-pemenang', id);
}

function unduhSertifikat(id: string) {
  bukaDokumen('e-sertifikat', id);
}

function unduhPartisipasi(id: string) {
  bukaDokumen('sertifikat-partisipasi', id);
}

function cetakPortofolio() {
  bukaDokumen('portofolio');
}

async function menuDokumen() {
  const p = await pilihMenu('Dokumen Prestasi', [
    { text: 'Cetak Portofolio Prestasi (PDF)', value: 'portofolio' },
    { text: 'Ajukan Validasi Sertifikat Baru', value: 'validasi' },
  ]);
  if (p === 'portofolio') cetakPortofolio();
  else if (p === 'validasi') buka(SISWA_ROUTES.validasi, 'Validasi sertifikat');
}

const pengingat = reactive(new Set<number>());
async function ingatkanPengumuman(k: KaryaSaya) {
  if (pengingat.has(k.idKaryaLomba)) return toast('Pengingat sudah aktif.');
  const ok = await konfirmasi(
    'Aktifkan pengingat?',
    `Anda akan mendapat notifikasi saat hasil ${k.lomba} diumumkan.`,
    'Aktifkan',
  );
  if (!ok) return;
  // TODO: simpan pengingat ke server (belum ada tabel notifikasi)
  pengingat.add(k.idKaryaLomba);
  toast('Pengingat pengumuman diaktifkan.', 'success');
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
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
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
  text-align: left;
}

h1,
h2,
h3,
p {
  margin: 0;
}

small {
  font-size: 11px;
}

/* ---------- Header ---------- */

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 12px 10px;
  background: #fff;
  border-bottom: 1px solid #d7dbe5;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand__text strong {
  font-size: 15px;
  line-height: 20px;
  font-weight: 800;
  color: #003178;
}

.brand__text span {
  font-size: 11px;
  line-height: 14px;
  color: #50545d;
}

.bar__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  display: flex;
  padding: 6px;
  color: #003178;
}

.icon-btn ion-icon {
  font-size: 22px;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 14px 28px;
}

/* ---------- Profile Card ---------- */

.profile-card {
  padding: 16px;
  border-radius: 18px;
  background: linear-gradient(135deg, #002256 0%, #0b4fa6 100%);
  color: #fff;
  box-shadow: 0 4px 12px rgba(0, 49, 120, 0.2);
}

.profile-card__head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.profile-card__avatar {
  width: 44px;
  height: 44px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.profile-card__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.profile-card__info strong {
  font-size: 16px;
  font-weight: 800;
  line-height: 22px;
}

.profile-card__info small {
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.85);
}

.profile-card__stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.stat-box {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.stat-box__label {
  display: block;
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 2px;
}

.stat-box__val {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.stat-box__val strong {
  font-size: 16px;
  font-weight: 800;
}

.stat-box__val small {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.9);
}

.profile-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);
}

.badge-dapodik {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 10.5px;
  font-weight: 700;
}

.badge-dapodik ion-icon {
  font-size: 13px;
  color: #72efb2;
}

/* ---------- Filter Tabs ---------- */

.filter-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: #eef0f4;
  border: 1px solid #dfe2e8;
}

.filter-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 38px;
  padding: 4px 6px;
  border-radius: 9px;
  font-size: 11.5px;
  font-weight: 700;
  color: #50545d;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.filter-btn ion-icon {
  font-size: 15px;
}

.filter-btn--active {
  background: #003178;
  color: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.filter-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: #dce7ff;
  color: #003178;
  font-size: 9.5px;
  font-weight: 800;
}

.filter-btn--active .filter-badge {
  background: #fff;
  color: #003178;
}

/* ---------- Achievement List & Cards ---------- */

.achievement-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ach-card {
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.ach-card--gold {
  border: 1.5px solid #f6d060;
  box-shadow: 0 2px 8px rgba(246, 208, 96, 0.2);
}

.ach-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.ach-card__meta-top {
  font-weight: 600;
  color: #606572;
}

.ach-card h3 {
  font-size: 15px;
  line-height: 21px;
  font-weight: 800;
  color: #191c1e;
  margin-bottom: 4px;
}

.ach-card__desc {
  font-size: 11.5px;
  line-height: 16px;
  color: #50545d;
}

/* Status Pills */

.status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  line-height: 15px;
}

.status ion-icon {
  font-size: 13px;
}

.status-amber {
  background: #fff3cd;
  color: #8a5a00;
}

.status-blue {
  background: #cfe3fb;
  color: #0b4fa6;
}

.status-amber-light {
  background: #fff8e1;
  color: #9c6500;
}

/* Score Box */

.score-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f4f6fa;
  border: 1px solid #e1e5ed;
}

.score-box__label {
  font-size: 11.5px;
  font-weight: 600;
  color: #50545d;
}

.score-box__val {
  font-size: 18px;
  font-weight: 800;
  color: #003178;
}

.score-box__val small {
  font-size: 11px;
  font-weight: 600;
  color: #606572;
}

/* Quote Box */

.quote-box {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fafbfc;
  border-left: 3px solid #0b4fa6;
}

.quote-box ion-icon {
  font-size: 16px;
  color: #0b4fa6;
  margin-top: 1px;
}

.quote-box p {
  font-size: 11.5px;
  line-height: 16px;
  font-style: italic;
  color: #3d4452;
}

/* Schedule Box */

.schedule-box {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff9e6;
  border: 1px solid #fce8b2;
}

.schedule-box__icon {
  width: 32px;
  height: 32px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #ffe89e;
  color: #8a5a00;
}

.schedule-box__icon ion-icon {
  font-size: 17px;
}

.schedule-box__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.schedule-box__text strong {
  font-size: 11px;
  font-weight: 700;
  color: #8a5a00;
}

.schedule-box__text span {
  font-size: 11.5px;
  font-weight: 600;
  color: #3d4452;
}

.pending-notice {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
  padding: 8px;
  border-radius: 8px;
  background: #f2f4f8;
  color: #606572;
  font-size: 11px;
  font-weight: 600;
}

.pending-notice ion-icon {
  font-size: 15px;
  color: #747985;
}

/* Card Actions */

.ach-card__actions {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 8px;
  margin-top: 12px;
}

.ach-card__actions--single {
  grid-template-columns: 1fr;
}

.btn-outline,
.btn-primary-sm,
.btn-light-blue {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 10px;
  border-radius: 10px;
  font-size: 11.5px;
  font-weight: 700;
}

.btn-outline {
  background: #fff;
  border: 1px solid #aeb4c1;
  color: #003178;
}

.btn-primary-sm {
  background: #003178;
  color: #fff;
}

.btn-light-blue {
  background: #e8f1fd;
  border: 1px solid #c5dbf8;
  color: #0b4fa6;
}

.btn-outline ion-icon,
.btn-primary-sm ion-icon,
.btn-light-blue ion-icon {
  font-size: 16px;
}

/* ---------- SNBP Banner ---------- */

.snbp-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border-radius: 16px;
  background: #eef5ff;
  border: 1px solid #cfe3fb;
}

.snbp-banner__icon {
  width: 36px;
  height: 36px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #003178;
  color: #fff;
}

.snbp-banner__icon ion-icon {
  font-size: 20px;
}

.snbp-banner__text strong {
  display: block;
  font-size: 13px;
  font-weight: 800;
  color: #003178;
  margin-bottom: 3px;
}

.snbp-banner__text p {
  font-size: 11.5px;
  line-height: 17px;
  color: #3d4452;
}

/* ---------- CTA Gold Button ---------- */

.btn-cta-gold {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 50px;
  padding: 0 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, #f6d060 0%, #e5b323 100%);
  color: #382600;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 3px 8px rgba(229, 179, 35, 0.3);
}

.btn-cta-gold ion-icon {
  font-size: 20px;
  color: #382600;
}

/* ---------- Bottom Navigation Bar ---------- */

.pending-notice,
.badge-dapodik {
  cursor: pointer;
}

/* === Perbaikan ukuran tombol (otomatis) === */
.btn-outline, .btn-primary-sm { white-space: nowrap; }
</style>
