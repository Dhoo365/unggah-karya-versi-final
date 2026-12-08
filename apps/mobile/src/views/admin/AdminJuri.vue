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
                <button class="card__detail" type="button" @click="bukaPermintaan(j)">
                  <ion-icon :icon="paperPlaneOutline" /> Permintaan Menilai<template v-if="j.data.tugas.length"> ({{ j.data.tugas.length }})</template>
                </button>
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

    <!-- Panel permintaan menilai -->
    <Teleport to="body">
      <Transition name="pm-fade">
        <div v-if="panel" class="pm-latar" @click="panelId = null"></div>
      </Transition>
      <Transition name="pm-naik">
        <section v-if="panel" class="pm" role="dialog" aria-modal="true" :aria-label="'Permintaan menilai ' + panel.name">
          <i class="pm__pegangan" aria-hidden="true"></i>
          <div class="pm__kepala">
            <span class="pm__avatar">{{ panel.initial }}</span>
            <div class="pm__who">
              <b>{{ panel.name }}</b>
              <small>{{ panel.data.bidangKeahlian || panel.data.instansi || 'Dewan juri' }}</small>
            </div>
          </div>

          <div class="pm__ringkas">
            <div class="pm__angka pm__angka--ok"><b>{{ hitung(panel, 'diterima') }}</b><span>Bersedia</span></div>
            <div class="pm__angka pm__angka--tunggu"><b>{{ hitung(panel, 'menunggu') }}</b><span>Menunggu</span></div>
            <div class="pm__angka pm__angka--tolak"><b>{{ hitung(panel, 'ditolak') }}</b><span>Menolak</span></div>
          </div>

          <p class="pm__info">
            Juri menerima notifikasi untuk setiap permintaan dan menyatakan <b>bersedia</b> atau <b>menolak</b> dari berandanya.
            Hanya bidang yang disetujui yang bisa dinilai juri.
          </p>

          <div class="pm__daftar">
            <p v-if="!panel.data.tugas.length" class="pm__kosong">Belum ada permintaan menilai untuk juri ini.</p>
            <article v-for="t in urutTugas(panel)" :key="t.id" class="pm__item" :class="'pm__item--' + t.status">
              <span class="pm__ikon"><ion-icon :icon="IKON_STATUS[t.status]" /></span>
              <div class="pm__teks">
                <b>{{ bidangDari(t.label) }}</b>
                <small>{{ lombaDari(t.label) }}</small>
                <span class="pm__status">{{ LABEL_PENUGASAN[t.status] }}</span>
                <q v-if="t.status === 'ditolak' && t.alasan" class="pm__alasan">{{ t.alasan }}</q>
              </div>
              <div class="pm__aksi">
                <button v-if="t.status === 'ditolak'" type="button" class="pm__btn" @click="kirimUlangTugas(panel, t)">Kirim ulang</button>
                <button type="button" class="pm__btn pm__btn--hapus" @click="cabutSatu(panel, t)">
                  {{ t.status === 'diterima' ? 'Cabut' : 'Batalkan' }}
                </button>
              </div>
            </article>
          </div>

          <div class="pm__kaki">
            <button type="button" class="pm__tutup" @click="panelId = null">Tutup</button>
            <button type="button" class="pm__kirim" @click="tambahTugas(panel)">
              <ion-icon :icon="paperPlaneOutline" /> Kirim permintaan baru
            </button>
          </div>
        </section>
      </Transition>
    </Teleport>

    <!-- Panel ubah data / kategori juri -->
    <Teleport to="body">
      <Transition name="pm-fade">
        <div v-if="edit" class="pm-latar" @click="tutupEdit"></div>
      </Transition>
      <Transition name="pm-naik">
        <section v-if="edit" class="pm ej" role="dialog" aria-modal="true" :aria-label="edit.mode === 'data' ? 'Ubah data juri' : 'Ubah kategori juri'">
          <i class="pm__pegangan" aria-hidden="true"></i>
          <div class="pm__kepala">
            <span class="pm__avatar">{{ edit.j.initial }}</span>
            <div class="pm__who">
              <b>{{ edit.mode === 'data' ? 'Ubah Data Juri' : 'Kategori Penilaian' }}</b>
              <small>{{ edit.j.name }}</small>
            </div>
          </div>

          <div class="ej__isi">
            <template v-if="edit.mode === 'data'">
              <label class="ej__field">
                <span>Nama lengkap & gelar <i>*</i></span>
                <div class="ej__input" :class="{ 'ej__input--galat': galatEdit }">
                  <ion-icon :icon="personOutline" />
                  <input v-model="edit.nama" type="text" placeholder="mis. Dr. Benny Pinontoan, M.Sn." @input="galatEdit = ''" />
                </div>
                <small v-if="galatEdit" class="ej__galat">{{ galatEdit }}</small>
              </label>
              <label class="ej__field">
                <span>Peran dalam dewan juri</span>
                <div class="ej__input">
                  <ion-icon :icon="ribbonOutline" />
                  <input v-model="edit.peran" type="text" placeholder="mis. Ketua Dewan Juri" />
                </div>
                <div class="ej__saran">
                  <button v-for="s in SARAN_PERAN" :key="s" type="button" class="ej__saran-item" :class="{ 'ej__saran-item--on': edit.peran === s }" @click="edit.peran = s">{{ s }}</button>
                </div>
              </label>
              <label class="ej__field">
                <span>Instansi / asal</span>
                <div class="ej__input">
                  <ion-icon :icon="businessOutline" />
                  <input v-model="edit.instansi" type="text" placeholder="mis. Universitas Negeri Manado" />
                </div>
              </label>
              <label class="ej__field">
                <span>Bidang keahlian</span>
                <div class="ej__input">
                  <ion-icon :icon="schoolOutline" />
                  <input v-model="edit.bidang" type="text" placeholder="mis. Seni Rupa & Desain" />
                </div>
              </label>
              <label class="ej__field">
                <span>Nomor SK penugasan</span>
                <div class="ej__input">
                  <ion-icon :icon="documentTextOutline" />
                  <input v-model="edit.sk" type="text" placeholder="mis. 800/DIKDA/SK/2026" />
                </div>
              </label>
              <p class="ej__catatan">Email akun juri tidak dapat diubah dari sini.</p>
            </template>

            <template v-else>
              <p class="ej__catatan ej__catatan--atas">Kategori dipakai untuk mengelompokkan juri dan memudahkan memilih juri saat membuat bidang lomba.</p>
              <button
                v-for="k in KATEGORI"
                :key="k.key"
                type="button"
                class="ej__kat"
                :class="{ 'ej__kat--on': edit.kategori === k.key }"
                @click="edit.kategori = k.key"
              >
                <span class="ej__kat-ikon"><ion-icon :icon="k.icon" /></span>
                <span class="ej__kat-teks">
                  <b>{{ k.label }}</b>
                  <small>{{ k.ket }}</small>
                </span>
                <span class="ej__kat-cek"><ion-icon v-if="edit.kategori === k.key" :icon="checkmarkOutline" /></span>
              </button>
            </template>
          </div>

          <div class="pm__kaki">
            <button type="button" class="pm__tutup" @click="tutupEdit">Batal</button>
            <button type="button" class="pm__kirim" :disabled="!adaPerubahan" @click="simpanEdit">
              <ion-icon :icon="checkmarkOutline" /> Simpan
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
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { shieldCheckmarkOutline, notificationsOutline, idCardOutline, hammerOutline, shieldOutline, checkmarkCircleOutline, personAddOutline, searchOutline, optionsOutline, checkmarkOutline, ellipsisVertical, timeOutline, fingerPrintOutline, ribbonOutline, documentTextOutline, removeCircleOutline, banOutline, hourglassOutline, closeCircleOutline, cloudUploadOutline, paperPlaneOutline, personOutline, businessOutline, schoolOutline, bodyOutline, musicalNotesOutline, colorPaletteOutline, flaskOutline, ellipsisHorizontalCircleOutline } from 'ionicons/icons';

