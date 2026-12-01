<template>
  <ion-page>
    <ion-content :fullscreen="true" class="kriteria-content">
      <div class="kriteria">
        <header class="topbar">
          <div class="topbar__brand">
            <div class="topbar__logo"><ion-icon :icon="shieldCheckmarkOutline" /></div>
            <div class="topbar__text">
              <h1 class="topbar__title">Kriteria &amp; Rubrik Nilai</h1>
              <p class="topbar__subtitle">Standar Disdikbud Kota Manado</p>
            </div>
          </div>
          <div class="topbar__actions">
            <button class="topbar__btn" type="button" aria-label="Notifikasi" @click="bukaNotifikasi"><ion-icon :icon="notificationsOutline" /></button>
            <button class="topbar__btn" type="button" aria-label="Pengaturan" @click="pengaturan"><ion-icon :icon="settingsOutline" /></button>
          </div>
        </header>

        <div class="body">
          <!-- Regulasi -->
          <section class="reg">
            <div class="reg__icon"><ion-icon :icon="clipboardOutline" /></div>
            <div class="reg__content">
              <div class="reg__meta">
                <span class="reg__tag">Regulasi 2026</span>
                <small class="reg__sk">SK Disdik Sulut No. 44/Dikda-03</small>
              </div>
              <h2 class="reg__title">Format Standar Penilaian Resmi TA 2025/2026</h2>
              <p class="reg__text">
                Metode kurasi menggunakan skala baku <b>10 - 100 poin</b> rujukan Puspresnas Kemendikbudristek untuk
                sinkronisasi otomatis ke Pangkalan Talenta Daerah.
              </p>
            </div>
          </section>

          <!-- Kategori terpilih -->
          <section class="card">
            <div class="category__head">
              <span class="category__label">Kategori &amp; Cabang Terpilih</span>
              <span class="badge" :class="terkunci ? 'badge--green' : 'badge--amber'">
                <ion-icon :icon="terkunci ? lockClosedOutline : lockOpenOutline" />
                {{ terkunci ? 'Rubrik Terkunci & Aktif' : 'Mode Edit (Belum Dikunci)' }}
              </span>
            </div>
            <button class="category__select" type="button" @click="gantiLomba">
              <span class="category__trophy"><ion-icon :icon="trophyOutline" /></span>
              <span class="category__info">
                <b class="category__name">{{ lomba.nama }}</b>
                <small class="category__level">{{ lomba.jenjang }}</small>
              </span>
              <ion-icon class="category__chevron" :icon="chevronExpandOutline" />
            </button>
            <div class="category__foot">
              <span class="category__stat"><ion-icon :icon="hammerOutline" /> {{ lomba.juri }} Juri Terverifikasi</span>
              <span class="category__stat"><ion-icon :icon="peopleOutline" /> {{ lomba.peserta }} Peserta Finalis</span>
            </div>
          </section>

          <!-- Akumulasi bobot -->
          <section class="card">
            <div class="weight__head">
              <h2 class="weight__title">Akumulasi Bobot Kriteria</h2>
              <span class="badge" :class="seimbang ? 'badge--green' : 'badge--red'">
                <i class="badge__dot"></i>
                <ion-icon :icon="seimbang ? checkmarkCircleOutline : alertCircleOutline" />
                {{ total }}% {{ seimbang ? 'Terdistribusi (Seimbang)' : total > 100 ? 'Melebihi 100%' : 'Belum 100%' }}
              </span>
            </div>
            <div class="weight__bar">
              <div v-for="c in kriteria" :key="c.no" class="weight__seg" :class="'weight__seg--' + c.tone" :style="{ width: c.weight + '%' }"></div>
            </div>
            <ul class="weight__legend">
              <li v-for="c in kriteria" :key="c.no" class="weight__item">
                <i class="weight__dot" :class="'weight__dot--' + c.tone"></i>
                <b>{{ c.weight }}%</b>
                <span>{{ c.short }}</span>
              </li>
            </ul>
          </section>

          <!-- Rincian -->
          <div class="section-head">
            <h2 class="section-head__title"><ion-icon :icon="optionsOutline" /> Rincian Komponen Penilaian</h2>
            <small class="section-head__note">{{ kriteria.length }} Parameter Wajib</small>
          </div>

          <p v-if="!kriteria.length" class="kosong">{{ bidang.id ? 'Bidang ini belum memiliki rubrik. Tekan "Tambah Kriteria" untuk mulai menyusun.' : 'Belum ada bidang lomba. Buat lomba & bidangnya di Dashboard.' }}</p>
          <article v-for="c in kriteria" :key="c.no" class="card item">
            <div class="item__top">
              <div class="item__no" :class="'item__no--' + c.tone2">{{ c.no }}</div>
              <div class="item__head">
                <span class="item__tag" :class="'item__tag--' + c.tone2">Sub-Bobot: {{ c.weight }}%</span>
                <h3 class="item__title">{{ c.title }}</h3>
              </div>
              <button class="item__menu" type="button" aria-label="Opsi" @click="menuKriteria(c)"><ion-icon :icon="ellipsisVertical" /></button>
            </div>

            <p class="item__indicator"><b>Indikator Kurasi:</b> {{ c.indicator }}</p>

            <div class="item__foot">
              <span class="item__grade-label"><ion-icon :icon="flagOutline" /> Batas Lulus (Passing Grade):</span>
              <b class="item__grade">Min. {{ c.min }} Poin</b>
              <button class="item__edit" type="button" @click="ubahBobot(c)"><ion-icon :icon="createOutline" /> Ubah Bobot</button>
            </div>
          </article>

          <div class="bottom">
            <p v-if="belumDisimpan && !terkunci" class="unsaved" role="status">
              <ion-icon :icon="alertCircleOutline" />
              Perubahan rubrik belum tersimpan. Tekan "Simpan &amp; Kunci Rubrik" agar tersimpan ke database.
            </p>
            <button v-if="!terkunci" class="bottom__btn bottom__btn--save" type="button" :disabled="!seimbang" @click="simpanKunci">
              <ion-icon :icon="lockClosedOutline" /> {{ seimbang ? 'Simpan & Kunci Rubrik' : `Total bobot harus 100% (sekarang ${total}%)` }}
            </button>
            <button class="bottom__btn bottom__btn--outline" type="button" @click="tambahKriteria">
              <ion-icon :icon="addCircleOutline" /> + Tambah Kriteria Baru
            </button>
            <button class="bottom__btn bottom__btn--primary" type="button" @click="salin">
              <ion-icon :icon="copyOutline" /> + Salin Rubrik ke Cabang Lomba Lain
            </button>
          </div>
        </div>
      </div>
    </ion-content>

    <AdminTabBar />
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  shieldCheckmarkOutline,
  notificationsOutline,
  settingsOutline,
  clipboardOutline,
  lockClosedOutline,
  lockOpenOutline,
  trophyOutline,
  chevronExpandOutline,
  hammerOutline,
  peopleOutline,
  checkmarkCircleOutline,
  alertCircleOutline,
  optionsOutline,
  ellipsisVertical,
  flagOutline,
  createOutline,
  addCircleOutline,
  copyOutline,
} from 'ionicons/icons';

