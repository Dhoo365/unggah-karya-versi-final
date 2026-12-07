<template>
  <ion-page>
    <ion-content :fullscreen="true" class="talenta-content">
      <div class="talenta">
        <AppTopbar judul="Kurasi Talenta" subjudul="Admin SIKARYA • Kota Manado">
          <template #akhir><AvatarAkun peran="admin" /></template>
        </AppTopbar>

        <div class="body">
          <section class="hero">
            <ion-icon class="hero__mark" :icon="trophy" />
            <span class="hero__pill"><ion-icon :icon="starOutline" /> Program Pembinaan {{ tahun }}</span>
            <h2 class="hero__title">Database Talenta Emas {{ tahun }}</h2>
            <p class="hero__text">Pembinaan talenta pelajar Kota Manado untuk diusulkan ke seleksi jenjang berikutnya.</p>
            <div class="hero__foot">
              <a class="hero__link hero__link--unduh" href="#" @click.prevent="ekspor"><ion-icon :icon="downloadOutline" /> Unduh data</a>
              <a class="hero__link" href="#" @click.prevent="finalisasi">
                {{ final ? 'Kurasi Final' : 'Tahap Finalisasi' }} <ion-icon :icon="final ? lockClosedOutline : arrowForwardOutline" />
              </a>
            </div>
          </section>

          <section class="stats">
            <div v-for="s in stats" :key="s.label" class="stat">
              <div class="stat__head">
                <span class="stat__label">{{ s.label }}</span>
                <div class="stat__icon" :class="'stat__icon--' + s.tone"><ion-icon :icon="s.icon" /></div>
              </div>
              <b class="stat__value" :class="'stat__value--' + s.tone">{{ s.value }}</b>
              <small class="stat__note" :class="'stat__note--' + s.tone">{{ s.note }}</small>
            </div>
          </section>

          <div class="search">
            <ion-icon class="search__icon" :icon="searchOutline" />
            <input v-model="query" class="search__input" type="text" placeholder="Cari siswa berprestasi, NISN, atau sekolah..." />
            <button class="search__filter" type="button" aria-label="Urutkan" @click="pilihUrutan"><ion-icon :icon="optionsOutline" /></button>
          </div>

          <div class="filters">
            <button
              v-for="f in filters"
              :key="f.key"
              class="filters__item"
              :class="{ 'filters__item--active': active === f.key }"
              type="button"
              @click="active = f.key"
            >
              <ion-icon v-if="active === f.key" :icon="checkmarkOutline" />
              {{ f.label }} ({{ f.count }})
            </button>
          </div>

          <div class="section-head">
            <h2 class="section-head__title">Daftar Talenta Teratas <i class="section-head__dot"></i></h2>
            <a class="section-head__sort" href="#" @click.prevent="pilihUrutan">Urutkan: {{ labelUrut }}</a>
          </div>

          <article v-for="t in tampil" :key="t.data.idSiswa" class="talent" :class="{ 'talent--top': t.rank === 1 }">
            <div class="talent__top">
              <div class="talent__rank" :class="'talent__rank--' + t.rankTone">#{{ t.rank }}</div>
              <div class="talent__who">
                <h3 class="talent__name">
                  {{ t.name }}
                  <ion-icon v-if="t.nameIcon" class="talent__medal" :class="'talent__medal--' + t.rankTone" :icon="t.nameIcon" />
                </h3>
                <p class="talent__school">{{ t.school }}</p>
              </div>
              <div class="talent__score" :class="{ 'talent__score--top': t.rank === 1 }">
                <small>Skor Kurasi</small>
                <b>{{ t.score }}<span>/100</span></b>
              </div>
            </div>

            <div class="talent__field">
              <b class="talent__bidang"><ion-icon :icon="t.icon" /> {{ t.bidang }}</b>
              <span class="talent__badge" :class="'talent__badge--' + t.badgeTone">
                <ion-icon :icon="t.badgeIcon" /> {{ t.badge }}
              </span>
            </div>

            <div v-if="t.rank === 1" class="talent__actions">
              <button class="btn btn--primary" type="button" @click="lihatPortofolio(t)"><ion-icon :icon="eyeOutline" /> Detail Prestasi</button>
              <button class="btn btn--soft" type="button" @click="putuskan(t)"><ion-icon :icon="checkmarkDoneOutline" /> Keputusan Kurasi</button>
            </div>
            <div v-else class="talent__actions talent__actions--end">
              <button class="btn btn--ghost" type="button" @click="lihatPortofolio(t)">Detail</button>
              <button class="btn" :class="t.data.status === 'tidak_direkomendasikan' ? 'btn--gray' : 'btn--soft'" type="button" @click="putuskan(t)">
                <ion-icon :icon="documentTextOutline" /> Kurasi
              </button>
            </div>
          </article>

          <p v-if="memuat && !talenta.length" class="empty">Memuat daftar talenta...</p>
          <p v-else-if="!talenta.length" class="empty">Belum ada kandidat. Talenta muncul setelah ada nilai lomba atau sertifikat prestasi yang divalidasi.</p>
          <p v-else-if="!tampil.length" class="empty">Tidak ada talenta yang cocok dengan pencarian / filter.</p>

          <section class="exec">
            <h2 class="exec__title"><ion-icon :icon="shieldCheckmarkOutline" /> Aksi Eksekutif Dikda Sulut</h2>
            <p class="exec__text">Keputusan final tersimpan di SIKARYA dan dapat diekspor untuk laporan Dikda Sulut.</p>
            <button class="exec__btn exec__btn--primary" type="button" @click="ekspor">
              <ion-icon :icon="shareOutline" /> Ekspor Kurasi Talenta ke Dinas Provinsi (PDF/Excel)
            </button>
            <button class="exec__btn exec__btn--gold" type="button" @click="piagam">
              <ion-icon :icon="personOutline" /> Terbitkan Piagam Apresiasi Kadis
            </button>
          </section>
        </div>
      </div>
    </ion-content>

    <!-- Detail prestasi (panel bawah) -->
    <Transition name="dt-latar">
      <div v-if="detail" class="dt-latar" @click="detail = null"></div>
    </Transition>
    <Transition name="dt-panel">
      <section v-if="detail" class="dt" role="dialog" aria-modal="true" :aria-label="'Detail prestasi ' + detail.name">
        <i class="dt__pegangan" aria-hidden="true"></i>

        <div class="dt__kepala">
          <span class="dt__avatar" :class="'dt__avatar--' + detail.rankTone">{{ inisialTalenta(detail.name) }}</span>
          <div class="dt__siapa">
            <b>{{ detail.name }}</b>
            <small>{{ detail.school }}{{ detail.data.jenjang ? ` (${detail.data.jenjang})` : '' }}</small>
            <small>NISN {{ detail.data.nisn || '-' }}</small>
          </div>
          <span class="dt__rank">#{{ detail.rank }}</span>
        </div>

        <span class="talent__badge dt__status" :class="'talent__badge--' + detail.badgeTone">
          <ion-icon :icon="detail.badgeIcon" /> {{ detail.badge }}
        </span>

        <div class="dt__angka">
          <div><b>{{ detail.score }}</b><small>Skor tertinggi</small></div>
          <div><b>{{ detail.data.jumlahJuara }}</b><small>Kali juara</small></div>
          <div><b>{{ detail.data.sertifikatValid }}</b><small>Sertifikat valid</small></div>
        </div>

        <div class="dt__blok">
          <span class="dt__label"><ion-icon :icon="trophyOutline" /> Prestasi terbaik</span>
          <template v-if="detail.data.lomba">
            <b class="dt__lomba">{{ detail.data.lomba }}</b>
            <small class="dt__sub">
              {{ detail.data.bidang || 'Bidang umum' }}
              <template v-if="detail.data.peringkat"> • <span class="dt__juara">Peringkat {{ detail.data.peringkat }}</span></template>
            </small>
          </template>
          <small v-else class="dt__sub">Belum ada nilai lomba. Talenta berasal dari sertifikat prestasi yang divalidasi.</small>
        </div>

        <div class="dt__blok">
          <span class="dt__label"><ion-icon :icon="documentTextOutline" /> Catatan kurasi</span>
          <p class="dt__catatan">{{ detail.data.catatan || 'Belum ada catatan.' }}</p>
        </div>

        <div class="dt__aksi">
          <button class="btn btn--ghost" type="button" @click="detail = null">Tutup</button>
          <button class="btn btn--primary" type="button" :disabled="detail.data.final" @click="putuskanDariDetail">
            <ion-icon :icon="detail.data.final ? lockClosedOutline : checkmarkDoneOutline" />
            {{ detail.data.final ? 'Kurasi sudah final' : 'Keputusan Kurasi' }}
          </button>
        </div>
      </section>
    </Transition>

    <AdminTabBar />
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { ribbonOutline, downloadOutline, notificationsOutline, trophy, trophyOutline, starOutline, arrowForwardOutline, peopleOutline, checkmarkCircleOutline, checkmarkDoneOutline, clipboardOutline, searchOutline, optionsOutline, checkmarkOutline, medalOutline, flaskOutline, musicalNotesOutline, colorPaletteOutline, brushOutline,
  bulbOutline,
  folderOutline,
  eyeOutline,
  documentTextOutline,
  shieldCheckmarkOutline,
  shareOutline,
  personOutline,
  lockClosedOutline,
  closeCircleOutline,
} from 'ionicons/icons';

