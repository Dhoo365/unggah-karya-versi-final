<template>
  <ion-page>
    <ion-content :fullscreen="true" class="siswa-content">
      <div class="siswa">
        <AppTopbar peran="guru" judul="Data Siswa" subjudul="Portal Guru Pembimbing">
          <template #akhir><AvatarAkun peran="guru" /></template>
        </AppTopbar>

        <div class="body">
          <!-- Info isolasi data -->
          <section class="notice">
            <div class="notice__icon"><ion-icon :icon="shieldCheckmarkOutline" /></div>
            <div>
              <b class="notice__title">Data Terisolasi: Khusus {{ SEKOLAH }}</b>
              <p class="notice__text">
                Portal audit resmi Guru Pembimbing. Hak akses hanya menampilkan riwayat portofolio &amp; peserta terdaftar unit
                sekolah Anda.
              </p>
            </div>
          </section>

          <!-- Pencarian & filter -->
          <div class="search">
            <ion-icon class="search__icon" :icon="searchOutline" />
            <input
              ref="searchRef"
              v-model="query"
              class="search__input"
              type="search"
              placeholder="Cari nama atau NISN siswa..."
            />
            <button v-if="query" class="search__clear" type="button" aria-label="Hapus" @click="query = ''">
              <ion-icon :icon="closeCircle" />
            </button>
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

          <!-- Daftar siswa -->
          <div class="section-head">
            <h2 class="section-head__title">Daftar Siswa Bimbingan</h2>
            <small class="section-head__note">Menampilkan {{ tampil.length }} dari {{ siswa.length }}</small>
          </div>

          <article
            v-for="s in tampil"
            :key="s.nisn"
            class="student"
            :class="{ 'student--focus': s.nisn === fokusNisn }"
          >
            <span v-if="s.nisn === fokusNisn" class="student__flag"><ion-icon :icon="createOutline" /> Fokus Edit</span>

            <div class="student__top">
              <div class="student__avatar" :class="'student__avatar--' + toneAvatar(s)">{{ s.nama[0] }}</div>
              <div class="student__info">
                <b class="student__name">
                  {{ s.nama }}
                  <ion-icon v-if="s.nisn === fokusNisn" class="student__verified" :icon="checkmarkCircleOutline" />
                </b>
                <p class="student__meta">
                  NISN: {{ s.nisn }} <i class="student__sep"></i> <span>Kelas {{ s.kelas }}</span>
                </p>
              </div>
              <span class="status" :class="s.status === 'aktif' ? 'status--green' : 'status--gray'">
                <i></i> {{ labelStatus[s.status] }}
              </span>
            </div>

            <div class="student__foot">
              <span class="student__note"><ion-icon :icon="s.noteIcon" /> {{ s.note }}</span>
            </div>
            <div class="student__aksi">
              <button class="aksi aksi--garis" type="button" @click="bukaRevisi(s)">
                <ion-icon :icon="createOutline" /> Revisi Data
              </button>
              <button v-if="s.nisn === fokusNisn" class="aksi aksi--isi" type="button" @click="bukaHalamanStatus(s)">
                <ion-icon :icon="peopleOutline" /> Kelola Status
              </button>
              <button v-else class="aksi aksi--isi" type="button" @click="pilihSiswa(s)">
                <ion-icon :icon="eyeOutline" /> Lihat Detail
              </button>
            </div>
          </article>

          <p v-if="memuat" class="empty sk-memuat">Memuat data siswa...</p>
          <p v-else-if="!siswa.length" class="empty">Belum ada siswa terverifikasi. Verifikasi pendaftar di menu Verifikasi Akun Siswa.</p>
          <p v-else-if="!tampil.length" class="empty">Tidak ada siswa yang cocok dengan pencarian.</p>

          <!-- Panel kelola status -->
          <section v-if="detail" ref="panelRef" class="panel">
            <i class="panel__handle"></i>

            <div class="panel__head">
              <div class="panel__icon"><ion-icon :icon="idCardOutline" /></div>
              <div class="panel__title">
                <b>Kelola Status Siswa</b>
                <small>Panel Kendali Guru Pembimbing</small>
              </div>
              <span class="panel__id">ID: {{ detail.nisn }}</span>
            </div>

            <div class="detail">
              <div v-for="d in detailRows" :key="d.label" class="detail__item">
                <small class="detail__label">{{ d.label }}</small>
                <b class="detail__value" :class="{ 'detail__value--blue': d.blue }">{{ d.value }}</b>
              </div>
            </div>

            <p class="panel__label">Ubah Status Siswa:</p>
            <div class="options" role="radiogroup">
              <label
                v-for="o in options"
                :key="o.value"
                class="option"
                :class="{ 'option--selected': status === o.value }"
                role="radio"
                :aria-checked="status === o.value"
                tabindex="0"
                @click="status = o.value"
                @keydown.enter.prevent="status = o.value"
                @keydown.space.prevent="status = o.value"
              >
                <span class="option__radio"><i></i></span>
                <span class="option__text">
                  <b class="option__title">{{ o.title }}</b>
                  <small class="option__desc">{{ o.desc }}</small>
                </span>
                <i v-if="detail.status === o.value" class="option__dot" title="Status sekarang"></i>
              </label>
            </div>

            <p class="panel__label panel__label--small">Catatan Guru Pembimbing (Wajib untuk Audit):</p>
            <textarea
              v-model="catatan"
              class="note"
              :class="{ 'note--error': errorCatatan }"
              rows="3"
              maxlength="250"
              placeholder="Tulis alasan perubahan status..."
              @input="errorCatatan = ''"
            ></textarea>
            <small v-if="errorCatatan" class="error">{{ errorCatatan }}</small>

            <div class="history__head">
              <span class="history__title"><ion-icon :icon="timeOutline" /> Riwayat Perubahan Status</span>
              <span class="history__badge">Audit Trail Terverifikasi</span>
            </div>

            <ol class="timeline">
              <li v-for="(h, i) in detail.riwayat" :key="h.id" class="timeline__item">
                <i class="timeline__dot" :class="'timeline__dot--' + h.tone"></i>
                <div class="log" :class="{ 'log--plain': i === 0 }">
                  <div class="log__head">
                    <b class="log__date">{{ h.date }}</b>
                    <small class="log__time">{{ h.time }}</small>
                  </div>
                  <p class="log__text">{{ h.text }}</p>
                  <p class="log__by"><ion-icon :icon="h.byIcon" /> {{ h.by }}</p>
                  <p v-if="h.note" class="log__note">{{ h.note }}</p>
                </div>
              </li>
            </ol>

            <div class="panel__actions">
              <button class="btn btn--outline" type="button" :disabled="menyimpan" @click="batal">Batal</button>
              <button class="btn btn--primary" type="button" :disabled="menyimpan" @click="simpan">
                <ion-icon :icon="saveOutline" /> {{ menyimpan ? 'Menyimpan...' : 'Simpan Perubahan' }}
              </button>
            </div>
          </section>

          <p class="foot">
            Dinas Pendidikan Daerah Provinsi Sulawesi Utara © {{ new Date().getFullYear() }}. Data siswa hanya digunakan untuk keperluan lomba.
          </p>
        </div>
      </div>
    </ion-content>

    <GuruTabbar active="/guru/siswa" />

    <!-- Revisi data siswa -->
    <Teleport to="body">
      <Transition name="rv-fade">
        <div v-if="revisi" class="rv-latar" @click="tutupRevisi"></div>
      </Transition>
      <Transition name="rv-naik">
        <section v-if="revisi" class="rv" role="dialog" aria-modal="true" aria-label="Revisi data siswa">
          <i class="rv__pegangan" aria-hidden="true"></i>
          <div class="rv__kepala">
            <span class="rv__ikon"><ion-icon :icon="createOutline" /></span>
            <div class="rv__judul">
              <b>Revisi Data Siswa</b>
              <small>{{ revisi.asal.nama }} • NISN {{ revisi.asal.nisn }}</small>
            </div>
            <button type="button" class="rv__x" aria-label="Tutup" @click="tutupRevisi"><ion-icon :icon="closeCircle" /></button>
          </div>

          <div class="rv__isi">
            <label class="rv__field">
              <span>Nama Lengkap</span>
              <input v-model="revisi.nama" type="text" maxlength="100" :class="{ ubah: revisi.nama.trim() !== revisi.asal.nama }" />
            </label>
            <label class="rv__field">
              <span>NISN <small>10 digit • dipakai siswa untuk masuk</small></span>
              <input
                v-model="revisi.nisn"
                type="text"
                inputmode="numeric"
                maxlength="10"
                :class="{ ubah: revisi.nisn.trim() !== revisi.asal.nisn }"
                @input="revisi.nisn = revisi.nisn.replace(/\D/g, '')"
              />
            </label>
            <label class="rv__field">
              <span>Kelas</span>
              <input v-model="revisi.kelas" type="text" maxlength="50" placeholder="Mis. XI IPA 1" :class="{ ubah: revisi.kelas.trim() !== revisi.asal.kelas }" />
            </label>
            <div class="rv__field">
              <span>Jenjang</span>
              <div class="rv__chips">
                <button
                  v-for="j in JENJANG"
                  :key="j"
                  type="button"
                  class="rv__chip"
                  :class="{ 'rv__chip--on': revisi.jenjang === j }"
                  @click="revisi.jenjang = j"
                >
                  {{ j }}
                </button>
              </div>
            </div>
            <label class="rv__field">
              <span>Alasan Revisi <i>*</i></span>
              <textarea v-model="revisi.catatan" rows="3" maxlength="250" placeholder="Mis. Nama salah ketik sesuai rapor / pindah kelas"></textarea>
              <small class="rv__bantu">Wajib untuk audit. Siswa menerima notifikasi berisi perubahan ini.</small>
            </label>
          </div>

          <div class="rv__aksi">
            <button type="button" class="aksi aksi--garis" :disabled="menyimpanRevisi" @click="tutupRevisi">Batal</button>
            <button type="button" class="aksi aksi--isi" :disabled="menyimpanRevisi || !adaRevisi" @click="simpanRevisi">
              <ion-icon :icon="saveOutline" /> {{ menyimpanRevisi ? 'Menyimpan...' : 'Simpan Revisi' }}
            </button>
          </div>
        </section>
      </Transition>
    </Teleport>
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { ref, computed, nextTick, watch } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  arrowBackOutline,
  searchOutline,
  notificationsOutline,
  shieldCheckmarkOutline,
  closeCircle,
  checkmarkOutline,
  createOutline,
  checkmarkCircleOutline,
  peopleOutline,

  trophyOutline,
  schoolOutline,
  idCardOutline,
  timeOutline,
  personOutline,
  saveOutline,
  eyeOutline,
} from 'ionicons/icons';