import AdminTabBar from './AdminTabBar.vue';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import {
  ubahJuri, aturStatusJuri, kirimUlangPakta, tugaskanJuri, hapusPenugasan,
  ambilDaftarJuri, ambilBidangUntukPenugasan, LABEL_PENUGASAN, type JuriAdmin, type KategoriJuri,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';
import { statusDokumenResmi, unggahDokumenResmi, urlDokumenResmi } from '../../lib/dokumenResmi';

const {
  buka, bukaNotifikasi, bukaMenuAkun, pilihRadio, pilihMenu, konfirmasi, jalankan, bukaUrl, info, toast, pilihBerkas,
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

const KATEGORI: { key: KategoriJuri; label: string; ket: string; icon: string }[] = [
  { key: 'tari', label: 'Seni Tari', ket: 'Tari kreasi, tari tradisional, koreografi', icon: bodyOutline },
  { key: 'musik', label: 'Musik & Vokal', ket: 'Menyanyi solo, paduan suara, instrumen', icon: musicalNotesOutline },
  { key: 'kriya', label: 'Kriya & Vokasi', ket: 'Kriya, desain, poster, film, karya vokasi', icon: colorPaletteOutline },
  { key: 'kir', label: 'KIR', ket: 'Karya ilmiah remaja & penelitian', icon: flaskOutline },
  { key: 'lainnya', label: 'Lainnya', ket: 'Bidang di luar kategori di atas', icon: ellipsisHorizontalCircleOutline },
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

/* ---------- Panel permintaan menilai ---------- */
const panelId = ref<number | null>(null);
const panel = computed(() => juri.value.find((j) => j.id === panelId.value) ?? null);
type Tugas = KartuJuri['data']['tugas'][number];
const IKON_STATUS = { diterima: checkmarkCircleOutline, menunggu: hourglassOutline, ditolak: closeCircleOutline } as const;
const URUT_STATUS = { menunggu: 0, ditolak: 1, diterima: 2 } as const;

function bukaPermintaan(j: KartuJuri) {
  panelId.value = j.id;
}
const hitung = (j: KartuJuri, s: Tugas['status']) => j.data.tugas.filter((t) => t.status === s).length;
const urutTugas = (j: KartuJuri) => [...j.data.tugas].sort((a, b) => URUT_STATUS[a.status] - URUT_STATUS[b.status]);
/** Label tugas berbentuk "Nama Lomba — Nama Bidang". */
const bidangDari = (label: string) => label.split(' — ').slice(1).join(' — ') || label;
const lombaDari = (label: string) => (label.includes(' — ') ? label.split(' — ')[0] : '');

async function kirimUlangTugas(j: KartuJuri, t: Tugas) {
  const r = await jalankan('Mengirim ulang permintaan...', () => tugaskanJuri(j.id, t.idBidang), `Permintaan dikirim ulang ke ${j.name}.`);
  if (r) await muat();
}

async function cabutSatu(j: KartuJuri, t: Tugas) {
  const ok = await konfirmasi(
    t.status === 'diterima' ? 'Cabut penugasan?' : 'Batalkan permintaan?',
    t.status === 'diterima'
      ? `${j.name} tidak lagi menilai ${bidangDari(t.label)}. Nilai yang sudah diberikan tetap tersimpan bila ada.`
      : `Permintaan menilai ${bidangDari(t.label)} ke ${j.name} dibatalkan.`,
    t.status === 'diterima' ? 'Cabut' : 'Batalkan',
    true,
  );
  if (!ok) return;
  const r = await jalankan('Memproses...', () => hapusPenugasan(t.id), t.status === 'diterima' ? 'Penugasan dicabut.' : 'Permintaan dibatalkan.');
  if (r) await muat();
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

/* ---------- Panel ubah data / kategori ---------- */
const SARAN_PERAN = ['Ketua Dewan Juri', 'Anggota Dewan Juri', 'Juri Tamu'];
type FormEdit = { mode: 'data' | 'kategori'; j: KartuJuri; nama: string; peran: string; instansi: string; bidang: string; sk: string; kategori: KategoriJuri };
const edit = ref<FormEdit | null>(null);
const galatEdit = ref('');

function ubah(j: KartuJuri, mode: FormEdit['mode'] = 'data') {
  galatEdit.value = '';
  edit.value = {
    mode, j,
    nama: j.data.nama, peran: j.data.peran ?? '', instansi: j.data.instansi ?? '',
    bidang: j.data.bidangKeahlian ?? '', sk: j.data.nomorSk ?? '', kategori: j.kategori,
  };
}
const ubahKategori = (j: KartuJuri) => ubah(j, 'kategori');
const tutupEdit = () => { edit.value = null; };

const adaPerubahan = computed(() => {
  const e = edit.value;
  if (!e) return false;
  const d = e.j.data;
  if (e.mode === 'kategori') return e.kategori !== e.j.kategori;
  return e.nama.trim() !== d.nama || e.peran.trim() !== (d.peran ?? '') || e.instansi.trim() !== (d.instansi ?? '')
    || e.bidang.trim() !== (d.bidangKeahlian ?? '') || e.sk.trim() !== (d.nomorSk ?? '');
});

async function simpanEdit() {
  const e = edit.value;
  if (!e) return;
  if (e.mode === 'data' && e.nama.trim().length < 3) {
    galatEdit.value = 'Nama juri wajib diisi (min. 3 huruf).';
    return;
  }
  const data = e.mode === 'kategori'
    ? { kategori: e.kategori }
    : { nama: e.nama.trim(), peran: e.peran.trim(), instansi: e.instansi.trim(), bidang: e.bidang.trim(), nomorSk: e.sk.trim() };
  const r = await jalankan('Menyimpan...', () => ubahJuri(e.j.data, data),
    e.mode === 'kategori' ? `Kategori ${e.j.name} menjadi ${labelKategori(e.kategori)}.` : 'Data juri diperbarui.');
  if (!r) return;
  edit.value = null;
  await muat();
}

async function menuJuri(j: KartuJuri) {
  const aktif = j.data.status === 'aktif';
  const p = await pilihMenu(j.name, [
    { text: 'Permintaan menilai bidang lomba', value: 'tugas' },
    { text: 'Ubah Data', value: 'ubah' },
    { text: 'Ubah Kategori', value: 'kategori' },
    { text: 'Status Pakta Integritas', value: 'pakta' },
    // Juri yang sudah aktif mengubah sandinya sendiri (Profil / Lupa Sandi); undangan hanya untuk yang belum aktivasi.
    ...(aktif && !j.data.paktaDisetujui ? [{ text: 'Kirim Ulang Undangan', value: 'kirim' }] : []),
    aktif
      ? { text: 'Nonaktifkan Juri', value: 'nonaktif', danger: true }
      : { text: 'Aktifkan Kembali', value: 'aktifkan' },
  ]);
  if (p === 'tugas') bukaPermintaan(j);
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
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #e6e8ea !important;
  font-size: 12px;
  font-weight: 700;
  color: #191c1e;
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
.card__detail:active {
  transform: scale(0.95);
}


/* === Perbaikan ukuran tombol (otomatis) === */
.card__detail { flex: none; white-space: nowrap; }
.chip--red { border-color: #f1b4b4; background: #fdecec; color: #b42318; }

/* Panel permintaan menilai */
.pm-latar { position: fixed; inset: 0; z-index: 1000; background: rgba(15, 23, 42, 0.45); }
.pm {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 1001; display: flex; flex-direction: column; gap: 12px;
  max-height: 88vh; margin: 0 auto; max-width: 560px; padding: 8px 16px calc(env(safe-area-inset-bottom, 0px) + 14px);
  border-radius: 22px 22px 0 0; background: #f7f9fb; box-shadow: 0 -10px 30px rgba(15, 23, 42, 0.2);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
}
.pm__pegangan { align-self: center; width: 40px; height: 4px; border-radius: 4px; background: #cbd2dc; }
.pm__kepala { display: flex; align-items: center; gap: 12px; }
.pm__avatar { display: grid; flex: none; place-items: center; width: 46px; height: 46px; border-radius: 14px; background: #e8eefc; font-size: 15px; font-weight: 800; color: #003178; }
.pm__who { display: flex; flex-direction: column; min-width: 0; }
.pm__who b { font-size: 16px; }
.pm__who small { font-size: 12px; color: #64748b; }
.pm__ringkas { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pm__angka { display: flex; flex-direction: column; align-items: center; padding: 10px 6px; border-radius: 14px; background: #fff; border: 1px solid #e3e7ee; }
.pm__angka b { font-size: 20px; line-height: 1.1; }
.pm__angka span { font-size: 11px; font-weight: 700; color: #64748b; }
.pm__angka--ok b { color: #047857; }
.pm__angka--tunggu b { color: #b45309; }
.pm__angka--tolak b { color: #b91c1c; }
.pm__info { margin: 0; padding: 10px 12px; border-radius: 12px; background: #eef3ff; font-size: 12px; line-height: 1.5; color: #334155; }
.pm__daftar { display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow-y: auto; }
.pm__kosong { margin: 0; padding: 16px; border: 1px dashed #cbd2dc; border-radius: 14px; font-size: 13px; color: #64748b; text-align: center; }
.pm__item { display: flex; align-items: flex-start; gap: 10px; padding: 12px; border: 1px solid #e3e7ee; border-left-width: 4px; border-radius: 14px; background: #fff; }
.pm__item--diterima { border-left-color: #10b981; }
.pm__item--menunggu { border-left-color: #f59e0b; }
.pm__item--ditolak { border-left-color: #ef4444; }
.pm__ikon { flex: none; font-size: 20px; }
.pm__item--diterima .pm__ikon { color: #10b981; }
.pm__item--menunggu .pm__ikon { color: #f59e0b; }
.pm__item--ditolak .pm__ikon { color: #ef4444; }
.pm__teks { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.pm__teks b { font-size: 13.5px; }
.pm__teks small { font-size: 11.5px; color: #64748b; }
.pm__status { margin-top: 2px; font-size: 11px; font-weight: 800; }
.pm__item--diterima .pm__status { color: #047857; }
.pm__item--menunggu .pm__status { color: #b45309; }
.pm__item--ditolak .pm__status { color: #b91c1c; }
.pm__alasan { margin-top: 4px; padding: 6px 8px; border-radius: 8px; background: #fef2f2; font-size: 11.5px; font-style: italic; color: #7f1d1d; }
.pm__aksi { display: flex; flex: none; flex-direction: column; gap: 6px; }
.pm__btn { padding: 6px 10px; border: 1px solid #0d47a1 !important; border-radius: 8px; background: #fff !important; font: inherit; font-size: 11.5px; font-weight: 700; color: #0d47a1 !important; cursor: pointer; }
.pm__btn--hapus { border-color: #fca5a5 !important; color: #b91c1c !important; }
.pm__kaki { display: flex; gap: 8px; }
.pm__tutup, .pm__kirim { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 46px; border-radius: 12px; font: inherit; font-size: 13.5px; font-weight: 700; cursor: pointer; }
.pm__tutup { flex: 1; border: 1px solid #cbd2dc !important; background: #fff !important; color: #334155 !important; }
.pm__kirim { flex: 2; border: 0; background: #0d47a1 !important; color: #fff !important; }
/* Panel ubah data / kategori */
.ej__isi { display: flex; flex-direction: column; gap: 12px; min-height: 0; overflow-y: auto; padding: 2px; }
.ej__field { display: flex; flex-direction: column; gap: 6px; }
.ej__field > span { font-size: 12px; font-weight: 700; color: #334155; }
.ej__field > span i { font-style: normal; color: #dc2626; }
.ej__input { display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #d5dbe5; border-radius: 12px; background: #fff; }
.ej__input:focus-within { border-color: #0d47a1; box-shadow: 0 0 0 3px rgba(13, 71, 161, 0.12); }
.ej__input--galat { border-color: #dc2626; }
.ej__input ion-icon { flex: none; font-size: 17px; color: #64748b; }
.ej__input input { flex: 1; min-width: 0; height: 44px; border: 0; outline: 0; background: transparent; font: inherit; font-size: 14px; color: #0f172a; }
.ej__galat { font-size: 11.5px; font-weight: 600; color: #dc2626; }
.ej__saran { display: flex; flex-wrap: wrap; gap: 6px; }
.ej__saran-item { padding: 5px 10px; border: 1px solid #d5dbe5 !important; border-radius: 999px; background: #fff !important; font: inherit; font-size: 11.5px; font-weight: 600; color: #475569 !important; cursor: pointer; }
.ej__saran-item--on { border-color: #0d47a1 !important; background: #e8eefc !important; color: #0d47a1 !important; }
.ej__catatan { margin: 0; font-size: 11.5px; color: #64748b; }
.ej__catatan--atas { padding: 10px 12px; border-radius: 12px; background: #eef3ff; color: #334155; line-height: 1.5; }
.ej__kat { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px; border: 1.5px solid #e3e7ee !important; border-radius: 14px; background: #fff !important; font: inherit; text-align: left; color: #191c1e !important; cursor: pointer; }
.ej__kat--on { border-color: #0d47a1 !important; background: #f3f7ff !important; }
.ej__kat-ikon { display: grid; flex: none; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: #eef2f7; font-size: 20px; color: #475569; }
.ej__kat--on .ej__kat-ikon { background: #0d47a1; color: #fff; }
.ej__kat-teks { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.ej__kat-teks b { font-size: 14px; }
.ej__kat-teks small { font-size: 11.5px; color: #64748b; }
.ej__kat-cek { display: grid; flex: none; place-items: center; width: 24px; height: 24px; border: 1.5px solid #cbd2dc; border-radius: 50%; font-size: 15px; color: #fff; }
.ej__kat--on .ej__kat-cek { border-color: #0d47a1; background: #0d47a1; }
.pm__kirim:disabled { opacity: 0.45; cursor: not-allowed; }
.pm-fade-enter-active, .pm-fade-leave-active { transition: opacity 0.2s ease; }
.pm-fade-enter-from, .pm-fade-leave-to { opacity: 0; }
.pm-naik-enter-active, .pm-naik-leave-active { transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1); }
.pm-naik-enter-from, .pm-naik-leave-to { transform: translateY(100%); }
</style>