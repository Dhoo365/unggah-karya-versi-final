<template>
  <div class="vs">
    <!-- Pencarian -->
    <div class="cari">
      <ion-icon :icon="searchOutline" />
      <input v-model="query" type="search" placeholder="Cari nama, NISN, sekolah, atau lomba..." />
      <button v-if="query" type="button" class="cari__hapus" aria-label="Hapus pencarian" @click="query = ''">
        <ion-icon :icon="closeCircle" />
      </button>
      <button type="button" class="cari__filter" :class="{ 'cari__filter--on': filterSekolah }" aria-label="Filter sekolah" @click="pilihSekolah">
        <ion-icon :icon="schoolOutline" />
      </button>
    </div>

    <!-- Tab Menunggu / Tervalidasi -->
    <div class="seg" role="tablist">
      <button
        v-for="t in TAB"
        :key="t.key"
        type="button"
        role="tab"
        class="seg__item"
        :class="{ 'seg__item--on': tab === t.key }"
        :aria-selected="tab === t.key"
        @click="tab = t.key"
      >
        <ion-icon :icon="t.icon" /> {{ t.label }}
        <b>{{ t.key === 'menunggu' ? menungguTampil.length : validTampil.length }}</b>
      </button>
    </div>

    <div class="kepala">
      <p class="kepala__ket">
        {{ tab === 'menunggu' ? 'Pengajuan yang perlu diperiksa, sesuai urutan.' : 'Sertifikat yang sudah dinyatakan valid (50 terbaru).' }}
      </p>
      <button type="button" class="kepala__urut" @click="urutkan"><ion-icon :icon="swapVerticalOutline" /> {{ LABEL_URUT[urutan] }}</button>
    </div>

    <div v-if="filterSekolah" class="filter">
      <ion-icon :icon="schoolOutline" /> <span>{{ filterSekolah }}</span>
      <button type="button" aria-label="Hapus filter sekolah" @click="filterSekolah = ''"><ion-icon :icon="closeOutline" /></button>
    </div>

    <!-- ===== Menunggu ===== -->
    <template v-if="tab === 'menunggu'">
      <p v-if="memuat && !semuaMenunggu.length" class="kosong">Memuat pengajuan...</p>
      <div v-else-if="!semuaMenunggu.length" class="kosong kosong--ok">
        <ion-icon :icon="checkmarkDoneCircleOutline" />
        <b>Semua pengajuan sudah diperiksa</b>
        <span>Pengajuan sertifikat baru dari siswa akan muncul di sini.</span>
      </div>
      <p v-else-if="!menungguTampil.length" class="kosong">Tidak ada pengajuan yang cocok dengan pencarian / filter.</p>

      <TransitionGroup name="daftar">
        <article v-for="s in halamanMenunggu" :key="s.id" class="kartu">
          <header class="kartu__kepala">
            <span class="avatar">{{ inisial(s.nama) }}</span>
            <div class="kartu__siapa">
              <b>{{ s.nama }}</b>
              <small>{{ s.sekolah }}<template v-if="s.nisn"> • NISN {{ s.nisn }}</template></small>
            </div>
            <span class="waktu"><ion-icon :icon="timeOutline" /> {{ waktuRelatif(s.diunggah) }}</span>
          </header>

          <div class="prestasi">
            <div class="prestasi__atas">
              <span v-if="s.peringkat" class="juara"><ion-icon :icon="trophyOutline" /> {{ s.peringkat }}</span>
              <span v-if="s.tingkat" class="tingkat">{{ s.tingkat }}</span>
            </div>
            <b class="prestasi__lomba">{{ s.lomba }}</b>
            <small v-if="s.judul && s.judul !== s.lomba" class="prestasi__ket">{{ s.judul }}</small>
            <small class="prestasi__meta">
              <template v-if="s.penyelenggara">Penyelenggara: {{ s.penyelenggara }}</template>
              <template v-if="s.penyelenggara && s.tanggal"> • </template>
              <template v-if="s.tanggal">{{ fmtTgl(s.tanggal) }}</template>
            </small>
          </div>

          <button v-if="s.path" type="button" class="berkas" @click="bukaBerkas(s.path)">
            <ion-icon :icon="documentTextOutline" />
            <span><b>{{ namaBerkas(s.path) || 'Berkas sertifikat' }}</b><small>Ketuk untuk memeriksa berkas</small></span>
            <ion-icon class="berkas__buka" :icon="openOutline" />
          </button>
          <p v-else class="berkas berkas--kosong"><ion-icon :icon="alertCircleOutline" /> Siswa tidak melampirkan berkas sertifikat.</p>

          <div class="aksi">
            <button type="button" class="aksi__tolak" :disabled="sibuk === s.id" @click="tolak(s)">
              <ion-icon :icon="closeCircleOutline" /> Revisi / Tolak
            </button>
            <button type="button" class="aksi__ok" :disabled="sibuk === s.id" @click="validasi(s)">
              <ion-icon :icon="checkmarkCircleOutline" /> {{ sibuk === s.id ? 'Memproses...' : 'Validasi' }}
            </button>
          </div>
        </article>
      </TransitionGroup>

      <button v-if="menungguTampil.length > 1" type="button" class="massal" @click="validasiSemua">
        <ion-icon :icon="checkmarkDoneOutline" /> Validasi semua yang tampil ({{ menungguTampil.length }})
      </button>
    </template>

    <!-- ===== Tervalidasi ===== -->
    <template v-else>
      <p v-if="memuat && !semuaValid.length" class="kosong">Memuat data...</p>
      <p v-else-if="!semuaValid.length" class="kosong">Belum ada sertifikat yang divalidasi.</p>
      <p v-else-if="!validTampil.length" class="kosong">Tidak ada data yang cocok dengan pencarian / filter.</p>

      <article v-for="s in halamanValid" :key="s.id" class="baris">
        <span class="avatar avatar--ok">{{ inisial(s.nama) }}</span>
        <div class="baris__teks">
          <b>{{ s.nama }}</b>
          <small>{{ s.sekolah }}</small>
          <span class="baris__prestasi">
            <ion-icon :icon="medalOutline" />
            {{ [s.peringkat, s.lomba].filter(Boolean).join(' · ') }}<template v-if="s.tingkat"> ({{ s.tingkat }})</template>
          </span>
        </div>
        <button v-if="s.path" type="button" class="baris__lihat" @click="bukaBerkas(s.path)">Lihat</button>
      </article>
    </template>

    <!-- Halaman -->
    <nav v-if="jumlahHalaman > 1" class="halaman" aria-label="Halaman">
      <button type="button" :disabled="halaman === 1" @click="halaman--"><ion-icon :icon="chevronBackOutline" /> Sebelumnya</button>
      <span>{{ halaman }} / {{ jumlahHalaman }}</span>
      <button type="button" :disabled="halaman === jumlahHalaman" @click="halaman++">Berikutnya <ion-icon :icon="chevronForwardOutline" /></button>
    </nav>
  </div>
