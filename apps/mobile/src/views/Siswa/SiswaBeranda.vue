<template>
  <ion-page>
    <ion-content :fullscreen="true" class="lomba-content">
      <div class="lomba">
        <AppTopbar peran="siswa" judul="Beranda" subjudul="Portal Siswa • Kota Manado">
          <template #akhir><AvatarAkun peran="siswa" /></template>
        </AppTopbar>

        <div class="body">
          <!-- Sapaan & ringkasan karya milik siswa -->
          <section class="sapa">
            <i class="sapa__bulat sapa__bulat--1"></i>
            <i class="sapa__bulat sapa__bulat--2"></i>
            <div class="sapa__eyebrow"><ion-icon :icon="ribbonOutline" /> Portal Kurasi Talenta • {{ tahun }}</div>
            <div class="sapa__kepala">
              <span class="sapa__avatar">{{ inisial }}</span>
              <div class="sapa__teks">
                <small>{{ salam }},</small>
                <b>{{ namaDepan || 'Siswa' }} 👋</b>
                <span>{{ akunInfo || 'Dinas Pendidikan Daerah Provinsi Sulut' }}</span>
              </div>
            </div>
            <div class="sapa__angka">
              <div v-for="a in angkaSaya" :key="a.label" class="sapa__kotak">
                <ion-icon :icon="a.icon" />
                <b>{{ a.value }}</b>
                <small>{{ a.label }}</small>
              </div>
            </div>
            <button type="button" class="sapa__aksi" @click="keKaryaSaya">
              <span>{{ pesanSapa }}</span>
              <ion-icon :icon="arrowForwardOutline" />
            </button>
          </section>

          <!-- Kategori jenjang -->
          <section>
            <div class="section-head">
              <h2 class="section-head__title">Kategori Jenjang</h2>
              <a class="section-head__link" href="#" @click.prevent="lihatSyarat">Lihat Syarat</a>
            </div>
            <div class="chips">
              <button
                v-for="j in jenjang"
                :key="j.key"
                class="chips__item"
                :class="{ 'chips__item--active': activeJenjang === j.key }"
                type="button"
                @click="activeJenjang = j.key"
              >
                <ion-icon v-if="activeJenjang === j.key" :icon="checkmarkOutline" /> {{ j.label }}
              </button>
            </div>
          </section>

          <!-- Statistik: ketuk untuk melihat rinciannya -->
          <section class="stats">
            <button v-for="s in stats" :key="s.key" class="stat" type="button" @click="bukaLembar(s.key)">
              <span class="stat__label">{{ s.label }}</span>
              <span class="stat__row">
                <b class="stat__value">{{ s.value }}</b>
                <small class="stat__unit">{{ s.unit }}</small>
              </span>
              <ion-icon class="stat__go" :icon="chevronForwardOutline" />
            </button>
          </section>

          <!-- Alur mengikuti lomba -->
          <section>
            <div class="section-head">
              <h2 class="section-head__title">Alur Mengikuti Lomba</h2>
            </div>
            <ol class="alur">
              <li v-for="(a, i) in alur" :key="a.judul" class="alur__item">
                <span class="alur__ikon" :class="'alur__ikon--' + a.warna"><ion-icon :icon="a.icon" /></span>
                <b class="alur__judul">{{ i + 1 }}. {{ a.judul }}</b>
                <small class="alur__desc">{{ a.desc }}</small>
              </li>
            </ol>
          </section>

          <!-- Daftar lomba -->
          <section>
            <div class="section-head section-head--top">
              <div>
                <h2 class="section-head__title section-head__title--big">Lomba Aktif</h2>
                <p class="section-head__desc">Ketuk lomba untuk melihat bidang &amp; persyaratannya</p>
              </div>
            </div>

            <div class="search">
              <ion-icon class="search__icon" :icon="searchOutline" />
              <input v-model="query" class="search__input" type="search" placeholder="Cari lomba, bidang, atau kategori..." />
              <button v-if="query" class="search__clear" type="button" aria-label="Hapus pencarian" @click="query = ''"><ion-icon :icon="closeCircle" /></button>
              <button class="search__filter" type="button" aria-label="Urutkan" @click="pilihUrutan"><ion-icon :icon="optionsOutline" /></button>
            </div>

            <div class="list">
              <article v-for="l in filteredLomba" :key="l.id" class="card" role="button" tabindex="0" @click="bukaDetail(l)" @keyup.enter="bukaDetail(l)">
                <div class="card__top">
                  <span class="card__level" :class="'card__level--' + l.tone">{{ l.level }}</span>
                  <small class="card__field">{{ l.field }}</small>
                  <span class="card__status" :class="{ 'card__status--segera': l.belumBuka }"><i class="card__dot"></i> {{ l.belumBuka ? 'Segera' : 'Buka' }}</span>
                </div>

                <div class="card__main">
                  <div class="card__icon"><ion-icon :icon="l.icon" /></div>
                  <div class="card__text">
                    <h3 class="card__title">{{ l.title }}</h3>
                    <p class="card__desc">{{ l.desc }}</p>
                  </div>
                </div>

                <div class="card__bidang">
                  <span class="card__bidang-count"><ion-icon :icon="layersOutline" /> {{ l.data.bidang.length }} Bidang</span>
                  <span v-for="b in l.data.bidang.slice(0, 3)" :key="b.id" class="card__bidang-chip">{{ b.nama }}</span>
                  <span v-if="l.data.bidang.length > 3" class="card__bidang-chip card__bidang-chip--more">+{{ l.data.bidang.length - 3 }}</span>
                </div>

                <div class="card__info">
                  <span class="card__meta"><ion-icon :icon="calendarOutline" /> Pendaftaran: <b>{{ l.periode }}</b></span>
                </div>

                <div class="card__bottom">
                  <span class="card__peserta"><ion-icon :icon="peopleOutline" /> {{ pesertaLomba(l.data) }} peserta</span>
                  <span class="card__btn">Lihat Detail <ion-icon :icon="chevronForwardOutline" /></span>
                </div>
              </article>

              <p v-if="memuat" class="empty sk-memuat">Memuat daftar lomba...</p>
              <p v-else-if="gagalMuat" class="empty">
                Gagal memuat daftar lomba. <a href="#" @click.prevent="muat">Coba lagi</a>
              </p>
              <p v-else-if="!filteredLomba.length" class="empty">
                {{ query.trim() ? `Tidak ada lomba yang cocok dengan "${query.trim()}".` : 'Belum ada lomba yang sedang membuka pendaftaran untuk jenjang ini.' }}
              </p>
            </div>

            <!-- Lomba yang sudah diumumkan tetapi pendaftarannya belum dibuka -->
            <div v-if="lombaSegera.length" class="segera">
              <h3 class="segera__judul"><ion-icon :icon="hourglassOutline" /> Segera Dibuka</h3>
              <button v-for="l in lombaSegera" :key="l.id" type="button" class="segera__item" @click="bukaDetail(l)">
                <span class="segera__nama">{{ l.title }}</span>
                <small>Pendaftaran mulai {{ fmtTanggal(l.data.mulai) }}</small>
              </button>
            </div>
          </section>

          <!-- Bantuan -->
          <section class="help">
            <div class="help__icon"><ion-icon :icon="helpCircleOutline" /></div>
            <div class="help__text">
              <b class="help__title">Butuh Panduan Pendaftaran?</b>
              <p class="help__desc">Hubungi Helpdesk Teknis Dinas Dikda Sulut</p>
            </div>
            <button class="help__btn" type="button" @click="bukaBantuan">Bantuan</button>
          </section>
        </div>
      </div>

      <!-- Lembar rincian (statistik & detail lomba) -->
      <ion-modal
        :is-open="!!lembar"
        :initial-breakpoint="0.85"
        :breakpoints="[0, 0.85, 1]"
        handle-behavior="cycle"
        class="lembar-modal"
        @didDismiss="lembar = null"
      >
        <ion-content class="lembar-content">
          <div class="lembar">
            <!-- Lomba aktif -->
            <template v-if="lembar === 'lomba'">
              <h2 class="lembar__judul">Lomba Aktif</h2>
              <p class="lembar__sub">{{ lomba.length }} lomba sedang membuka pendaftaran</p>
              <button v-for="l in lomba" :key="l.id" type="button" class="baris" @click="bukaDetail(l)">
                <span class="baris__ikon" :class="'baris__ikon--' + l.tone"><ion-icon :icon="l.icon" /></span>
                <span class="baris__teks">
                  <b>{{ l.title }}</b>
                  <small>{{ l.data.bidang.length }} bidang • pendaftaran {{ l.periode }}</small>
                </span>
                <ion-icon class="baris__go" :icon="chevronForwardOutline" />
              </button>
              <p v-if="!lomba.length" class="empty">Belum ada lomba yang dibuka.</p>
            </template>

            <!-- Sekolah terdaftar -->
            <template v-else-if="lembar === 'sekolah'">
              <h2 class="lembar__judul">Sekolah Terdaftar</h2>
              <p class="lembar__sub">{{ ringkasan.sekolah }} sekolah terdaftar di SIKARYA</p>
              <div v-for="s in ringkasan.daftarSekolah" :key="s.nama" class="baris baris--statis">
                <span class="baris__ikon"><ion-icon :icon="schoolOutline" /></span>
                <span class="baris__teks">
                  <b>{{ s.nama }}</b>
                  <small>{{ s.jenjang || 'Jenjang belum diisi' }}</small>
                </span>
                <span class="baris__angka">{{ s.peserta }}<small>peserta</small></span>
              </div>
              <p v-if="!ringkasan.daftarSekolah.length" class="empty">Rincian sekolah belum tersedia.</p>
            </template>

            <!-- Total peserta -->
            <template v-else-if="lembar === 'peserta'">
              <h2 class="lembar__judul">Total Peserta</h2>
              <p class="lembar__sub">{{ ringkasan.peserta }} siswa mengikuti lomba yang sedang dibuka</p>
              <div v-for="l in lomba" :key="l.id" class="grup">
                <div class="grup__head">
                  <b>{{ l.title }}</b>
                  <span>{{ pesertaLomba(l.data) }} peserta</span>
                </div>
                <div v-for="b in l.data.bidang" :key="b.id" class="grup__baris">
                  <span>{{ b.nama }}</span>
                  <b>{{ ringkasan.pesertaBidang[b.id] ?? 0 }}</b>
                </div>
              </div>
              <p v-if="!lomba.length" class="empty">Belum ada lomba yang dibuka.</p>
            </template>

            <!-- Detail satu lomba -->
            <template v-else-if="lembar === 'detail' && dipilih">
              <img
                v-if="dipilih.data.poster"
                class="detail-poster"
                :src="dipilih.data.poster"
                :alt="'Poster ' + dipilih.title"
                role="button"
                @click="poster = { src: dipilih.data.poster, judul: dipilih.title }"
              />
              <span class="card__level" :class="'card__level--' + dipilih.tone">{{ dipilih.level }}</span>
              <h2 class="lembar__judul lembar__judul--detail">{{ dipilih.title }}</h2>
              <p v-if="dipilih.field" class="lembar__sub">{{ dipilih.field }}</p>

              <div class="fakta">
                <div class="fakta__item"><ion-icon :icon="calendarOutline" /><small>Pendaftaran</small><b>{{ dipilih.periode }}</b></div>
                <div class="fakta__item"><ion-icon :icon="layersOutline" /><small>Bidang</small><b>{{ dipilih.data.bidang.length }}</b></div>
                <div class="fakta__item"><ion-icon :icon="peopleOutline" /><small>Peserta</small><b>{{ pesertaLomba(dipilih.data) }}</b></div>
              </div>

              <h3 class="lembar__h3">Jadwal</h3>
              <ol class="jadwal">
                <li v-for="j in jadwalLomba(dipilih)" :key="j.label" class="jadwal__item" :class="'jadwal__item--' + j.keadaan">
                  <span class="jadwal__titik"></span>
                  <div class="jadwal__teks">
                    <small>{{ j.label }}</small>
                    <b>{{ j.tanggal }}</b>
                  </div>
                </li>
              </ol>

              <template v-if="dipilih.data.deskripsi">
                <h3 class="lembar__h3">Keterangan</h3>
                <p class="lembar__p">{{ dipilih.data.deskripsi }}</p>
              </template>

              <h3 class="lembar__h3">Bidang Lomba</h3>
              <div v-for="(b, i) in dipilih.data.bidang" :key="b.id" class="bidang">
                <span class="bidang__no">{{ i + 1 }}</span>
                <div class="bidang__teks">
                  <b>{{ b.nama }}</b>
                  <small>{{ b.deskripsi || 'Ketentuan teknis lengkap ada di juknis lomba.' }}</small>
                  <small class="bidang__jenis">
                    <ion-icon :icon="documentAttachOutline" /> {{ ringkasJenis(b.jenisKarya) }} • {{ labelPeserta(b.jenisPeserta, b.minAnggota, b.maksAnggota) }}
                  </small>
                  <small class="bidang__peserta"><ion-icon :icon="peopleOutline" /> {{ ringkasan.pesertaBidang[b.id] ?? 0 }} peserta</small>
                </div>
                <button type="button" class="bidang__btn" :disabled="dipilih.belumBuka || !jenjangCocok(dipilih)" @click="daftarBidang(dipilih, b.id)">
                  {{ dipilih.belumBuka ? 'Segera' : !jenjangCocok(dipilih) ? 'Bukan jenjang Anda' : 'Daftar' }}
                </button>
              </div>
              <p v-if="!dipilih.data.bidang.length" class="empty">Bidang lomba belum ditentukan admin.</p>

              <h3 class="lembar__h3">Persyaratan</h3>
              <ul class="syarat">
                <li v-for="s in syaratLomba(dipilih)" :key="s"><ion-icon :icon="checkmarkCircleOutline" /> {{ s }}</li>
              </ul>

              <button v-if="dipilih.data.adaJuknis" type="button" class="lembar__juknis" @click="unduhJuknis(dipilih.id)">
                <ion-icon :icon="bookOutline" /> Unduh Pedoman Juknis
              </button>
            </template>
          </div>
        </ion-content>
      </ion-modal>
    </ion-content>
    <SiswaTabbar />
    <LihatGambar :src="poster.src" :judul="poster.judul ? `Poster ${poster.judul}` : ''" @tutup="poster = { src: '', judul: '' }" />
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import LihatGambar from '../../components/LihatGambar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { ref, computed } from 'vue';
import { IonPage, IonContent, IonIcon, IonModal, useIonRouter, onIonViewWillEnter } from '@ionic/vue';
import {
  ribbonOutline,
  checkmarkOutline,
  checkmarkCircleOutline,
  optionsOutline,
  calendarOutline,
  peopleOutline,
  bookOutline,
  chevronForwardOutline,
  helpCircleOutline,
  desktopOutline,
  happyOutline,
  waterOutline,
  flaskOutline,
  layersOutline,
  schoolOutline,
  trophyOutline,
  arrowForwardOutline,
  cloudUploadOutline,
  hourglassOutline,
  searchOutline,
  closeCircle,
  shieldCheckmarkOutline,
  documentAttachOutline
} from 'ionicons/icons';

