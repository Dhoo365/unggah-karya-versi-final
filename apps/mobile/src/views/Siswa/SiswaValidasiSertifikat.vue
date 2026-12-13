<template>
  <ion-page>
    <ion-content :fullscreen="true" class="peserta-content">
      <div class="page">

        <!-- Header -->
        <AppTopbar peran="siswa" judul="Ajukan Prestasi" subjudul="Portal Siswa • Kota Manado">
          <template #akhir><AvatarAkun peran="siswa" /></template>
        </AppTopbar>

        <main class="main">

          <!-- Banner informasi verifikasi -->
          <section class="info-banner" aria-label="Informasi Verifikasi Sertifikat">
            <span class="info-banner__icon">
              <ion-icon :icon="shieldCheckmark" />
            </span>

            <div class="info-banner__text">
              <strong>Verifikasi Resmi Dinas</strong>
              <p>
                Sertifikat prestasi lomba tingkat Kota Manado dapat diunggah untuk diverifikasi
                Admin Dikda Sulut agar tercatat di portofolio prestasi SIKARYA Anda.
              </p>
            </div>
          </section>

          <!-- Segmented Tab -->
          <div class="tabs" role="tablist" aria-label="Mode Sertifikat">
            <button
              type="button"
              role="tab"
              class="tabs__btn"
              :class="{ 'tabs__btn--active': tabAktif === 'unggah' }"
              :aria-selected="tabAktif === 'unggah'"
              @click="keFormulir"
            >
              <ion-icon :icon="addCircleOutline" />
              Unggah Baru
            </button>

            <button
              type="button"
              role="tab"
              class="tabs__btn"
              :class="{ 'tabs__btn--active': tabAktif === 'riwayat' }"
              :aria-selected="tabAktif === 'riwayat'"
              @click="scrollKeRiwayat"
            >
              <ion-icon :icon="timeOutline" />
              Riwayat &amp; Status
              <span class="tabs__badge">{{ daftarPengajuan.length }}</span>
            </button>
          </div>

          <!-- Panel Formulir Data Prestasi -->
          <section ref="formSection" class="panel">
            <div class="panel__head panel__head--col">
              <h2>Formulir Data Prestasi Siswa</h2>
              <p class="panel__sub">
                Lengkapi detail perolehan lomba sesuai sertifikat fisik atau digital.
              </p>
            </div>

            <!-- Nama Prestasi -->
            <div class="field">
              <label for="namaPrestasi">Nama Prestasi / Judul Kegiatan <b>*</b></label>

              <div class="input" :class="{ 'input--error': show('namaPrestasi') }">
                <input
                  id="namaPrestasi"
                  v-model="form.namaPrestasi"
                  type="text"
                  maxlength="120"
                  placeholder="Misal: Juara 2 Lomba Debat Bahasa Inggris Pr..."
                  :aria-invalid="!!show('namaPrestasi')"
                  @blur="touched.namaPrestasi = true"
                />
              </div>

              <p v-if="show('namaPrestasi')" class="error" role="alert">
                {{ show('namaPrestasi') }}
              </p>
              <p class="help">Tuliskan nama kejuaraan secara lengkap beserta tingkatannya.</p>
            </div>

            <!-- Tingkat Kejuaraan -->
            <div class="field">
              <span class="label">Tingkat Kejuaraan <b>*</b></span>

              <div class="level-grid" role="radiogroup" aria-label="Tingkat Kejuaraan">
                <button
                  v-for="t in daftarTingkat"
                  :key="t.value"
                  type="button"
                  role="radio"
                  class="level-card"
                  :class="{ 'level-card--active': form.tingkat === t.value }"
                  :aria-checked="form.tingkat === t.value"
                  @click="form.tingkat = t.value"
                >
                  <ion-icon
                    :icon="form.tingkat === t.value ? checkmarkCircle : t.icon"
                    class="level-card__icon"
                  />
                  <span>{{ t.label }}</span>
                </button>
              </div>
            </div>

            <!-- Tahun & Penyelenggara -->
            <div class="field-grid">
              <div class="field">
                <label for="tahun">Tahun <b>*</b></label>

                <div class="select-wrap" :class="{ 'input--error': show('tahun') }">
                  <select
                    id="tahun"
                    v-model="form.tahun"
                    :aria-invalid="!!show('tahun')"
                    @blur="touched.tahun = true"
                  >
                    <option v-for="th in daftarTahun" :key="th" :value="th">{{ th }}</option>
                  </select>
                  <ion-icon :icon="chevronDownOutline" class="select-wrap__arrow" />
                </div>
              </div>

              <div class="field">
                <label for="penyelenggara">Penyelenggara <b>*</b></label>

                <div class="input" :class="{ 'input--error': show('penyelenggara') }">
                  <input
                    id="penyelenggara"
                    v-model="form.penyelenggara"
                    type="text"
                    placeholder="Dinas Pendidikan dan Kebud..."
                    :aria-invalid="!!show('penyelenggara')"
                    @blur="touched.penyelenggara = true"
                  />
                </div>
              </div>
            </div>
            <p v-if="show('penyelenggara')" class="error" role="alert">
              {{ show('penyelenggara') }}
            </p>

            <!-- Berkas Sertifikat -->
            <div class="field">
              <span class="label">Berkas Sertifikat (PDF / JPG) <b>*</b></span>

              <input
                ref="sertifikatInput"
                type="file"
                class="sr-only"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                @change="pilihSertifikat"
              />

              <div class="dropzone" :class="{ 'dropzone--error': show('berkas') }">
                <div v-if="berkasSertifikat" class="file-card">
                  <span class="file-card__tile">
                    <ion-icon :icon="documentTextOutline" />
                  </span>

                  <div class="file-card__text">
                    <strong>{{ berkasSertifikat.name }}</strong>
                    <small>{{ ukuran(berkasSertifikat) }} • Siap diverifikasi</small>
                  </div>

                  <button
                    type="button"
                    class="file-card__change"
                    @click="sertifikatInput?.click()"
                  >
                    <ion-icon :icon="refreshOutline" />
                    Ganti
                  </button>
                </div>

                <button
                  v-else
                  type="button"
                  class="dropzone__empty"
                  @click="sertifikatInput?.click()"
                >
                  <ion-icon :icon="cloudUploadOutline" />
                  <strong>Pilih Berkas Sertifikat</strong>
                </button>

                <p class="dropzone__hint">
                  <ion-icon :icon="informationCircleOutline" />
                  <span>Format: PDF/JPG/PNG • Maks. 5 MB • Resolusi minimal 300 DPI</span>
                </p>
              </div>

              <p v-if="show('berkas')" class="error" role="alert">{{ show('berkas') }}</p>
            </div>

            <!-- Pernyataan Keaslian -->
            <label class="check" :class="{ 'check--error': show('pernyataan') }">
              <input v-model="form.pernyataan" type="checkbox" />
              <span class="check__box"><ion-icon :icon="checkmark" /></span>
              <span class="check__text">
                Saya menyatakan bahwa sertifikat ini sah dan asli. Pemalsuan dokumen dapat
                dikenakan sanksi diskualifikasi prestasi.
              </span>
            </label>
            <p v-if="show('pernyataan')" class="error" role="alert">{{ show('pernyataan') }}</p>

            <!-- Tombol Submit -->
            <button
              type="button"
              class="btn-submit"
              :disabled="mengirim"
              :aria-busy="mengirim"
              @click="kirim"
            >
              <ion-icon :icon="cloudUploadOutline" />
              {{ mengirim ? 'Mengirim Sertifikat...' : 'Kirim Sertifikat untuk Validasi' }}
            </button>
          </section>

          <!-- Catatan Estimasi Waktu -->
          <div class="sla-note">
            <ion-icon :icon="timeOutline" />
            <p>
              Proses pemeriksaan berkas oleh Admin Verifikator Kota Manado membutuhkan rata-rata
              1–3 hari kerja.
            </p>
          </div>

          <!-- Daftar Pengajuan Sertifikat -->
          <section ref="riwayatSection" class="history">
            <div class="history__head">
              <h2>Daftar Pengajuan Sertifikat</h2>
              <small>{{ daftarPengajuan.length }} Berkas Tercatat</small>
            </div>

            <KotakCari v-if="daftarPengajuan.length" v-model="cariSert" placeholder="Cari nama prestasi, tingkat, atau penyelenggara..." class="history__cari" />

            <p v-if="!daftarPengajuan.length" class="sub-card__meta">Belum ada pengajuan sertifikat.</p>
            <p v-else-if="!pengajuanTampil.length" class="sub-card__meta">Tidak ada sertifikat yang cocok dengan “{{ cariSert.trim() }}”.</p>

            <article
              v-for="item in pengajuanTampil"
              :key="item.id"
              class="sub-card sub-card--klik"
              role="button"
              tabindex="0"
              :aria-label="`Lihat detail sertifikat ${item.judul}`"
              @click="detailSert = item"
              @keydown.enter="detailSert = item"
            >
              <div class="sub-card__top">
                <span class="status" :class="`status-${item.badgeColor}`">
                  <ion-icon v-if="item.badgeIcon" :icon="item.badgeIcon" />
                  {{ item.statusLabel }}
                </span>
                <small class="sub-card__date">{{ item.tanggal }}</small>
              </div>

              <h3>{{ item.judul }}</h3>
              <p class="sub-card__meta">{{ item.tingkat }} • {{ item.penyelenggara }}</p>
              <span class="sub-card__detail">Lihat detail <ion-icon :icon="chevronForwardOutline" /></span>

              <!-- Kondisi 1: Disetujui -->
              <div v-if="item.status === 'approved'" class="bsre-box">
                <span class="bsre-box__icon">
                  <ion-icon :icon="shieldCheckmarkOutline" />
                </span>

                <div class="bsre-box__text">
                  <strong>No. BSrE: {{ item.nomorBsre }}</strong>
                  <small>Tervalidasi Admin Dikda Sulut</small>
                </div>

                <button v-if="item.namaFile" type="button" class="btn-mini" @click.stop="lihatSertifikat(item)">
                  <ion-icon :icon="eyeOutline" />
                  Lihat
                </button>
              </div>

              <!-- Kondisi 2: Sedang Ditinjau -->
              <div v-else-if="item.status === 'review'" class="review-box">
                <ion-icon :icon="timeOutline" />
                <span class="review-box__est">{{ item.estimasi }}</span>
                <span class="review-box__file">{{ item.namaFile }}</span>
                <button v-if="item.namaFile" type="button" class="btn-mini" @click.stop="lihatSertifikat(item)">
                  <ion-icon :icon="eyeOutline" />
                  Lihat
                </button>
              </div>

              <!-- Kondisi 3: Perlu Perbaikan -->
              <template v-else-if="item.status === 'revision' || item.status === 'rejected'">
                <div class="berkas-row">
                  <ion-icon :icon="documentTextOutline" />
                  <span class="berkas-row__nama">{{ item.namaFile || 'Berkas belum tersedia' }}</span>
                  <button v-if="item.namaFile" type="button" class="btn-mini" @click.stop="lihatSertifikat(item)">
                    <ion-icon :icon="eyeOutline" />
                    Lihat
                  </button>
                </div>

                <div class="revision-box">
                  <div class="revision-box__head">
                    <ion-icon :icon="chatboxEllipsesOutline" />
                    <strong>Catatan Validator Dikda Sulut:</strong>
                  </div>
                  <p>"{{ item.catatan || 'Tidak ada catatan.' }}"</p>
                </div>

                <div v-if="item.status === 'revision'" class="revision-actions">
                  <button type="button" class="btn-ghost" @click.stop="detailCatatan(item)">
                    Detail Catatan
                  </button>
                  <button type="button" class="btn-primary-sm" @click.stop="unggahUlangSk(item)">
                    <ion-icon :icon="documentAttachOutline" />
                    Unggah Ulang SK
                  </button>
                </div>
              </template>
            </article>
          </section>

        </main>
      </div>
    </ion-content>
    <SiswaTabbar />
    <!-- Popup detail sertifikat yang diunggah -->
    <PanelBawah
      :model-value="detailSert !== null" label="Detail Sertifikat Prestasi" :judul="detailSert?.judul ?? ''"
      :sub="detailSert ? `${detailSert.tingkat} • ${detailSert.penyelenggara}` : ''" @update:model-value="detailSert = null"
    >
      <template v-if="detailSert">
        <div class="pb-baris">
          <span>Status</span>
          <span class="pb-status" :class="NADA_STATUS[detailSert.status]">{{ detailSert.statusLabel }}</span>
        </div>
        <div class="pb-baris"><span>Nama prestasi</span><b>{{ detailSert.judul }}</b></div>
        <div class="pb-baris"><span>Tingkat</span><b>{{ detailSert.tingkat }}</b></div>
        <div class="pb-baris"><span>Penyelenggara</span><b>{{ detailSert.penyelenggara || '-' }}</b></div>
        <div class="pb-baris"><span>Tahun prestasi</span><b>{{ detailSert.tahun || '-' }}</b></div>
        <div class="pb-baris"><span>Diunggah</span><b>{{ detailSert.diunggahLengkap || '-' }}</b></div>
        <div v-if="detailSert.nomorBsre" class="pb-baris"><span>Nomor validasi</span><b>{{ detailSert.nomorBsre }}</b></div>

        <h3 class="pb-bagian">Berkas Sertifikat</h3>
        <div class="pb-kartu ds-berkas">
          <ion-icon :icon="documentTextOutline" />
          <span>{{ detailSert.namaFile || 'Berkas belum tersedia' }}</span>
        </div>

        <template v-if="detailSert.status === 'revision' || detailSert.status === 'rejected'">
          <h3 class="pb-bagian">Catatan Validator</h3>
          <p class="ds-catatan">{{ detailSert.catatan || 'Tidak ada catatan.' }}</p>
        </template>
        <p v-else-if="detailSert.status === 'review'" class="ds-info">Sertifikat sedang ditinjau admin Dikda Sulut. {{ detailSert.estimasi }}</p>
        <p v-else class="ds-info">Sertifikat sudah divalidasi dan tercatat sebagai prestasi Anda.</p>

        <button v-if="detailSert.namaFile" type="button" class="pb-tombol" @click="lihatSertifikat(detailSert)">
          <ion-icon :icon="eyeOutline" /> Lihat Berkas Sertifikat
        </button>
        <button v-if="detailSert.status === 'revision'" type="button" class="pb-tombol ds-ulang" @click="ulangDariDetail(detailSert)">
          <ion-icon :icon="documentAttachOutline" /> Unggah Ulang Berkas
        </button>
      </template>
    </PanelBawah>

    <LihatGambar :src="gambar.src" :judul="gambar.judul" @tutup="gambar = { src: '', judul: '' }" />
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import { computed, nextTick, reactive, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  shieldCheckmark,
  addCircleOutline,
  timeOutline,
  checkmarkCircle,
  businessOutline,
  schoolOutline,
  trophyOutline,
  chevronDownOutline,
  documentTextOutline,
  refreshOutline,
  cloudUploadOutline,
  informationCircleOutline,
  checkmark,
  shieldCheckmarkOutline,
  eyeOutline,
  alertCircleOutline,
  chatboxEllipsesOutline,
  documentAttachOutline,
  folder,
  personOutline,
  hourglassOutline,
  chevronForwardOutline,
} from 'ionicons/icons';