import AdminTabBar from './AdminTabBar.vue';
import { useAdminAksi } from '../../composables/useAdminAksi';
import {
  eksporTalenta, terbitkanPiagam, finalisasiKurasi, ambilTalenta, putuskanKurasi,
  type Talenta, type StatusKurasi,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';

const {
  bukaNotifikasi, bukaMenuAkun, pilihMenu, pilihRadio, konfirmasi, jalankan, unduhUrl, toast, info, formAlert,
} = useAdminAksi();

type Bidang = 'seni' | 'sains';

const query = ref('');
const active = ref<'semua' | Bidang>('semua');
const urut = ref<'skor' | 'nama'>('skor');
const tahun = new Date().getFullYear();

const data = ref<Talenta[]>([]);
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    data.value = await ambilTalenta();
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat daftar talenta.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

const SAINS = /riset|inovasi|ilmiah|sains|teknologi|kir|robot|olimpiade|osn|matematika|fisika|kimia|biologi|informatika/i;
const ikonBidang = (teks: string) => {
  if (SAINS.test(teks)) return /teknologi|robot|inovasi/i.test(teks) ? bulbOutline : flaskOutline;
  if (/musik|vokal|lagu|nyanyi/i.test(teks)) return musicalNotesOutline;
  if (/kriya|anyam|ukir/i.test(teks)) return brushOutline;
  return colorPaletteOutline;
};

const final = computed(() => {
  const rekom = data.value.filter((t) => t.status === 'direkomendasikan');
  return rekom.length > 0 && rekom.every((t) => t.final);
});

const stats = computed(() => {
  const rekom = data.value.filter((t) => t.status === 'direkomendasikan');
  const persen = rekom.length ? Math.round((rekom.filter((t) => t.final).length / rekom.length) * 100) : 0;
  return [
    { label: 'Kandidat Talenta', value: String(data.value.length), note: 'Nilai / sertifikat valid', icon: peopleOutline, tone: 'blue' },
    { label: 'Rekomendasi', value: String(rekom.length), note: 'Usulan ke Provinsi', icon: checkmarkCircleOutline, tone: 'sky' },
    { label: 'Juara 1', value: String(data.value.filter((t) => t.peringkat === 1).length), note: 'Peringkat pertama', icon: trophyOutline, tone: 'amber' },
    { label: 'Status Final', value: `${persen}%`, note: 'Rekomendasi terkunci', icon: clipboardOutline, tone: 'green' },
  ];
});

const BADGE: Record<StatusKurasi, { badge: string; tone: string; icon: string }> = {
  kandidat: { badge: 'Kandidat Kurasi', tone: 'blue', icon: checkmarkDoneOutline },
  direkomendasikan: { badge: 'Rekomendasi Kontingen Provinsi', tone: 'green', icon: checkmarkCircleOutline },
  tidak_direkomendasikan: { badge: 'Tidak Direkomendasikan', tone: 'gray', icon: closeCircleOutline },
};

/** Bentuk kartu untuk template; peringkat mengikuti urutan skor dari database. */
const talenta = computed(() =>
  data.value.map((t, i) => {
    const rank = i + 1;
    const teks = `${t.lomba} ${t.bidang} ${t.kategori}`;
    const b = t.final && t.status === 'direkomendasikan'
      ? { badge: 'Rekomendasi Final', tone: 'green', icon: lockClosedOutline }
      : BADGE[t.status];
    return {
      data: t,
      rank,
      rankTone: rank === 1 ? 'gold' : rank === 3 ? 'amber' : 'gray',
      name: t.nama,
      school: t.sekolah,
      score: t.skor !== null ? t.skor.toFixed(1) : '-',
      bidangKey: (SAINS.test(teks) ? 'sains' : 'seni') as Bidang,
      nameIcon: t.peringkat === 1 ? trophyOutline : t.jumlahJuara ? medalOutline : '',
      icon: t.lomba ? ikonBidang(teks) : folderOutline,
      bidang: t.lomba
        ? `${t.lomba}${t.bidang ? ` — ${t.bidang}` : ''}${t.peringkat ? ` (Peringkat ${t.peringkat})` : ''}`
        : `${t.sertifikatValid} sertifikat prestasi valid`,
      badge: b.badge,
      badgeTone: b.tone,
      badgeIcon: b.icon,
    };
  }),
);
type KartuTalenta = (typeof talenta.value)[number];

const filters = computed(() => [
  { key: 'semua' as const, label: 'Semua Talenta', count: talenta.value.length },
  { key: 'seni' as const, label: 'Seni & Budaya', count: talenta.value.filter((t) => t.bidangKey === 'seni').length },
  { key: 'sains' as const, label: 'Sains & KIR', count: talenta.value.filter((t) => t.bidangKey === 'sains').length },
]);

const labelUrut = computed(() => (urut.value === 'skor' ? 'Skor Tertinggi' : 'Nama A–Z'));

const tampil = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = talenta.value.filter(
    (t) =>
      (active.value === 'semua' || t.bidangKey === active.value) &&
      (!q || `${t.name} ${t.school} ${t.bidang}`.toLowerCase().includes(q)),
  );
  return urut.value === 'skor' ? list : [...list].sort((a, b) => a.name.localeCompare(b.name));
});