import { useSiswaAksi, SISWA_ROUTES } from '../../composables/useSiswaAksi';
import { labelPeserta, ringkasJenis } from '../../lib/jenisKarya';
import { ambilUrlJuknis, ambilDaftarLomba, ambilRingkasanBeranda, ambilAkunSiswa, ambilKaryaSaya, inisialNama } from '../../services/siswaService';
import type { LombaSiswa, RingkasanBeranda, AkunSiswa, KaryaSaya } from '../../services/siswaService';
import SiswaTabbar from './SiswaTabbar.vue';
import { fmtTanggal, periodePendaftaran, belumDibuka } from '../../lib/tanggal';
import { daftarTahap, hariIniWita, teksJamBatas } from '../../lib/tahapanLomba';

const ionRouter = useIonRouter();
const { bukaMenu, bukaBantuan, bukaUrl, jalankan, pilihMenu, info } = useSiswaAksi();

const tahun = new Date().getFullYear();

const jenjang = [
  { key: 'semua', label: 'Semua Jenjang' },
  { key: 'SMA', label: 'SMA' },
  { key: 'SMK', label: 'SMK' },
  { key: 'SLB', label: 'SLB' },
  { key: 'MA', label: 'MA' },
];

const ringkasan = ref<RingkasanBeranda>({ lombaAktif: 0, sekolah: 0, peserta: 0, daftarSekolah: [], pesertaBidang: {} });
const formatAngka = (n: number) => n.toLocaleString('id-ID');

