<template>
  <ion-page>
    <ion-content :fullscreen="true" class="peserta-content">
      <div class="page">

        <header class="bar">
          <div class="brand">
            <button class="icon-btn" type="button" aria-label="Kembali" @click="kembali(GURU_ROUTES.siswa)">
              <ion-icon :icon="arrowBack" />
            </button>

            <div class="brand__text">
              <strong>Riwayat Portofolio Siswa</strong>
              <span>{{ akun?.sekolah || 'Sekolah Anda' }} • SIKARYA Dikda Sulut</span>
            </div>
          </div>

          <button class="icon-btn" type="button" aria-label="Menu lainnya" @click="menuLainnya">
            <ion-icon :icon="ellipsisVertical" />
          </button>
        </header>

        <main class="main">

          <!-- Profil siswa -->
          <section class="profile">
            <div class="profile__top">
              <div class="profile__avatar">{{ inisial }}</div>

              <div class="profile__text">
                <div class="profile__name">
                  <h1>{{ siswa.nama }}</h1>
                  <span class="status status-green"><i class="dot"></i> {{ siswa.status }}</span>
                </div>

                <p>NISN: {{ siswa.nisn }} <i class="sep"></i> Kelas: {{ siswa.kelas }}</p>

                <p class="profile__minat">
                  <ion-icon :icon="schoolOutline" />
                  {{ siswa.peminatan }}
                </p>
              </div>
            </div>

            <div class="stats">
              <div class="stat">
                <strong class="c-navy">{{ statistik.diikuti }}</strong>
                <span>Lomba Diikuti</span>
              </div>

              <div class="stat">
                <strong class="c-blue">{{ statistik.penjurian }}</strong>
                <span>Dalam Penjurian</span>
              </div>

              <div class="stat">
                <strong class="c-orange">{{ statistik.juara }}</strong>
                <span>Lolos Juara</span>
              </div>
            </div>
          </section>

          <!-- Tab -->
          <div class="segment" role="tablist">
            <button
              type="button"
              role="tab"
              :aria-selected="tab === 'karya'"
              :class="{ active: tab === 'karya' }"
              @click="tab = 'karya'"
            >
              <ion-icon :icon="folderOpenOutline" />
              Karya &amp; Lomba ({{ lomba.length }})
            </button>

            <button
              type="button"
              role="tab"
              :aria-selected="tab === 'audit'"
              :class="{ active: tab === 'audit' }"
              @click="tab = 'audit'"
            >
              <ion-icon :icon="receiptOutline" />
              Log Audit Status
            </button>
          </div>

          <!-- Karya & Lomba -->
          <template v-if="tab === 'karya'">

            <div class="section-head">
              <h2>Daftar Partisipasi Kompetisi</h2>
              <small>Tahun Ajaran {{ tahunAjaran }}</small>
            </div>

            <article v-for="l in lomba" :key="l.id" class="card">

              <div class="card__head">
                <span class="event">
                  <ion-icon :icon="l.icon" />
                  {{ l.kompetisi }}
                </span>

                <span class="status" :class="l.tipe === 'juara' ? 'status-gold' : 'status-amber'">
                  <ion-icon v-if="l.tipe === 'juara'" :icon="trophyOutline" />
                  {{ l.label }}
                </span>
              </div>

              <h3>{{ l.judul }}</h3>

              <p class="date">
                <ion-icon :icon="calendarOutline" />
                Tanggal Submisi: <strong>{{ l.tanggal }}</strong>
              </p>

              <!-- Dalam penjurian -->
              <template v-if="l.tipe === 'proses'">
                <div class="score score--gray">
                  <ion-icon :icon="chatboxEllipsesOutline" />
                  <p>
                    <strong>Skor Sementara: {{ l.skor }}</strong> • Catatan: {{ l.catatan }}
                  </p>
                </div>

                <div class="card__foot card__foot--end">
                  <button type="button" class="btn-outline" @click="lihatDetail(l)">
                    Lihat Detail Submisi
                    <ion-icon :icon="arrowForward" />
                  </button>
                </div>
              </template>

              <!-- Juara -->
              <template v-else>
                <div class="score score--green">
                  <ion-icon :icon="checkmarkCircleOutline" />
                  <span>Validasi Dikda Sulut: Selesai</span>
                  <strong>Skor Akhir: {{ l.skor }}</strong>
                </div>

                <div class="card__foot">
                  <small>No. Reg: {{ l.noReg }}</small>

                  <button v-if="l.idSertifikat" type="button" class="btn-gold" @click="unduhSertifikat(l)">
                    <ion-icon :icon="downloadOutline" />
                    Unduh E-Sertifikat
                  </button>
                </div>
              </template>

            </article>

            <p v-if="!memuat && !lomba.length" class="empty-note">Siswa ini belum mengikuti lomba atau mengirim karya.</p>

            <!-- Catatan pembimbing (belum disimpan di database) -->
            <section v-if="catatanGuru" class="panel">
              <h2 class="panel__title">
                <ion-icon :icon="personCircleOutline" />
                Catatan Guru Pembimbing
              </h2>

              <blockquote class="note">
                <p>“{{ catatanGuru.isi }}”</p>

                <footer>
                  <span>{{ catatanGuru.nama }}</span>
                  <small>Diperbarui: {{ catatanGuru.tanggal }}</small>
                </footer>
              </blockquote>
            </section>

          </template>

          <!-- Log audit -->
          <template v-else>

            <div class="section-head">
              <h2>Riwayat Perubahan Status</h2>
              <span class="status status-green">Audit Trail Terverifikasi</span>
            </div>

            <ol class="timeline">
              <li v-for="(r, i) in log" :key="r.tanggal + r.jam + i" class="tl" :class="'tl--' + Math.min(i, 1)">
                <span class="tl__dot"></span>

                <div class="tl__body">
                  <div class="tl__top">
                    <strong>{{ r.tanggal }}</strong>
                    <time>{{ r.jam }}</time>
                  </div>

                  <p class="tl__status">{{ r.status }}</p>
                  <p class="tl__by">{{ r.oleh }}</p>
                </div>
              </li>
            </ol>

          </template>

          <!-- Aksi -->
          <div class="actions">
            <button type="button" class="btn-validate" :disabled="mencetak" :aria-busy="mencetak" @click="cetakRekap">
              <ion-icon :icon="documentsOutline" />
              {{ mencetak ? 'Menyiapkan PDF...' : 'Cetak Rekap Portofolio (PDF)' }}
            </button>

            <button type="button" class="btn-outline btn-outline--block" @click="kembaliKeDaftar">
              <ion-icon :icon="arrowBack" />
              Kembali ke Daftar Siswa
            </button>
          </div>

        </main>
      </div>
    </ion-content>
  </ion-page>
