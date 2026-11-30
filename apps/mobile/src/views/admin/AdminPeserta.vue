<template>
  <ion-page>
    <ion-content :fullscreen="true" class="peserta-content">
      <div class="page">

        <header class="bar">
          <div class="brand">
            <div class="brand__logo">
              <ion-icon :icon="shieldCheckmarkOutline" />
            </div>

            <div class="brand__text">
              <strong>TTE BSEr Terhubung Aktif</strong>
              <span>
                <i class="dot"></i>
                Sistem Kurasi Talenta Kota Manado
              </span>
            </div>
          </div>

          <div class="bar__actions">
            <button class="icon-btn" type="button" aria-label="Notifikasi" @click="bukaNotifikasi">
              <ion-icon :icon="notificationsOutline" />
              <i v-if="menunggu" class="notification-badge">{{ menunggu }}</i>
            </button>

            <button class="profile" type="button" aria-label="Akun" @click="bukaMenuAkun">
              SU
            </button>
          </div>
        </header>


        <main class="main">

          <section class="hero">
            <div class="hero__top">
              <div>
                <div class="hero__tag">
                  Sistem Kurasi Talenta Kota Manado
                </div>

                <span class="hero__year">
                  TP {{ new Date().getFullYear() }}
                </span>
              </div>
            </div>

            <h1>
              Manajemen Peserta &<br />
              Validasi Prestasi
            </h1>

            <div class="hero__stats">

              <div class="hero-stat">
                <span>Menunggu</span>
                <strong>{{ menunggu }}</strong>
              </div>

              <div class="hero-stat">
                <span>Tervalidasi</span>
                <strong>{{ tervalidasi }}</strong>
              </div>

              <div class="hero-stat">
                <span>E-Sertifikat</span>
                <strong>{{ sertifikat }}</strong>
              </div>

            </div>
          </section>

          <section class="search-section">
            <div class="search">
              <ion-icon :icon="searchOutline" />
              <input
                v-model="query"
                type="text"
                placeholder="Cari NISN, nama peserta, atau sekolah..."
              />
              <button type="button" class="filter-btn" aria-label="Filter sekolah" @click="pilihSekolah">
                <ion-icon :icon="optionsOutline" />
              </button>
            </div>
          </section>

          <section class="content-tabs">
            <button
              type="button"
              :class="{ active: activeTab === 'validasi' }"
              @click="activeTab = 'validasi'"
            >
              <ion-icon :icon="checkmarkCircleOutline" />
              Validasi Prestasi
              <span>{{ menunggu }}</span>
            </button>
            <button
              type="button"
              :class="{ active: activeTab === 'kurasi' }"
              @click="activeTab = 'kurasi'"
            >
              <ion-icon :icon="ribbonOutline" />
              Kurasi Talenta
            </button>
            <button type="button" class="small-tab" aria-label="Urutkan" @click="urutkan">
              <ion-icon :icon="optionsOutline" />
            </button>
          </section>

          <template v-if="activeTab === 'validasi'">
            <section class="top-talenta">
              <div class="talenta-head">
                <div>
                  <span class="medal">
                    <ion-icon :icon="trophyOutline" />
                  </span>

                  <div>
                    <strong>
                      Top 10 Talenta Seni & Sains Kota Manado
                    </strong>

                    <small>
                      Berdasarkan nilai lomba &amp; sertifikat valid
                    </small>
                  </div>
                </div>

                <span class="national">
                  Seleksi<br />
                  Nasional
                </span>
              </div>


              <div v-if="topTalenta" class="talenta-item" role="button" tabindex="0" @click="buka(ADMIN_ROUTES.talenta, 'Halaman Kurasi Talenta')">
                <div class="rank">
                  #1
                </div>
                <div class="talenta-person">
                  <strong>{{ topTalenta.nama }}</strong>
                  <span>
                    {{ topTalenta.sekolah }}<template v-if="topTalenta.bidang || topTalenta.lomba"> • {{ topTalenta.bidang || topTalenta.lomba }}</template>
                  </span>
                </div>
                <div class="score">
                  <strong>{{ topTalenta.skor ?? topTalenta.sertifikatValid }}</strong>
                  <small>{{ topTalenta.skor !== null ? '/100' : 'sertifikat' }}</small>
                </div>
              </div>
              <p v-else class="filter-info">Belum ada nilai lomba atau sertifikat valid untuk kurasi talenta.</p>
            </section>

            <section class="queue-section">
              <div class="section-head">
                <div>
                  <h2>Daftar Antrean Validasi</h2>
                  <span class="waiting">
                    {{ menunggu }} Menunggu
                  </span>
                </div>

                <button v-if="antreanTampil.length > BATAS" type="button" @click="tampilSemua = !tampilSemua">
                  {{ tampilSemua ? 'Ringkas ↑' : 'Lihat Semua →' }}
                </button>
              </div>

              <p v-if="filterSekolah || query" class="filter-info">
                Filter: {{ [query && `"${query}"`, filterSekolah].filter(Boolean).join(' • ') }}
                <button type="button" @click="resetFilter">Hapus filter</button>
              </p>

              <TransitionGroup name="list">
                <article
                  v-for="peserta in antreanDitampilkan"
                  :key="peserta.id"
                  class="participant-card"
                >

                  <div class="participant-head">

                    <div class="person-info">

                      <div
                        class="avatar"
                        :class="peserta.avatarTone"
                      >
                        {{ peserta.initial }}
                      </div>

                      <div>
                        <strong>{{ peserta.nama }}</strong>

                        <span>
                          {{ peserta.asal }}
                        </span>

                        <small class="verified">
                          <ion-icon :icon="checkmarkCircleOutline" />
                          Akun Siswa Terverifikasi
                        </small>

                        <small class="nisn">
                          NISN: {{ peserta.nisn }}
                        </small>
                      </div>

                    </div>

                    <span
                      class="status"
                      :class="peserta.statusTone"
                    >
                      {{ peserta.status }}
                    </span>

                  </div>

                  <div class="achievement">
                    <div class="achievement-head">
                      <div>
                        <strong>{{ peserta.lomba }}</strong>
                        <span>
                          {{ peserta.waktu }}
                        </span>
                      </div>
                    </div>

                    <p>
                      "{{ peserta.judul }}"
                    </p>

                    <div class="files">
                      <button
                        v-for="file in peserta.files"
                        :key="file.nama"
                        type="button"
                        class="file"
                        @click="bukaBerkas(peserta, file)"
                      >
                        <ion-icon :icon="file.icon" />

                        <span>
                          {{ file.nama }}
                        </span>

                        <small>
                          {{ file.size }}
                        </small>
                      </button>
                    </div>
                  </div>

                  <div class="tte-status">
                    <span>
                      <ion-icon :icon="documentTextOutline" />
                      Berkas Sertifikat
                    </span>

                    <strong>
                      <ion-icon :icon="checkmarkCircleOutline" />
                      {{ peserta.files.length ? 'Terlampir' : 'Tidak ada' }}
                    </strong>
                  </div>

                  <div class="actions">

                    <button
                      type="button"
                      class="btn-reject"
                      :disabled="sibuk === peserta.id"
                      @click="tolak(peserta)"
                    >
                      <ion-icon :icon="closeCircleOutline" />
                      Minta Revisi / Tolak
                    </button>

                    <button
                      type="button"
                      class="btn-validate"
                      :disabled="sibuk === peserta.id"
                      @click="validasi(peserta)"
                    >
                      <ion-icon :icon="checkmarkCircleOutline" />
                      {{ sibuk === peserta.id ? 'Memproses...' : 'Validasi Sertifikat' }}
                    </button>
                  </div>
                </article>

                <article
                  v-for="v in validTampil"
                  :key="'v-' + v.id"
                  class="participant-card validated-card"
                >
                  <div class="participant-head">
                    <div class="person-info">
                      <div class="avatar avatar-yellow">{{ v.initial }}</div>
                      <div>
                        <strong>{{ v.nama }}</strong>
                        <span>
                          {{ v.asal }}
                        </span>

                        <small class="verified">
                          <ion-icon :icon="checkmarkCircleOutline" />
                          Akun Siswa Terverifikasi
                        </small>
                      </div>
                    </div>

                    <span class="status status-success">
                      Tervalidasi
                      <br />
                      (Terarsip)
                    </span>
                  </div>

                  <div class="achievement">
                    <div class="achievement-title">
                      {{ v.lomba }}
                    </div>

                    <p>
                      "{{ v.judul }}"
                    </p>

                  </div>


                  <div class="archive-info">
                    <span>
                      Diarsipkan di SIM-Prestasi Sulut
                    </span>

                    <button type="button" @click="unduhSertifikat(v)">
                      <ion-icon :icon="downloadOutline" />
                      Lihat Sertifikat
                    </button>
                  </div>
                </article>
              </TransitionGroup>

              <p v-if="memuat && !pesertaList.length && !validList.length" class="empty">
                Memuat antrean validasi...
              </p>
              <p v-else-if="!pesertaList.length && !validList.length" class="empty">
                Belum ada sertifikat prestasi yang diunggah siswa.
              </p>
              <p v-else-if="!antreanTampil.length && !validTampil.length" class="empty">
                Tidak ada peserta yang cocok dengan pencarian / filter.
              </p>
              <p v-else-if="!antreanTampil.length" class="empty empty--ok">
                <ion-icon :icon="checkmarkCircleOutline" /> Semua antrean validasi sudah diproses.
              </p>

            </section>
            <section class="data-center">
              <div class="data-icon">
                <ion-icon :icon="serverOutline" />
              </div>

              <div>
                <strong>
                  Pusat Data Integrasi Prestasi
                </strong>

                <p>
                  Arsip portofolio siswa terprestasi
                  dan dapat diverifikasi melalui
                  sistem pusat pendidikan.
                </p>
              </div>
            </section>

            <button
              v-if="antreanTampil.length"
              type="button"
              class="mass-validation"
              @click="validasiSemua"
            >
              <ion-icon :icon="checkmarkCircleOutline" />
              Validasi Massal
            </button>
          </template>

          <template v-else>
            <section class="kurasi-empty">
              <div class="kurasi-icon">
                <ion-icon :icon="ribbonOutline" />
              </div>

              <h2>
                Kurasi Talenta Daerah
              </h2>

              <p>
                Kelola dan pilih peserta berprestasi
                untuk masuk dalam daftar talenta
                unggulan Kota Manado.
              </p>

              <button type="button" @click="buka(ADMIN_ROUTES.talenta, 'Halaman Kurasi Talenta')">
                Mulai Kurasi Talenta
                <ion-icon :icon="arrowForwardOutline" />
              </button>
            </section>
          </template>
        </main>
      </div>
    </ion-content>

    <AdminTabBar></AdminTabBar>
  </ion-page>
