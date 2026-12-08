<template>
  <ion-page>
    <ion-content :fullscreen="true" class="juri-content">
      <div class="juri">
        <AppTopbar peran="admin" judul="Kelola Dewan Juri" subjudul="Admin SIKARYA • Kota Manado">
          <template #akhir><AvatarAkun peran="admin" /></template>
        </AppTopbar>

        <div class="body">
          <section class="stats">
            <div v-for="s in stats" :key="s.label" class="stat">
              <div class="stat__head">
                <span class="stat__label">{{ s.label }}</span>
                <div class="stat__icon" :class="'stat__icon--' + s.tone"><ion-icon :icon="s.icon" /></div>
              </div>
              <div class="stat__value" :class="'stat__value--' + s.valueTone">
                <b>{{ s.value }}</b><span>{{ s.unit }}</span>
              </div>
              <p class="stat__note" :class="{ 'stat__note--blue': s.noteBlue }">
                <i v-if="s.dot" class="stat__dot"></i>
                <ion-icon v-if="s.noteIcon" :icon="s.noteIcon" />
                {{ s.note }}
              </p>
            </div>
          </section>

          <div class="actions">
            <button class="actions__btn actions__btn--primary" type="button" @click="tambah">
              <ion-icon :icon="personAddOutline" /> + Tambah Juri Baru
            </button>
          </div>

          <section class="sk">
            <span class="sk__ikon" :class="{ 'sk__ikon--ada': skAda }"><ion-icon :icon="documentTextOutline" /></span>
            <div class="sk__teks">
              <b>SK Penugasan Dewan Juri</b>
              <small :class="skAda ? 'sk__ok' : 'sk__belum'">
                {{ skAda ? `Sudah diunggah${skTanggal ? ` • ${skTanggal}` : ''}` : 'Belum diunggah' }}
              </small>
            </div>
            <template v-if="skAda">
              <button class="sk__btn" type="button" @click="lihatSk">Lihat</button>
              <button class="sk__btn sk__btn--line" type="button" @click="unggahSk">Ganti</button>
            </template>
            <button v-else class="sk__btn" type="button" @click="unggahSk"><ion-icon :icon="cloudUploadOutline" /> Unggah</button>
          </section>

          <div class="search">
            <ion-icon class="search__icon" :icon="searchOutline" />
            <input v-model="query" class="search__input" type="text" placeholder="Cari nama juri, NIP, atau keahlian..." />
            <button class="search__filter" type="button" aria-label="Urutkan" @click="urutkan"><ion-icon :icon="optionsOutline" /></button>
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

          <article v-for="j in tampil" :key="j.id" class="card">
            <div class="card__top">
              <div class="card__avatar" :class="'card__avatar--' + j.avatarTone">{{ j.initial }}</div>
              <div class="card__who">
                <h2 class="card__name">{{ j.name }}</h2>
                <b class="card__role">{{ j.role }}</b>
                <p class="card__meta">{{ j.meta }}</p>
              </div>
              <button class="card__menu" type="button" aria-label="Opsi" @click="menuJuri(j)"><ion-icon :icon="ellipsisVertical" /></button>
            </div>

            <div class="card__chips">
              <span v-for="c in j.chips" :key="c.label" class="chip" :class="'chip--' + c.tone">
                <ion-icon :icon="c.icon" />{{ c.label }}
              </span>
            </div>

            <div v-if="j.warning" class="notice">
              <span class="notice__text"><ion-icon :icon="timeOutline" /> {{ j.warning }}</span>
              <a class="notice__link" href="#" @click.prevent="kirimUlang(j)">Kirim Ulang</a>
            </div>
            <div v-else-if="j.data.paktaDisetujui" class="pakta">
              <span class="pakta__item pakta__item--ok"><ion-icon :icon="checkmarkCircleOutline" /> Pakta Integritas Valid</span>
              <span class="pakta__item"><ion-icon :icon="fingerPrintOutline" /> Disetujui {{ fmtTgl(j.data.paktaDisetujui) }}</span>
            </div>

            <div class="card__foot">
              <span class="card__sk">{{ j.sk }}</span>
              <div class="card__foot-actions">
                <button class="card__detail" type="button" @click="detailTugas(j)">Detail &amp; Tugas</button>
                <button class="card__edit" type="button" aria-label="Ubah" @click="ubah(j)"><ion-icon :icon="createOutline" /></button>
              </div>
            </div>
          </article>

          <p v-if="memuat && !juri.length" class="empty">Memuat daftar juri...</p>
          <p v-else-if="!juri.length" class="empty">Belum ada juri. Tekan "+ Tambah Juri Baru" untuk mengundang juri.</p>
          <p v-else-if="!tampil.length" class="empty">Tidak ada juri yang cocok dengan pencarian / filter.</p>
        </div>
      </div>
    </ion-content>

    <AdminTabBar variant="icon" />
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { shieldCheckmarkOutline, notificationsOutline, idCardOutline, hammerOutline, shieldOutline, checkmarkCircleOutline, personAddOutline, searchOutline, optionsOutline, checkmarkOutline, ellipsisVertical, timeOutline, fingerPrintOutline, createOutline, ribbonOutline, documentTextOutline, removeCircleOutline, banOutline, hourglassOutline, closeCircleOutline, cloudUploadOutline } from 'ionicons/icons';