/* ---------- Aksi ---------- */

async function pilihUrutan() {
  const p = await pilihMenu('Urutkan Talenta', [
    { text: 'Skor tertinggi', value: 'skor' },
    { text: 'Nama A–Z', value: 'nama' },
  ]);
  if (p) urut.value = p as typeof urut.value;
}

const detail = ref<KartuTalenta | null>(null);

function lihatPortofolio(t: KartuTalenta) {
  detail.value = t;
}

const inisialTalenta = (nama: string) =>
  nama.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

function putuskanDariDetail() {
  const t = detail.value;
  detail.value = null;
  if (t) void putuskan(t);
}

async function putuskan(t: KartuTalenta) {
  if (t.data.final) return toast('Kurasi siswa ini sudah difinalisasi.', 'warning');
  const st = await pilihRadio(
    `Keputusan Kurasi: ${t.name}`,
    (Object.keys(BADGE) as StatusKurasi[])
      .sort((a, b) => (a === t.data.status ? -1 : b === t.data.status ? 1 : 0))
      .map((k) => ({ label: BADGE[k].badge, value: k })),
    'Lanjut',
  );
  if (!st) return;
  const d = await formAlert(
    'Catatan Kurasi',
    [{ name: 'catatan', type: 'textarea', placeholder: 'Catatan (opsional)', value: t.data.catatan }],
    'Simpan',
  );
  if (!d) return;
  const r = await jalankan(
    'Menyimpan keputusan...',
    () => putuskanKurasi(t.data.idSiswa, st as StatusKurasi, (d.catatan ?? '').trim()),
    'Keputusan kurasi disimpan.',
  );
  if (r) await muat();
}