</template>


<script setup lang="ts">
import { computed, ref } from 'vue';

import {
  IonPage,
  IonContent,
  IonIcon,
  onIonViewWillEnter
} from '@ionic/vue';

import { shieldCheckmarkOutline, notificationsOutline, searchOutline, optionsOutline, checkmarkCircleOutline, ribbonOutline, trophyOutline, documentTextOutline, closeCircleOutline, downloadOutline, serverOutline, arrowForwardOutline, fileTrayFullOutline } from 'ionicons/icons';

import AdminTabBar from './AdminTabBar.vue';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import {
  validasiPrestasi, tolakPrestasi, validasiMassal, ambilSertifikatAdmin, ambilTalenta, ambilUrlBerkasAdmin,
  type SertifikatAdmin, type Talenta,
} from '../../services/adminService';
import { namaBerkas, PesanError } from '../../lib/supabase';

const {
  buka, bukaNotifikasi, bukaMenuAkun, formAlert, pilihMenu, konfirmasi, jalankan, bukaUrl, toast,
} = useAdminAksi();

const query = ref('');
const activeTab = ref<'validasi' | 'kurasi'>('validasi');
const filterSekolah = ref('');
const urutan = ref<'terbaru' | 'nama'>('terbaru');
const tampilSemua = ref(false);
const sibuk = ref<number | null>(null);
const BATAS = 5;