import AdminTabBar from './AdminTabBar.vue';
import { useAdminAksi } from '../../composables/useAdminAksi';
import {
  simpanKriteria, salinRubrik, ambilUrlDokumenAdmin, ambilBidangRubrik, ambilRubrik, bukaKunciRubrik,
  type BidangRubrik,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';

const {
  bukaNotifikasi, bukaMenuAkun, formAlert, pilihRadio, pilihMenu, konfirmasi, jalankan, bukaUrl, toast,
} = useAdminAksi();

type Kriteria = {
  id: number | null; no: string; weight: number; min: number; tone: string; tone2: string;
  short: string; title: string; indicator: string;
};

const KOSONG = { id: 0, nama: 'Belum ada bidang lomba', jenjang: 'Buat lomba & bidang di Dashboard', juri: 0, peserta: 0, terkunci: true, jumlahKriteria: 0 };
const daftarBidang = ref<BidangRubrik[]>([]);
const bidang = ref<BidangRubrik>(KOSONG);
const lomba = computed(() => ({ nama: bidang.value.nama, jenjang: bidang.value.jenjang, juri: bidang.value.juri, peserta: bidang.value.peserta }));
const terkunci = ref(true);
const kriteria = ref<Kriteria[]>([]);

/** Ada perubahan rubrik yang baru di layar, belum dikirim ke database. */
const belumDisimpan = ref(false);

async function muatRubrik(id: number) {
  const data = await ambilRubrik(id);
  kriteria.value = data.map((k) => ({
    id: k.id ?? null, no: '', tone: '', tone2: '',
    weight: k.bobot, min: k.min, title: k.judul, short: k.singkat || k.judul.split(' ').slice(0, 2).join(' '), indicator: k.indikator,
  }));
  nomoriUlang();
  belumDisimpan.value = false;
  // Rubrik kosong langsung masuk mode edit.
  terkunci.value = bidang.value.terkunci && kriteria.value.length > 0;
}

async function muat(idPilih?: number) {
  try {
    daftarBidang.value = await ambilBidangRubrik();
    bidang.value = daftarBidang.value.find((b) => b.id === (idPilih ?? bidang.value.id)) ?? daftarBidang.value[0] ?? KOSONG;
    if (bidang.value.id) await muatRubrik(bidang.value.id);
    else kriteria.value = [];
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat rubrik.', 'danger');
  }
}

onIonViewWillEnter(() => muat());

const total = computed(() => kriteria.value.reduce((sum, c) => sum + c.weight, 0));
const seimbang = computed(() => total.value === 100);

const WARNA = ['navy', 'blue', 'amber'];
function nomoriUlang() {
  kriteria.value.forEach((c, i) => {
    c.no = String(i + 1).padStart(2, '0');
    c.tone = WARNA[i % WARNA.length];
    c.tone2 = c.tone === 'amber' ? 'amber' : 'blue';
  });
}

/** Rubrik yang terkunci harus dibuka dulu sebelum diubah. */
async function pastikanBisaEdit() {
  if (!terkunci.value) return true;
  const ok = await konfirmasi(
    'Buka kunci rubrik?',
    'Rubrik sedang aktif dipakai juri. Perubahan baru berlaku setelah Anda menyimpan & mengunci ulang.',
    'Buka Kunci',
  );
  if (!ok) return false;
  const r = await jalankan('Membuka kunci...', () => bukaKunciRubrik(bidang.value.id));
  if (r) terkunci.value = false;
  return !!r;
}

/* ---------- Aksi ---------- */

async function pengaturan() {
  const p = await pilihMenu('Pengaturan Rubrik', [
    { text: terkunci.value ? 'Buka Kunci Rubrik' : 'Simpan & Kunci Rubrik', value: 'kunci' },
    { text: 'Lihat SK Regulasi Penilaian', value: 'sk' },
    { text: 'Akun Administrator', value: 'akun' },
  ]);
  if (p === 'kunci') {
    if (terkunci.value) pastikanBisaEdit();
    else simpanKunci();
  } else if (p === 'sk') {
    const url = await jalankan('Membuka SK...', () => ambilUrlDokumenAdmin('sk-regulasi-penilaian'));
    if (url) bukaUrl(url);
  } else if (p === 'akun') bukaMenuAkun();
}

async function gantiLomba() {
  if (!terkunci.value) {
    const ok = await konfirmasi('Ganti lomba?', 'Perubahan rubrik yang belum disimpan akan hilang.', 'Ganti', true);
    if (!ok) return;
  }
  if (!daftarBidang.value.length) return toast('Belum ada bidang lomba. Buat lomba & bidangnya di Dashboard.', 'warning');
  const id = await pilihRadio(
    'Pilih Bidang Lomba',
    [...daftarBidang.value]
      .sort((a, b) => (a.id === bidang.value.id ? -1 : b.id === bidang.value.id ? 1 : 0))
      .map((b) => ({ label: `${b.nama}${b.jumlahKriteria ? '' : ' (belum ada rubrik)'}`, value: String(b.id) })),
  );
  if (!id) return;
  const r = await jalankan('Memuat rubrik...', () => muat(Number(id)).then(() => true));
  if (r) toast(`Menampilkan rubrik: ${bidang.value.nama}`);
}

async function ubahBobot(c: Kriteria) {
  if (!(await pastikanBisaEdit())) return;
  const d = await formAlert(
    `Ubah Bobot ${c.no}`,
    [
      { name: 'bobot', type: 'number', placeholder: 'Bobot (%)', value: c.weight, min: 1, max: 100 },
      { name: 'min', type: 'number', placeholder: 'Passing grade (10–100)', value: c.min, min: 10, max: 100 },
    ],
    'Simpan',
    (v) => {
      const b = Number(v.bobot);
      const m = Number(v.min);
      if (!(b >= 1 && b <= 100)) return 'Bobot harus 1–100%.';
      if (!(m >= 10 && m <= 100)) return 'Passing grade harus 10–100 poin.';
      return '';
    },
    'Total semua bobot harus tepat 100%.',
  );
  if (!d) return;
  c.weight = Number(d.bobot);
  c.min = Number(d.min);
  belumDisimpan.value = true;
  if (!seimbang.value) toast(`Total bobot sekarang ${total.value}%. Sesuaikan kriteria lain hingga 100%.`, 'warning');
}

async function tambahKriteria() {
  if (!bidang.value.id) return toast('Belum ada bidang lomba. Buat lomba & bidangnya di Dashboard.', 'warning');
  if (!(await pastikanBisaEdit())) return;
  const sisa = Math.max(0, 100 - total.value);
  const d = await formAlert(
    'Tambah Kriteria Baru',
    [
      { name: 'judul', type: 'text', placeholder: 'Nama kriteria' },
      { name: 'singkat', type: 'text', placeholder: 'Nama singkat (untuk legenda)' },
      { name: 'bobot', type: 'number', placeholder: `Bobot (%) — sisa ${sisa}%`, value: sisa || '', min: 1, max: 100 },
      { name: 'min', type: 'number', placeholder: 'Passing grade (10–100)', value: 70, min: 10, max: 100 },
      { name: 'indikator', type: 'textarea', placeholder: 'Indikator kurasi' },
    ],
    'Tambah',
    (v) => {
      if ((v.judul ?? '').trim().length < 5) return 'Nama kriteria minimal 5 karakter.';
      if (!(Number(v.bobot) >= 1 && Number(v.bobot) <= 100)) return 'Bobot harus 1–100%.';
      if (!(Number(v.min) >= 10 && Number(v.min) <= 100)) return 'Passing grade harus 10–100 poin.';
      if ((v.indikator ?? '').trim().length < 10) return 'Indikator minimal 10 karakter.';
      return '';
    },
    `Isian angka: kolom ke-3 = Bobot (%) — sisa ${sisa}%, kolom ke-4 = Passing grade (nilai minimum 10–100).`,
  );
  if (!d) return;
  kriteria.value.push({
    id: null, no: '', tone: '', tone2: '',
    weight: Number(d.bobot),
    min: Number(d.min),
    title: d.judul.trim(),
    short: (d.singkat ?? '').trim() || d.judul.trim().split(' ').slice(0, 2).join(' '),
    indicator: d.indikator.trim(),
  });
  nomoriUlang();
  belumDisimpan.value = true;
  if (!seimbang.value) toast(`Kriteria ditambahkan (belum disimpan). Total bobot sekarang ${total.value}%.`, 'warning');
  else toast('Total bobot sudah 100%. Tekan "Simpan & Kunci Rubrik" di bawah agar rubrik tersimpan.', 'success');
}

async function menuKriteria(c: Kriteria) {
  const p = await pilihMenu(c.title, [
    { text: 'Ubah Bobot & Passing Grade', value: 'bobot' },
    { text: 'Ubah Nama & Indikator', value: 'teks' },
    { text: 'Hapus Kriteria', value: 'hapus', danger: true },
  ]);
  if (p === 'bobot') return ubahBobot(c);
  if (!p || !(await pastikanBisaEdit())) return;

  if (p === 'teks') {
    const d = await formAlert(
      'Ubah Kriteria',
      [
        { name: 'judul', type: 'text', placeholder: 'Nama kriteria', value: c.title },
        { name: 'indikator', type: 'textarea', placeholder: 'Indikator kurasi', value: c.indicator },
      ],
      'Simpan',
      (v) => ((v.judul ?? '').trim().length < 5 ? 'Nama kriteria minimal 5 karakter.' : ''),
    );
    if (!d) return;
    c.title = d.judul.trim();
    c.indicator = (d.indikator ?? '').trim();
    belumDisimpan.value = true;
  } else if (p === 'hapus') {
    if (kriteria.value.length <= 1) {
      toast('Rubrik minimal memiliki 1 kriteria.', 'warning');
      return;
    }
    const ok = await konfirmasi('Hapus kriteria?', `"${c.title}" (${c.weight}%) akan dihapus dari rubrik.`, 'Hapus', true);
    if (!ok) return;
    kriteria.value = kriteria.value.filter((x) => x !== c);
    nomoriUlang();
    belumDisimpan.value = true;
    toast(`Kriteria dihapus. Total bobot sekarang ${total.value}%.`, seimbang.value ? 'success' : 'warning');
  }
}

async function simpanKunci() {
  if (!seimbang.value) {
    toast(`Total bobot harus tepat 100% (sekarang ${total.value}%).`, 'warning');
    return;
  }
  const data = kriteria.value.map((c) => ({ id: c.id, judul: c.title, singkat: c.short, bobot: c.weight, min: c.min, indikator: c.indicator }));
  const r = await jalankan('Menyimpan rubrik...', () => simpanKriteria(bidang.value.id, data), 'Rubrik disimpan & dikunci.');
  if (r) await muat(bidang.value.id);
}

async function salin() {
  if (!terkunci.value) {
    toast('Simpan & kunci rubrik terlebih dahulu sebelum menyalin.', 'warning');
    return;
  }
  if (!bidang.value.id || !kriteria.value.length) return toast('Belum ada rubrik untuk disalin.', 'warning');
  const lain = daftarBidang.value.filter((b) => b.id !== bidang.value.id);
  if (!lain.length) return toast('Tidak ada bidang lomba lain.', 'warning');
  const ke = await pilihRadio('Salin Rubrik ke...', lain.map((b) => ({ label: b.nama, value: String(b.id) })), 'Lanjut');
  if (!ke) return;
  const tujuan = lain.find((b) => String(b.id) === ke)!;
  const ok = await konfirmasi(
    'Salin rubrik?',
    `${kriteria.value.length} kriteria dari bidang ini akan menimpa rubrik "${tujuan.nama}".`,
    'Salin',
  );
  if (!ok) return;
  const r = await jalankan('Menyalin rubrik...', () => salinRubrik(bidang.value.id, tujuan.id), `Rubrik berhasil disalin ke ${tujuan.nama}.`);
  if (r) daftarBidang.value = await ambilBidangRubrik();
}
</script>

<style scoped>
.kriteria-content {
  --background: #f7f9fb;
}

.kriteria {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.kriteria ion-icon {
  flex-shrink: 0;
}

:where(.kriteria) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.kriteria) h1, :where(.kriteria) h2, :where(.kriteria) h3, :where(.kriteria) p {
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
  gap: 14px;
}

.topbar__btn {
  display: flex;
  font-size: 24px;
  color: #191c1e;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 16px 24px;
}

/* Card */
.card {
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

/* Regulasi */
.reg {
  display: flex;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: linear-gradient(135deg, #ffffff 40%, #e8f0fe 100%);
}

.reg__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 10px;
  background: #d9e2ff;
  font-size: 20px;
  color: #0d47a1;
}

.reg__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.reg__tag {
  padding: 3px 10px;
  border-radius: 8px;
  background: #d9e2ff;
  font-size: 11px;
  font-weight: 700;
  color: #0d47a1;
}

.reg__sk {
  font-size: 11px;
  color: #434652;
}

.reg__title {
  margin-top: 8px !important;
  font-size: 15px;
  line-height: 22px;
  font-weight: 800;
}

.reg__text {
  margin-top: 8px !important;
  font-size: 12px;
  line-height: 20px;
  color: #434652;
}

.reg__text b {
  color: #0d47a1;
}

/* Badge */
.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 14px;
}

.badge ion-icon {
  font-size: 16px;
}

.badge--green {
  background: #d1fae5;
  color: #065f46;
}

.badge__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
}

