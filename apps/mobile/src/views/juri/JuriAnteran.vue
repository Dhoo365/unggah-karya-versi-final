<template>
  <ion-page>
    <ion-content :fullscreen="true" class="antrean-content">
      <div class="antrean">
        <AppTopbar peran="juri" judul="Antrean Penilaian" subjudul="Portal Juri • Kota Manado">
          <template #akhir><AvatarAkun peran="juri" /></template>
        </AppTopbar>

        <div class="body">
          <!-- Judul -->
          <section class="heading">
            <div>
              <h2 class="heading__title">Antrean Penilaian</h2>
              <p class="heading__subtitle">{{ subjudul }}</p>
            </div>
          </section>

          <!-- Status beban -->
          <section class="beban">
            <div class="beban__head">
              <span class="beban__title"><ion-icon :icon="gridOutline" /> Status Beban Penilaian</span>
              <span class="beban__deadline" role="button" @click="bukaJadwal"><ion-icon :icon="calendarOutline" /> {{ tenggat }}</span>
            </div>
            <div class="beban__grid">
              <div v-for="b in beban" :key="b.label" class="beban__card" role="button" @click="tampilkan(b.filter)">
                <div class="beban__label">
                  <span>{{ b.label }}</span>
                  <i class="beban__dot" :class="'beban__dot--' + b.tone"></i>
                </div>
                <div class="beban__value"><b>{{ b.value }}</b><span>{{ b.unit }}</span></div>
              </div>
            </div>
          </section>

          <!-- Pencarian & filter -->
          <div class="search">
            <ion-icon class="search__icon" :icon="searchOutline" />
            <input v-model="query" class="search__input" type="text" placeholder="Cari nomor undian atau judul karya..." />
            <button v-if="query" class="search__clear" type="button" aria-label="Hapus pencarian" @click="query = ''">
              <ion-icon :icon="closeCircle" />
            </button>
            <button class="search__filter" type="button" aria-label="Urutkan" @click="pilihUrutan">
              <ion-icon :icon="optionsOutline" />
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
              {{ f.label }}
            </button>
          </div>

          <!-- Antrean -->
          <p v-if="!tampil.length" class="empty">
            <ion-icon :icon="checkmarkDoneOutline" />
            {{ memuat ? 'Memuat antrean...' : pesanKosong }}
          </p>

          <template v-for="(a, i) in tampil" :key="a.kunci">
            <h3 v-if="i === 0 || tampil[i - 1].grup !== a.grup" class="grup-lomba">
              <ion-icon :icon="trophyOutline" /> {{ a.lomba }}
              <small class="grup-lomba__hitung">{{ hitungGrup(a.grup) }}</small>
            </h3>
            <h4 v-if="a.status === 'done' && (i === 0 || tampil[i - 1].grup !== a.grup || tampil[i - 1].status !== 'done')" class="grup-selesai">
              <ion-icon :icon="checkmarkDoneOutline" /> Sudah dinilai
            </h4>
            <article class="item" :class="{ 'item--active': a.status === 'draft', 'item--done': a.status === 'done' }">
              <div class="item__top">
                <span class="item__tag"><ion-icon :icon="a.tagIcon" /> No. {{ a.no }}</span>
                <span class="item__status" :class="'item__status--' + a.status">{{ a.statusLabel }}</span>
              </div>

              <h3 class="item__title">{{ a.title }}</h3>
              <p class="item__peserta">
                <ion-icon :icon="eyeOffOutline" />
                <span>Identitas peserta disamarkan</span>
              </p>

              <div v-if="a.files" class="item__files">
                <span v-for="f in a.files" :key="f.label" class="file" role="button" @click="bukaBerkas(a, f.label)"><ion-icon :icon="f.icon" /> {{ f.label }}</span>
              </div>
              <p v-if="a.time" class="item__time"><ion-icon :icon="timeOutline" /> {{ a.time }}</p>
              <p v-if="a.skorFinal" class="item__skor"><ion-icon :icon="lockClosedOutline" /> Nilai Anda terkunci: <b>{{ a.skorFinal }}</b></p>

              <!-- Progres draf -->
              <div v-if="a.progress" class="draft">
                <div class="draft__head">
                  <span class="draft__count"><ion-icon :icon="checkboxOutline" /> {{ a.progress.filled }} dari {{ a.progress.total }} Kriteria Terisi</span>
                  <b class="draft__score">Skor Sementara: {{ a.progress.score }}</b>
                </div>
                <div class="draft__track"><div class="draft__fill" :style="{ width: (a.progress.filled / a.progress.total) * 100 + '%' }"></div></div>
                <div class="draft__criteria">
                  <span v-for="c in a.progress.criteria" :key="c.name" class="draft__item" :class="{ 'draft__item--empty': !c.done }">
                    {{ c.name }}<br />({{ c.done ? 'Done' : 'Kosong' }})
                  </span>
                </div>
              </div>

              <div v-if="a.status !== 'draft'" class="item__divider"></div>

              <button class="cta" :class="'cta--' + a.status" type="button" @click="nilai(a)">
                {{ a.cta }}
                <ion-icon :icon="a.ctaIcon" />
              </button>
            </article>
          </template>

          <!-- Petunjuk -->
          <section class="note">
            <ion-icon class="note__icon" :icon="informationCircleOutline" />
            <div>
              <b class="note__title">Petunjuk Dewan Juri</b>
              <p class="note__text">
                Karya yang belum dinilai selalu tampil di atas; setelah nilainya dikunci, karya pindah ke bagian
                "Sudah dinilai" di bawah. Nomor karya tetap (urutan unggah) dan identitas peserta disamarkan.
                <template v-if="jadwalPenjurian"> Jadwal penjurian: <b>{{ jadwalPenjurian }}</b>.</template>
              </p>
            </div>
          </section>
        </div>
      </div>
    </ion-content>

    <JuriTabbar variant="soft" />
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  hammerOutline,
  calendarOutline,
  notificationsOutline,
  gridOutline,
  searchOutline,
  optionsOutline,
  checkmarkOutline,
  playForwardOutline,
  radioButtonOnOutline,
  colorPaletteOutline,
  eyeOffOutline,
  playCircleOutline,
  documentTextOutline,
  imageOutline,
  timeOutline,
  checkboxOutline,
  arrowForwardOutline,
  createOutline,
  readerOutline,
  informationCircleOutline,
  closeCircle,
  checkmarkDoneOutline,
  trophyOutline,
  lockClosedOutline,
  hourglassOutline,
} from 'ionicons/icons';