import GuruTabbar from './GuruTabbar.vue';
import { useGuruAksi, GURU_ROUTES } from '../../composables/useGuruAksi';
import {
  ubahStatusSiswa, ambilDataSiswa, ambilRiwayatStatus, revisiDataSiswa,
  type StatusSiswa, type RiwayatStatus, type SiswaSekolah,
} from '../../services/guruService';
import { useAkunGuru } from '../../composables/useAkunGuru';

const { buka, kembali, bukaNotifikasi, konfirmasi, jalankan, toast } = useGuruAksi();

type Riwayat = { id: number; date: string; time: string; tone: string; text: string; byIcon: string; by: string; note?: string };
type Siswa = {
  nama: string; nisn: string; kelas: string; jenjang: string; status: StatusSiswa;
  noteIcon: string; note: string; riwayat: Riwayat[];
};

const { akun } = useAkunGuru();
const SEKOLAH = computed(() => akun.value?.sekolah || 'Sekolah Anda');

const labelStatus: Record<StatusSiswa, string> = {
  aktif: 'Aktif',
  lulus: 'Lulus',
  nonaktif: 'Pindah',
  ditangguhkan: 'Ditangguhkan',
};

const LABEL_AUDIT: Record<string, string> = {
  aktif: 'Aktif', lulus: 'Lulus', nonaktif: 'Pindah / Non-Aktif', ditangguhkan: 'Ditangguhkan',
  menunggu: 'Menunggu', perbaikan: 'Perlu Perbaikan', ditolak: 'Ditolak',
};