</template>


<script setup lang="ts">

import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';

import {
  IonPage,
  IonContent,
  IonIcon,
  onIonViewWillEnter
} from '@ionic/vue';

import {
  arrowBack,
  arrowForward,
  ellipsisVertical,
  schoolOutline,
  folderOpenOutline,
  receiptOutline,
  calendarOutline,
  colorPaletteOutline,
  bulbOutline,
  trophyOutline,
  chatboxEllipsesOutline,
  checkmarkCircleOutline,
  downloadOutline,
  personCircleOutline,
  documentsOutline
} from 'ionicons/icons';

import { useGuruAksi, GURU_ROUTES } from '../../composables/useGuruAksi';
import {
  ambilSiswaByNisn, ambilPortofolioSiswa, ambilRiwayatStatus,
  type LombaSiswaGuru,
} from '../../services/guruService';
import { useAkunGuru } from '../../composables/useAkunGuru';
import { PesanError } from '../../lib/supabase';
import { bukaSertifikat } from '../../lib/sertifikat';
import { cetakPortofolio } from '../../lib/portofolio';

const route = useRoute();
const { kembali, buka, bukaUrl, jalankan, pilihMenu, info, bagikan, toast } = useGuruAksi();

const tab = ref<'karya' | 'audit'>('karya');

const { akun, tahunAjaran } = useAkunGuru();

// NISN dari URL: /gururiwayatsiswa?nisn=...
const nisnUrl = computed(() => String(route.params.nisn ?? route.query.nisn ?? ''));