import JuriTabbar from './JuriTabbar.vue';
import { useJuriAksi, JURI_ROUTES } from '../../composables/useJuriAksi';
import { ambilUrlBerkasKarya, ambilAntrean, ambilKriteria, ambilTugasJuri, type KaryaJuri, type Kriteria } from '../../services/juriService';
import { PesanError } from '../../lib/supabase';
import { fmtTanggal } from '../../lib/tanggal';
import { hariIniWita } from '../../lib/tahapanLomba';

const route = useRoute();
const { bukaNotifikasi, bukaJadwal, buka, bukaUrl, jalankan, pilihMenu, nilaiKarya, toast, info } = useJuriAksi();

/** wait = belum dinilai, draft = draf, soon = penjurian belum dimulai, idle = rubrik belum siap, done = nilai terkunci */
type Status = 'wait' | 'draft' | 'soon' | 'idle' | 'done';
interface Karya {
  kunci: string;
  no: string;
  grup: string; // 'b<idBidang>'
  skorFinal?: string;
  data: KaryaJuri;
  lomba: string;
  kategori: string; // 'l<idLomba>'
  tagIcon: string;
  status: Status;
  statusLabel: string;
  title: string;
  files?: { label: string; icon: string; path?: string; url?: string }[];
  time?: string;
  progress?: { filled: number; total: number; score: string; criteria: { name: string; done: boolean }[] };
  cta: string;
  ctaIcon: string;
}