/** Riwayat audit dari database → baris timeline. */
function keRiwayat(r: RiwayatStatus): Riwayat {
  const d = new Date(r.waktu);
  return {
    id: r.id,
    date: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' }),
    time: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA',
    tone: r.jenis === 'verifikasi_akun' ? 'blue' : 'dark',
    text: r.jenis === 'ubah_data'
      ? 'Data siswa direvisi'
      : r.jenis === 'verifikasi_akun'
        ? `Akun ${r.statusBaru === 'aktif' ? 'disetujui' : LABEL_AUDIT[r.statusBaru]?.toLowerCase() ?? r.statusBaru}`
        : `Status diubah dari ${LABEL_AUDIT[r.statusLama ?? ''] ?? r.statusLama} ke ${LABEL_AUDIT[r.statusBaru] ?? r.statusBaru}`,
    byIcon: personOutline,
    by: `Oleh: ${r.oleh}`,
    note: r.catatan ? `Catatan: "${r.catatan}"` : undefined,
  };
}

function keSiswa(s: SiswaSekolah): Siswa {
  return {
    nama: s.nama, nisn: s.nisn, kelas: s.kelas, jenjang: s.jenjang, status: s.status,
    noteIcon: s.jumlahKarya ? trophyOutline : schoolOutline,
    note: s.jumlahKarya ? `${s.jumlahKarya} Karya Kompetisi` : `Jenjang: ${s.jenjang || SEKOLAH.value}`,
    riwayat: [],
  };
}