import AdminTabBar from './AdminTabBar.vue';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import {
  ubahJuri, aturStatusJuri, kirimUlangPakta, tugaskanJuri, hapusPenugasan,
  ambilDaftarJuri, ambilBidangUntukPenugasan, LABEL_PENUGASAN, type JuriAdmin, type KategoriJuri,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';
import { statusDokumenResmi, unggahDokumenResmi, urlDokumenResmi } from '../../lib/dokumenResmi';

const {
  buka, bukaNotifikasi, bukaMenuAkun, formAlert, pilihRadio, pilihMenu, konfirmasi, jalankan, bukaUrl, info, toast, pilihBerkas,
} = useAdminAksi();

const query = ref('');
const active = ref<'semua' | KategoriJuri>('semua');
const urut = ref<'default' | 'nama'>('default');

const juriDb = ref<JuriAdmin[]>([]);
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    juriDb.value = await ambilDaftarJuri();
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat daftar juri.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(() => {
  muat();
  muatStatusSk();
});

/* ---------- SK penugasan dewan juri ---------- */
const skAda = ref(false);
const skTanggal = ref('');
async function muatStatusSk() {
  try {
    const s = (await statusDokumenResmi())['sk-dewan-juri'];
    skAda.value = !!s?.ada;
    skTanggal.value = s?.diperbarui
      ? new Date(s.diperbarui).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' })
      : '';
  } catch {
    skAda.value = false;
  }
}

async function unggahSk() {
  const file = await pilihBerkas('application/pdf', 10);
  if (!file) return;
  const r = await jalankan('Mengunggah SK...', () => unggahDokumenResmi('sk-dewan-juri', file), 'SK penugasan dewan juri berhasil diunggah.');
  if (r) await muatStatusSk();
}

const KATEGORI: { key: KategoriJuri; label: string }[] = [
  { key: 'tari', label: 'Seni Tari' },
  { key: 'musik', label: 'Musik & Vokal' },
  { key: 'kriya', label: 'Kriya & Vokasi' },
  { key: 'kir', label: 'KIR' },
  { key: 'lainnya', label: 'Lainnya' },
];
const labelKategori = (k: KategoriJuri) => KATEGORI.find((x) => x.key === k)?.label ?? 'Lainnya';

const inisial = (nama: string) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

const fmtTgl = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' });

/** Bentuk kartu untuk template. */
const juri = computed(() =>
  juriDb.value.map((j) => {
    const aktif = j.status === 'aktif';
    const chips: { label: string; tone: string; icon: string }[] = [];
    if (!aktif) chips.push({ label: 'Nonaktif', tone: 'gray', icon: banOutline });
    else if (!j.paktaDisetujui) chips.push({ label: 'Menunggu Aktivasi & Pakta', tone: 'amber', icon: removeCircleOutline });
    else if (j.tugas.some((t) => t.status === 'diterima')) chips.push({ label: 'Aktif Menilai', tone: 'green', icon: checkmarkCircleOutline });
    else if (j.tugas.some((t) => t.status === 'menunggu')) chips.push({ label: 'Menunggu Jawaban Juri', tone: 'amber', icon: hourglassOutline });
    else chips.push({ label: 'Siap Tugas (Cadangan)', tone: 'blue', icon: shieldOutline });
    for (const t of j.tugas) {
      chips.push({
        label: `${t.label} • ${LABEL_PENUGASAN[t.status]}`,
        tone: t.status === 'diterima' ? 'blue' : t.status === 'menunggu' ? 'amber' : 'red',
        icon: t.status === 'diterima' ? ribbonOutline : t.status === 'menunggu' ? hourglassOutline : closeCircleOutline,
      });
    }
    if (j.bidangKeahlian) chips.push({ label: j.bidangKeahlian, tone: 'gray', icon: documentTextOutline });
    return {
      id: j.id,
      data: j,
      kategori: j.kategori,
      initial: inisial(j.nama),
      avatarTone: aktif && j.paktaDisetujui ? 'blue' : 'amber',
      name: j.nama,
      role: j.peran || `Juri ${labelKategori(j.kategori)}`,
      meta: [j.nomor ? `ID: ${j.nomor}` : '', j.instansi ? `Instansi: ${j.instansi}` : ''].filter(Boolean).join(' • '),
      chips,
      warning: aktif && !j.paktaDisetujui ? 'Undangan akun dikirim ke email juri' : '',
      sk: j.nomorSk ? `SK Penugasan: ${j.nomorSk}` : 'SK penugasan belum dicatat',
    };
  }),
);
type KartuJuri = (typeof juri.value)[number];

const filters = computed(() => [
  { key: 'semua' as const, label: 'Semua', count: juri.value.length },
  ...KATEGORI.filter((k) => k.key !== 'lainnya' || juri.value.some((j) => j.kategori === 'lainnya')).map((k) => ({
    ...k,
    count: juri.value.filter((j) => j.kategori === k.key).length,
  })),
]);

const tampil = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = juri.value.filter(
    (j) =>
      (active.value === 'semua' || j.kategori === active.value) &&
      (!q || `${j.name} ${j.role} ${j.meta} ${j.data.email} ${j.chips.map((c) => c.label).join(' ')}`.toLowerCase().includes(q)),
  );
  return urut.value === 'nama' ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list;
});