type Lembar = 'lomba' | 'sekolah' | 'peserta' | 'detail';

const stats = computed(() => [
  { key: 'lomba' as const, label: 'Lomba Aktif', value: formatAngka(ringkasan.value.lombaAktif), unit: 'Lomba' },
  { key: 'sekolah' as const, label: 'Sekolah Terdaftar', value: formatAngka(ringkasan.value.sekolah), unit: 'Sekolah' },
  { key: 'peserta' as const, label: 'Total Peserta', value: formatAngka(ringkasan.value.peserta), unit: 'Siswa' },
]);

type Lomba = {
  id: number; level: string; jenjang: string[]; tone: string; field: string; icon: string;
  title: string; desc: string; deadline: string; urut: number; data: LombaSiswa;
  /** Periode pendaftaran, mis. "28 Nov – 15 Des 2026". */
  periode: string;
  belumBuka: boolean;
};

/** Warna & ikon kartu ditentukan dari kategori lomba. */
function gaya(kategori: string): { tone: string; icon: string } {
  const k = kategori.toLowerCase();
  if (/seni|budaya|kearifan|tari|musik|sastra/.test(k)) return { tone: 'amber', icon: happyOutline };
  if (/olahraga|kebugaran|atlet/.test(k)) return { tone: 'blue', icon: waterOutline };
  if (/sains|matematika|riset|olimpiade/.test(k)) return { tone: 'blue', icon: flaskOutline };
  return { tone: 'gray', icon: desktopOutline };
}