type Berkas = { nama: string; size: string; icon: string; path: string | null };
type Peserta = {
  id: number; initial: string; avatarTone: string; nama: string; asal: string; nisn: string;
  status: string; statusTone: string; lomba: string; waktu: string; judul: string; files: Berkas[];
};
type Tervalidasi = { id: number; initial: string; nama: string; asal: string; nisn: string; lomba: string; judul: string; path: string | null };

const pesertaList = ref<Peserta[]>([]);
const validList = ref<Tervalidasi[]>([]);
const menunggu = ref(0);
const tervalidasi = ref(0);
const sertifikat = ref(0);
const topTalenta = ref<Talenta | null>(null);
const memuat = ref(true);

const AVATAR = ['avatar-purple', 'avatar-blue'];
const inisial = (nama: string) =>
  nama.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

function waktuRelatif(iso: string) {
  const menit = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (menit < 60) return `Diajukan: ${Math.max(menit, 1)} menit lalu`;
  const jam = Math.round(menit / 60);
  if (jam < 24) return `Diajukan: ${jam} jam lalu`;
  const hari = Math.round(jam / 24);
  if (hari === 1) return 'Diajukan: Kemarin';
  if (hari < 7) return `Diajukan: ${hari} hari lalu`;
  return `Diajukan: ${new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

const keteranganLomba = (s: SertifikatAdmin) =>
  [s.lomba, s.tingkat && `Tingkat ${s.tingkat}`].filter(Boolean).join(' – ');
const keteranganJudul = (s: SertifikatAdmin) =>
  [s.peringkat, s.judul && s.judul !== s.lomba ? s.judul : '', s.penyelenggara && `Penyelenggara: ${s.penyelenggara}`]
    .filter(Boolean)
    .join(' • ') || 'Sertifikat prestasi';

async function muat() {
  memuat.value = true;
  try {
    const [d, t] = await Promise.all([ambilSertifikatAdmin(), ambilTalenta().catch(() => [] as Talenta[])]);
    pesertaList.value = d.menunggu.map((s, i) => ({
      id: s.id,
      initial: inisial(s.nama),
      avatarTone: AVATAR[i % 2],
      nama: s.nama,
      asal: s.sekolah,
      nisn: s.nisn,
      status: 'Menunggu Validasi',
      statusTone: 'status-warning',
      lomba: keteranganLomba(s),
      waktu: waktuRelatif(s.diunggah),
      judul: keteranganJudul(s),
      files: s.path ? [{ nama: namaBerkas(s.path) || 'Berkas sertifikat', size: 'Sertifikat', icon: documentTextOutline, path: s.path }] : [],
    }));
    validList.value = d.valid.map((s) => ({
      id: s.id, initial: inisial(s.nama), nama: s.nama, asal: s.sekolah, nisn: s.nisn,
      lomba: keteranganLomba(s), judul: keteranganJudul(s), path: s.path,
    }));
    menunggu.value = d.menunggu.length;
    tervalidasi.value = d.jumlahValid;
    sertifikat.value = d.jumlahSertifikatPemenang;
    topTalenta.value = t[0] ?? null;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data peserta.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

/* ---------- Cari, filter, urut ---------- */

const cocok = (p: { nama: string; asal: string; nisn: string }) => {
  const q = query.value.trim().toLowerCase();
  return (
    (!filterSekolah.value || p.asal === filterSekolah.value) &&
    (!q || `${p.nama} ${p.asal} ${p.nisn}`.toLowerCase().includes(q))
  );
};

const antreanTampil = computed(() => {
  const list = pesertaList.value.filter(cocok);
  return urutan.value === 'nama' ? [...list].sort((a, b) => a.nama.localeCompare(b.nama)) : list;
});
const antreanDitampilkan = computed(() =>
  tampilSemua.value ? antreanTampil.value : antreanTampil.value.slice(0, BATAS),
);
const validTampil = computed(() => validList.value.filter(cocok));

async function pilihSekolah() {
  const sekolah = [...new Set([...pesertaList.value, ...validList.value].map((p) => p.asal))];
  const p = await pilihMenu('Filter Sekolah', [
    { text: 'Semua Sekolah', value: '__semua' },
    ...sekolah.map((s) => ({ text: s, value: s })),
  ]);
  if (p) filterSekolah.value = p === '__semua' ? '' : p;
}

async function urutkan() {
  const p = await pilihMenu('Urutkan Antrean', [
    { text: 'Pengajuan terbaru', value: 'terbaru' },
    { text: 'Nama peserta A–Z', value: 'nama' },
  ]);
  if (p) urutan.value = p as typeof urutan.value;
}

function resetFilter() {
  query.value = '';
  filterSekolah.value = '';
}

/* ---------- Aksi peserta ---------- */

async function bukaPath(path: string | null) {
  if (!path) return toast('Berkas sertifikat tidak ditemukan.', 'warning');
  const url = await jalankan('Membuka berkas...', () => ambilUrlBerkasAdmin(path));
  if (url) bukaUrl(url);
}

function bukaBerkas(_p: Peserta, f: Berkas) {
  bukaPath(f.path);
}

async function validasi(p: Peserta) {
  const ok = await konfirmasi(
    'Validasi sertifikat?',
    `Prestasi ${p.nama} (${p.lomba}) akan dinyatakan valid dan diarsipkan sebagai portofolio siswa.`,
    'Validasi',
  );
  if (!ok) return;
  sibuk.value = p.id;
  const r = await jalankan('Memvalidasi sertifikat...', () => validasiPrestasi(p.id), `Prestasi ${p.nama} tervalidasi.`);
  sibuk.value = null;
  if (r) await muat();
}

async function tolak(p: Peserta) {
  const jenis = await pilihMenu(`${p.nama} • ${p.lomba}`, [
    { text: 'Minta perbaikan (siswa unggah ulang)', value: 'perbaikan' },
    { text: 'Tolak sertifikat', value: 'ditolak', danger: true },
  ]);
  if (!jenis) return;
  const d = await formAlert(
    jenis === 'perbaikan' ? 'Minta Perbaikan' : 'Tolak Sertifikat',
    [{ name: 'alasan', type: 'textarea', placeholder: 'Tulis alasan yang akan dibaca siswa...' }],
    'Kirim',
    (v) => ((v.alasan ?? '').trim().length < 10 ? 'Alasan minimal 10 karakter.' : ''),
  );
  if (!d) return;
  sibuk.value = p.id;
  const r = await jalankan(
    'Menyimpan hasil pemeriksaan...',
    () => tolakPrestasi(p.id, d.alasan.trim(), jenis as 'perbaikan' | 'ditolak'),
    jenis === 'perbaikan' ? 'Permintaan perbaikan dikirim ke siswa.' : 'Sertifikat ditolak.',
  );
  sibuk.value = null;
  if (r) await muat();
}

async function validasiSemua() {
  const list = antreanTampil.value;
  if (!list.length) return;
  const ok = await konfirmasi(
    'Validasi massal?',
    `${list.length} sertifikat yang sedang ditampilkan akan divalidasi sekaligus. Pastikan semua berkas sudah diperiksa.`,
    `Validasi ${list.length} Sertifikat`,
  );
  if (!ok) return;
  const r = await jalankan('Memproses validasi massal...', () => validasiMassal(list.map((p) => p.id)));
  if (!r) return;
  toast(`${r.jumlah} sertifikat berhasil divalidasi.`, 'success');
  await muat();
}

function unduhSertifikat(v: Tervalidasi) {
  bukaPath(v.path);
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
p {
  margin: 0;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;

  padding:
    calc(env(safe-area-inset-top, 0px) + 8px)
    16px
    8px;

  background: #fff;

  border-bottom: 1px solid #d7dbe5;

  box-shadow:
    0 1px 3px rgba(0, 0, 0, .05);
}

.brand {
  display: flex;
  align-items: center;
  gap: 9px;
}

.brand__logo {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #dce7ff;
  color: #003178;
}

.brand__logo ion-icon {
  font-size: 20px;
}

.brand__text {
  display: flex;
  flex-direction: column;
}

.brand__text strong {
  font-size: 12px;
  line-height: 16px;
  color: #191c1e;
}

.brand__text span {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 9px;
  color: #606572;
}

.dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #16a34a;
}

.bar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-btn {
  position: relative;
  display: flex;
  padding: 5px;
  color: #4b5060;
}

.icon-btn ion-icon {
  font-size: 22px;
}

.notification-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
  background: #ba1a1a;
  color: #fff;
  font-size: 7px;
  font-style: normal;
  font-weight: 700;
}

.profile {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #dce7ff;
  color: #003178;
  font-size: 10px;
  font-weight: 700;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding:
    12px
    12px
    24px;
}

.hero {
  position: relative;
  overflow: hidden;
  min-height: 174px;
  padding: 14px;
  border-radius: 15px;
  background:
    linear-gradient(
      145deg,
      #00408c 0%,
      #0052a5 50%,
      #00699b 100%
    );

  color: #fff;
  box-shadow:
    0 2px 6px rgba(0, 49, 120, .15);
}

.hero::after {
  content: '';
  position: absolute;
  right: -50px;
  bottom: -70px;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background:
    rgba(255, 255, 255, .06);
}

.hero__top {
  position: relative;
  display: flex;
  justify-content: space-between;
  z-index: 1;
}

.hero__tag {
  display: inline-flex;
  padding: 4px 12px;
  border-radius: 20px;
  background:
    rgba(255, 255, 255, .16);

  border:
    1px solid
    rgba(255, 255, 255, .2);

  font-size: 9px;
  color: #e0ebff;
}

.hero__year {
  position: absolute;
  right: 0;
  top: 3px;
  font-size: 10px;
  font-weight: 600;
  color: #fff;
}

.hero h1 {
  position: relative;
  z-index: 2;
  margin-top: 15px;
  font-size: 21px;
  line-height: 25px;
  font-weight: 800;
  letter-spacing: -.4px;
}

.hero__stats {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 2;
  display: grid;
  grid-template-columns:
    repeat(3, 1fr);

  gap: 5px;
}

.hero-stat {
  padding: 7px 5px;
  text-align: center;
  border-radius: 7px;
  background:
    rgba(255, 255, 255, .12);
}

.hero-stat span {
  display: block;
  font-size: 8px;
  color: #dbe9ff;
}

.hero-stat strong {
  display: block;
  margin-top: 1px;
  font-size: 15px;
  line-height: 17px;
}

.search {
  position: relative;
  display: flex;
  align-items: center;
}

.search > ion-icon {
  position: absolute;
  left: 12px;
  color: #6c7280;
  font-size: 17px;
}

.search input {
  width: 100%;
  height: 43px;
  box-sizing: border-box;
  padding: 0 42px 0 38px;
  border: 1px solid #d1d5df;
  border-radius: 11px;
  background: #fff;
  outline: none;
  font-family: inherit;
  font-size: 11px;
  color: #191c1e;
}

.search input::placeholder {
  color: #858a95;
}

.search input:focus {
  border-color: #00639a;
  box-shadow:
    0 0 0 1px #00639a;
}

.filter-btn {
  position: absolute;
  right: 8px;
  display: flex;
  padding: 5px;
  color: #565c69;
}

.filter-btn ion-icon {
  font-size: 17px;
}

.content-tabs {
  display: flex;
  align-items: center;
  gap: 7px;
  overflow-x: auto;
  scrollbar-width: none;
}

.content-tabs::-webkit-scrollbar {
  display: none;
}

.content-tabs button {
  flex: none;
  height: 34px;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 11px;
  border: 1px solid #d4d8e2;
  border-radius: 8px;
  background: #fff;
  color: #5b606c;
  font-size: 10px;
  font-weight: 600;
}


.content-tabs button.active {
  background: #003f91;
  border-color: #003f91;
  color: #fff;
}

.content-tabs button span {
  padding: 2px 5px;
  border-radius: 10px;
  background: rgba(255,255,255,.2);
  font-size: 8px;
}

.content-tabs button:not(.active) span {
  background: #eef0f4;
}

.content-tabs ion-icon {
  font-size: 14px;
}

.content-tabs .small-tab {
  width: 35px;
  justify-content: center;
  padding: 0;
}

.top-talenta {
  padding: 12px;
  border-radius: 12px;
  background: linear-gradient(  135deg, #fffaf0, #fffdf8 );
  border: 1px solid #f3dfab;
}

.talenta-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.talenta-head > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.medal {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #fff0c7;
  color: #d28700;
}

.medal ion-icon {
  font-size: 15px;
}

.talenta-head strong {
  display: block;
  font-size: 10px;
  line-height: 13px;
}

.talenta-head small {
  display: block;
  margin-top: 2px;
  font-size: 8px;
  color: #777;
}

.national {
  padding: 5px 7px;
  border-radius: 7px;
  background: #fff0c7;
  color: #765500;
  text-align: center;
  font-size: 7px;
  font-weight: 700;
}

.talenta-item {
  display: flex;
  align-items: center;
  margin-top: 9px;
  padding: 9px;
  border-radius: 9px;
  background: #fff;
}

.rank {
  width: 28px;
  font-size: 9px;
  font-weight: 800;
  color: #a87400;
}

.talenta-person {
  flex: 1;
}

.talenta-person strong {
  display: block;
  font-size: 10px;
}

.talenta-person span {
  display: block;
  margin-top: 2px;
  font-size: 8px;
  color: #777;
}

.score strong {
  color: #003f91;
  font-size: 13px;
}

.score small {
  font-size: 8px;
  color: #777;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 2px;
}

.section-head > div {
  display: flex;
  align-items: center;
  gap: 5px;
}

.section-head h2 {
  font-size: 12px;
  line-height: 18px;
}

.waiting {
  padding: 3px 6px;
  border-radius: 10px;
  background: #fff0c7;
  color: #806000;
  font-size: 7px;
  font-weight: 700;
}

.section-head button {
  color: #00639a;
  font-size: 9px;
  font-weight: 700;
}

.queue-section {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.participant-card {
  padding: 10px;
  border-radius: 13px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0,0,0,.04);
}

.participant-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px;
}

.person-info {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.avatar {
  width: 34px;
  height: 34px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  font-size: 9px;
  font-weight: 700;
}

.avatar-purple {
  background: #e6ddff;
  color: #57319c;
}

.avatar-blue {
  background: #dbeaff;
  color: #18519d;
}

.avatar-yellow {
  background: #ffedc2;
  color: #956400;
}

.person-info strong {
  display: block;
  font-size: 10px;
  line-height: 13px;
}

.person-info > div > span {
  display: block;
  font-size: 8px;
  color: #747985;
}

.verified {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-top: 2px;
  padding: 2px 4px;
  border-radius: 4px;
  background: #e2f7ec;
  color: #087443;
  font-size: 7px;
}

.verified ion-icon {
  font-size: 9px;
}

.nisn {
  display: block;
  margin-top: 1px;
  font-size: 7px;
  color: #777;
}

.status {
  flex: none;
  padding: 4px 6px;
  border-radius: 6px;
  font-size: 7px;
  font-weight: 600;
  text-align: center;
}

.status-warning {
  background: #fff6d7;
  color: #866400;
}

.status-success {
  background: #e2f7ec;
  color: #087443;
}

.achievement {
  margin-top: 9px;
  padding: 9px;
  border-radius: 9px;
  background: #f6f7f9;
}

.achievement-head {
  display: flex;
  justify-content: space-between;
}

.achievement-head strong {
  display: block;
  font-size: 9px;
  line-height: 13px;
  color: #343842;
}

.achievement-head span {
  display: block;
  margin-top: 1px;
  font-size: 7px;
  color: #888;
}

.achievement p {
  margin-top: 7px;
  font-size: 8px;
  line-height: 12px;
  font-style: italic;
  color: #50545d;
}

.files {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 7px;
}

.file {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 6px;
  border: 1px solid #dfe2e8;
  border-radius: 6px;
  background: #fff;
}

.file ion-icon {
  font-size: 12px;
  color: #3473ad;
}

.file span {
  flex: 1;
  font-size: 7px;
  color: #444;
}

.file small {
  font-size: 7px;
  color: #888;
}

.tte-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  padding: 7px 9px;
  border-radius: 7px;
  background: #f0f8ff;
}

.tte-status span {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 8px;
  color: #00639a;
}

.tte-status span ion-icon {
  font-size: 12px;
}

.tte-status strong {
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 8px;
  color: #07844a;
}

.tte-status strong ion-icon {
  font-size: 11px;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1.25fr;
  gap: 6px;
  margin-top: 8px;
}

.actions button {
  min-height: 37px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border-radius: 9px;
  font-size: 8px;
  font-weight: 700;
}

.actions ion-icon {
  font-size: 12px;
}

.btn-reject {
  border: 1px solid #e0b9b9;
  color: #a33d3d;
  background: #fff;
}

.btn-validate {
  background: #003f91;
  color: #fff;
  box-shadow: 0 2px 4px rgba(0,49,120,.18);
}

.validated-card {
  margin-top: 0;
}

.validated-card .achievement {
  margin-top: 10px;
}

.achievement-title {
  font-size: 8px;
  font-weight: 700;
  color: #4e535e;
}

.archive-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  margin-top: 8px;
}

.archive-info span {
  font-size: 7px;
  color: #858995;
}

.archive-info button {
  display: flex;
  align-items: center;
  gap: 3px;
  padding: 6px 8px;
  border-radius: 7px;
  background: #ffdf9e;
  color: #5d4300;
  font-size: 7px;
  font-weight: 700;
}

.archive-info ion-icon {
  font-size: 11px;
}

.data-center {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 12px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #dfe2e8;
}

.data-icon {
  width: 36px;
  height: 36px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  background: #e1edff;
  color: #00639a;
}

.data-icon ion-icon {
  font-size: 18px;
}

.data-center strong {
  display: block;

  font-size: 9px;
}

.data-center p {
  margin-top: 2px;
  font-size: 7px;
  line-height: 10px;
  color: #777;
}

.mass-validation {
  position: fixed;
  right: 14px;
  bottom: 85px;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 11px 14px;
  border-radius: 22px;
  background: #003f91;
  color: #fff;
  box-shadow: 0 4px 10px rgba(0,0,0,.2);
  font-size: 9px;
  font-weight: 700;
}

.mass-validation ion-icon {
  font-size: 14px;
}

.kurasi-empty {
  padding: 35px 20px;
  text-align: center;
  border-radius: 14px;
  background: #fff;
  border: 1px solid #dfe2e8;
}

.kurasi-icon {
  width: 55px;
  height: 55px;
  margin: 0 auto 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 15px;
  background: #dce8ff;
  color: #003f91;
}

.kurasi-icon ion-icon {
  font-size: 27px;
}

.kurasi-empty h2 {
  font-size: 15px;
}

.kurasi-empty p {
  margin-top: 7px;
  font-size: 10px;
  line-height: 15px;
  color: #707581;
}

.kurasi-empty button {
  margin-top: 15px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 9px 13px;
  border-radius: 9px;
  background: #003f91;
  color: #fff;
  font-size: 9px;
  font-weight: 700;
}

.kurasi-empty button ion-icon {
  font-size: 13px;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}

.files .file {
  width: 100%;
  text-align: left;
  cursor: pointer;
}

.files .file:active,
.actions button:active,
.archive-info button:active {
  transform: scale(0.98);
}

.actions button:disabled {
  opacity: 0.6;
  cursor: progress;
}

.talenta-item {
  cursor: pointer;
}

.filter-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #eef4fd;
  font-size: 10px;
  color: #3d4452;
}

.filter-info button {
  font-size: 10px;
  font-weight: 700;
  color: #00639a;
}

.empty {
  padding: 14px 0;
  text-align: center;
  font-size: 11px;
  color: #747985;
}

.empty--ok {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #087443;
}

.list-enter-active,
.list-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateY(8px);
}


/* === Perbaikan ukuran tombol (otomatis) === */
.actions button { min-height: 40px; font-size: 11px; line-height: 1.25; text-align: center; }
.archive-info button { min-height: 32px; padding: 6px 10px; font-size: 11px; white-space: nowrap; }
.archive-info ion-icon { font-size: 14px; }
.file { min-height: 34px; }
.file span, .file small { font-size: 10px; }
</style>