const dataAntrean = ref<KaryaJuri[]>([]);
/** Lomba yang ditugaskan kepada juri ini (dari Penugasan_Juri), termasuk yang belum punya karya. */
const tugas = ref<{ idLomba: number; lomba: string; bidang: string[] }[]>([]);
const kriteriaBidang = ref<Record<number, Kriteria[]>>({});
const permintaan = ref(0);
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    const [semua, penugasan] = await Promise.all([ambilAntrean(), ambilTugasJuri().catch(() => [])]);
    dataAntrean.value = semua;
    permintaan.value = penugasan.filter((t) => t.kesediaan === 'menunggu').length;
    const peta = new Map<number, { idLomba: number; lomba: string; bidang: string[] }>();
    for (const t of penugasan) {
      if (t.status === 'selesai' || t.kesediaan !== 'diterima') continue;
      const x = peta.get(t.idLomba) ?? { idLomba: t.idLomba, lomba: t.lomba, bidang: [] };
      x.bidang.push(t.bidang);
      peta.set(t.idLomba, x);
    }
    tugas.value = [...peta.values()];
    const ids = [...new Set(dataAntrean.value.map((k) => k.idBidang))];
    const daftar = await Promise.all(ids.map((id) => ambilKriteria(id, true)));
    kriteriaBidang.value = Object.fromEntries(ids.map((id, i) => [id, daftar[i]]));
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat antrean.', 'danger');
  } finally {
    memuat.value = false;
  }
}

const VIDEO = /\.(mp4|mov|webm|mkv)$/i;
const GAMBAR = /\.(jpe?g|png|webp)$/i;
const ikonBerkas = (nama: string) => (VIDEO.test(nama) ? playCircleOutline : GAMBAR.test(nama) ? imageOutline : documentTextOutline);
const tautanAman = (url: string) => /^https?:\/\//i.test(url);

const fmtWaktu = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';

function skorSementara(k: KaryaJuri, kr: Kriteria[]) {
  let s = 0;
  let b = 0;
  for (const c of kr) {
    const v = k.nilai[String(c.id)];
    if (v === null || v === undefined) continue;
    s += Number(v) * c.bobot;
    b += c.bobot;
  }
  return b ? (s / b).toFixed(2) : '0.00';
}

const LABEL_STATUS: Record<Status, string> = {
  wait: 'Belum Dinilai', draft: 'Draf Tersimpan', soon: 'Penjurian Belum Dimulai', idle: 'Rubrik Belum Siap', done: 'Sudah Dinilai',
};

const antrean = computed<Karya[]>(() => {
  const hari = hariIniWita();
  return dataAntrean.value.map((k) => {
    const kr = kriteriaBidang.value[k.idBidang] ?? [];
    const terisi = Object.values(k.nilai).filter((v) => v !== null && v !== undefined).length;
    const status: Status = k.final
      ? 'done'
      : !k.rubrikTerkunci || !kr.length
        ? 'idle'
        : k.mulaiPenjurian && k.mulaiPenjurian > hari
          ? 'soon'
          : terisi
            ? 'draft'
            : 'wait';
    const files = [
      ...k.berkas.map((b) => ({ label: b.label, icon: ikonBerkas(b.label), path: b.path })),
      ...(k.video ? [{ label: 'Tautan Video', icon: playCircleOutline, url: k.video }] : []),
    ];
    return {
      kunci: `${k.idBidang}-${k.id}`,
      no: String(k.nomor || 0).padStart(2, '0'),
      grup: `b${k.idBidang}`,
      data: k,
      lomba: k.bidang ? `${k.lomba} — ${k.bidang}` : k.lomba,
      kategori: `l${k.idLomba}`,
      tagIcon: status === 'draft' ? radioButtonOnOutline : status === 'done' ? lockClosedOutline : status === 'soon' ? hourglassOutline : status === 'idle' ? colorPaletteOutline : playForwardOutline,
      status,
      statusLabel: LABEL_STATUS[status],
      title: k.judul,
      skorFinal: status === 'done' ? skorSementara(k, kr) : undefined,
      files: status === 'draft' || status === 'done' ? undefined : files,
      time:
        status === 'soon' && k.mulaiPenjurian
          ? `Penilaian dibuka ${fmtTanggal(k.mulaiPenjurian)}`
          : status === 'draft' || status === 'done'
            ? undefined
            : `Diunggah ${fmtWaktu(k.diunggah)}`,
      progress:
        status === 'draft'
          ? {
              filled: terisi,
              total: kr.length,
              score: skorSementara(k, kr),
              criteria: kr.map((c) => ({ name: c.singkat, done: k.nilai[String(c.id)] != null })),
            }
          : undefined,
      cta:
        status === 'draft' ? 'Lanjutkan Penilaian' : status === 'done' ? 'Lihat Nilai Saya' : status === 'wait' ? 'Mulai Menilai Sekarang' : 'Lihat Berkas',
      ctaIcon: status === 'draft' ? createOutline : status === 'wait' ? arrowForwardOutline : readerOutline,
    };
  });
});