</template>

<script setup lang="ts">
/** Bagian "Sertifikat" di Verifikasi Data: validasi sertifikat prestasi yang diajukan siswa (prestasi dari luar SIKARYA). */
import { computed, onMounted, ref, watch } from 'vue';
import { IonIcon } from '@ionic/vue';
import {
  searchOutline, closeCircle, schoolOutline, swapVerticalOutline, closeOutline, checkmarkDoneCircleOutline,
  timeOutline, trophyOutline, documentTextOutline, openOutline, alertCircleOutline, closeCircleOutline, checkmarkCircleOutline,
  checkmarkDoneOutline, medalOutline, chevronBackOutline, chevronForwardOutline, hourglassOutline,
} from 'ionicons/icons';
import { useAdminAksi } from '../../composables/useAdminAksi';
import {
  validasiPrestasi, tolakPrestasi, validasiMassal, ambilSertifikatAdmin, ambilUrlBerkasAdmin, type SertifikatAdmin,
} from '../../services/adminService';
import { namaBerkas, PesanError } from '../../lib/supabase';

const { formAlert, pilihMenu, konfirmasi, jalankan, bukaUrl, toast } = useAdminAksi();
const emit = defineEmits<{ (e: 'jumlah', n: number): void }>();

type Tab = 'menunggu' | 'valid';
const TAB: { key: Tab; label: string; icon: string }[] = [
  { key: 'menunggu', label: 'Menunggu', icon: hourglassOutline },
  { key: 'valid', label: 'Tervalidasi', icon: checkmarkCircleOutline },
];
type Urut = 'lama' | 'baru' | 'nama';
const LABEL_URUT: Record<Urut, string> = { lama: 'Terlama dulu', baru: 'Terbaru dulu', nama: 'Nama A–Z' };
const PER_HALAMAN = 10;