const siswa = ref<Siswa[]>([]);
const idSiswa = new Map<string, number>(); // NISN → id (untuk memuat riwayat)
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    const data = await ambilDataSiswa();
    data.forEach((s) => idSiswa.set(s.nisn, s.id));
    siswa.value = data.map(keSiswa);
    if (!siswa.value.some((s) => s.nisn === fokusNisn.value)) fokusNisn.value = siswa.value[0]?.nisn ?? '';
  } catch (e) {
    console.error(e);
    toast('Gagal memuat data siswa. Pastikan akun guru Anda sudah disetujui.', 'danger');
  } finally {
    memuat.value = false;
  }
}

async function muatRiwayat(s: Siswa | null) {
  const id = s && idSiswa.get(s.nisn);
  if (!s || !id) return;
  try {
    s.riwayat = (await ambilRiwayatStatus(id)).map(keRiwayat);
  } catch (e) {
    console.error(e);
  }
}

onIonViewWillEnter(muat);

/* ---------- Cari & filter ---------- */

const query = ref('');
const active = ref<'semua' | 'aktif' | 'lulus'>('semua');
const searchRef = ref<HTMLInputElement | null>(null);

const filters = computed(() => [
  { key: 'semua' as const, label: 'Semua', count: siswa.value.length },
  { key: 'aktif' as const, label: 'Siswa Aktif', count: siswa.value.filter((s) => s.status === 'aktif').length },
  { key: 'lulus' as const, label: 'Siswa Lulus', count: siswa.value.filter((s) => s.status === 'lulus').length },
]);

const tampil = computed(() => {
  const q = query.value.trim().toLowerCase();
  return siswa.value.filter((s) => {
    const cocokFilter = active.value === 'semua' || s.status === active.value;
    const cocokCari = !q || s.nama.toLowerCase().includes(q) || s.nisn.includes(q);
    return cocokFilter && cocokCari;
  });
});