const formatTanggal = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' }) : 'Belum ditentukan';

function keKartu(l: LombaSiswa): Lomba {
  return {
    id: l.id,
    level: l.jenjang.length ? l.jenjang.join(' / ') : 'Semua Jenjang',
    jenjang: l.jenjang,
    field: l.kategori,
    title: l.nama,
    desc: l.deskripsi || l.bidang.map((b) => b.nama).join(', '),
    deadline: formatTanggal(l.batas),
    urut: l.batas ? new Date(l.batas).getTime() : Number.MAX_SAFE_INTEGER,
    data: l,
    periode: periodePendaftaran(l.mulai, l.jadwal.batasDaftar || l.batas),
    belumBuka: belumDibuka(l.mulai),
    ...gaya(l.kategori),
  };
}

const lomba = ref<Lomba[]>([]);
const memuat = ref(true);
/** Poster yang sedang dilihat layar penuh. */
const poster = ref({ src: '', judul: '' });
const gagalMuat = ref(false);

async function muat() {
  memuat.value = true;
  gagalMuat.value = false;
  try {
    const [daftar, r] = await Promise.all([ambilDaftarLomba(), ambilRingkasanBeranda().catch(() => null)]);
    lomba.value = daftar.map(keKartu);
    if (r) ringkasan.value = r;
  } catch (e) {
    console.error(e);
    gagalMuat.value = true;
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

const activeJenjang = ref('semua');
const urutan = ref<'tenggat' | 'judul'>('tenggat');

const query = ref('');

/** Lomba yang pendaftarannya belum dibuka: tidak dicampur dengan lomba aktif. */
const lombaSegera = computed(() =>
  lomba.value
    .filter((l) => l.belumBuka && (activeJenjang.value === 'semua' || !l.jenjang.length || l.jenjang.includes(activeJenjang.value)))
    .sort((a, b) => (a.data.mulai ?? '').localeCompare(b.data.mulai ?? '')),
);

const filteredLomba = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = (activeJenjang.value === 'semua'
    ? [...lomba.value]
    : lomba.value.filter((l) => !l.jenjang.length || l.jenjang.includes(activeJenjang.value))
  ).filter((l) => !l.belumBuka && !(l.data.jadwal.batasUnggah && l.data.jadwal.batasUnggah < hariIniWita())).filter(
    (l) => !q || [l.title, l.field, l.desc, l.level, ...l.data.bidang.map((b) => b.nama)].some((t) => (t ?? '').toLowerCase().includes(q)),
  );
  return list.sort((a, b) => (urutan.value === 'judul' ? a.title.localeCompare(b.title) : a.urut - b.urut));
});

/* ---------- Sapaan & karya milik siswa ---------- */

const akun = ref<AkunSiswa | null>(null);
const karyaSaya = ref<KaryaSaya[]>([]);

async function muatSaya() {
  const [a, k] = await Promise.all([ambilAkunSiswa().catch(() => null), ambilKaryaSaya().catch(() => null)]);
  if (a) akun.value = a;
  if (k) karyaSaya.value = k;
}

onIonViewWillEnter(muatSaya);

const salam = computed(() => {
  const jam = new Date().getHours();
  if (jam < 11) return 'Selamat pagi';
  if (jam < 15) return 'Selamat siang';
  if (jam < 18) return 'Selamat sore';
  return 'Selamat malam';
});

const namaDepan = computed(() => (akun.value?.nama ?? '').trim().split(/\s+/)[0] ?? '');
const inisial = computed(() => inisialNama(akun.value?.nama ?? '') || 'S');
const akunInfo = computed(() =>
  [akun.value?.sekolah, akun.value?.kelas && `Kelas ${akun.value.kelas}`].filter(Boolean).join(' • '),
);