const tab = ref<Tab>('menunggu');
const query = ref('');
const filterSekolah = ref('');
const urutan = ref<Urut>('lama');
const halaman = ref(1);
const sibuk = ref<number | null>(null);

const semuaMenunggu = ref<SertifikatAdmin[]>([]);
const semuaValid = ref<SertifikatAdmin[]>([]);
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    const d = await ambilSertifikatAdmin();
    semuaMenunggu.value = d.menunggu;
    emit('jumlah', d.menunggu.length);
    semuaValid.value = d.valid;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat sertifikat prestasi.', 'danger');
  } finally {
    memuat.value = false;
  }
}
onMounted(muat);
defineExpose({ muat });

/* ---------- Cari, filter, urut, halaman ---------- */
const cocok = (s: SertifikatAdmin) => {
  const q = query.value.trim().toLowerCase();
  return (
    (!filterSekolah.value || s.sekolah === filterSekolah.value) &&
    (!q || `${s.nama} ${s.nisn} ${s.sekolah} ${s.lomba} ${s.judul} ${s.penyelenggara}`.toLowerCase().includes(q))
  );
};
const urutkanDaftar = (list: SertifikatAdmin[]) => {
  const l = [...list];
  if (urutan.value === 'nama') return l.sort((a, b) => a.nama.localeCompare(b.nama));
  const arah = urutan.value === 'lama' ? 1 : -1;
  return l.sort((a, b) => arah * (a.diunggah || '').localeCompare(b.diunggah || ''));
};
const menungguTampil = computed(() => urutkanDaftar(semuaMenunggu.value.filter(cocok)));
const validTampil = computed(() => urutkanDaftar(semuaValid.value.filter(cocok)));
const aktif = computed(() => (tab.value === 'menunggu' ? menungguTampil.value : validTampil.value));
const jumlahHalaman = computed(() => Math.max(1, Math.ceil(aktif.value.length / PER_HALAMAN)));
const potong = (l: SertifikatAdmin[]) => l.slice((halaman.value - 1) * PER_HALAMAN, halaman.value * PER_HALAMAN);
const halamanMenunggu = computed(() => potong(menungguTampil.value));
const halamanValid = computed(() => potong(validTampil.value));
watch([tab, query, filterSekolah, urutan], () => (halaman.value = 1));
watch(jumlahHalaman, (n) => { if (halaman.value > n) halaman.value = n; });

async function pilihSekolah() {
  const sekolah = [...new Set([...semuaMenunggu.value, ...semuaValid.value].map((s) => s.sekolah))].sort();
  const p = await pilihMenu('Filter Sekolah', [
    { text: 'Semua Sekolah', value: '__semua' },
    ...sekolah.map((s) => ({ text: s, value: s })),
  ]);
  if (p) filterSekolah.value = p === '__semua' ? '' : p;
}

async function urutkan() {
  const p = await pilihMenu('Urutkan', (Object.keys(LABEL_URUT) as Urut[]).map((k) => ({ text: LABEL_URUT[k], value: k })));
  if (p) urutan.value = p as Urut;
}

