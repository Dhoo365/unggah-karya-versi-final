<template>
  <ion-page>
    <ion-content :fullscreen="true" class="peserta-content">
      <div class="page">

        <AppTopbar judul="Pengumuman" subjudul="Informasi resmi Dikda Sulut" kembali @kembali="kembali(peran.beranda)">
          <button class="app-topbar__btn" type="button" aria-label="Filter" @click="pilihKategori"><ion-icon :icon="optionsOutline" /></button>
        </AppTopbar>

        <main class="main">

          <section class="hero">
            <ion-icon :icon="megaphoneOutline" class="hero__watermark" />

            <div class="hero__icon">
              <ion-icon :icon="peran.icon" />
            </div>

            <div class="hero__text">
              <span>{{ peran.label }}</span>
              <h1>Pengumuman Lomba Tingkat Kota Manado</h1>
              <p>
                Edaran, jadwal, dan informasi yang diterbitkan Admin Dikda Sulut untuk {{ peran.untuk }}
                tampil di sini secara otomatis.
              </p>
            </div>
          </section>

          <KotakCari v-model="cari" placeholder="Cari judul atau isi pengumuman..." />

          <section class="content-tabs" role="tablist">
            <button
              v-for="k in kategoriList"
              :key="k.key"
              type="button"
              role="tab"
              :aria-selected="kategori === k.key"
              :class="{ active: kategori === k.key }"
              @click="kategori = k.key"
            >
              <ion-icon :icon="kategori === k.key && k.key === 'semua' ? checkmark : k.icon" />
              {{ k.label }}
            </button>
          </section>

          <section class="news-list">

            <template v-if="memuat">
              <div v-for="n in 3" :key="n" class="news-card sk-memuat" style="height: 120px"></div>
            </template>

            <article
              v-for="(item, i) in tampil"
              v-else
              :id="'pengumuman-' + item.id"
              :key="item.id"
              class="news-card"
              :class="{ 'news-card--pinned': i === 0 && kategori === 'semua', 'news-card--sorot': sorot === item.id }"
              role="button"
              tabindex="0"
              :aria-label="`Lihat detail pengumuman ${item.judul}`"
              @click="bukaDetail(item)"
              @keydown.enter="bukaDetail(item)"
            >
              <div class="news-head">
                <span class="status" :class="baru(item.waktu) ? 'status-info' : 'status-muted'">
                  <ion-icon :icon="baru(item.waktu) ? pin : megaphoneOutline" />
                  {{ baru(item.waktu) ? 'Terbaru' : 'Pengumuman' }}
                </span>
                <time>{{ fmtTanggal(item.waktu) }}<template v-if="item.diperbarui"> • Diperbarui</template></time>
              </div>

              <h3>{{ item.judul }}</h3>
              <small v-if="item.tampilSampai" class="news-sampai">
                {{ kedaluwarsa(item) ? 'Diarsipkan' : 'Berlaku' }} s.d. {{ fmtTanggal(item.tampilSampai) }}
              </small>

              <p class="news-org">
                <ion-icon :icon="businessOutline" />
                Admin Dikda Sulut
              </p>

              <p v-if="item.isi" class="news-desc">{{ item.isi }}</p>

              <div v-if="item.lampiran" class="file">
                <span class="file__pdf">PDF</span>
                <div class="file__text">
                  <strong>{{ item.namaLampiran || 'Lampiran pengumuman' }}</strong>
                  <small>Lampiran resmi</small>
                </div>
                <button type="button" class="btn-validate" @click.stop="bukaUrl(item.lampiran)">
                  <ion-icon :icon="downloadOutline" />
                  Unduh
                </button>
              </div>

              <span class="news-detail">Lihat detail <ion-icon :icon="chevronForwardOutline" /></span>

              <div v-if="item.tautanRapat" class="actions">
                <button type="button" class="btn-teal" @click.stop="bukaUrl(item.tautanRapat)">
                  <ion-icon :icon="videocamOutline" />
                  Buka Tautan Rapat
                </button>
              </div>
            </article>

            <p v-if="!memuat && !tampil.length" class="empty">
              {{ cari.trim() ? `Tidak ada pengumuman yang cocok dengan “${cari.trim()}”.` : semua.length ? 'Belum ada pengumuman pada kategori ini.' : 'Belum ada pengumuman yang diterbitkan admin.' }}
            </p>

          </section>

        </main>
      </div>
    </ion-content>

    <component :is="peran.tabbar" />

    <!-- Popup detail pengumuman -->
    <PanelBawah
      :model-value="detail !== null" label="Detail Pengumuman" :judul="detail?.judul ?? ''"
      sub="Diterbitkan oleh Admin Dikda Sulut" @update:model-value="detail = null"
    >
      <template v-if="detail">
        <div class="pb-baris"><span>Diterbitkan</span><b>{{ fmtWaktu(detail.waktu) }}</b></div>
        <div v-if="detail.diperbarui" class="pb-baris"><span>Terakhir diperbarui</span><b>{{ fmtWaktu(detail.diperbarui) }}</b></div>
        <div class="pb-baris">
          <span>Masa tampil</span>
          <b v-if="!detail.tampilSampai">Tanpa batas</b>
          <span v-else class="pb-status" :class="kedaluwarsa(detail) ? 'pb-status--abu' : 'pb-status--hijau'">
            {{ kedaluwarsa(detail) ? 'Diarsipkan' : 'Berlaku' }} s.d. {{ fmtTanggal(detail.tampilSampai) }}
          </span>
        </div>
        <div class="pb-baris"><span>Ditujukan untuk</span><b>{{ peran.untuk.charAt(0).toUpperCase() + peran.untuk.slice(1) }}</b></div>

        <template v-if="detail.ringkasan && detail.ringkasan !== detail.isi">
          <h3 class="pb-bagian">Ringkasan</h3>
          <p class="dp-teks dp-teks--ringkas">{{ detail.ringkasan }}</p>
        </template>

        <h3 class="pb-bagian">Isi Pengumuman</h3>
        <p class="dp-teks">{{ detail.isi || 'Tidak ada isi tambahan.' }}</p>

        <template v-if="detail.lampiran || detail.tautanRapat">
          <h3 class="pb-bagian">Lampiran &amp; Tautan</h3>
          <div v-if="detail.lampiran" class="pb-kartu dp-berkas">
            <ion-icon :icon="documentAttachOutline" />
            <span>{{ detail.namaLampiran || 'Lampiran pengumuman' }}</span>
          </div>
          <button v-if="detail.lampiran" type="button" class="pb-tombol" @click="bukaUrl(detail.lampiran)">
            <ion-icon :icon="downloadOutline" /> Unduh Lampiran
          </button>
          <button v-if="detail.tautanRapat" type="button" class="pb-tombol dp-rapat" @click="bukaUrl(detail.tautanRapat)">
            <ion-icon :icon="videocamOutline" /> Buka Tautan Rapat
          </button>
        </template>
      </template>
    </PanelBawah>
  </ion-page>