import { useSiswaAksi, SISWA_ROUTES } from '../../composables/useSiswaAksi';
import { kirimSertifikat, unggahUlangSkSertifikat, ambilSertifikatPrestasi, ambilUrlDokumenSiswa } from '../../services/siswaService';
import type { SertifikatPrestasi } from '../../services/siswaService';
import SiswaTabbar from './SiswaTabbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import LihatGambar from '../../components/LihatGambar.vue';
import PanelBawah from '../../components/PanelBawah.vue';
import KotakCari from '../../components/KotakCari.vue';

const { ganti, jalankan, info, pilihBerkas, bukaUrl, hubungiOperator, toast } = useSiswaAksi();
const tabAktif = ref<'unggah' | 'riwayat'>('unggah');
const riwayatSection = ref<HTMLElement | null>(null);

const formSection = ref<HTMLElement | null>(null);

function keFormulir() {
  tabAktif.value = 'unggah';
  formSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function scrollKeRiwayat() {
  tabAktif.value = 'riwayat';
  riwayatSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ---------- Opsi Pilihan ---------- */

const daftarTingkat = [
  { value: 'kota', label: 'Tingkat Kota Manado', icon: checkmarkCircle },
  { value: 'kecamatan', label: 'Antar Kecamatan', icon: businessOutline },
  { value: 'sekolah', label: 'Antar Sekolah', icon: schoolOutline },
  { value: 'pekan', label: 'Pekan Prestasi Manado', icon: trophyOutline }
];

const tahunIni = new Date().getFullYear();
const daftarTahun = [0, 1, 2, 3].map((i) => String(tahunIni - i));

/* ---------- Form State ---------- */

const form = reactive({
  namaPrestasi: '',
  tingkat: 'kota',
  tahun: daftarTahun[0],
  penyelenggara: '',
  pernyataan: true
});

const touched = reactive<Record<string, boolean>>({});
const dicoba = ref(false);
const mengirim = ref(false);

/* ---------- Berkas Sertifikat ---------- */

const MB = 1024 * 1024;
const pesanBerkas = ref('');
const sertifikatInput = ref<HTMLInputElement | null>(null);

const berkasSertifikat = ref<File | null>(null);

function ukuran(file: File) {
  const mb = file.size / MB;
  return mb >= 1 ? mb.toFixed(1) + ' MB' : Math.ceil(file.size / 1024) + ' KB';
}

function pilihSertifikat(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  pesanBerkas.value = '';

  if (file) {
    const tipeOk = ['application/pdf', 'image/jpeg', 'image/png'].includes(file.type);
    if (!tipeOk) {
      berkasSertifikat.value = null;
      pesanBerkas.value = 'Format berkas harus PDF, JPG, atau PNG.';
    } else if (file.size > 5 * MB) {
      berkasSertifikat.value = null;
      pesanBerkas.value = 'Ukuran berkas maksimum 5 MB.';
    } else {
      berkasSertifikat.value = file;
    }
  }
  input.value = '';
}

/* ---------- Validasi ---------- */

const errors = computed<Record<string, string>>(() => ({
  namaPrestasi:
    form.namaPrestasi.trim().length >= 5
      ? ''
      : 'Nama prestasi wajib diisi (minimal 5 karakter).',
  penyelenggara:
    form.penyelenggara.trim().length >= 3 ? '' : 'Nama penyelenggara wajib diisi.',
  berkas: pesanBerkas.value || (berkasSertifikat.value ? '' : 'Berkas sertifikat wajib diunggah.'),
  pernyataan: form.pernyataan ? '' : 'Pernyataan keaslian dokumen wajib dicentang.'
}));

function show(key: string) {
  const pesan = errors.value[key];
  if (!pesan) return '';
  if (key === 'berkas' && pesanBerkas.value) return pesan;
  return dicoba.value || touched[key] ? pesan : '';
}

const valid = computed(() => Object.values(errors.value).every((e) => !e));

/* ---------- Daftar Pengajuan (Riwayat) ---------- */

interface PengajuanItem {
  id: string;
  status: 'approved' | 'review' | 'revision' | 'rejected';
  statusLabel: string;
  badgeColor: 'green' | 'amber' | 'red';
  badgeIcon?: string;
  tanggal: string;
  judul: string;
  tingkat: string;
  penyelenggara: string;
  nomorBsre?: string;
  estimasi?: string;
  namaFile?: string;
  catatan?: string;
  tahun?: string;
  diunggahLengkap?: string;
}

const daftarPengajuan = ref<PengajuanItem[]>([]);

/* Pencarian & popup detail sertifikat */
const cariSert = ref('');
const pengajuanTampil = computed(() => {
  const q = cariSert.value.trim().toLowerCase();
  return daftarPengajuan.value.filter((p) => !q || [p.judul, p.tingkat, p.penyelenggara, p.statusLabel, p.tahun ?? ''].some((x) => x.toLowerCase().includes(q)));
});
const detailSert = ref<PengajuanItem | null>(null);
const NADA_STATUS: Record<PengajuanItem['status'], string> = {
  approved: 'pb-status--hijau', review: 'pb-status--kuning', revision: 'pb-status--merah', rejected: 'pb-status--merah',
};
function ulangDariDetail(item: PengajuanItem) {
  detailSert.value = null;
  unggahUlangSk(item);
}

const NAMA_TINGKAT: Record<string, string> = Object.fromEntries(daftarTingkat.map((t) => [t.value, t.label]));

function formatTanggal(iso: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  const selisihHari = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (selisihHari < 1) return 'Hari ini';
  if (selisihHari < 2) return 'Kemarin';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function keItem(s: SertifikatPrestasi): PengajuanItem {
  const dasar = {
    id: s.id,
    tanggal: formatTanggal(s.diunggahPada),
    judul: s.judul,
    tingkat: NAMA_TINGKAT[s.tingkat] ?? s.tingkat,
    penyelenggara: s.penyelenggara,
    namaFile: s.namaFile,
    catatan: s.catatan ?? undefined,
    tahun: s.tahun,
    diunggahLengkap: s.diunggahPada
      ? new Date(s.diunggahPada).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA'
      : '',
  };
  switch (s.status) {
    case 'valid':
      return { ...dasar, status: 'approved', statusLabel: 'Disetujui', badgeColor: 'green', nomorBsre: `SP-${s.id.padStart(5, '0')}` };
    case 'perbaikan':
      return { ...dasar, status: 'revision', statusLabel: 'Perlu Perbaikan Berkas', badgeColor: 'red', badgeIcon: alertCircleOutline };
    case 'ditolak':
      return { ...dasar, status: 'rejected', statusLabel: 'Tidak Disetujui', badgeColor: 'red', badgeIcon: alertCircleOutline };
    default:
      return {
        ...dasar, status: 'review', statusLabel: 'Sedang Ditinjau', badgeColor: 'amber', badgeIcon: hourglassOutline,
        estimasi: 'Estimasi: 1–3 hari kerja verifikasi',
      };
  }
}

async function muatRiwayat() {
  const data = await ambilSertifikatPrestasi().catch((e) => {
    console.error(e);
    toast('Gagal memuat riwayat sertifikat.', 'danger');
    return null;
  });
  if (data) daftarPengajuan.value = data.map(keItem);
}

onIonViewWillEnter(muatRiwayat);

/* ---------- Aksi ---------- */

function resetForm() {
  form.namaPrestasi = '';
  form.tingkat = 'kota';
  form.tahun = daftarTahun[0];
  form.penyelenggara = '';
  form.pernyataan = true;
  berkasSertifikat.value = null;
  pesanBerkas.value = '';
  dicoba.value = false;
  Object.keys(touched).forEach((k) => delete touched[k]);
}

async function kirim() {
  if (mengirim.value) return;
  dicoba.value = true;

  if (!valid.value) {
    await nextTick();
    const salah = document.querySelector<HTMLElement>(
      '.input--error input, .dropzone--error, .check--error'
    );
    salah?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    salah?.focus?.();
    return;
  }

  const berkas = berkasSertifikat.value as File;
  mengirim.value = true;
  try {
    const r = await jalankan(
      'Mengirim sertifikat...',
      () =>
        kirimSertifikat({
          namaPrestasi: form.namaPrestasi.trim(),
          tingkat: form.tingkat,
          tahun: form.tahun,
          penyelenggara: form.penyelenggara.trim(),
          berkas,
        }),
      'Sertifikat terkirim untuk divalidasi.',
    );
    if (!r) return;
    resetForm();
    await muatRiwayat();
    await nextTick();
    scrollKeRiwayat();
  } finally {
    mengirim.value = false;
  }
}

/** Sertifikat yang diunggah siswa: gambar tampil di dalam aplikasi, PDF dibuka di penampil PDF. */
const gambar = ref({ src: '', judul: '' });

async function lihatSertifikat(item: PengajuanItem) {
  const url = await jalankan('Membuka sertifikat...', () => ambilUrlDokumenSiswa('sertifikat-prestasi', item.id));
  if (!url) return;
  if (/\.(jpe?g|png|webp|gif)$/i.test(item.namaFile ?? '') || /\.(jpe?g|png|webp|gif)(\?|$)/i.test(url)) {
    gambar.value = { src: url, judul: item.judul };
  } else {
    bukaUrl(url);
  }
}

function detailCatatan(item: PengajuanItem) {
  info('Catatan Validator Dikda Sulut', `${item.judul}. ${item.catatan ?? ''}`);
}

async function unggahUlangSk(item: PengajuanItem) {
  const file = await pilihBerkas('.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png', 5);
  if (!file) return;
  const r = await jalankan('Mengunggah SK...', () => unggahUlangSkSertifikat(item.id, file), 'SK terunggah. Menunggu peninjauan ulang.');
  if (!r) return;
  Object.assign(item, {
    status: 'review',
    statusLabel: 'Sedang Ditinjau',
    badgeColor: 'amber',
    badgeIcon: hourglassOutline,
    tanggal: 'Hari ini',
    estimasi: 'Estimasi: 1–3 hari kerja verifikasi',
    namaFile: file.name,
    catatan: undefined,
  });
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

b {
  color: #ba1a1a;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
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

/* ---------- Banner Info ---------- */

.info-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border-radius: 14px;
  background: #e8f1fd;
  border: 1px solid #c5dbf8;
}

.info-banner__icon {
  width: 34px;
  height: 34px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9px;
  background: #003178;
  color: #fff;
}

.info-banner__icon ion-icon {
  font-size: 19px;
}

.info-banner__text strong {
  display: block;
  font-size: 13px;
  font-weight: 800;
  color: #003178;
  margin-bottom: 3px;
}

.info-banner__text p {
  font-size: 11.5px;
  line-height: 17px;
  color: #3d4452;
}

/* ---------- Segmented Tabs ---------- */

.tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: #eef0f4;
  border: 1px solid #dfe2e8;
}

.tabs__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 6px 10px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 700;
  color: #50545d;
  transition: background 0.15s ease, color 0.15s ease;
}

.tabs__btn ion-icon {
  font-size: 17px;
}

.tabs__btn--active {
  background: #fff;
  color: #003178;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.tabs__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #003178;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
}

/* ---------- Panel ---------- */

.panel {
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.panel__head--col {
  padding-bottom: 4px;
}

.panel__head--col h2 {
  font-size: 15px;
  line-height: 21px;
  font-weight: 800;
  color: #003178;
}

.panel__sub {
  margin-top: 3px;
  font-size: 11.5px;
  line-height: 16px;
  color: #50545d;
}

/* ---------- Form Fields ---------- */

.field {
  margin-top: 14px;
}

.field label,
.label {
  display: block;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 700;
  line-height: 18px;
  color: #191c1e;
}

.field-grid {
  display: grid;
  grid-template-columns: 0.85fr 1.15fr;
  gap: 10px;
}

.input,
.select-wrap {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 46px;
  padding: 0 12px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #c3c9d6;
}

.input:focus-within,
.select-wrap:focus-within {
  border-color: #00639a;
  box-shadow: 0 0 0 1px #00639a;
}

.input--error,
.input--error:focus-within {
  border-color: #ba1a1a;
  box-shadow: 0 0 0 1px #ba1a1a;
}

.input input,
.select-wrap select {
  flex: 1;
  width: 100%;
  min-width: 0;
  height: 44px;
  border: 0;
  outline: 0;
  background: none;
  font-family: inherit;
  font-size: 13px;
  color: #191c1e;
}

.select-wrap select {
  appearance: none;
  padding-right: 22px;
  cursor: pointer;
}

.select-wrap__arrow {
  position: absolute;
  right: 10px;
  font-size: 16px;
  color: #50545d;
  pointer-events: none;
}

.input input::placeholder {
  color: #747985;
}

.help {
  margin-top: 5px;
  font-size: 11px;
  line-height: 15px;
  color: #606572;
}

.error {
  margin-top: 5px;
  font-size: 11px;
  line-height: 15px;
  color: #ba1a1a;
}

/* ---------- Tingkat Kejuaraan Grid ---------- */

.level-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.level-card {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 8px 10px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #d2d7e2;
  font-size: 11.5px;
  font-weight: 600;
  line-height: 15px;
  color: #3d4452;
  transition: all 0.15s ease;
}

.level-card__icon {
  font-size: 18px;
  color: #606572;
}

.level-card--active {
  background: #eef5ff;
  border: 1.5px solid #003178;
  color: #003178;
  font-weight: 700;
}

.level-card--active .level-card__icon {
  color: #003178;
}

/* ---------- Dropzone Berkas Sertifikat ---------- */

.dropzone {
  padding: 12px;
  border-radius: 12px;
  background: #f4f9ff;
  border: 1.5px dashed #7db5e8;
}

.dropzone--error {
  border-color: #ba1a1a;
}

.file-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff;
  border: 1px solid #dce3ef;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.file-card__tile {
  width: 38px;
  height: 38px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #fde8e8;
  color: #c81e1e;
}

.file-card__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.file-card__text strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 700;
  color: #191c1e;
}

.file-card__text small {
  margin-top: 2px;
  color: #50545d;
}

.file-card__change {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 700;
  color: #003178;
}

.file-card__change ion-icon {
  font-size: 15px;
}

.dropzone__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  width: 100%;
  padding: 14px;
  border-radius: 10px;
  background: #fff;
  color: #003178;
  font-size: 12.5px;
  font-weight: 700;
}