/* ---------- Tampilan ---------- */
const inisial = (nama: string) => nama.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();
const fmtTgl = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
function waktuRelatif(iso: string) {
  if (!iso) return '-';
  const menit = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (menit < 60) return `${Math.max(menit, 1)} mnt lalu`;
  const jam = Math.round(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  const hari = Math.round(jam / 24);
  if (hari === 1) return 'Kemarin';
  if (hari < 7) return `${hari} hari lalu`;
  return fmtTgl(iso);
}

/* ---------- Aksi ---------- */
async function bukaBerkas(path: string | null) {
  if (!path) return toast('Berkas sertifikat tidak ditemukan.', 'warning');
  const url = await jalankan('Membuka berkas...', () => ambilUrlBerkasAdmin(path));
  if (url) bukaUrl(url);
}

async function validasi(s: SertifikatAdmin) {
  const ok = await konfirmasi(
    'Validasi sertifikat?',
    `Prestasi ${s.nama} (${s.lomba}) dinyatakan valid dan masuk portofolio siswa.`,
    'Validasi',
  );
  if (!ok) return;
  sibuk.value = s.id;
  const r = await jalankan('Memvalidasi...', () => validasiPrestasi(s.id), `Prestasi ${s.nama} tervalidasi.`);
  sibuk.value = null;
  if (r) await muat();
}

async function tolak(s: SertifikatAdmin) {
  const jenis = await pilihMenu(`${s.nama} • ${s.lomba}`, [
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
  sibuk.value = s.id;
  const r = await jalankan(
    'Menyimpan hasil pemeriksaan...',
    () => tolakPrestasi(s.id, d.alasan.trim(), jenis as 'perbaikan' | 'ditolak'),
    jenis === 'perbaikan' ? 'Permintaan perbaikan dikirim ke siswa.' : 'Sertifikat ditolak.',
  );
  sibuk.value = null;
  if (r) await muat();
}

async function validasiSemua() {
  const list = menungguTampil.value;
  if (!list.length) return;
  const ok = await konfirmasi(
    'Validasi semua?',
    `${list.length} sertifikat yang sedang tampil (sesuai pencarian / filter) akan divalidasi sekaligus. Pastikan semua berkas sudah diperiksa.`,
    `Validasi ${list.length} Sertifikat`,
  );
  if (!ok) return;
  const r = await jalankan('Memproses validasi...', () => validasiMassal(list.map((s) => s.id)));
  if (!r) return;
  toast(`${r.jumlah} sertifikat berhasil divalidasi.`, 'success');
  await muat();
}
</script>

<style scoped>
.vs { display: flex; flex-direction: column; gap: 12px; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.vs ion-icon { flex-shrink: 0; }
:where(.vs) button { font-family: inherit; cursor: pointer; }
:where(.vs) button:disabled { opacity: 0.55; cursor: not-allowed; }
/* Pencarian */
.cari { display: flex; align-items: center; gap: 8px; padding: 0 6px 0 12px; border: 1px solid #d5dbe5; border-radius: 14px; background: #fff; }
.cari:focus-within { border-color: #003178; box-shadow: 0 0 0 3px rgba(0, 49, 120, 0.1); }
.cari > ion-icon { font-size: 18px; color: #64748b; }
.cari input { flex: 1; min-width: 0; height: 46px; border: 0; outline: 0; background: transparent; font: inherit; font-size: 13.5px; }
.cari__hapus { display: grid; place-items: center; padding: 4px; border: 0; background: none; font-size: 18px; color: #94a3b8; }
.cari__filter {
  display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 10px; background: #eef1f5;
  font-size: 18px; color: #475569;
}
.cari__filter--on { background: #003178; color: #fff; }

/* Tab segmen */
.seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 14px; background: #e6eaf0; }
.seg__item {
  display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; border: 0; border-radius: 11px;
  background: transparent; font-size: 13px; font-weight: 700; color: #475569;
}
.seg__item ion-icon { font-size: 16px; }
.seg__item b { min-width: 20px; padding: 1px 6px; border-radius: 999px; background: rgba(15, 23, 42, 0.08); font-size: 11px; }
.seg__item--on { background: #fff; color: #003178; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.1); }
.seg__item--on b { background: #003178; color: #fff; }

.kepala { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.kepala__ket { margin: 0; font-size: 12px; line-height: 1.45; color: #64748b; }
.kepala__urut {
  display: inline-flex; flex: none; align-items: center; gap: 4px; padding: 6px 10px; border: 1px solid #d5dbe5; border-radius: 999px;
  background: #fff; font-size: 11.5px; font-weight: 700; color: #003178;
}
.kepala__urut ion-icon { font-size: 14px; }
.filter {
  display: inline-flex; align-self: flex-start; align-items: center; gap: 6px; padding: 5px 6px 5px 10px; border-radius: 999px;
  background: #e8eefc; font-size: 12px; font-weight: 700; color: #003178;
}
.filter ion-icon { font-size: 14px; }
.filter button { display: grid; place-items: center; width: 22px; height: 22px; border: 0; border-radius: 50%; background: #fff; color: #003178; }

.kosong { margin: 0; padding: 20px 8px; font-size: 13px; text-align: center; color: #64748b; }
.kosong--ok { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 28px 16px; border: 1px dashed #b7e4c7; border-radius: 16px; background: #f0fbf4; }
.kosong--ok ion-icon { font-size: 36px; color: #10b981; }
.kosong--ok b { font-size: 14px; color: #065f46; }
.kosong--ok span { font-size: 12px; }

/* Kartu menunggu */
.kartu { display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px solid #e3e7ee; border-radius: 18px; background: #fff; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04); }
.kartu__kepala { display: flex; align-items: center; gap: 10px; }
.avatar {
  display: grid; flex: none; place-items: center; width: 42px; height: 42px; border-radius: 50%;
  background: #ede9fe; font-size: 14px; font-weight: 800; color: #5b21b6;
}
.avatar--ok { background: #dcfce7; color: #047857; }
.kartu__siapa { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.kartu__siapa b { overflow: hidden; font-size: 14.5px; white-space: nowrap; text-overflow: ellipsis; }
.kartu__siapa small { font-size: 11.5px; color: #64748b; }
.waktu { display: inline-flex; flex: none; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 999px; background: #fff7e6; font-size: 10.5px; font-weight: 700; color: #b45309; }
.waktu ion-icon { font-size: 12px; }

.prestasi { display: flex; flex-direction: column; gap: 4px; padding: 12px; border-radius: 14px; background: #f4f6fa; }
.prestasi__atas { display: flex; flex-wrap: wrap; gap: 6px; }
.juara { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; background: #fef3c7; font-size: 11px; font-weight: 800; color: #92400e; }
.juara ion-icon { font-size: 13px; }
.tingkat { padding: 3px 9px; border-radius: 999px; background: #e8eefc; font-size: 11px; font-weight: 700; color: #003178; }
.prestasi__lomba { font-size: 14px; line-height: 1.35; color: #0f172a; }
.prestasi__ket { font-size: 12px; line-height: 1.45; color: #334155; }
.prestasi__meta { font-size: 11.5px; color: #64748b; }
.prestasi__meta:empty { display: none; }

.berkas {
  display: flex; align-items: center; gap: 10px; width: 100%; margin: 0; padding: 10px 12px; border: 1px solid #cfdaf2; border-radius: 12px;
  background: #f5f8ff; text-align: left; color: #0d47a1;
}
.berkas > ion-icon { font-size: 20px; }
.berkas span { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.berkas b { overflow: hidden; font-size: 12.5px; white-space: nowrap; text-overflow: ellipsis; }
.berkas small { font-size: 11px; color: #64748b; }
.berkas__buka { font-size: 16px !important; color: #64748b; }
.berkas--kosong { border-color: #fde68a; background: #fffbeb; font-size: 12px; font-weight: 600; color: #92400e; }

.aksi { display: grid; grid-template-columns: 1fr 1.3fr; gap: 8px; }
.aksi button { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; border-radius: 12px; font-size: 13px; font-weight: 700; }
.aksi ion-icon { font-size: 17px; }
.aksi__tolak { border: 1px solid #fca5a5; background: #fff; color: #b91c1c; }
.aksi__ok { border: 0; background: #003178; color: #fff; }

.massal {
  display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; border: 1.5px dashed #003178; border-radius: 14px;
  background: #fff; font-size: 13px; font-weight: 700; color: #003178;
}

/* Baris tervalidasi */
.baris { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.baris__teks { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.baris__teks b { font-size: 14px; }
.baris__teks small { font-size: 11.5px; color: #64748b; }
.baris__prestasi { display: flex; align-items: flex-start; gap: 5px; margin-top: 2px; font-size: 12px; line-height: 1.4; color: #334155; }
.baris__prestasi ion-icon { margin-top: 1px; font-size: 14px; color: #b45309; }
.baris__lihat { flex: none; padding: 7px 14px; border: 1px solid #003178; border-radius: 10px; background: #fff; font-size: 12px; font-weight: 700; color: #003178; }

.halaman { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.halaman span { font-size: 12.5px; font-weight: 700; color: #334155; }
.halaman button {
  display: flex; align-items: center; gap: 4px; padding: 8px 12px; border: 1px solid #c3c6d4; border-radius: 10px;
  background: #fff; font-size: 12px; font-weight: 700; color: #003178;
}

.daftar-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.daftar-leave-to { opacity: 0; transform: translateX(30px); }
</style>