// Statistik dihitung dari data
const stats = computed(() => {
  const aktif = juriDb.value.filter((j) => j.status === 'aktif');
  const bertugas = aktif.filter((j) => j.tugas.length).length;
  const paktaValid = aktif.filter((j) => j.paktaDisetujui).length;
  const persen = aktif.length ? Math.round((paktaValid / aktif.length) * 100) : 0;
  const kategori = new Set(aktif.map((j) => j.kategori)).size;
  return [
    { label: 'Juri Terdaftar', value: juriDb.value.length, unit: 'Personil', icon: idCardOutline, tone: 'blue', valueTone: 'navy', note: `${aktif.length} akun aktif`, dot: true, noteBlue: true },
    { label: 'Juri Bertugas', value: bertugas, unit: 'Aktif', icon: hammerOutline, tone: 'sky', valueTone: 'navy', note: `Mencakup ${kategori} Kategori` },
    { label: 'Juri Cadangan', value: aktif.length - bertugas, unit: 'Siap Tugas', icon: shieldOutline, tone: 'gray', valueTone: 'dark', note: 'Belum ada penugasan' },
    { label: 'Pakta Integritas', value: `${persen}%`, unit: 'Valid', icon: shieldCheckmarkOutline, tone: 'green', valueTone: 'green', note: persen === 100 ? 'Semua juri aktif sudah setuju' : `${aktif.length - paktaValid} menunggu`, noteIcon: checkmarkCircleOutline },
  ];
});

/* ---------- Aksi ---------- */


function tambah() {
  buka(ADMIN_ROUTES.juriBaru, 'Tambah juri baru');
}

async function lihatSk() {
  const url = await jalankan('Membuka SK...', () => urlDokumenResmi('sk-dewan-juri'));
  if (url) bukaUrl(url);
}

async function urutkan() {
  const p = await pilihMenu('Urutkan Juri', [
    { text: 'Terbaru ditambahkan', value: 'default' },
    { text: 'Nama A–Z', value: 'nama' },
  ]);
  if (p) urut.value = p as typeof urut.value;
}

async function kirimUlang(j: KartuJuri) {
  const r = await jalankan('Mengirim ulang tautan...', () => kirimUlangPakta(j.id));
  if (!r) return;
  toast(
    r.jenis === 'undangan'
      ? `Undangan akun dikirim ulang ke ${j.data.email}.`
      : `Tautan atur kata sandi dikirim ke ${j.data.email}.`,
    'success',
  );
}