const LABEL_STATUS: Record<string, string> = {
  aktif: 'Aktif', lulus: 'Lulus', nonaktif: 'Pindah / Non-Aktif', ditangguhkan: 'Ditangguhkan',
  menunggu: 'Menunggu', perbaikan: 'Perlu Perbaikan', ditolak: 'Ditolak',
};

const siswa = reactive({
  nama: '',
  status: '-',
  nisn: '',
  kelas: '-',
  peminatan: ''
});

type Lomba = LombaSiswaGuru & { icon: string; noReg: string };
const lomba = ref<Lomba[]>([]);
const memuat = ref(true);

const statistik = computed(() => ({
  diikuti: lomba.value.length,
  penjurian: lomba.value.filter((l) => l.tipe === 'proses').length,
  juara: lomba.value.filter((l) => l.tipe === 'juara').length
}));

const inisial = computed(() =>
  siswa.nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
);

// TODO: catatan guru pembimbing belum disimpan di database
const catatanGuru = null as null | { isi: string; nama: string; tanggal: string };

const log = ref<{ tanggal: string; jam: string; status: string; oleh: string }[]>([]);

function ikonLomba(kompetisi: string) {
  return /riset|inovasi|ilmiah|sains|teknologi/i.test(kompetisi) ? bulbOutline : colorPaletteOutline;
}

async function muat() {
  if (!nisnUrl.value) return kembali(GURU_ROUTES.siswa);
  memuat.value = true;
  try {
    const s = await ambilSiswaByNisn(nisnUrl.value);
    Object.assign(siswa, {
      nama: s.nama,
      status: LABEL_STATUS[s.status] ?? s.status,
      nisn: s.nisn,
      kelas: s.kelas,
      peminatan: [s.jenjang, s.sekolah].filter(Boolean).join(' • ')
    });
    const [porto, riwayat] = await Promise.all([ambilPortofolioSiswa(s.nisn), ambilRiwayatStatus(s.id)]);
    lomba.value = porto.map((l) => ({ ...l, icon: ikonLomba(l.kompetisi), noReg: `SIK-${String(l.id).padStart(5, '0')}` }));
    log.value = riwayat.map((r) => {
      const d = new Date(r.waktu);
      return {
        tanggal: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' }),
        jam: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA',
        status:
          r.jenis === 'verifikasi_akun'
            ? `Akun ${r.statusBaru === 'aktif' ? 'Disetujui' : LABEL_STATUS[r.statusBaru] ?? r.statusBaru}`
            : `Status ${LABEL_STATUS[r.statusBaru] ?? r.statusBaru}${r.catatan ? ` (${r.catatan})` : ''}`,
        oleh: r.oleh
      };
    });
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat riwayat siswa.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

const mencetak = ref(false);

function lihatDetail(l: Lomba) {
  info(
    'Detail Submisi',
    `${l.judul} • ${l.kompetisi}. Status: ${l.label}. Tanggal submisi: ${l.tanggal}. ` +
      `Skor sementara: ${l.skor}/100.` +
      (l.catatan ? ` Catatan: ${l.catatan}` : '')
  );
}

async function unduhSertifikat(l: Lomba) {
  if (!l.idSertifikat) return;
  try {
    await bukaSertifikat(l.idSertifikat);
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal membuka sertifikat.', 'danger');
  }
}

/** Rekap portofolio siswa (halaman cetak / simpan PDF) dari riwayat lomba yang sudah dimuat. */
function cetakRekap() {
  try {
    cetakPortofolio(
      { nama: siswa.nama, nisn: siswa.nisn, sekolah: akun.value?.sekolah || '-', kelas: siswa.kelas !== '-' ? siswa.kelas : '' },
      lomba.value.map((l) => ({
        judulKarya: l.judul, lomba: l.kompetisi, bidang: '', tahun: l.tanggal,
        status: l.tipe === 'proses' ? 'penjurian' : 'diumumkan', nilai: null, peringkat: null,
        hasilTeks: l.skor !== '-' && l.tipe !== 'proses' ? `${l.label} (nilai ${l.skor})` : l.label,
      })),
    );
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal menyiapkan rekap.', 'danger');
  }
}

function kembaliKeDaftar() {
  kembali(GURU_ROUTES.siswa);
}

async function menuLainnya() {
  const p = await pilihMenu(siswa.nama, [
    { text: 'Kelola Status Siswa', value: 'status' },
    { text: 'Unggah Karya untuk Siswa Ini', value: 'unggah' },
    { text: 'Cetak Rekap Portofolio (PDF)', value: 'cetak' },
    { text: 'Bagikan Ringkasan', value: 'bagikan' },
  ]);
  if (p === 'status') buka(GURU_ROUTES.kelolaStatus(siswa.nisn), 'Halaman Kelola Status');
  else if (p === 'unggah') buka(`${GURU_ROUTES.unggahKarya}?nisn=${siswa.nisn}`, 'Halaman Unggah Karya');
  else if (p === 'cetak') cetakRekap();
  else if (p === 'bagikan')
    bagikan(
      `Portofolio ${siswa.nama}`,
      `${siswa.nama} (Kelas ${siswa.kelas}) • ${statistik.value.diikuti} lomba diikuti, ${statistik.value.juara} juara.`
    );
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
h3,
p,
ol,
blockquote {
  margin: 0;
}

ol {
  padding: 0;
  list-style: none;
}

/* ---------- Header ---------- */

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;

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
  gap: 6px;
  min-width: 0;
}

.brand__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand__text strong {
  font-size: 17px;
  line-height: 21px;
  font-weight: 800;
  color: #003178;
}

.brand__text span {
  font-size: 11px;
  color: #191c1e;
}

.icon-btn {
  display: flex;
  padding: 6px;
  color: #191c1e;
}

.icon-btn ion-icon {
  font-size: 24px;
}

.brand .icon-btn {
  color: #003178;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 14px 28px;
}

/* ---------- Pill ---------- */

.status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 11px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  line-height: 15px;
}

.status ion-icon {
  font-size: 14px;
}

.status-green {
  background: #d9f4e4;
  color: #0b5f3a;
}

.status-amber {
  background: #fff0c7;
  border: 1px solid #f0d58a;
  color: #7a4b00;
}

.status-gold {
  background: #fff0c7;
  border: 1px solid #f0c76a;
  color: #7a4b00;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #0f9d6b;
}

.sep {
  display: inline-block;
  width: 1px;
  height: 12px;
  margin: 0 6px;
  vertical-align: middle;
  background: #9aa0ac;
}

/* ---------- Profil ---------- */

.profile {
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .04);
}