function fokusCari() {
  searchRef.value?.focus();
  searchRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

const toneAvatar = (s: Siswa) => (s.nisn === fokusNisn.value ? 'dark' : s.status === 'aktif' ? 'light' : 'gray');

/* ---------- Panel kelola status ---------- */

const options: { value: StatusSiswa; title: string; desc: string }[] = [
  { value: 'aktif', title: 'Aktif', desc: 'Dapat mengajukan karya & mengikuti lomba' },
  { value: 'lulus', title: 'Lulus', desc: 'Telah menyelesaikan masa studi di sekolah ini' },
  { value: 'nonaktif', title: 'Tidak Aktif / Pindah', desc: 'Mutasi ke luar daerah atau non-aktif' },
];

const fokusNisn = ref('');
const detail = computed(() => siswa.value.find((s) => s.nisn === fokusNisn.value) ?? null);
const detailRows = computed(() =>
  detail.value
    ? [
        { label: 'Nama Lengkap', value: detail.value.nama },
        { label: 'NISN', value: detail.value.nisn, blue: true },
        { label: 'Kelas', value: detail.value.kelas },
        { label: 'Sekolah', value: SEKOLAH.value },
      ]
    : [],
);

const status = ref<StatusSiswa>('aktif');
const catatan = ref('');
const errorCatatan = ref('');
const menyimpan = ref(false);
const panelRef = ref<HTMLElement | null>(null);

// Isi ulang form setiap kali siswa yang difokuskan berganti.
watch(detail, (d) => {
  status.value = d?.status ?? 'aktif';
  catatan.value = '';
  errorCatatan.value = '';
  muatRiwayat(d);
}, { immediate: true });

const adaPerubahan = computed(() => !!detail.value && (status.value !== detail.value.status || catatan.value.trim() !== ''));

async function pilihSiswa(s: Siswa) {
  if (adaPerubahan.value && !(await konfirmasi('Buang perubahan?', 'Perubahan status yang belum disimpan akan hilang.', 'Buang', true))) return;
  fokusNisn.value = s.nisn;
  await nextTick();
  panelRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function bukaHalamanStatus(s: Siswa) {
  buka(GURU_ROUTES.kelolaStatus(s.nisn), 'Halaman Kelola Status');
}

function batal() {
  if (!detail.value) return;
  status.value = detail.value.status;
  catatan.value = '';
  errorCatatan.value = '';
  toast('Perubahan dibatalkan.');
}

/* ---------- Revisi data siswa ---------- */

const JENJANG = ['SMA', 'SMK', 'SLB'];
type FormRevisi = { asal: Siswa; nama: string; nisn: string; kelas: string; jenjang: string; catatan: string };
const revisi = ref<FormRevisi | null>(null);
const menyimpanRevisi = ref(false);
const adaRevisi = computed(() => {
  const r = revisi.value;
  if (!r) return false;
  return r.nama.trim() !== r.asal.nama || r.nisn.trim() !== r.asal.nisn || r.kelas.trim() !== r.asal.kelas
    || r.jenjang !== r.asal.jenjang;
});

function bukaRevisi(s: Siswa) {
  revisi.value = { asal: s, nama: s.nama, nisn: s.nisn, kelas: s.kelas === '-' ? '' : s.kelas, jenjang: s.jenjang, catatan: '' };
}

async function tutupRevisi() {
  if (menyimpanRevisi.value) return;
  if ((adaRevisi.value || revisi.value?.catatan.trim())
    && !(await konfirmasi('Buang revisi?', 'Perubahan yang belum disimpan akan hilang.', 'Buang', true))) return;
  revisi.value = null;
}

async function simpanRevisi() {
  const r = revisi.value;
  const id = r && idSiswa.get(r.asal.nisn);
  if (!r || !id || menyimpanRevisi.value) return;
  if (r.nama.trim().length < 3) return toast('Nama lengkap minimal 3 karakter.', 'warning');
  if (!/^\d{10}$/.test(r.nisn.trim())) return toast('NISN harus 10 digit angka.', 'warning');
  if (!r.kelas.trim()) return toast('Kelas wajib diisi.', 'warning');
  if (!r.jenjang) return toast('Pilih jenjang siswa.', 'warning');
  if (r.catatan.trim().length < 5) return toast('Tulis alasan revisi (minimal 5 karakter).', 'warning');
  const nisnBerubah = r.nisn.trim() !== r.asal.nisn;
  const ok = await konfirmasi(
    'Simpan revisi data?',
    `Data ${r.asal.nama} akan diperbarui dan tercatat di riwayat.${nisnBerubah ? ' NISN baru langsung dipakai siswa untuk masuk.' : ''}`,
    'Simpan',
  );
  if (!ok) return;
  menyimpanRevisi.value = true;
  try {
    const hasil = await jalankan(
      'Menyimpan revisi...',
      () => revisiDataSiswa(id, {
        nama: r.nama.trim(), nisn: r.nisn.trim(), kelas: r.kelas.trim(), jenjang: r.jenjang, catatan: r.catatan.trim(),
      }),
      'Data siswa diperbarui.',
    );
    if (!hasil) return;
    if (fokusNisn.value === r.asal.nisn) fokusNisn.value = r.nisn.trim();
    revisi.value = null;
    await muat();
    await muatRiwayat(detail.value);
  } finally {
    menyimpanRevisi.value = false;
  }
}

async function simpan() {
  const d = detail.value;
  if (!d || menyimpan.value) return;

  if (status.value === d.status) {
    toast('Pilih status yang berbeda dari status sekarang.', 'warning');
    return;
  }
  if (catatan.value.trim().length < 5) {
    errorCatatan.value = 'Catatan wajib diisi (minimal 5 karakter) untuk audit.';
    return;
  }
  const ok = await konfirmasi(
    'Simpan perubahan status?',
    `${d.nama}: ${labelStatus[d.status]} → ${labelStatus[status.value]}. Perubahan tercatat di audit trail.`,
    'Simpan',
  );
  if (!ok) return;

  menyimpan.value = true;
  const r = await jalankan('Menyimpan status...', () => ubahStatusSiswa(d.nisn, status.value, catatan.value.trim()), 'Status siswa diperbarui.');
  menyimpan.value = false;
  if (!r) return;

  d.status = status.value;
  catatan.value = '';
  await muatRiwayat(d); // riwayat terbaru dari audit trail database
}
</script>

<style scoped>
.siswa-content {
  --background: #f7f9fb;
}

.siswa {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.siswa ion-icon {
  flex-shrink: 0;
}

:where(.siswa) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.siswa) h1, :where(.siswa) h2, :where(.siswa) p {
  margin: 0;
}

/* Top bar */
.topbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 16px 10px;
  background: #fff;
  border-bottom: 1px solid #e0e3e5;
}

.topbar__text {
  flex: 1;
  min-width: 0;
}

.topbar__title {
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
  color: #003178;
}

.topbar__subtitle {
  font-size: 11px;
  line-height: 14px;
  color: #00639a;
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.topbar__btn {
  display: flex;
  font-size: 24px;
  color: #003178;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 16px 24px;
}

/* Info */
.notice {
  display: flex;
  gap: 12px;
  padding: 14px;
  border: 1px solid #c3c6d4;
  border-radius: 14px;
  background: #eef2f8;
}

.notice__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 10px;
  background: #d9e2ff;
  font-size: 22px;
  color: #003178;
}

.notice__title {
  display: block;
  font-size: 13px;
  color: #003178;
}

.notice__text {
  margin-top: 6px !important;
  font-size: 12px;
  line-height: 18px;
  color: #434652;
}

/* Search & filter */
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
  padding: 0 44px;
  border: 1px solid #c3c6d4;
  border-radius: 12px;
  background: #fff;
  font: inherit;
  font-size: 15px;
  color: #191c1e;
  outline: none;
}