/** "2 belum • 3 sudah" untuk judul grup bidang. */
function hitungGrup(grup: string) {
  const isi = antrean.value.filter((a) => a.grup === grup);
  const sudah = isi.filter((a) => a.status === 'done').length;
  return `${isi.length - sudah} belum • ${sudah} sudah`;
}

const jadwalPenjurian = computed(() => {
  const k = dataAntrean.value.find((x) => x.mulaiPenjurian);
  if (!k?.mulaiPenjurian) return '';
  return k.selesaiPenjurian && k.selesaiPenjurian !== k.mulaiPenjurian
    ? `${fmtTanggal(k.mulaiPenjurian)} – ${fmtTanggal(k.selesaiPenjurian)}`
    : fmtTanggal(k.mulaiPenjurian);
});

const tenggat = computed(() => {
  const t = dataAntrean.value.map((k) => k.batas).filter((x): x is string => !!x).sort()[0];
  return t
    ? `Pengumuman: ${new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' })}`
    : 'Lihat Jadwal';
});

/* ---------- Filter, pencarian, urutan ---------- */

const query = ref('');
const active = ref<string>('semua');
const urutan = ref<'no' | 'status' | 'judul'>('status');

const jumlahDraf = computed(() => antrean.value.filter((a) => a.status === 'draft').length);
const jumlahSelesai = computed(() => antrean.value.filter((a) => a.status === 'done').length);
const filters = computed(() => {
  // Semua lomba yang ditugaskan (walau belum ada karya), lalu hitung karya di antrean.
  const lomba = new Map<string, { nama: string; n: number }>();
  for (const t of tugas.value) lomba.set(`l${t.idLomba}`, { nama: t.lomba, n: 0 });
  for (const a of antrean.value) {
    const x = lomba.get(a.kategori) ?? { nama: a.data.lomba, n: 0 };
    if (a.status !== 'done') x.n++;
    lomba.set(a.kategori, x);
  }
  const f: { key: string; label: string }[] = [
    { key: 'semua', label: `Semua Karya (${antrean.value.length})` },
    ...[...lomba.entries()].map(([key, v]) => ({ key, label: `${v.nama} (${v.n} belum)` })),
    { key: 'done', label: `Sudah Dinilai (${jumlahSelesai.value})` },
  ];
  if (active.value === 'draft') f.push({ key: 'draft', label: `Draf Berjalan (${jumlahDraf.value})` });
  return f;
});

const beban = computed(() => [
  { label: 'Belum Dinilai', value: antrean.value.length - jumlahSelesai.value, unit: 'Karya', tone: 'amber', filter: 'semua' },
  { label: 'Draf Berjalan', value: jumlahDraf.value, unit: 'Belum Final', tone: 'blue', filter: 'draft' },
  { label: 'Sudah Dinilai', value: jumlahSelesai.value, unit: 'Terkunci', tone: 'green', filter: 'done' },
]);

/** Belum dinilai di atas, yang sudah dinilai turun ke bawah. */
const URUT_STATUS: Record<Status, number> = { draft: 0, wait: 1, soon: 2, idle: 3, done: 4 };

/** Subjudul mengikuti lomba yang sedang dipilih. */
const subjudul = computed(() => {
  if (active.value === 'draft') return 'Draf penilaian yang belum dikunci';
  if (active.value === 'done') return 'Karya yang nilainya sudah Anda kunci';
  if (active.value.startsWith('l')) {
    const t = tugas.value.find((x) => `l${x.idLomba}` === active.value);
    const nama = t?.lomba ?? antrean.value.find((a) => a.kategori === active.value)?.data.lomba ?? 'Lomba';
    return t?.bidang.length ? `${nama} • ${t.bidang.join(', ')}` : nama;
  }
  const n = tugas.value.length;
  return n ? `${n} lomba ditugaskan kepada Anda` : 'Karya yang ditugaskan kepada Anda';
});