const angkaSaya = computed(() => {
  const k = karyaSaya.value;
  return [
    { label: 'Karya Terkirim', value: k.length, icon: cloudUploadOutline },
    { label: 'Dalam Penilaian', value: k.filter((x) => x.status === 'penjurian').length, icon: hourglassOutline },
    { label: 'Juara', value: k.filter((x) => x.peringkat !== null && x.peringkat <= 3).length, icon: trophyOutline },
  ];
});

const pesanSapa = computed(() => {
  const k = karyaSaya.value;
  if (!k.length) return 'Belum ada karya. Pilih lomba di bawah untuk mulai!';
  const proses = k.filter((x) => x.status === 'penjurian').length;
  return proses ? `${proses} karya sedang diproses — lihat statusnya` : 'Lihat hasil & sertifikat karyamu';
});

function keKaryaSaya() {
  ionRouter.navigate(SISWA_ROUTES.hasil, 'forward', 'push');
}

/* ---------- Alur mengikuti lomba ---------- */

const alur = [
  { judul: 'Pilih Lomba', desc: 'Lihat bidang & syarat', icon: searchOutline, warna: 'biru' },
  { judul: 'Unggah Karya', desc: 'Kirim sebelum tenggat', icon: cloudUploadOutline, warna: 'ungu' },
  { judul: 'Validasi', desc: 'Berkas dicek admin', icon: shieldCheckmarkOutline, warna: 'hijau' },
  { judul: 'Penilaian', desc: 'Dinilai dewan juri', icon: hourglassOutline, warna: 'kuning' },
  { judul: 'Pengumuman', desc: 'Hasil & sertifikat', icon: trophyOutline, warna: 'oranye' },
];

/** Jumlah peserta satu lomba = jumlah peserta tiap bidangnya. */
const pesertaLomba = (l: LombaSiswa) => l.bidang.reduce((n, b) => n + (ringkasan.value.pesertaBidang[b.id] ?? 0), 0);

/* ---------- Lembar rincian ---------- */

const lembar = ref<Lembar | null>(null);
const dipilih = ref<Lomba | null>(null);

function bukaLembar(k: Lembar) {
  lembar.value = k;
}

function bukaDetail(l: Lomba) {
  dipilih.value = l;
  lembar.value = 'detail';
}

/** Tahapan jadwal lomba dengan keadaan: selesai / berjalan / nanti. */
function jadwalLomba(l: Lomba) {
  return daftarTahap(l.data.jadwal).map((t) => ({
    label: t.label,
    tanggal: t.kode === 'unggah' && t.selesai ? `${t.rentang}, batas ${teksJamBatas(l.data.jadwal)}` : t.rentang,
    keadaan: t.keadaan === 'kosong' ? 'nanti' : t.keadaan,
  }));
}

function syaratLomba(l: Lomba): string[] {
  const d = l.data;
  return [
    `Siswa aktif jenjang ${d.jenjang.length ? d.jenjang.join(', ') : 'SMA/SMK/SLB/MA'} di Kota Manado.`,
    'Akun SIKARYA sudah diverifikasi guru (status aktif) dan NISN terdaftar di Dapodik.',
    'Didampingi guru pembimbing dari sekolah asal.',
    d.kuotaMaks ? `Maksimal ${d.kuotaMaks} peserta per sekolah untuk setiap bidang.` : 'Tidak ada batas jumlah peserta per sekolah.',
    'Satu siswa hanya dapat mengirim satu karya pada setiap bidang.',
    ...d.bidang.map((b) => `Bidang ${b.nama}: karya berupa ${ringkasJenis(b.jenisKarya).toLowerCase()}, ${labelPeserta(b.jenisPeserta, b.minAnggota, b.maksAnggota).toLowerCase()}.`),
    ...(d.kuotaTotal ? [`Kuota total lomba ${d.kuotaTotal} peserta (siapa cepat dia dapat).`] : []),
    ...d.syarat,
    `Pendaftaran paling lambat ${fmtTanggal(d.jadwal.batasDaftar) || l.deadline}; unggah karya paling lambat ${l.deadline} pukul ${teksJamBatas(d.jadwal)}.`,
  ];
}

/** Lomba terbuka untuk jenjang sekolah siswa? (diperiksa ulang di database saat mengirim karya) */
function jenjangCocok(l: Lomba): boolean {
  const j = akun.value?.jenjang;
  return !j || !l.data.jenjang.length || l.data.jenjang.includes(j);
}

function daftarBidang(l: Lomba, idBidang: number) {
  if (l.belumBuka) {
    info('Pendaftaran Belum Dibuka', `Pendaftaran lomba ini dibuka mulai ${fmtTanggal(l.data.mulai)}.`);
    return;
  }
  lembar.value = null;
  ionRouter.navigate(`${SISWA_ROUTES.unggah}?id=${l.id}&bidang=${idBidang}`, 'forward', 'push');
}

/* ---------- Aksi lain ---------- */

async function unduhJuknis(idLomba?: number) {
  const url = await jalankan('Membuka juknis...', () => ambilUrlJuknis(idLomba));
  if (url) bukaUrl(url);
}

function lihatSyarat() {
  info(
    'Syarat Peserta',
    'Siswa aktif SMA/SMK/SLB/MA di Kota Manado, NISN terdaftar di Dapodik, mendapat rekomendasi sekolah, dan didampingi guru pembimbing resmi. Persyaratan tiap lomba dapat dilihat dengan mengetuk kartu lomba.',
  );
}