.search__input:focus {
  border-color: #003178;
  box-shadow: 0 0 0 1px #003178;
}

.search__clear {
  position: absolute;
  right: 12px;
  display: flex;
  font-size: 20px;
  color: #9aa0ad;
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
  padding: 8px 16px;
  border: 1px solid #c3c6d4 !important;
  border-radius: 8px;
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
  background: #003178 !important;
  border-color: #003178 !important;
  font-weight: 700;
  color: #fff;
}

/* Section head */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-head__title {
  font-size: 14px;
  font-weight: 800;
}

.section-head__note {
  font-size: 11px;
  color: #737783;
}

/* Kartu siswa */
.student {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #fff;
}

.student--focus {
  border: 2px solid #003178;
  box-shadow: 0 4px 14px rgba(0, 49, 120, 0.15);
}

.student__flag {
  position: absolute;
  top: -1px;
  right: -1px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 0 12px 0 10px;
  background: #003178;
  font-size: 10px;
  font-weight: 700;
  color: #fff;
}

.student__flag ion-icon {
  font-size: 11px;
}

.student__top {
  display: flex;
  align-items: center;
  gap: 12px;
}

.student--focus .student__top {
  margin-top: 8px;
}

.student__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 50%;
  font-size: 17px;
  font-weight: 700;
}

.student__avatar--light {
  background: #d9e2ff;
  color: #003178;
}

.student__avatar--dark {
  background: #003178;
  color: #fff;
}

.student__avatar--gray {
  background: #e6e8ea;
  color: #434652;
}

.student__info {
  flex: 1;
  min-width: 0;
}

.student__name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 16px;
  line-height: 22px;
  font-weight: 800;
}

.student__verified {
  font-size: 16px;
  color: #f59e0b;
}

.student__meta {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #737783;
}

.student__meta span {
  font-weight: 700;
  color: #003178;
}

.student__sep {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #00639a;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}

.status i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.status--green {
  background: #d1fae5;
  color: #047857;
}

.status--gray {
  background: #e6e8ea;
  color: #434652;
}

.student__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.student__note {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: #434652;
}

.student__note ion-icon {
  font-size: 16px;
  color: #00639a;
}

.student__link {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 700;
  color: #003178;
  text-decoration: none;
}

.student__link ion-icon {
  font-size: 14px;
}

.student__manage {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 10px;
  background: #003178 !important;
  font-size: 12px;
  font-weight: 700;
  color: #fff !important;
}

.student__manage ion-icon {
  font-size: 16px;
}

/* Tombol aksi kartu */
.student__aksi {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 12px;
}

.aksi {
  display: flex !important;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 12px !important;
  border-radius: 10px;
  font-size: 12.5px;
  font-weight: 700;
}

.aksi ion-icon {
  font-size: 16px;
}

.aksi--isi {
  background: #003178 !important;
  color: #fff !important;
}

.aksi--garis {
  border: 1px solid #c3c6d4 !important;
  background: #fff !important;
  color: #003178 !important;
}

.aksi:disabled {
  opacity: 0.55;
}

/* Panel */
.panel {
  padding: 8px 16px 16px;
  margin-top: 6px;
  border: 1px solid #b0c6ff;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 8px 24px rgba(0, 49, 120, 0.12);
}

.panel__handle {
  display: block;
  width: 44px;
  height: 5px;
  margin: 0 auto 14px;
  border-radius: 3px;
  background: #c3c6d4;
}

.panel__head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.panel__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 10px;
  background: #003178;
  font-size: 20px;
  color: #fff;
}