</template>


<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import PanelBawah from '../../components/PanelBawah.vue';
import KotakCari from '../../components/KotakCari.vue';

import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  optionsOutline,
  schoolOutline,
  megaphoneOutline,
  checkmark,
  calendarOutline,
  businessOutline,
  pin,
  downloadOutline,
  videocamOutline,
  documentAttachOutline,
  archiveOutline,
  personOutline,
  hammerOutline,
  briefcaseOutline,
  chevronForwardOutline,
} from 'ionicons/icons';

import GuruTabbar from './GuruTabbar.vue';
import SiswaTabbar from '../Siswa/SiswaTabbar.vue';
import JuriTabbar from '../juri/JuriTabbar.vue';
import PimpinanTabbar from '../Pimpinan/PimpinanTabbar.vue';
import { useGuruAksi, GURU_ROUTES } from '../../composables/useGuruAksi';
import { SISWA_ROUTES } from '../../composables/useSiswaAksi';
import { JURI_ROUTES } from '../../composables/useJuriAksi';
import { PIMPINAN_ROUTES } from '../../composables/usePimpinanAksi';
import { ambilPengumumanGuru, type PengumumanGuru } from '../../services/guruService';
import { PesanError } from '../../lib/supabase';
import { fmtTanggal } from '../../lib/tanggal';
import { hariIniWita } from '../../lib/tahapanLomba';