async function detailTugas(j: KartuJuri) {
  const p = await pilihMenu(`Penugasan ${j.name}`, [
    { text: 'Kirim permintaan menilai bidang lomba', value: 'tambah' },
    ...(j.data.tugas.some((t) => t.status === 'ditolak') ? [{ text: 'Lihat alasan penolakan', value: 'alasan' }] : []),
    ...(j.data.tugas.length ? [{ text: 'Batalkan permintaan / cabut penugasan', value: 'cabut', danger: true }] : []),
  ]);
  if (p === 'alasan') {
    info(
      'Alasan Penolakan',
      j.data.tugas.filter((t) => t.status === 'ditolak').map((t) => `${t.label}: "${t.alasan || 'tanpa alasan'}"`).join(' • '),
    );
  } else if (p === 'tambah') tambahTugas(j);
  else if (p === 'cabut') cabutTugas(j);
}

async function tambahTugas(j: KartuJuri) {
  if (j.data.status !== 'aktif') return toast('Aktifkan juri terlebih dahulu.', 'danger');
  const semua = await jalankan('Memuat bidang lomba...', ambilBidangUntukPenugasan);
  if (!semua) return;
  // Bidang yang pernah ditolak boleh dimintakan ulang.
  const sudah = new Set(j.data.tugas.filter((t) => t.status !== 'ditolak').map((t) => t.idBidang));
  const opsi = semua.filter((b) => !sudah.has(b.id)).map((b) => ({ label: b.label, value: String(b.id) }));
  if (!opsi.length) return info('Penugasan', 'Tidak ada bidang lomba lain yang bisa ditugaskan. Buat lomba & bidangnya di Dashboard.');
  const id = await pilihRadio(`Minta ${j.name} menilai`, opsi, 'Kirim Permintaan');
  if (!id) return;
  const label = opsi.find((o) => o.value === id)?.label ?? 'bidang lomba';
  const r = await jalankan(
    'Mengirim permintaan...',
    () => tugaskanJuri(j.id, Number(id)),
    `Permintaan dikirim. ${j.name} perlu menyatakan bersedia untuk ${label}.`,
  );
  if (r) await muat();
}

async function cabutTugas(j: KartuJuri) {
  const id = await pilihRadio(
    'Cabut Penugasan',
    j.data.tugas.map((t) => ({ label: `${t.label} (${LABEL_PENUGASAN[t.status]})`, value: String(t.id) })),
    'Cabut',
  );
  if (!id) return;
  const r = await jalankan('Mencabut penugasan...', () => hapusPenugasan(Number(id)), 'Penugasan dicabut.');
  if (r) await muat();
}

async function ubah(j: KartuJuri) {
  const d = await formAlert(
    'Ubah Data Juri',
    [
      { name: 'nama', type: 'text', placeholder: 'Nama lengkap & gelar', value: j.data.nama },
      { name: 'peran', type: 'text', placeholder: 'Peran, mis. Ketua Dewan Juri', value: j.data.peran },
      { name: 'instansi', type: 'text', placeholder: 'Instansi / asal', value: j.data.instansi },
      { name: 'bidang', type: 'text', placeholder: 'Bidang keahlian', value: j.data.bidangKeahlian },
      { name: 'sk', type: 'text', placeholder: 'Nomor SK penugasan', value: j.data.nomorSk },
    ],
    'Simpan',
    (v) => ((v.nama ?? '').trim().length < 3 ? 'Nama juri wajib diisi.' : ''),
  );
  if (!d) return;
  const data = {
    nama: d.nama.trim(),
    peran: (d.peran ?? '').trim(),
    instansi: (d.instansi ?? '').trim(),
    bidang: (d.bidang ?? '').trim(),
    nomorSk: (d.sk ?? '').trim(),
  };
  const r = await jalankan('Menyimpan...', () => ubahJuri(j.data, data), 'Data juri diperbarui.');
  if (r) await muat();
}

async function ubahKategori(j: KartuJuri) {
  const k = await pilihRadio(
    'Kategori Penilaian',
    [...KATEGORI].sort((a, b) => (a.key === j.kategori ? -1 : b.key === j.kategori ? 1 : 0)).map((x) => ({ label: x.label, value: x.key })),
    'Simpan',
  );
  if (!k || k === j.kategori) return;
  const r = await jalankan('Menyimpan...', () => ubahJuri(j.data, { kategori: k as KategoriJuri }), 'Kategori juri diperbarui.');
  if (r) await muat();
}