.panel__title {
  flex: 1;
}

.panel__title b {
  display: block;
  font-size: 15px;
  font-weight: 800;
}

.panel__title small {
  font-size: 11px;
  color: #737783;
}

.panel__id {
  padding: 3px 10px;
  border-radius: 6px;
  background: #d9e2ff;
  font-family: 'JetBrains Mono', ui-monospace, 'Courier New', monospace;
  font-size: 11px;
  font-weight: 700;
  color: #003178;
}

.detail {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 16px;
  padding: 14px;
  margin-top: 14px;
  border: 1px solid #e0e3e5;
  border-radius: 12px;
  background: #f2f4f6;
}

.detail__label {
  display: block;
  font-size: 11px;
  color: #737783;
}

.detail__value {
  font-size: 13px;
  font-weight: 800;
}

.detail__value--blue {
  color: #00639a;
}

.panel__label {
  margin: 16px 0 10px !important;
  font-size: 14px;
  font-weight: 700;
}

.panel__label--small {
  margin-top: 16px !important;
  font-size: 12px;
}

/* Opsi status */
.options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.option {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #c3c6d4;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
}

.option--selected {
  border: 2px solid #003178;
  background: #eef4fd;
}

.option__radio {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  flex: none;
  margin-top: 2px;
  border: 2px solid #737783;
  border-radius: 50%;
}

.option__radio i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: transparent;
}

.option--selected .option__radio {
  border-color: #003178;
}

.option--selected .option__radio i {
  background: #003178;
}

.option__text {
  flex: 1;
}

.option__title {
  display: block;
  font-size: 14px;
}

.option__desc {
  display: block;
  margin-top: 2px;
  font-size: 12px;
  line-height: 17px;
  color: #434652;
}

.option__dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: #10b981;
}

.note {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid #c3c6d4;
  border-radius: 10px;
  background: #fff;
  font: inherit;
  font-size: 13px;
  line-height: 18px;
  color: #434652;
  resize: none;
  outline: none;
}

.note:focus {
  border-color: #003178;
}

/* Riwayat */
.history__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 16px;
  margin-top: 16px;
  border-top: 1px solid #e0e3e5;
}

.history__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 800;
}

.history__title ion-icon {
  font-size: 20px;
  color: #003178;
}

.history__badge {
  padding: 4px 10px;
  border-radius: 8px;
  background: #d1fae5;
  font-size: 11px;
  font-weight: 700;
  line-height: 13px;
  text-align: center;
  color: #047857;
}

.timeline {
  position: relative;
  padding: 0 0 0 26px;
  margin: 16px 0 0;
  list-style: none;
}

.timeline::before {
  content: '';
  position: absolute;
  top: 8px;
  bottom: 8px;
  left: 7px;
  width: 2px;
  background: #b0c6ff;
}

.timeline__item {
  position: relative;
  margin-bottom: 14px;
}

.timeline__dot {
  position: absolute;
  top: 6px;
  left: -26px;
  width: 16px;
  height: 16px;
  box-sizing: border-box;
  border: 3px solid #fff;
  border-radius: 50%;
}

.timeline__dot--dark {
  background: #674600;
  box-shadow: 0 0 0 1px #674600;
}

.timeline__dot--blue {
  background: #00639a;
  box-shadow: 0 0 0 1px #00639a;
}

.timeline__dot--gray {
  background: #737783;
  box-shadow: 0 0 0 1px #737783;
}

.log {
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 12px;
  background: #f2f4f6;
}

.log--plain {
  padding: 0 0 0 4px;
  border: 0;
  background: transparent;
}

.log__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.log__date {
  font-size: 14px;
  font-weight: 800;
}

.log__time {
  font-size: 11px;
  color: #434652;
}

.log__text {
  margin-top: 4px !important;
  font-size: 12px;
  font-weight: 600;
}

.log__text :deep(.green) {
  color: #047857;
}

.log__by {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px !important;
  font-size: 11px;
  color: #737783;
}

.log__by ion-icon {
  font-size: 14px;
  color: #00639a;
}

.log__by :deep(b) {
  font-weight: 700;
  color: #003178;
}

.log__note {
  padding: 8px 10px;
  margin-top: 8px !important;
  border: 1px solid #e0e3e5;
  border-radius: 8px;
  background: #fff;
  font-size: 11px;
  font-style: italic;
  color: #434652;
}