/*
 * Halaman baca pengumuman untuk semua peran (guru, siswa, juri, pimpinan).
 * RLS hanya mengembalikan pengumuman terbit yang ditujukan ke peran pembaca (migrasi 28).
 */
const { kembali, pilihMenu, bukaUrl, toast } = useGuruAksi();
const route = useRoute();

const PERAN = {
  guru: { label: 'KHUSUS GURU PEMBIMBING', untuk: 'guru pembimbing', icon: schoolOutline, tabbar: GuruTabbar, beranda: GURU_ROUTES.beranda },
  siswa: { label: 'UNTUK SISWA', untuk: 'siswa', icon: personOutline, tabbar: SiswaTabbar, beranda: SISWA_ROUTES.beranda },
  juri: { label: 'UNTUK DEWAN JURI', untuk: 'dewan juri', icon: hammerOutline, tabbar: JuriTabbar, beranda: JURI_ROUTES.beranda },
  pimpinan: { label: 'UNTUK PIMPINAN', untuk: 'pimpinan', icon: briefcaseOutline, tabbar: PimpinanTabbar, beranda: PIMPINAN_ROUTES.eksekutif },
};
/** Peran dibaca dari alamat: /gurupengumuman, /siswapengumuman, /juripengumuman, /pimpinanpengumuman. */
const peran = PERAN[(/^\/(siswa|juri|pimpinan)/.exec(route.path)?.[1] ?? 'guru') as keyof typeof PERAN];

/** Pengumuman yang dibuka dari notifikasi (?id=…) disorot sebentar. */
const sorot = ref(0);

const kategori = ref('semua');
const kategoriList = [
  { key: 'semua', label: 'Semua', icon: checkmark },
  { key: 'baru', label: '7 Hari Terakhir', icon: calendarOutline },
  { key: 'lampiran', label: 'Ada Lampiran', icon: documentAttachOutline },
  { key: 'rapat', label: 'Rapat Daring', icon: videocamOutline },
  { key: 'arsip', label: 'Arsip', icon: archiveOutline },
];

const semua = ref<PengumumanGuru[]>([]);
const memuat = ref(true);

const baru = (iso: string) => Date.now() - new Date(iso).getTime() < 7 * 24 * 3600 * 1000;

/** Pengumuman yang masa tampilnya sudah lewat pindah ke Arsip (tetap bisa dibaca). */
const kedaluwarsa = (p: PengumumanGuru) => !!p.tampilSampai && p.tampilSampai < hariIniWita();
const cari = ref('');
const cocokCari = (p: PengumumanGuru) => {
  const q = cari.value.trim().toLowerCase();
  return !q || [p.judul, p.isi, p.ringkasan, p.namaLampiran].some((x) => (x ?? '').toLowerCase().includes(q));
};

const tampil = computed(() => {
  const daftar = semua.value.filter(cocokCari);
  if (kategori.value === 'arsip') return daftar.filter(kedaluwarsa);
  const aktif = daftar.filter((p) => !kedaluwarsa(p));
  switch (kategori.value) {
    case 'baru': return aktif.filter((p) => baru(p.waktu));
    case 'lampiran': return aktif.filter((p) => p.lampiran);
    case 'rapat': return aktif.filter((p) => p.tautanRapat);
    default: return aktif;
  }
});