const pesanKosong = computed(() => {
  if (!tugas.value.length && !antrean.value.length) {
    return permintaan.value
      ? `Ada ${permintaan.value} permintaan menjadi juri yang menunggu jawaban Anda di Beranda.`
      : 'Anda belum ditugaskan di lomba mana pun. Hubungi admin SIKARYA.';
  }
  if (query.value.trim()) return 'Tidak ada karya yang cocok dengan pencarian.';
  if (active.value.startsWith('l')) return 'Belum ada karya valid yang perlu Anda nilai di lomba ini.';
  return 'Tidak ada karya yang menunggu penilaian Anda.';
});
const tampil = computed(() => {
  const q = query.value.trim().toLowerCase();
  return antrean.value
    .filter((a) =>
      active.value === 'semua' ? true : active.value === 'draft' ? a.status === 'draft' : active.value === 'done' ? a.status === 'done' : a.kategori === active.value,
    )
    .filter((a) => !q || [a.no, `#${a.no}`, `no. ${a.no}`, a.title].some((t) => t.toLowerCase().includes(q)))
    .sort((x, y) =>
      // Kelompokkan per lomba & bidang, lalu yang belum dinilai di atas.
      x.data.idLomba - y.data.idLomba ||
      x.data.idBidang - y.data.idBidang ||
      (urutan.value === 'status' ? URUT_STATUS[x.status] - URUT_STATUS[y.status] : 0) ||
      (urutan.value === 'judul' ? x.title.localeCompare(y.title) : x.data.nomor - y.data.nomor),
    );
});

function tampilkan(filter: string) {
  active.value = filter;
  query.value = '';
}

async function pilihUrutan() {
  const p = await pilihMenu('Urutkan Antrean', [
    { text: 'Belum dinilai di atas (bawaan)', value: 'status' },
    { text: 'Nomor urut karya', value: 'no' },
    { text: 'Judul karya (A–Z)', value: 'judul' },
  ]);
  if (p) urutan.value = p as typeof urutan.value;
}

// Dari Beranda / notifikasi: /antreanjuri?lomba=<idLomba> atau ?lomba=draft.
// Tanpa parameter, saringan & pencarian kembali ke "Semua" agar karya baru dari lomba lain
// tidak tersembunyi oleh saringan dari kunjungan sebelumnya (Ionic menyimpan halaman tab).
onIonViewWillEnter(async () => {
  await muat();
  const l = String(route.query.lomba ?? '');
  query.value = '';
  if (l === 'draft' || l === 'done') active.value = l;
  else if (l && (antrean.value.some((a) => a.kategori === `l${l}`) || tugas.value.some((t) => String(t.idLomba) === l))) active.value = `l${l}`;
  else active.value = 'semua';
});

/* ---------- Aksi kartu ---------- */

async function bukaPath(path: string) {
  const url = await jalankan('Membuka berkas...', () => ambilUrlBerkasKarya(path));
  if (url) bukaUrl(url);
}

function bukaTautan(url: string) {
  if (!tautanAman(url)) return toast('Tautan video tidak valid.', 'danger');
  bukaUrl(url);
}

function bukaBerkas(a: Karya, label: string) {
  const f = a.files?.find((x) => x.label === label);
  if (f?.url) return bukaTautan(f.url);
  if (f?.path) bukaPath(f.path);
}

async function lihatSemuaBerkas(a: Karya) {
  const semua = [
    ...a.data.berkas.map((b) => ({ text: b.label, value: `p:${b.path}` })),
    ...(a.data.video ? [{ text: 'Tautan Video', value: `u:${a.data.video}` }] : []),
  ];
  if (!semua.length) return toast('Karya ini tidak memiliki berkas.', 'warning');
  const p = await pilihMenu('Berkas Karya', semua);
  if (!p) return;
  if (p.startsWith('u:')) return bukaTautan(p.slice(2));
  bukaPath(p.slice(2));
}

async function nilai(a: Karya) {
  if (a.status === 'done') {
    const kr = kriteriaBidang.value[a.data.idBidang] ?? [];
    const rincian = kr.map((c) => `${c.singkat}: ${a.data.nilai[String(c.id)] ?? '-'}`).join(' • ');
    return info(
      `No. ${a.no} • ${a.title}`,
      `Nilai Anda ${a.skorFinal} (terkunci). ${rincian}${a.data.catatan ? `. Catatan: "${a.data.catatan}"` : ''}`,
    );
  }
  if (a.status === 'soon') {
    toast(`Penilaian dibuka mulai ${fmtTanggal(a.data.mulaiPenjurian)}. Anda sudah bisa memeriksa berkas.`, 'warning');
    return lihatSemuaBerkas(a);
  }
  if (a.status === 'idle') {
    toast('Rubrik bidang ini belum dikunci admin. Anda tetap bisa memeriksa berkas.', 'warning');
    return lihatSemuaBerkas(a);
  }
  if (a.status === 'draft') {
    const p = await pilihMenu(a.title, [
      { text: 'Lanjutkan penilaian', value: 'nilai' },
      { text: 'Buka berkas karya', value: 'berkas' },
    ]);
    if (p === 'berkas') return lihatSemuaBerkas(a);
    if (p !== 'nilai') return;
  }
  const hasil = await nilaiKarya({ id: a.data.id, idBidang: a.data.idBidang, judul: a.title, nilai: a.data.nilai, catatan: a.data.catatan });
  if (hasil) await muat();
}