async function pilihUrutan() {
  const p = await pilihMenu('Urutkan Lomba', [
    { text: 'Tenggat terdekat', value: 'tenggat' },
    { text: 'Nama lomba (A–Z)', value: 'judul' },
  ]);
  if (p) urutan.value = p as typeof urutan.value;
}
</script>

<style scoped>
.lomba-content {
  --background: #f7f9fb;
}

.lomba {
  min-height: 100%;
  padding-bottom: 80px;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.lomba ion-icon {
  flex-shrink: 0;
}

:where(.lomba) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.lomba) h1, :where(.lomba) h2, :where(.lomba) h3, :where(.lomba) p {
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
}

.topbar__brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.topbar__title {
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
  color: #003178;
  letter-spacing: -0.3px;
}

.topbar__subtitle {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  line-height: 14px;
  color: #434652;
}

.topbar__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #f59e0b;
}

.topbar__btn {
  position: relative;
  display: flex;
  font-size: 26px;
  color: #003178;
}

.topbar__btn--notif {
  color: #92400e;
}

.topbar__badge {
  position: absolute;
  top: 0;
  right: 0;
  width: 9px;
  height: 9px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #ba1a1a;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 16px;
}

/* Section head */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.section-head--top {
  align-items: flex-start;
  margin-bottom: 12px;
}

.section-head__title {
  font-size: 15px;
  font-weight: 800;
}

.section-head__title--big {
  font-size: 18px;
}

.section-head__desc {
  margin-top: 2px !important;
  font-size: 12px;
  color: #737783;
}

.section-head__link {
  font-size: 12px;
  font-weight: 600;
  color: #003178;
  text-decoration: none;
}

/* Pencarian lomba (gaya sama dengan role lain) */
.search {
  position: relative;
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.search__icon {
  position: absolute;
  left: 14px;
  font-size: 22px;
  color: #434652;
  pointer-events: none;
}

.search__input {
  width: 100%;
  height: 52px;
  box-sizing: border-box;
  padding: 0 84px 0 48px;
  border: 1px solid #c3c6d4;
  border-radius: 14px;
  background: #fff;
  font: inherit;
  font-size: 14px;
  color: #191c1e;
  outline: none;
  -webkit-appearance: none;
  appearance: none;
}

.search__input::-webkit-search-cancel-button {
  display: none;
}

.search__input::placeholder {
  color: rgba(67, 70, 82, 0.7);
}

.search__input:focus {
  border-color: #00639a;
  box-shadow: 0 0 0 1px #00639a;
}

.search__clear,
.search__filter {
  position: absolute;
  display: flex;
  border: 0;
  background: none;
  padding: 0;
  cursor: pointer;
}

.search__clear {
  right: 48px;
  font-size: 20px;
  color: #9aa0ad;
}

.search__filter {
  right: 14px;
  font-size: 22px;
  color: #737783;
}

.section-head__filter {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 10px;
  background: #e6e8ea !important;
  font-size: 20px;
  color: #434652 !important;
}

/* Chips */
.chips {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
}

.chips::-webkit-scrollbar {
  display: none;
}

.chips__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  padding: 9px 16px !important;
  border: 1px solid #e0e3e5 !important;
  border-radius: 10px;
  background: #fff !important;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  color: #434652 !important;
}

.chips__item--active {
  border-color: #003178 !important;
  background: #003178 !important;
  color: #fff !important;
}

/* Statistik */
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.stat {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 6px;
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #fff;
}

.stat__label {
  font-size: 11px;
  line-height: 14px;
  color: #434652;
}

.stat__row {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px;
}

.stat__value {
  font-size: 22px;
  line-height: 1.1;
  font-weight: 800;
  color: #003178;
}

.stat__unit {
  font-size: 10px;
  font-weight: 600;
  color: #003178;
}

/* Kartu lomba */
.list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.card {
  padding: 14px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.card__top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.card__level {
  flex: none;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.card__level--gray {
  background: #e6e8ea;
  color: #191c1e;
}

.card__level--amber {
  background: #ffe9b8;
  color: #7a3e00;
}

.card__level--blue {
  background: #d9e2ff;
  color: #003178;
}

.card__field {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 11px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #434652;
}

.card__status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  padding: 3px 10px;
  border-radius: 999px;
  background: #effaf4;
  font-size: 11px;
  font-weight: 700;
  color: #047857;
}

.card__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.card__main {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 14px;
}

.card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 10px;
  background: #f2f4f6;
  font-size: 22px;
  color: #191c1e;
}

.card__text {
  flex: 1;
  min-width: 0;
}

.card__title {
  font-size: 15px;
  line-height: 21px;
  font-weight: 700;
}

.card__desc {
  margin-top: 2px !important;
  overflow: hidden;
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #737783;
}

.card__info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #eceef0;
}

.card__meta {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  font-size: 11px;
  line-height: 16px;
  color: #434652;
}

.card__meta ion-icon {
  margin-top: 1px;
  font-size: 14px;
  color: #003178;
}

.card__meta b {
  color: #191c1e;
}

.card__bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 14px;
}

.card__link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #003178;
  text-decoration: none;
}

.card__link ion-icon {
  font-size: 16px;
}

.card__btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px !important;
  border-radius: 10px;
  background: #003178 !important;
  font-size: 13px;
  font-weight: 700;
  color: #fff !important;
}

.empty {
  padding: 24px;
  border: 1px dashed #c4c6d0;
  border-radius: 14px;
  font-size: 12px;
  text-align: center;
  color: #737783;
}