async function ekspor() {
  if (!data.value.length) return toast('Belum ada data talenta untuk diekspor.', 'warning');
  const f = await pilihMenu('Ekspor Kurasi Talenta ke Dinas Provinsi', [
    { text: 'Excel (CSV, data lengkap)', value: 'excel' },
    { text: 'PDF (Laporan Resmi)', value: 'pdf' },
  ]);
  if (!f) return;
  const url = await jalankan('Menyiapkan berkas ekspor...', () => eksporTalenta(f as 'pdf' | 'excel', data.value), 'Berkas ekspor siap.');
  if (!url) return;
  unduhUrl(url, `Kurasi-Talenta-${tahun}.csv`);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function piagam() {
  if (!tampil.value.length) return toast('Belum ada talenta.', 'warning');
  const nama = await pilihRadio(
    'Terbitkan Piagam Apresiasi Kadis',
    tampil.value.map((t) => ({ label: `#${t.rank} ${t.name} (${t.score})`, value: t.name })),
    'Lanjut',
  );
  if (!nama) return;
  await jalankan('Menerbitkan piagam...', () => terbitkanPiagam(nama), `Piagam untuk ${nama} diterbitkan.`);
}

async function finalisasi() {
  if (final.value) {
    toast('Semua rekomendasi talenta sudah difinalisasi.');
    return;
  }
  const ok = await konfirmasi(
    'Finalisasi kurasi talenta?',
    'Semua siswa berstatus "Direkomendasikan" akan dikunci sebagai usulan ke Dinas Pendidikan Provinsi Sulawesi Utara. Keputusan yang sudah final tidak bisa diubah.',
    'Finalisasi',
    true,
  );
  if (!ok) return;
  const r = await jalankan('Memfinalisasi kurasi...', finalisasiKurasi);
  if (!r) return;
  toast(`${r.jumlah} talenta difinalisasi.`, 'success');
  await muat();
}
</script>

<style scoped>
.talenta-content {
  --background: #f7f9fb;
}

.talenta {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.talenta ion-icon {
  flex-shrink: 0;
}

:where(.talenta) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.talenta) h1, :where(.talenta) h2, :where(.talenta) h3, :where(.talenta) p {
  margin: 0;
}

/* Top bar */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 16px 10px;
  background: #fff;
  border-bottom: 1px solid #e0e3e5;
}