.dropzone__hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin-top: 10px;
  font-size: 11px;
  line-height: 15px;
  color: #3d4452;
}

.dropzone__hint ion-icon {
  font-size: 15px;
  color: #0b4fa6;
  margin-top: 1px;
}

/* ---------- Checkbox Pernyataan ---------- */

.check {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-top: 14px;
  cursor: pointer;
}

.check input {
  position: absolute;
  opacity: 0;
}

.check__box {
  width: 20px;
  height: 20px;
  flex: none;
  margin-top: 2px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  border: 2px solid #747985;
  background: #fff;
  color: transparent;
}

.check__box ion-icon {
  font-size: 15px;
}

.check input:checked + .check__box {
  background: #003178;
  border-color: #003178;
  color: #fff;
}

.check--error .check__box {
  border-color: #ba1a1a;
}

.check__text {
  font-size: 11.5px;
  line-height: 17px;
  color: #3d4452;
}

/* ---------- Primary Submit Button ---------- */

.btn-submit {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 48px;
  margin-top: 16px;
  padding: 0 16px;
  border-radius: 12px;
  background: #0b4fa6;
  color: #fff;
  font-size: 13.5px;
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(11, 79, 166, 0.25);
}

.btn-submit:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

/* ---------- SLA Note ---------- */