async function muat() {
  try {
    semua.value = await ambilPengumumanGuru();
    sorotDariAlamat();
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal memuat pengumuman.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onMounted(muat);
// Halaman disimpan Ionic: muat ulang setiap kali dibuka agar pengumuman baru langsung tampil.
onIonViewWillEnter(() => { if (!memuat.value) muat(); });

/* ---------- Popup detail ---------- */

const detail = ref<PengumumanGuru | null>(null);
function bukaDetail(p: PengumumanGuru) {
  detail.value = p;
}
const fmtWaktu = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';

async function sorotDariAlamat() {
  const id = Number(route.query.id);
  const p = id ? semua.value.find((x) => x.id === id) : null;
  if (!p) return;
  kategori.value = kedaluwarsa(p) ? 'arsip' : 'semua';
  sorot.value = id;
  await nextTick();
  document.getElementById('pengumuman-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  setTimeout(() => { if (sorot.value === id) sorot.value = 0; }, 2500);
  // Dibuka dari notifikasi: langsung tampilkan detailnya.
  setTimeout(() => bukaDetail(p), 600);
}

async function pilihKategori() {
  const p = await pilihMenu('Tampilkan Pengumuman', kategoriList.map((k) => ({ text: k.label, value: k.key })));
  if (p) kategori.value = p;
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
}

.brand__text strong {
  font-size: 16px;
  line-height: 20px;
  font-weight: 800;
  color: #003178;
}

.brand__text span {
  font-size: 10px;
  color: #3b6fb6;
}

.bar__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  position: relative;
  display: flex;
  padding: 6px;
  color: #003178;
}

.icon-btn ion-icon {
  font-size: 22px;
}

.notification-dot {
  position: absolute;
  top: 5px;
  right: 6px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ba1a1a;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 12px 24px;
}

/* ---------- Hero ---------- */

.hero {
  position: relative;
  overflow: hidden;
  display: flex;
  gap: 12px;
  padding: 14px;
  border-radius: 15px;
  background:
    linear-gradient(
      145deg,
      #00408c 0%,
      #0052a5 55%,
      #1a63c4 100%
    );
  color: #fff;
  box-shadow: 0 2px 6px rgba(0, 49, 120, .15);
}

.hero__watermark {
  position: absolute;
  right: -14px;
  bottom: -18px;
  font-size: 120px;
  color: rgba(255, 255, 255, .08);
}

.hero__icon {
  position: relative;
  z-index: 1;
  width: 42px;
  height: 42px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: rgba(255, 255, 255, .16);
  color: #dbe9ff;
}

.hero__icon ion-icon {
  font-size: 24px;
}

.hero__text {
  position: relative;
  z-index: 1;
}

.hero__text span {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .4px;
  color: #a9d0ff;
}

.hero h1 {
  margin-top: 4px;
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
  letter-spacing: -.2px;
}

.hero p {
  margin-top: 6px;
  font-size: 11px;
  line-height: 16px;
  color: #d3e4ff;
}

/* ---------- Kategori ---------- */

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
  height: 38px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 14px;
  border: 1px solid #d4d8e2;
  border-radius: 20px;
  background: #fff;
  color: #3d4452;
  font-size: 11px;
  font-weight: 600;
}

.content-tabs button.active {
  background: #003f91;
  border-color: #003f91;
  color: #fff;
}

.content-tabs ion-icon {
  font-size: 15px;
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
}

.status ion-icon {
  font-size: 12px;
}

.status-info {
  background: #dce7ff;
  color: #0b4fa6;
}

.status-danger {
  background: #ffdad6;
  color: #ba1a1a;
}

.status-muted {
  background: #e8eaef;
  color: #3d4452;
}

.status-gold {
  background: #fff0c7;
  color: #765500;
}

/* ---------- Kartu ---------- */

.news-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.news-card {
  padding: 14px;
  border-radius: 13px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .04);
}

.news-card--sorot {
  box-shadow: 0 0 0 3px #38a3f1, 0 8px 24px rgba(0, 49, 120, 0.18) !important;
  transition: box-shadow 0.3s;
}

.news-card--pinned {
  border: 2px solid #c3d4ee;
  box-shadow: 0 2px 8px rgba(0, 63, 145, .1);
}

.news-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.news-head time {
  font-size: 10px;
  color: #747985;
}

.news-number {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 11px;
  font-weight: 700;
  color: #003178;
}

.news-number ion-icon {
  font-size: 15px;
}

.news-card h3 {
  margin-top: 8px;
  font-size: 15px;
  line-height: 21px;
  font-weight: 800;
}

.news-org {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 5px;
  font-size: 10px;
  color: #50545d;
}