.topbar__brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.topbar__logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  background: #d9e2ff;
  font-size: 22px;
  color: #0d47a1;
}

.topbar__title {
  font-size: 18px;
  line-height: 22px;
  font-weight: 800;
  color: #001a6e;
  letter-spacing: -0.3px;
}

.topbar__subtitle {
  font-size: 11px;
  line-height: 14px;
  color: #434652;
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.topbar__btn {
  position: relative;
  display: flex;
  font-size: 22px;
  color: #191c1e;
}

.topbar__dot {
  position: absolute;
  top: -1px;
  right: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e5383b;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 16px 24px;
}

/* Hero */
.hero {
  position: relative;
  overflow: hidden;
  padding: 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, #003178 0%, #0d47a1 55%, #00639a 100%);
  color: #fff;
}

.hero__mark {
  position: absolute;
  top: 8px;
  right: 14px;
  font-size: 84px;
  color: rgba(255, 255, 255, 0.12);
}

.hero__pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 222, 172, 0.5);
  font-size: 11px;
  font-weight: 600;
  color: #ffdeac;
}

.hero__pill ion-icon {
  font-size: 14px;
}

.hero__title {
  position: relative;
  margin-top: 10px !important;
  font-size: 22px;
  line-height: 28px;
  font-weight: 800;
}

.hero__text {
  position: relative;
  margin-top: 8px !important;
  font-size: 12px;
  line-height: 18px;
  color: #d9e2ff;
}

.hero__foot {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  font-size: 11px;
}

.hero__org {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #d9e2ff;
}

.hero__org ion-icon {
  font-size: 15px;
}

.hero__link--unduh {
  color: #fff;
}

.hero__link {
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 700;
  color: #ffba38;
  text-decoration: none;
}

.hero__link ion-icon {
  font-size: 14px;
}

/* Stats */
.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.stat {
  padding: 14px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.stat__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat__label {
  font-size: 11px;
  color: #434652;
}

.stat__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  font-size: 16px;
}

.stat__icon--blue {
  background: #d9e2ff;
  color: #0d47a1;
}

.stat__icon--sky {
  background: #cee5ff;
  color: #0d47a1;
}

.stat__icon--amber {
  background: #ffdeac;
  color: #674600;
}

.stat__icon--green {
  background: #d1fae5;
  color: #047857;
}

.stat__value {
  display: block;
  margin: 10px 0 4px;
  font-size: 28px;
  line-height: 1;
  font-weight: 800;
}

.stat__value--blue,
.stat__value--sky {
  color: #0d47a1;
}

.stat__value--amber {
  color: #f59e0b;
}

.stat__value--green {
  color: #047857;
}

.stat__note {
  display: block;
  font-size: 11px;
  font-weight: 600;
}

.stat__note--blue,
.stat__note--sky {
  color: #00639a;
}

.stat__note--amber {
  color: #674600;
}

.stat__note--green {
  color: #047857;
}

/* Search & filters */
.search {
  position: relative;
  display: flex;
  align-items: center;
}

.search__icon {
  position: absolute;
  left: 14px;
  font-size: 20px;
  color: #434652;
}