.sla-note {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border-radius: 12px;
  background: #eef0f4;
  border: 1px solid #dfe2e8;
}

.sla-note ion-icon {
  font-size: 18px;
  color: #0b4fa6;
}

.sla-note p {
  font-size: 11px;
  line-height: 16px;
  color: #3d4452;
}

/* ---------- Daftar Pengajuan (Riwayat) ---------- */

.history {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 4px;
}

.history__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.history__head h2 {
  font-size: 15px;
  font-weight: 800;
  color: #003178;
}

.history__head small {
  font-weight: 600;
  color: #50545d;
}

.sub-card {
  padding: 14px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.sub-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.sub-card__date {
  color: #606572;
}

.sub-card h3 {
  margin-top: 8px;
  font-size: 14px;
  line-height: 20px;
  font-weight: 800;
  color: #191c1e;
}

.sub-card__meta {
  margin-top: 3px;
  font-size: 11.5px;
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

.status-green {
  background: #d9f4e4;
  color: #0b5f3a;
}

.status-amber {
  background: #fff0c7;
  color: #8a5a00;
}

.status-red {
  background: #fde8e8;
  color: #ba1a1a;
}

/* BSrE Box (Disetujui) */

.bsre-box {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  background: #f0f6ff;
  border: 1px solid #cfe3fb;
}

.bsre-box__icon {
  width: 32px;
  height: 32px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #dce7ff;
  color: #003178;
}

.bsre-box__icon ion-icon {
  font-size: 17px;
}

.bsre-box__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.bsre-box__text strong {
  font-size: 11.5px;
  font-weight: 800;
  color: #003178;
}

.bsre-box__text small {
  font-size: 10px;
  line-height: 14px;
  color: #50545d;
}

.btn-mini {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #aeb4c1;
  font-size: 11.5px;
  font-weight: 700;
  color: #003178;
}

.btn-mini ion-icon {
  font-size: 15px;
}

/* Review Box (Sedang Ditinjau) */

.history__cari {
  margin-bottom: 10px;
}

.sub-card--klik {
  cursor: pointer;
}

.sub-card__detail {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-top: 6px;
  font-size: 12px;
  font-weight: 700;
  color: #00639a;
}

.berkas-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 9px 11px;
  border-radius: 10px;
  background: #f4f6f9;
  border: 1px solid #e2e6ec;
  font-size: 11.5px;
}

.berkas-row ion-icon {
  font-size: 15px;
  color: #003178;
}

.berkas-row__nama {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #434652;
}

.review-box {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  padding: 9px 11px;
  border-radius: 10px;
  background: #fffaf0;
  border: 1px solid #f6e0a6;
  font-size: 11px;
}

.review-box ion-icon {
  font-size: 15px;
  color: #b47300;
}

.review-box__est {
  flex: 1;
  font-weight: 600;
  color: #8a5a00;
}

.review-box__file {
  color: #50545d;
  font-weight: 500;
}

/* Revision Box (Perlu Perbaikan) */

.revision-box {
  margin-top: 12px;
  padding: 11px 12px;
  border-radius: 12px;
  background: #fff5f5;
  border: 1px solid #f7c6c6;
}

.revision-box__head {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ba1a1a;
  font-size: 11.5px;
}

.revision-box__head ion-icon {
  font-size: 16px;
}

.revision-box p {
  margin-top: 5px;
  font-size: 11.5px;
  line-height: 17px;
  color: #5a1d1d;
}

.revision-actions {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 8px;
  margin-top: 10px;
}

.btn-ghost,
.btn-primary-sm {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 38px;
  padding: 0 10px;
  border-radius: 9px;
  font-size: 12px;
  font-weight: 700;
}

.btn-ghost {
  background: #eef0f4;
  color: #3d4452;
}

.btn-primary-sm {
  background: #0b4fa6;
  color: #fff;
}

.btn-primary-sm ion-icon {
  font-size: 16px;
}

/* ---------- Bottom Navigation Bar ---------- */

/* === Perbaikan ukuran tombol (otomatis) === */
.btn-mini { min-height: 34px; }
</style>

<style>
/* Isi popup detail sertifikat (di-teleport ke body) */
.pb .pb-baris b { color: #0f172a; font-weight: 600; }
.pb .ds-berkas { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.pb .ds-berkas ion-icon { font-size: 18px; color: #003178; }
.pb .ds-catatan { margin: 0; padding: 10px 12px; border-left: 3px solid #b91c1c; border-radius: 6px; background: #fef2f2; font-size: 13px; line-height: 19px; color: #7f1d1d; }
.pb .ds-info { margin: 14px 0 0; font-size: 12.5px; line-height: 18px; color: #475569; }
.pb .ds-ulang { background: #fff; border: 1px solid #003178; color: #003178; }
</style>