async function menuJuri(j: KartuJuri) {
  const aktif = j.data.status === 'aktif';
  const p = await pilihMenu(j.name, [
    { text: 'Detail & Penugasan', value: 'tugas' },
    { text: 'Ubah Data', value: 'ubah' },
    { text: 'Ubah Kategori', value: 'kategori' },
    { text: 'Status Pakta Integritas', value: 'pakta' },
    ...(aktif ? [{ text: j.data.paktaDisetujui ? 'Kirim Tautan Atur Sandi' : 'Kirim Ulang Undangan', value: 'kirim' }] : []),
    aktif
      ? { text: 'Nonaktifkan Juri', value: 'nonaktif', danger: true }
      : { text: 'Aktifkan Kembali', value: 'aktifkan' },
  ]);
  if (p === 'tugas') detailTugas(j);
  else if (p === 'ubah') ubah(j);
  else if (p === 'kategori') ubahKategori(j);
  else if (p === 'kirim') kirimUlang(j);
  else if (p === 'pakta') {
    info(
      'Pakta Integritas',
      j.data.paktaDisetujui
        ? `${j.name} menyetujui pakta integritas pada ${fmtTgl(j.data.paktaDisetujui)}.`
        : `${j.name} belum menyetujui pakta integritas. Pakta disetujui juri saat pertama kali masuk ke aplikasi.`,
    );
  } else if (p === 'nonaktif') {
    const ok = await konfirmasi(
      'Nonaktifkan juri?',
      `${j.name} tidak akan bisa masuk dan menilai karya lagi. Penilaian yang sudah masuk tetap tersimpan.`,
      'Nonaktifkan',
      true,
    );
    if (!ok) return;
    const r = await jalankan('Menonaktifkan juri...', () => aturStatusJuri(j.data, false), 'Juri dinonaktifkan.');
    if (r) await muat();
  } else if (p === 'aktifkan') {
    const r = await jalankan('Mengaktifkan juri...', () => aturStatusJuri(j.data, true), 'Juri diaktifkan kembali.');
    if (r) await muat();
  }
}
</script>

<style scoped>
.juri-content {
  --background: #f7f9fb;
}

.juri {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.juri ion-icon {
  flex-shrink: 0;
}

:where(.juri) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.juri) h1, :where(.juri) h2, :where(.juri) p {
  margin: 0;
}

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
  background: #d9e2ff;
  font-size: 22px;
  color: #0d47a1;
}

.topbar__title {
  font-size: 20px;
  line-height: 24px;
  font-weight: 800;
  color: #0d47a1;
  letter-spacing: -0.3px;
}