.search__input {
  width: 100%;
  height: 48px;
  box-sizing: border-box;
  padding: 0 52px 0 44px;
  border: 1px solid #c3c6d4;
  border-radius: 12px;
  background: #fff;
  font: inherit;
  font-size: 13px;
  color: #191c1e;
  outline: none;
}

.search__input::placeholder {
  color: rgba(67, 70, 82, 0.7);
}

.search__input:focus {
  border-color: #00639a;
  box-shadow: 0 0 0 1px #00639a;
}

.search__filter {
  position: absolute;
  right: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #eceef0 !important;
  font-size: 18px;
  color: #434652;
}

.filters {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.filters::-webkit-scrollbar {
  display: none;
}

.filters__item {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border: 1px solid #c3c6d4 !important;
  border-radius: 10px;
  background: #fff !important;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  color: #191c1e;
}

.filters__item ion-icon {
  font-size: 16px;
}

.filters__item--active {
  background: #0d47a1 !important;
  border-color: #0d47a1 !important;
  font-weight: 700;
  color: #fff;
}

/* Section head */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
}

.section-head__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 800;
}

.section-head__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f59e0b;
}

.section-head__sort {
  font-size: 11px;
  font-weight: 600;
  color: #0d47a1;
  text-decoration: none;
}

/* Talent card */
.talent {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.talent--top {
  border: 2px solid #f5b400;
  background: linear-gradient(180deg, #fffbee 0%, #ffffff 60%);
  box-shadow: 0 4px 14px rgba(245, 180, 0, 0.18);
}

.talent__top {
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.talent__rank {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 10px;
  font-size: 16px;
  font-weight: 800;
}

.talent__rank--gold {
  background: #ffdeac;
  border: 1px solid #f5b400;
  color: #674600;
}

.talent__rank--gray {
  background: #e6e8ea;
  color: #434652;
}

.talent__rank--amber {
  background: #ffefc2;
  color: #674600;
}

.talent__who {
  flex: 1;
  min-width: 0;
}

.talent__name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  line-height: 20px;
  font-weight: 800;
}

.talent__medal {
  font-size: 14px;
}

.talent__medal--gold,
.talent__medal--amber {
  color: #b45309;
}

.talent__medal--gray {
  color: #737783;
}

.talent__school {
  font-size: 11px;
  color: #434652;
}

.talent__score {
  text-align: right;
}

.talent__score small {
  display: block;
  font-size: 10px;
  color: #434652;
}

.talent__score b {
  font-size: 22px;
  line-height: 26px;
  font-weight: 800;
  color: #0d47a1;
}

.talent__score span {
  font-size: 11px;
  font-weight: 500;
  color: #737783;
}

.talent__score--top {
  margin: -4px -6px -4px 0;
  padding: 6px 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.7);
}

.talent__field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #e0e3e5;
  border-radius: 12px;
  background: #f2f4f6;
}

.talent__bidang {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  line-height: 16px;
  color: #00639a;
}

.talent__bidang ion-icon {
  font-size: 16px;
}

.talent__badge {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
}

.talent__badge ion-icon {
  font-size: 13px;
}

.talent__badge--green {
  background: #e6f7ee;
  border: 1px solid #b8e6cb;
  color: #047857;
}

.talent__badge--blue {
  background: #e8f0fe;
  color: #0d47a1;
}

.talent__badge--amber {
  background: #fff1c9;
  color: #7a3e00;
}

.talent__badge--gray {
  background: #e6e8ea;
  color: #434652;
}

.talent__actions {
  display: flex;
  gap: 10px;
}

.talent__actions--end {
  justify-content: flex-end;
}

/* Buttons */
.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 14px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  line-height: 15px;
  transition: transform 0.15s ease;
}

.btn:active {
  transform: scale(0.97);
}

.btn ion-icon {
  font-size: 16px;
}

.btn--primary {
  flex: 1;
  background: #003178 !important;
  color: #fff !important;
}

.btn--soft {
  flex: 1;
  background: #d9e2ff !important;
  color: #001a6e !important;
}

.talent__actions--end .btn--soft,
.talent__actions--end .btn--gray {
  flex: none;
}

.btn--gray {
  background: #e6e8ea !important;
  color: #434652 !important;
}

.btn--ghost {
  border: 1px solid #c3c6d4 !important;
  background: #fff !important;
  color: #0d47a1;
}

/* Aksi eksekutif */
.exec {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  margin-top: 4px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #f2f4f6;
}