/* Tombol */
.panel__actions {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 12px;
  margin-top: 8px;
}

.btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 10px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
}

.btn ion-icon {
  font-size: 18px;
}

.btn--outline {
  border: 1px solid #c3c6d4 !important;
  background: #fff !important;
  color: #191c1e;
}

.btn--primary {
  background: #003178 !important;
  color: #fff !important;
}

.foot {
  padding: 4px 12px;
  font-size: 11px;
  line-height: 16px;
  text-align: center;
  color: #737783;
}

/* ---------- Tambahan: tombol interaktif ---------- */
.search__input::-webkit-search-cancel-button {
  display: none;
}
.empty {
  margin: 8px 0;
  text-align: center;
  font-size: 13px;
  color: #737783;
}
.note--error {
  border-color: #ba1a1a;
}
.error {
  display: block;
  margin-top: 6px;
  font-size: 12px;
  color: #ba1a1a;
}
.btn:disabled {
  opacity: 0.7;
  cursor: progress;
}
.option:focus-visible,
.siswa button:focus-visible,
.student__link:focus-visible {
  outline: 2px solid #00639a;
  outline-offset: 2px;
}
.btn:active,
.student__manage:active,
.filters__item:active {
  transform: scale(0.98);
}

/* === Perbaikan ukuran tombol (otomatis) === */
.student__manage { flex: none; white-space: nowrap; }
.btn--primary { white-space: nowrap; font-size: 13px; }

/* Lembar revisi data (Teleport ke body) */
.rv-latar { position: fixed; inset: 0; z-index: 1000; background: rgba(15, 23, 42, 0.45); }
.rv {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 1001;
  display: flex; flex-direction: column; max-height: 90vh;
  padding: 8px 16px calc(env(safe-area-inset-bottom, 0px) + 16px);
  border-radius: 22px 22px 0 0; background: #fff;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
}
.rv button { font-family: inherit; border: 0; background: none; padding: 0; cursor: pointer; }
.rv__pegangan { align-self: center; width: 40px; height: 4px; margin-bottom: 10px; border-radius: 99px; background: #d5dbe5; }
.rv__kepala { display: flex; align-items: center; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid #eef1f5; }
.rv__ikon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: #eef3fd; color: #003178; font-size: 20px; flex: none; }
.rv__judul { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.rv__judul b { font-size: 16px; }
.rv__judul small { overflow: hidden; font-size: 12px; color: #64748b; text-overflow: ellipsis; white-space: nowrap; }
.rv__x { font-size: 26px; color: #94a3b8; }
.rv__isi { display: flex; flex-direction: column; gap: 12px; padding: 14px 0; overflow-y: auto; }
.rv__field { display: flex; flex-direction: column; gap: 6px; }
.rv__field > span { font-size: 12.5px; font-weight: 700; color: #334155; }
.rv__field > span small { font-weight: 500; color: #94a3b8; }
.rv__field > span i { font-style: normal; color: #ba1a1a; }
.rv__field input, .rv__field textarea {
  width: 100%; padding: 11px 12px; border: 1px solid #d5dbe5; border-radius: 12px; outline: 0;
  background: #fff; font: inherit; font-size: 14px; color: #191c1e; box-sizing: border-box;
}
.rv__field textarea { resize: vertical; }
.rv__field input:focus, .rv__field textarea:focus { border-color: #003178; box-shadow: 0 0 0 3px rgba(0, 49, 120, 0.1); }
.rv__field input.ubah { border-color: #e0a100; background: #fffbeb; }
.rv__bantu { font-size: 11.5px; color: #64748b; }
.rv__chips { display: flex; gap: 8px; }
.rv__chip { padding: 8px 18px !important; border: 1px solid #c9ced8 !important; border-radius: 999px; background: #fff !important; font-size: 13px; font-weight: 700; color: #334155; }
.rv__chip--on { border-color: #003178 !important; background: #003178 !important; color: #fff !important; }
.rv__aksi { display: grid; grid-template-columns: 1fr 1.4fr; gap: 10px; padding-top: 12px; border-top: 1px solid #eef1f5; }
.rv-fade-enter-active, .rv-fade-leave-active { transition: opacity 0.2s; }
.rv-fade-enter-from, .rv-fade-leave-to { opacity: 0; }
.rv-naik-enter-active, .rv-naik-leave-active { transition: transform 0.25s ease; }
.rv-naik-enter-from, .rv-naik-leave-to { transform: translateY(100%); }
</style>