/* Kategori */
.category__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.category__label {
  max-width: 140px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: #737783;
}

.category__select {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  box-sizing: border-box;
  margin-top: 12px;
  padding: 12px;
  border: 1px solid #c3c6d4 !important;
  border-radius: 12px;
  background: #f7f9fb !important;
  text-align: left;
}

.category__trophy {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 10px;
  background: #ffdeac;
  font-size: 22px;
  color: #674600;
}

.category__info {
  flex: 1;
}

.category__name {
  display: block;
  font-size: 14px;
  line-height: 18px;
}

.category__level {
  display: block;
  font-size: 11px;
  line-height: 14px;
  color: #434652;
}

.category__chevron {
  font-size: 18px;
  color: #434652;
}

.category__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
  font-size: 11px;
  color: #434652;
}

.category__stat {
  display: flex;
  align-items: center;
  gap: 6px;
}

.category__stat ion-icon {
  font-size: 16px;
  color: #0d47a1;
}

/* Akumulasi bobot */
.weight__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.weight__title {
  font-size: 15px;
  line-height: 22px;
  font-weight: 800;
}

.weight__bar {
  display: flex;
  height: 10px;
  margin: 14px 0;
  border-radius: 999px;
  overflow: hidden;
  background: #eceef0;
}

.weight__seg {
  height: 100%;
}