.exec__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 800;
  color: #0d47a1;
}

.exec__title ion-icon {
  font-size: 18px;
}

.exec__text {
  font-size: 12px;
  line-height: 17px;
  color: #434652;
}

.exec__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  font-size: 12px;
  font-weight: 700;
  text-align: center;
}

.exec__btn ion-icon {
  font-size: 18px;
}

.exec__btn--primary {
  background: #003178 !important;
  color: #fff !important;
}

.exec__btn--gold {
  background: #ffdeac !important;
  color: #281900 !important;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}

.empty {
  padding: 16px 0;
  text-align: center;
  font-size: 12px;
  color: #737783;
}

.exec__btn:active,
.topbar__btn:active,
.search__filter:active {
  transform: scale(0.97);
}


/* === Perbaikan ukuran tombol (otomatis) === */
.btn { line-height: 1.25; text-align: center; }
.exec__btn { white-space: nowrap; }
.exec__btn--primary { font-size: 11.5px; }

/* ---------- Detail prestasi (panel bawah) ---------- */
.dt-latar { position: fixed; inset: 0; z-index: 900; background: rgba(15, 23, 42, 0.45); }
.dt {
  position: fixed; right: 0; bottom: 0; left: 0; z-index: 901;
  display: flex; flex-direction: column; gap: 12px; max-height: 88vh; overflow-y: auto; box-sizing: border-box;
  padding: 10px 18px calc(env(safe-area-inset-bottom, 0px) + 18px);
  border-radius: 22px 22px 0 0; background: #fff; box-shadow: 0 -10px 30px rgba(15, 23, 42, 0.18);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
}
:where(.dt) button { font-family: inherit; border: 0; cursor: pointer; }
:where(.dt) button:disabled { opacity: 0.55; cursor: not-allowed; }
.dt__pegangan { align-self: center; width: 40px; height: 4px; border-radius: 999px; background: #d5d9e0; }
.dt__kepala { display: flex; align-items: center; gap: 12px; }
.dt__avatar {
  display: flex; flex: none; align-items: center; justify-content: center; width: 52px; height: 52px; border-radius: 50%;
  background: #e8f0fc; font-size: 17px; font-weight: 800; color: #003178;
}
.dt__avatar--gold { background: #fdf0c2; color: #7a5400; }
.dt__avatar--amber { background: #f6dfcc; color: #7a3e12; }
.dt__siapa { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.dt__siapa b { font-size: 17px; font-weight: 800; color: #003178; }
.dt__siapa small { font-size: 12px; line-height: 17px; color: #64748b; }
.dt__rank { flex: none; padding: 4px 10px; border-radius: 999px; background: #eef3ff; font-size: 13px; font-weight: 800; color: #003178; }
.dt__status { align-self: flex-start; }
.dt__angka { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.dt__angka div { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 12px 6px; border: 1px solid #e3e7ee; border-radius: 14px; background: #f8fafc; text-align: center; }
.dt__angka b { font-size: 22px; line-height: 1; font-weight: 800; color: #003178; }
.dt__angka small { font-size: 11px; color: #64748b; }
.dt__blok { display: flex; flex-direction: column; gap: 4px; padding: 12px 14px; border: 1px solid #e3e7ee; border-radius: 14px; }
.dt__label { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; color: #64748b; }
.dt__label ion-icon { font-size: 15px; }
.dt__lomba { font-size: 14px; color: #191c1e; }
.dt__sub { font-size: 12.5px; line-height: 18px; color: #475569; }
.dt__juara { font-weight: 800; color: #7a5400; }
.dt__catatan { margin: 0; font-size: 13px; line-height: 19px; color: #334155; white-space: pre-line; }
.dt__aksi { display: grid; grid-template-columns: 1fr 2fr; gap: 10px; margin-top: 4px; }
.dt__aksi .btn { justify-content: center; min-height: 46px; }
.dt-latar-enter-active, .dt-latar-leave-active { transition: opacity 0.22s ease; }
.dt-latar-enter-from, .dt-latar-leave-to { opacity: 0; }
.dt-panel-enter-active, .dt-panel-leave-active { transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1); }
.dt-panel-enter-from, .dt-panel-leave-to { transform: translateY(100%); }
@media (prefers-reduced-motion: reduce) {
  .dt-panel-enter-active, .dt-panel-leave-active, .dt-latar-enter-active, .dt-latar-leave-active { transition: none; }
}
</style>