void JURI_ROUTES;
</script>

<style scoped>
.antrean-content {
  --background: #f7f9fb;
}

.antrean {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.antrean ion-icon {
  flex-shrink: 0;
}

:where(.antrean) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.antrean) h1, :where(.antrean) h2, :where(.antrean) h3, :where(.antrean) p {
  margin: 0;
}

/* Top bar */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 16px 10px;
  background: #fff;
  border-bottom: 1px solid #e0e3e5;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.topbar__brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.topbar__logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 12px;
  background: #003178;
  font-size: 24px;
  color: #fff;
}

.topbar__title {
  font-size: 19px;
  line-height: 24px;
  font-weight: 800;
  color: #0d47a1;
  letter-spacing: -0.3px;
}

.topbar__subtitle {
  font-size: 12px;
  line-height: 16px;
  color: #434652;
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.topbar__btn {
  position: relative;
  display: flex;
  font-size: 24px;
  color: #434652;
}

.topbar__dot {
  position: absolute;
  top: -1px;
  right: 0;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #e5383b;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 16px 24px;
}

/* Judul */
.heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
}

.heading__title {
  font-size: 24px;
  line-height: 30px;
  font-weight: 800;
}

.heading__subtitle {
  font-size: 13px;
  color: #434652;
}

.heading__badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border: 1px solid #b0c6ff;
  border-radius: 999px;
  background: #e8f0fe;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  color: #003178;
}

.heading__badge ion-icon {
  font-size: 15px;
}

/* Beban */
.beban {
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.beban__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.beban__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 700;
}

.beban__title ion-icon {
  font-size: 18px;
  color: #003178;
}

.beban__deadline {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border: 1px solid #f3d98a;
  border-radius: 999px;
  background: #fff3d6;
  font-size: 12px;
  font-weight: 600;
  color: #7a3e00;
}

.beban__deadline ion-icon {
  font-size: 15px;
}

.beban__grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
  margin-top: 14px;
}

.beban__card {
  padding: 14px;
  border: 1px solid #e0e3e5;
  border-radius: 12px;
  background: linear-gradient(135deg, #f7f9fb, #eceef0);
}

.beban__label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
  color: #434652;
}

.beban__dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.beban__dot--amber {
  background: #f59e0b;
}

.beban__dot--blue {
  background: #0d47a1;
}

.beban__value {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 8px;
}

.beban__value b {
  font-size: 28px;
  line-height: 1;
  font-weight: 800;
  color: #003178;
}