.weight__seg--navy {
  background: #003178;
}

.weight__seg--blue {
  background: #00639a;
}

.weight__seg--amber {
  background: #ffba38;
}

.weight__legend {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.weight__item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
}

.weight__item b {
  min-width: 28px;
}

.weight__item span {
  color: #434652;
}

.weight__dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.weight__dot--navy {
  background: #003178;
}

.weight__dot--blue {
  background: #00639a;
}

.weight__dot--amber {
  background: #ffba38;
}

/* Section head */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}

.section-head__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 800;
}

.section-head__title ion-icon {
  font-size: 20px;
  color: #0d47a1;
}

.section-head__note {
  font-size: 11px;
  color: #737783;
}

/* Item kriteria */
.item {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.item__top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.item__no {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 800;
}

.item__no--blue {
  background: #d9e2ff;
  color: #0d47a1;
}

.item__no--amber {
  background: #ffdeac;
  color: #674600;
}

.item__head {
  flex: 1;
}

.item__tag {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.item__tag--blue {
  background: #d9e2ff;
  color: #001a6e;
}

.item__tag--amber {
  background: #ffdeac;
  color: #674600;
}

.item__title {
  margin-top: 6px !important;
  font-size: 15px;
  line-height: 20px;
  font-weight: 800;
}

.item__menu {
  display: flex;
  font-size: 20px;
  color: #434652;
}

.item__indicator {
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 10px;
  background: #f2f4f6;
  font-size: 12px;
  line-height: 20px;
  color: #434652;
}

.item__indicator b {
  color: #191c1e;
}

.item__foot {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 12px;
  border-top: 1px solid #e0e3e5;
}

.item__grade-label {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: #434652;
}

.item__grade-label ion-icon {
  font-size: 18px;
  color: #674600;
}

.item__grade {
  width: 64px;
  font-size: 12px;
  line-height: 16px;
  color: #0d47a1;
}

.item__edit {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  border: 1px solid #0d47a1 !important;
  border-radius: 10px;
  background: #fff !important;
  font-size: 11px;
  font-weight: 700;
  line-height: 14px;
  color: #0d47a1;
}

.item__edit ion-icon {
  font-size: 16px;
}

/* Tombol bawah */
.bottom {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.unsaved {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  padding: 10px 12px;
  border: 1px solid #f3c98b;
  border-radius: 12px;
  background: #fff6e8;
  font-size: 13px;
  line-height: 19px;
  color: #7a4f00;
}

.unsaved ion-icon {
  flex: none;
  margin-top: 2px;
  font-size: 16px;
}

.bottom__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
  transition: transform 0.15s ease;
}

.bottom__btn:active {
  transform: scale(0.98);
}

.bottom__btn ion-icon {
  font-size: 20px;
}

.bottom__btn--outline {
  background: #fff !important;
  border: 1px solid #e0e3e5 !important;
  color: #0d47a1;
}

.bottom__btn--primary {
  background: #003178 !important;
  color: #fff !important;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}

.badge--amber {
  background: #ffefc2;
  color: #7a3e00;
}

.badge--red {
  background: #ffdad6;
  color: #ba1a1a;
}

.badge--red .badge__dot {
  background: #ba1a1a;
}

.bottom__btn--save {
  background: #047857 !important;
  color: #fff !important;
}

.bottom__btn--save:disabled {
  background: #e6e8ea !important;
  color: #737783 !important;
  cursor: not-allowed;
}

.weight__seg {
  transition: width 0.3s ease;
}

.kosong {
  margin: 8px 0 16px;
  padding: 16px;
  border-radius: 12px;
  border: 1px dashed #c3c6d4;
  text-align: center;
  font-size: 13px;
  color: #64748b;
}
</style>