.topbar__subtitle {
  font-size: 11px;
  line-height: 13px;
  color: #434652;
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.topbar__btn {
  position: relative;
  display: flex;
  font-size: 26px;
  color: #191c1e;
}

.topbar__dot {
  position: absolute;
  top: 0;
  right: 2px;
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
  font-size: 12px;
  font-weight: 600;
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

.stat__icon--gray {
  background: #e6e8ea;
  color: #434652;
}

.stat__icon--green {
  background: #d1fae5;
  color: #047857;
}

.stat__value {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 10px 0 6px;
}

.stat__value b {
  font-size: 26px;
  line-height: 1;
  font-weight: 800;
}

.stat__value span {
  font-size: 12px;
  color: #434652;
}

.stat__value--navy b {
  color: #0d47a1;
}

.stat__value--green b {
  color: #047857;
}

.stat__value--green span {
  color: #047857;
}

.stat__note {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #434652;
}

.stat__note ion-icon {
  font-size: 14px;
  color: #047857;
}

.stat__note--blue {
  color: #0d47a1;
}

.stat__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #0d47a1;
}

.sk { display: flex; align-items: center; gap: 10px; padding: 12px; border: 1px solid #e3e7ee; border-radius: 14px; background: #fff; }
.sk__ikon { display: grid; flex: none; place-items: center; width: 38px; height: 38px; border-radius: 10px; background: #fef3c7; font-size: 20px; color: #b45309; }
.sk__ikon--ada { background: #d1fae5; color: #047857; }
.sk__teks { display: flex; flex: 1; flex-direction: column; min-width: 0; gap: 2px; }
.sk__teks b { font-size: 13px; color: #191c1e; }
.sk__teks small { font-size: 11.5px; font-weight: 600; }
.sk__ok { color: #047857; }
.sk__belum { color: #b45309; }
.sk__btn { display: flex; flex: none; align-items: center; gap: 4px; padding: 8px 12px; border: 1px solid #0d47a1 !important; border-radius: 10px; background: #0d47a1 !important; font: inherit; font-size: 12px; font-weight: 700; color: #fff !important; cursor: pointer; }
.sk__btn--line { background: #fff !important; color: #0d47a1 !important; }

.actions {
  display: flex;
  gap: 10px;
}

.actions__btn {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  padding: 14px 8px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  transition: transform 0.15s ease;
}

.actions__btn:active {
  transform: scale(0.98);
}

.actions__btn ion-icon {
  font-size: 20px;
}

.actions__btn--primary {
  background: #0d47a1 !important;
  color: #fff !important;
}

.actions__btn--soft {
  background: #d9e2ff !important;
  color: #001945 !important;
}

.search {
  position: relative;
  display: flex;
  align-items: center;
}

.search__icon {
  position: absolute;
  left: 14px;
  font-size: 22px;
  color: #434652;
}

.search__input {
  width: 100%;
  height: 52px;
  box-sizing: border-box;
  padding: 0 48px;
  border: 1px solid #c3c6d4;
  border-radius: 14px;
  background: #fff;
  font: inherit;
  font-size: 14px;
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
  right: 14px;
  font-size: 22px;
  color: #737783;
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
  font-size: 13px;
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

.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.card__top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.card__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 800;
}

.card__avatar--blue {
  background: #d9e2ff;
  color: #0d47a1;
}

.card__avatar--amber {
  background: #ffefc2;
  color: #7a3e00;
}

.card__who {
  flex: 1;
  min-width: 0;
}

.card__name {
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
}

.card__role {
  display: block;
  font-size: 11px;
  line-height: 15px;
  color: #0d47a1;
}

.card__meta {
  font-size: 12px;
  line-height: 16px;
  color: #434652;
}

.card__menu {
  display: flex;
  font-size: 20px;
  color: #434652;
}

.card__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
}

.chip ion-icon {
  font-size: 14px;
}

.chip--green {
  background: #e6f7ee;
  border: 1px solid #b8e6cb;
  color: #047857;
}

.chip--blue {
  background: #d9e2ff;
  color: #001945;
}

.chip--gray {
  background: #e6e8ea;
  color: #434652;
}

.chip--amber {
  background: #fff6dc;
  border: 1px solid #f3d98a;
  color: #7a3e00;
}

.pakta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f2f4f6;
}

.pakta__item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.pakta__item ion-icon {
  font-size: 16px;
}

.pakta__item--ok ion-icon {
  color: #047857;
}

.notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #f3e2b0;
  border-radius: 10px;
  background: #fffaf0;
}

.notice__text {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 500;
  color: #7a3e00;
}

.notice__text ion-icon {
  font-size: 16px;
  color: #c92a2a;
}

.notice__link {
  font-size: 11px;
  font-weight: 700;
  color: #0d47a1;
  text-decoration: underline;
  white-space: nowrap;
}

.card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid #e0e3e5;
}

.card__sk {
  font-size: 12px;
  line-height: 16px;
  color: #737783;
}

.card__foot-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card__detail {
  padding: 10px 16px;
  border-radius: 10px;
  background: #e6e8ea !important;
  font-size: 12px;
  font-weight: 700;
  color: #191c1e;
}

.card__edit {
  display: flex;
  font-size: 18px;
  color: #434652;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}

.juri .search__filter {
  display: flex;
  padding: 4px;
  font-size: 22px;
  color: #737783;
}

.empty {
  padding: 16px 0;
  text-align: center;
  font-size: 12px;
  color: #737783;
}

.card__menu:active,
.card__edit:active,
.card__detail:active {
  transform: scale(0.95);
}


/* === Perbaikan ukuran tombol (otomatis) === */
.card__detail { flex: none; white-space: nowrap; }
.chip--red { border-color: #f1b4b4; background: #fdecec; color: #b42318; }
</style>