.beban__value span {
  font-size: 14px;
  font-weight: 500;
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
  font-size: 15px;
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

.search__filter,
.search__clear {
  position: absolute;
  right: 14px;
  display: flex;
  font-size: 22px;
  color: #434652;
}

.search__clear {
  right: 48px;
  font-size: 20px;
  color: #737783;
}

.beban__card,
.beban__deadline,
.heading__badge,
.file {
  cursor: pointer;
}

.file:active,
.beban__card:active {
  opacity: 0.7;
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 16px;
  border: 1px dashed #c3c6d4;
  border-radius: 16px;
  font-size: 14px;
  text-align: center;
  color: #434652;
}

.empty ion-icon {
  font-size: 32px;
  color: #00639a;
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
  padding: 10px 18px;
  border: 1px solid #c3c6d4 !important;
  border-radius: 10px;
  background: #fff !important;
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
  color: #191c1e;
}

.filters__item ion-icon {
  font-size: 18px;
}

.filters__item--active {
  background: #0d47a1 !important;
  border-color: #0d47a1 !important;
  font-weight: 700;
  color: #fff;
}

/* Item antrean */
.item {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.item--active {
  border-color: #7fb8f0;
  box-shadow: 0 0 0 2px rgba(127, 184, 240, 0.25);
}

.item__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.item__tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 8px;
  background: #e6e8ea;
  font-size: 12px;
  font-weight: 600;
  color: #003178;
}

.item__tag ion-icon {
  font-size: 14px;
}

.item__status {
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

.item__status--wait {
  border: 1px solid #f3d98a;
  background: #fff1c9;
  color: #7a3e00;
}

.item__status--draft {
  background: #e8f0fe;
  color: #0d47a1;
}

.item__status--idle {
  background: #eceef0;
  color: #434652;
}

.item__title {
  font-size: 19px;
  line-height: 26px;
  font-weight: 800;
}

.item__peserta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: #434652;
}

.item__peserta ion-icon {
  font-size: 18px;
  color: #00639a;
}

.item__peserta b {
  color: #191c1e;
  font-weight: 600;
}

.item__sep {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #737783;
}

.item__files {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.file {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid #e0e3e5;
  border-radius: 8px;
  background: #f2f4f6;
  font-size: 13px;
  color: #434652;
}

.file ion-icon {
  font-size: 18px;
}

.item__time {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  font-size: 13px;
  color: #434652;
}

.item__time ion-icon {
  font-size: 16px;
}

.item__divider {
  height: 1px;
  background: #e0e3e5;
}

/* Draf */
.draft {
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 12px;
  background: #f2f4f6;
}

.draft__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.draft__count {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #434652;
}

.draft__count ion-icon {
  font-size: 18px;
  color: #00639a;
}

.draft__score {
  font-size: 13px;
  color: #003178;
}

.draft__track {
  height: 8px;
  margin: 10px 0;
  border-radius: 999px;
  overflow: hidden;
  background: #dfe3e8;
}

.draft__fill {
  height: 100%;
  border-radius: 999px;
  background: #00639a;
}

.draft__criteria {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.draft__item {
  font-size: 12px;
  line-height: 16px;
  color: #737783;
}

.draft__item--empty {
  font-weight: 600;
  color: #b45309;
}

/* CTA */
.cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  padding: 16px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  transition: transform 0.15s ease;
}

.cta:active {
  transform: scale(0.98);
}

.cta ion-icon {
  font-size: 20px;
}

.cta--wait {
  background: #0d47a1 !important;
  color: #fff !important;
}

.cta--draft {
  flex-direction: row-reverse;
  background: #00639a !important;
  color: #fff !important;
}

.cta--idle {
  flex-direction: row-reverse;
  border: 1px solid #c3c6d4 !important;
  background: #f2f4f6 !important;
  color: #003178;
}

/* Petunjuk */
.note {
  display: flex;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #eceef0;
}

.note__icon {
  font-size: 22px;
  color: #00639a;
}

.note__title {
  display: block;
  font-size: 14px;
}

.note__text {
  margin-top: 6px !important;
  font-size: 13px;
  line-height: 20px;
  color: #434652;
}

/* Judul pemisah per lomba */
.grup-lomba {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 6px 2px -2px;
  font-size: 14px;
  font-weight: 800;
  color: #003178;
}

.grup-lomba ion-icon {
  font-size: 16px;
  color: #b45309;
}

.grup-lomba small {
  padding: 2px 8px;
  border-radius: 999px;
  background: #e6efff;
  font-size: 11px;
  font-weight: 700;
  color: #0b57d0;
}
/* Status tambahan: penjurian belum dimulai & sudah dinilai */
.beban__dot--green { background: #10b981; }
.item__status--soon { background: #fff1c9; color: #7a3e00; }
.item__status--done { border: 1px solid #b8e6cb; background: #e6f7ee; color: #047857; }
.cta--soon, .cta--done {
  flex-direction: row-reverse;
  border: 1px solid #c3c6d4 !important;
  background: #f2f4f6 !important;
  color: #003178;
}
.item--done { opacity: 0.85; background: #fbfcfd; }
.item__skor { display: flex; align-items: center; gap: 6px; font-size: 13px; color: #047857; }
.item__skor b { font-size: 16px; }
.grup-selesai {
  display: flex; align-items: center; gap: 6px; margin: 4px 2px -4px;
  font-size: 12px; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; color: #047857;
}
.beban__card { min-width: 0; }
</style>