/* Bantuan */
.help {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #f2f4f6;
}

.help__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 10px;
  background: #d9e2ff;
  font-size: 22px;
  color: #003178;
}

.help__text {
  flex: 1;
  min-width: 0;
}

.help__title {
  display: block;
  font-size: 13px;
  line-height: 18px;
}

.help__desc {
  margin-top: 2px !important;
  font-size: 11px;
  line-height: 15px;
  color: #737783;
}

.help__btn {
  flex: none;
  padding: 8px 14px !important;
  border: 1px solid #c4c6d0 !important;
  border-radius: 10px;
  background: #fff !important;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  color: #003178 !important;
}

/* ---------- Statistik (bisa diketuk) ---------- */
.stat {
  position: relative;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.stat:active {
  transform: scale(0.97);
  border-color: #9fc3ff;
  box-shadow: 0 4px 14px rgba(0, 49, 120, 0.12);
}

.stat__go {
  position: absolute;
  top: 10px;
  right: 8px;
  font-size: 13px;
  color: #9aa3b2;
}

/* ---------- Kartu lomba: bidang & peserta ---------- */
.card {
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}

.card:active {
  transform: scale(0.985);
  box-shadow: 0 6px 18px rgba(0, 49, 120, 0.12);
}

.card__bidang {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.card__bidang-count {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #003178;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}

.card__bidang-chip {
  padding: 4px 10px;
  border: 1px solid #d5dbe6;
  border-radius: 999px;
  background: #f4f6fa;
  font-size: 11px;
  font-weight: 600;
  color: #334155;
}

.card__bidang-chip--more {
  color: #003178;
}

.card__peserta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}

/* ---------- Lembar rincian ---------- */
.lembar-modal {
  --border-radius: 24px;
}

.lembar-content {
  --background: #f7f9fb;
}

.lembar {
  padding: 22px 18px calc(env(safe-area-inset-bottom, 0px) + 28px);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.lembar__judul {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: #003178;
}

.lembar__judul--detail {
  margin-top: 10px;
  font-size: 22px;
  line-height: 28px;
}

.lembar__sub {
  margin: 4px 0 16px;
  font-size: 13px;
  color: #64748b;
}

.lembar__h3 {
  margin: 22px 0 10px;
  font-size: 15px;
  font-weight: 800;
  color: #191c1e;
}

.lembar__p {
  margin: 0;
  font-size: 13px;
  line-height: 21px;
  color: #334155;
}

.lembar__juknis {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 22px;
  padding: 14px;
  border: 1px solid #003178;
  border-radius: 14px;
  background: #fff;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  color: #003178;
  cursor: pointer;
}

.baris {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin-bottom: 10px;
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #fff;
  font: inherit;
  text-align: left;
  color: inherit;
  cursor: pointer;
}

.baris--statis {
  cursor: default;
}

.baris__ikon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #e8f0ff;
  font-size: 20px;
  color: #003178;
}

.baris__ikon--amber {
  background: #fff1d6;
  color: #8a5a00;
}

.baris__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.baris__teks b {
  font-size: 14px;
}

.baris__teks small {
  font-size: 12px;
  color: #64748b;
}

.baris__go {
  flex: none;
  color: #9aa3b2;
}

.baris__angka {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  font-size: 18px;
  font-weight: 800;
  color: #003178;
}

.baris__angka small {
  font-size: 10px;
  font-weight: 600;
  color: #64748b;
}

.grup {
  margin-bottom: 12px;
  padding: 12px 14px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #fff;
}

.grup__head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #eef0f3;
  font-size: 14px;
}

.grup__head span {
  flex: none;
  font-size: 12px;
  font-weight: 700;
  color: #003178;
}

.grup__baris {
  display: flex;
  justify-content: space-between;
  padding-top: 8px;
  font-size: 13px;
  color: #334155;
}

.fakta {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 6px;
}

.fakta__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid #e0e3e5;
}

.fakta__item ion-icon {
  font-size: 16px;
  color: #003178;
}

.fakta__item small {
  font-size: 11px;
  color: #64748b;
}

.fakta__item b {
  font-size: 13px;
  color: #191c1e;
}

.bidang {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 10px;
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #fff;
}

.bidang__no {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #003178;
  font-size: 13px;
  font-weight: 800;
  color: #fff;
}

.bidang__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bidang__teks b {
  font-size: 14px;
}

.bidang__teks small {
  font-size: 12px;
  line-height: 18px;
  color: #475569;
}

.bidang__jenis {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 600;
  color: #5b3f00 !important;
}

.bidang__peserta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #003178 !important;
  font-weight: 600;
}

.bidang__btn {
  flex: none;
  align-self: center;
  padding: 8px 14px;
  border: 0;
  border-radius: 10px;
  background: #f5b400;
  font: inherit;
  font-size: 12px;
  font-weight: 800;
  color: #3d2a00;
  cursor: pointer;
}