.profile__top {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid #eceef2;
}

.profile__avatar {
  width: 62px;
  height: 62px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #0d47a1;
  color: #fff;
  font-size: 20px;
  font-weight: 700;
}

.profile__text {
  flex: 1;
  min-width: 0;
}

.profile__name {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.profile__name h1 {
  font-size: 18px;
  line-height: 24px;
  font-weight: 700;
}

.profile__text > p {
  margin-top: 3px;
  font-size: 12px;
  color: #3d4452;
}

.profile__minat {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #606572 !important;
}

.profile__minat ion-icon {
  font-size: 16px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 14px;
}

.stat {
  padding: 12px 6px;
  border-radius: 10px;
  background: #eef0f4;
  text-align: center;
}

.stat strong {
  display: block;
  font-size: 20px;
  line-height: 24px;
  font-weight: 700;
}

.stat span {
  font-size: 11px;
  color: #3d4452;
}

.c-navy {
  color: #003178;
}

.c-blue {
  color: #0b5cad;
}

.c-orange {
  color: #c26a00;
}

/* ---------- Tab ---------- */

.segment {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 14px;
  background: #e8ebf0;
  border: 1px solid #dde1e8;
}

.segment button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  border-radius: 10px;
  color: #3d4452;
  font-size: 13px;
  font-weight: 600;
}

.segment button.active {
  background: #fff;
  color: #003178;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .12);
}

.segment button:focus-visible {
  outline: 2px solid #00639a;
  outline-offset: 2px;
}

/* ---------- Daftar ---------- */

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 4px;
}

.section-head h2 {
  font-size: 14px;
  font-weight: 700;
}

.section-head small {
  font-size: 11px;
  color: #606572;
}

.card {
  padding: 16px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .04);
}

.card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
}

.event {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  font-weight: 700;
  color: #003178;
}

.event ion-icon {
  font-size: 18px;
}