.news-org ion-icon {
  font-size: 14px;
  color: #3473ad;
}

.news-desc {
  margin-top: 6px;
  font-size: 12px;
  line-height: 18px;
  color: #50545d;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.news-card {
  cursor: pointer;
}

.news-card:active {
  transform: scale(0.99);
}

.news-detail {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-top: 8px;
  font-size: 12px;
  font-weight: 700;
  color: #00639a;
}

.highlight {
  margin-top: 10px;
  padding: 12px;
  border-radius: 9px;
  background: #f0f2f5;
  border: 1px solid #e3e6ec;
  font-size: 12px;
  line-height: 19px;
  color: #343842;
}

.highlight strong {
  color: #ba1a1a;
  font-weight: 600;
}

/* ---------- Berkas ---------- */

.file {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px;
  border-radius: 10px;
  background: #f0f8ff;
  border: 1px solid #bcd7f0;
}

.file__pdf {
  width: 38px;
  height: 42px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  background: #fff;
  border: 1px solid #f0c4c4;
  color: #ba1a1a;
  font-size: 10px;
  font-weight: 800;
}

.file__text {
  flex: 1;
  min-width: 0;
}

.file__text strong {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  color: #003178;
}

.file__text small {
  display: block;
  margin-top: 2px;
  font-size: 9px;
  color: #747985;
}

/* ---------- Tombol ---------- */

.btn-validate,
.btn-teal,
.btn-outline,
.btn-soft {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 9px;
  font-size: 11px;
  font-weight: 700;
}

.btn-validate {
  flex: none;
  padding: 10px 14px;
  background: #003f91;
  color: #fff;
  box-shadow: 0 2px 4px rgba(0, 49, 120, .18);
}

.btn-validate ion-icon,
.btn-teal ion-icon,
.btn-outline ion-icon,
.btn-soft ion-icon {
  font-size: 15px;
}

.btn-soft {
  width: 100%;
  min-height: 42px;
  margin-top: 12px;
  background: #e8f0fb;
  border: 1px solid #bcd0e8;
  color: #00639a;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 12px;
}

.actions button {
  min-height: 42px;
}

.btn-teal {
  background: #00639a;
  color: #fff;
}

.btn-outline {
  border: 1px solid #c3c9d6;
  background: #fff;
  color: #003f91;
}

/* ---------- Footer hasil ---------- */

.news-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}

.avatars {
  display: flex;
  align-items: center;
}

.avatar {
  position: relative;
  width: 28px;
  height: 28px;
  margin-right: -8px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 2px solid #fff;
  font-size: 8px;
  font-weight: 700;
}

.avatar-blue {
  background: #dbeaff;
  color: #18519d;
}

.avatar-yellow {
  background: #ffedc2;
  color: #956400;
}

.avatar-purple {
  background: #e6ddff;
  color: #57319c;
}

.avatars small {
  margin-left: 16px;
  font-size: 10px;
  color: #50545d;
}

.link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  color: #00639a;
  font-size: 11px;
  font-weight: 700;
}

.link ion-icon {
  font-size: 14px;
}

.empty {
  padding: 18px 0;
  text-align: center;
  font-size: 11px;
  color: #747985;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}

.btn-validate:active,
.btn-teal:active,
.btn-outline:active,
.btn-soft:active,
.content-tabs button:active {
  transform: scale(.98);
}

.news-sampai { display: block; margin-top: 2px; font-size: 11px; font-weight: 600; color: #64748b; }
</style>

<style>
/* Isi popup detail pengumuman (di-teleport ke body) */
.pb .dp-teks { margin: 0; font-size: 14px; line-height: 22px; color: #1f2937; white-space: pre-line; }
.pb .dp-teks--ringkas { padding: 10px 12px; border-left: 3px solid #00639a; border-radius: 6px; background: #f0f7fc; font-size: 13px; }
.pb .dp-berkas { display: flex; align-items: center; gap: 8px; margin-bottom: 0; font-size: 13px; }
.pb .dp-berkas ion-icon { font-size: 18px; color: #003178; }
.pb .dp-rapat { background: #0f766e; }
</style>