.syarat {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.syarat li {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  line-height: 20px;
  color: #334155;
}

.syarat ion-icon {
  flex: none;
  margin-top: 2px;
  font-size: 16px;
  color: #1b7a3d;
}
/* ---------- Kartu sapaan ---------- */
.sapa {
  position: relative;
  overflow: hidden;
  padding: 16px;
  border-radius: 22px;
  background: linear-gradient(135deg, #e6f0ff 0%, #f3f8ff 55%, #fff7e3 100%);
  border: 1px solid #d7e4fb;
  box-shadow: 0 8px 24px rgba(0, 49, 120, 0.08);
}

.sapa__bulat {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}

.sapa__bulat--1 {
  top: -40px;
  right: -30px;
  width: 130px;
  height: 130px;
  background: radial-gradient(circle, rgba(56, 163, 241, 0.25), transparent 70%);
}

.sapa__bulat--2 {
  bottom: -50px;
  left: -20px;
  width: 120px;
  height: 120px;
  background: radial-gradient(circle, rgba(245, 180, 0, 0.18), transparent 70%);
}

.sapa__eyebrow {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #fff;
  border: 1px solid #d7e4fb;
  font-size: 11px;
  font-weight: 700;
  color: #003178;
}

.sapa__kepala {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.sapa__avatar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: linear-gradient(135deg, #003178, #38a3f1);
  box-shadow: 0 6px 14px rgba(0, 49, 120, 0.25);
  font-size: 18px;
  font-weight: 800;
  color: #fff;
}

.sapa__teks {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sapa__teks small {
  font-size: 12px;
  color: #475569;
}

.sapa__teks b {
  font-size: 20px;
  line-height: 26px;
  font-weight: 800;
  color: #0f1d3a;
  text-transform: capitalize;
}

.sapa__teks span {
  overflow: hidden;
  font-size: 12px;
  color: #475569;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sapa__angka {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 14px;
}

.sapa__kotak {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid #e2eaf7;
}

.sapa__kotak ion-icon {
  font-size: 16px;
  color: #38a3f1;
}

.sapa__kotak b {
  font-size: 20px;
  font-weight: 800;
  color: #003178;
}

.sapa__kotak small {
  font-size: 10px;
  font-weight: 600;
  line-height: 13px;
  color: #64748b;
}

.sapa__aksi {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  margin-top: 12px;
  padding: 11px 14px;
  border: 0;
  border-radius: 12px;
  background: #003178;
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  text-align: left;
  color: #fff;
  cursor: pointer;
  transition: transform 0.15s ease;
}

.sapa__aksi:active {
  transform: scale(0.98);
}

.sapa__aksi ion-icon {
  flex: none;
  font-size: 16px;
}

/* ---------- Alur mengikuti lomba ---------- */
.alur {
  display: flex;
  gap: 10px;
  margin: 0 -16px;
  padding: 2px 16px 4px;
  overflow-x: auto;
  list-style: none;
  scrollbar-width: none;
}

.alur::-webkit-scrollbar {
  display: none;
}

.alur__item {
  position: relative;
  display: flex;
  flex: 0 0 118px;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #fff;
}

.alur__ikon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  margin-bottom: 4px;
  border-radius: 10px;
  font-size: 18px;
}

.alur__ikon--biru { background: #e6f0ff; color: #0b57d0; }
.alur__ikon--ungu { background: #efe8ff; color: #6d28d9; }
.alur__ikon--hijau { background: #e3f6ea; color: #1b7a3d; }
.alur__ikon--kuning { background: #fff4d6; color: #8a5a00; }
.alur__ikon--oranye { background: #ffe8dc; color: #c2410c; }

.alur__judul {
  font-size: 12px;
  font-weight: 800;
  color: #191c1e;
}

.alur__desc {
  font-size: 11px;
  line-height: 15px;
  color: #64748b;
}
.card__status--segera {
  background: #fff4d6 !important;
  color: #8a5a00 !important;
}

.card__status--segera .card__dot {
  background: #f5b400 !important;
}

.bidang__btn:disabled {
  background: #e5e7eb;
  color: #6b7280;
  cursor: not-allowed;
}

/* ---------- Jadwal lomba ---------- */
.jadwal {
  margin: 0;
  padding: 0;
  list-style: none;
}

.jadwal__item {
  position: relative;
  display: flex;
  gap: 12px;
  padding-bottom: 14px;
}

.jadwal__item:not(:last-child)::before {
  content: '';
  position: absolute;
  top: 16px;
  bottom: 0;
  left: 6px;
  width: 2px;
  background: #dfe3ea;
}

.jadwal__titik {
  position: relative;
  flex: none;
  width: 14px;
  height: 14px;
  margin-top: 3px;
  border: 3px solid #cbd2dd;
  border-radius: 50%;
  background: #fff;
  box-sizing: border-box;
}

.jadwal__item--selesai .jadwal__titik {
  border-color: #1b7a3d;
  background: #1b7a3d;
}

.jadwal__item--berjalan .jadwal__titik {
  border-color: #003178;
  box-shadow: 0 0 0 4px rgba(0, 49, 120, 0.15);
}

.jadwal__teks {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.jadwal__teks small {
  font-size: 12px;
  color: #64748b;
}

.jadwal__teks b {
  font-size: 13px;
  color: #191c1e;
}

.jadwal__item--berjalan .jadwal__teks b {
  color: #003178;
}
.detail-poster { display: block; width: 100%; max-height: 320px; margin-bottom: 12px; border-radius: 14px; object-fit: cover; cursor: zoom-in; }
/* Segera dibuka */
.segera { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; padding: 12px; border: 1px dashed #c3c6d4; border-radius: 14px; background: #fff; }
.segera__judul { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 13px; font-weight: 800; color: #7a3e00; }
.segera__item { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 8px 10px; border: 0; border-radius: 10px; background: #f7f9fb; font: inherit; text-align: left; cursor: pointer; }
.segera__nama { font-size: 13px; font-weight: 700; color: #191c1e; }
.segera__item small { font-size: 11px; color: #64748b; }
</style>