.card h3 {
  margin-top: 12px;
  font-size: 17px;
  line-height: 25px;
  font-weight: 700;
}

.date {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  font-size: 13px;
  color: #50545d;
}

.date strong {
  font-weight: 500;
  color: #191c1e;
}

.score {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding: 12px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 20px;
}

.score--gray {
  background: #eef0f4;
  border: 1px solid #dfe2e8;
  color: #3d4452;
}

.score--gray ion-icon {
  font-size: 24px;
  color: #003178;
}

.score--gray strong {
  color: #003178;
}

.score--green {
  background: #e6f7ee;
  border: 1px solid #b6e4cb;
  color: #0b5f3a;
}

.score--green ion-icon {
  font-size: 22px;
  color: #0f9d6b;
}

.score--green span {
  flex: 1;
  font-size: 13px;
}

.score--green strong {
  flex: none;
  font-size: 12px;
}

.card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid #eceef2;
}

.card__foot--end {
  justify-content: flex-end;
}

.card__foot small {
  font-size: 11px;
  color: #50545d;
}

.btn-outline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid #aeb4c1;
  border-radius: 10px;
  background: #fff;
  color: #003178;
  font-size: 13px;
  font-weight: 700;
}

.btn-outline ion-icon {
  font-size: 18px;
}

.btn-gold {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #fbbf24;
  color: #3d2800;
  font-size: 13px;
  font-weight: 700;
}

.btn-gold ion-icon {
  font-size: 18px;
}

/* ---------- Catatan ---------- */

.panel {
  padding: 16px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .04);
}

.panel__title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 700;
}

.panel__title ion-icon {
  font-size: 24px;
  color: #003178;
}

.empty-note {
  margin: 12px 0;
  text-align: center;
  font-size: 13px;
  color: #64748b;
}

.note {
  margin-top: 12px;
  padding: 14px;
  border-radius: 0 10px 10px 0;
  background: #eef0f4;
  border-left: 4px solid #0d47a1;
}

.note p {
  font-size: 13px;
  line-height: 25px;
  font-style: italic;
  color: #3d4452;
}

.note footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 10px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #dfe2e8;
  font-size: 11px;
  color: #3d4452;
}

.note footer small {
  color: #606572;
}

/* ---------- Log audit ---------- */

.timeline {
  position: relative;
  padding: 0 0 0 4px;
}

.timeline::before {
  content: '';
  position: absolute;
  left: 12px;
  top: 8px;
  bottom: 30px;
  width: 3px;
  border-radius: 2px;
  background: #c3cfe3;
}

.tl {
  position: relative;
  display: flex;
  gap: 14px;
  margin-bottom: 14px;
}

.tl__dot {
  z-index: 1;
  width: 18px;
  height: 18px;
  flex: none;
  margin-top: 14px;
  box-sizing: border-box;
  border-radius: 50%;
  background: #fff;
  border: 4px solid #0b6bd1;
}

.tl--1 .tl__dot {
  border-color: #6b7280;
}

.tl__body {
  flex: 1;
  min-width: 0;
  padding: 12px 14px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #dfe2e8;
  font-size: 12px;
}

.tl__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.tl__top strong {
  font-size: 14px;
}

.tl__top time {
  font-size: 11px;
  color: #606572;
}

.tl__status {
  margin-top: 6px;
  font-weight: 700;
}

.tl__by {
  margin-top: 4px;
  font-size: 11px;
  color: #50545d;
}

/* ---------- Aksi ---------- */

.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
}

.btn-validate {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  min-height: 52px;
  border-radius: 12px;
  background: #0d47a1;
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 49, 120, .22);
}

.btn-validate ion-icon {
  font-size: 22px;
}

.btn-outline--block {
  width: 100%;
  min-height: 48px;
  border-radius: 12px;
}

.btn-validate:focus-visible,
.btn-outline:focus-visible,
.btn-gold:focus-visible {
  outline: 2px solid #00639a;
  outline-offset: 2px;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}

.btn-validate:disabled {
  opacity: .7;
  cursor: progress;
}


/* === Perbaikan ukuran tombol (otomatis) === */
.btn-gold { white-space: nowrap; padding-left: 10px; padding-right: 10px; }
</style>