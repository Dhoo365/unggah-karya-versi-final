<template>
  <ion-page>
    <ion-content :fullscreen="true" class="prestasi-content">
      <div class="prestasi">
        <AppTopbar peran="pimpinan" judul="Prestasi" subjudul="Portal Pimpinan • Kota Manado">
          <template #akhir><AvatarAkun peran="pimpinan" /></template>
        </AppTopbar>

        <div class="body">
          <!-- Akses -->
          <div class="access">
            <span class="access__chip"><ion-icon :icon="shieldCheckmarkOutline" /> Akses Pemantauan Pimpinan</span>
            <span class="access__cert"><ion-icon :icon="shieldCheckmark" /> Baca-Saja</span>
          </div>

          <header class="heading">
            <h2 class="heading__title">Bank Talenta &amp; Penganugerahan</h2>
            <p class="heading__sub">Pantau prestasi siswa &amp; rekomendasi delegasi provinsi hasil kurasi admin.</p>
          </header>

          <!-- Laporan prestasi otomatis (grafik sekolah berprestasi, juara per sekolah, tren peserta) -->
          <button type="button" class="lap-link" @click="buka(PIMPINAN_ROUTES.laporan, 'Laporan prestasi')">
            <ion-icon :icon="statsChartOutline" />
            <span><b>Laporan &amp; Grafik Prestasi</b><small>Sekolah berprestasi, juara per sekolah, tren peserta per tahun</small></span>
            <ion-icon :icon="chevronForwardOutline" />
          </button>

          <!-- Otorisasi SK -->
          <section class="auth" :class="{ 'auth--done': kurasi.rekom > 0 && kurasi.final === kurasi.rekom }">
            <div class="auth__top">
              <span class="auth__pill"><i></i> {{ kurasi.rekom && kurasi.final === kurasi.rekom ? 'Kurasi Final' : 'Kurasi Berjalan' }}</span>
              <span class="auth__tte"><ion-icon :icon="fingerPrintOutline" /> Kurasi Admin</span>
            </div>
            <h3 class="auth__title">Rekomendasi Talenta Daerah TA {{ tahunAjaran }}</h3>
            <p class="auth__no">{{ kurasi.final }} dari {{ kurasi.rekom }} rekomendasi sudah difinalisasi admin</p>

            <div class="auth__info">
              <div class="auth__item">
                <span class="auth__icon auth__icon--gold"><ion-icon :icon="trophyOutline" /></span>
                <span class="auth__text"><small>Direkomendasikan</small><b>{{ kurasi.rekom }} Siswa</b></span>
              </div>
              <div class="auth__item">
                <span class="auth__icon auth__icon--blue"><ion-icon :icon="shapesOutline" /></span>
                <span class="auth__text"><small>Siswa Juara</small><b>{{ kurasi.juara }} Siswa</b></span>
              </div>
            </div>

            <button class="auth__btn" type="button" @click="lihatRekomendasi">
              <ion-icon :icon="checkmarkCircleOutline" /> Lihat Daftar Rekomendasi
            </button>
          </section>

          <!-- Rekap -->
          <div class="section-head">
            <h3 class="section-head__title">Rekapitulasi Prestasi Wilayah</h3>
            <span class="section-head__note">Hasil Diumumkan</span>
          </div>

          <section class="recap">
            <div class="recap__main">
              <span class="recap__icon"><ion-icon :icon="shieldCheckmarkOutline" /></span>
              <div class="recap__text">
                <b class="recap__value">{{ totalSertifikat }}</b>
                <small>Sertifikat Prestasi &amp; Pemenang</small>
              </div>
              <span class="recap__badge"><ion-icon :icon="trendingUpOutline" /> {{ dasbor?.sertifikatValid ?? 0 }} Prestasi Valid</span>
            </div>

            <div class="medals">
              <div v-for="m in medals" :key="m.label" class="medal">
                <span class="medal__icon" :class="'medal__icon--' + m.tone"><ion-icon :icon="m.icon" /></span>
                <b class="medal__value">{{ m.value }}</b>
                <small class="medal__label">{{ m.label }}</small>
              </div>
            </div>
          </section>

          <!-- Cari & saring daftar siswa -->
          <div class="section-head">
            <h3 class="section-head__title">Cari Siswa Berprestasi</h3>
          </div>
          <KotakCari v-model="cari" placeholder="Cari nama siswa, sekolah, atau lomba..." />

          <div class="filters">
            <button
              v-for="f in filters"
              :key="f.key"
              class="filters__item"
              :class="{ 'filters__item--active': active === f.key }"
              type="button"
              @click="pilihFilter(f.key)"
            >
              <ion-icon :icon="f.icon" /> {{ f.label }}
              <ion-icon v-if="f.dropdown" class="filters__caret" :icon="chevronDownOutline" />
            </button>
          </div>

          <!-- Top 3 -->
          <div class="section-head section-head--top">
            <h3 class="section-head__title section-head__title--icon"><ion-icon :icon="starOutline" /> 3 Siswa Berprestasi Tertinggi</h3>
            <a class="section-head__link" href="#" @click.prevent="lihatSemua">Semua ({{ siswa.length }})</a>
          </div>

          <p v-if="!tampil.length" class="empty">{{ memuat ? 'Memuat bank talenta...' : cari.trim() ? `Tidak ada siswa yang cocok dengan “${cari.trim()}”.` : 'Belum ada siswa berprestasi untuk filter ini.' }}</p>

          <article v-for="(s, i) in tampil" :key="s.data.idSiswa" class="student">
            <div class="student__top">
              <div class="student__photo">
                <img v-if="s.photo" class="student__img" :src="s.photo" :alt="s.name" />
                <span v-else class="student__initial">{{ s.initial }}</span>
                <i class="student__rank">{{ i + 1 }}</i>
              </div>
              <div class="student__who">
                <b class="student__name">{{ s.name }}</b>
                <span class="student__school">{{ s.school }}</span>
              </div>
              <div class="student__score">
                <b>{{ s.score }}</b>
                <small>Skor Juri</small>
              </div>
            </div>

            <div class="award">
              <div class="award__row">
                <b class="award__title"><ion-icon :icon="s.icon" /> {{ s.award }}</b>
                <ion-icon class="award__side" :icon="s.sideIcon" />
              </div>
              <div class="award__status" :class="'award__status--' + s.statusTone">
                <ion-icon :icon="s.statusIcon" />
                <span>{{ s.status }}</span>
              </div>
            </div>

            <div class="student__foot">
              <span class="student__note"><ion-icon :icon="s.noteIcon" /> {{ s.note }}</span>
              <button class="student__btn" type="button" @click="bukaDossier(s)">Detail <ion-icon :icon="chevronForwardOutline" /></button>
            </div>
          </article>

          <!-- Unduh -->
          <button class="export" type="button" @click="ekspor">
            <ion-icon :icon="downloadOutline" /> Unduh Rekapitulasi Bank Talenta (Excel/CSV)
          </button>
          <p class="sync"><ion-icon :icon="checkmarkCircleOutline" /> Data langsung dari database SIKARYA</p>
        </div>
      </div>
    </ion-content>
    <PimpinanTabbar />

    <!-- Popup daftar semua siswa berprestasi -->
    <PanelBawah v-model="semuaBuka" label="Bank Talenta" :judul="`${siswa.length} Siswa Berprestasi`" sub="Ketuk nama siswa untuk melihat detail">
      <p v-if="!siswa.length" class="pb-kosong">Belum ada siswa pada filter ini.</p>
      <button
        v-for="(s, i) in siswa" :key="s.data.idSiswa" type="button" class="pb-baris pb-siswa"
        @click="bukaDossier(s)"
      >
        <span class="pb-siswa__no">{{ i + 1 }}</span>
        <span class="pb-siswa__isi"><b>{{ s.name }}</b><small>{{ s.school }}</small></span>
        <b class="pb-siswa__skor">{{ s.score }}</b>
        <ion-icon :icon="chevronForwardOutline" />
      </button>
      <button v-if="siswa.length" type="button" class="pb-tombol" @click="ekspor"><ion-icon :icon="downloadOutline" /> Unduh Daftar (Excel)</button>
    </PanelBawah>

    <!-- Popup detail prestasi siswa -->
    <PanelBawah
      :model-value="detailBuka" label="Detail Prestasi" :judul="detail?.nama ?? pilihan?.name ?? ''"
      :sub="detail ? [detail.sekolah, detail.kelas && `Kelas ${detail.kelas}`, detail.nisn && `NISN ${detail.nisn}`].filter(Boolean).join(' • ') : pilihan?.school"
      @update:model-value="detailBuka = false"
    >
      <p v-if="memuatDetail" class="pb-kosong">Memuat detail prestasi…</p>
      <p v-else-if="galatDetail" class="pb-kosong">{{ galatDetail }}</p>
      <template v-else-if="detail">
        <div class="pb-grid">
          <div class="pb-angka"><b>{{ detail.lomba.length }}</b><small>Lomba diikuti</small></div>
          <div class="pb-angka pb-angka--hijau"><b>{{ ringkasDetail.juara }}</b><small>Kali juara (1–3)</small></div>
          <div class="pb-angka"><b>{{ ringkasDetail.tertinggi }}</b><small>Nilai tertinggi</small></div>
        </div>

        <h3 class="pb-bagian">Status Kurasi Talenta</h3>
        <div class="pb-kartu">
          <span class="pb-status" :class="'pb-status--' + kurasiDetail.nada">{{ kurasiDetail.teks }}</span>
          <p v-if="detail.kurasi?.catatan" class="dt-catatan">“{{ detail.kurasi.catatan }}”</p>
          <small class="pb-ket">{{ kurasiDetail.ket }}</small>
        </div>

        <h3 class="pb-bagian">Riwayat Lomba</h3>
        <p v-if="!detail.lomba.length" class="pb-kosong">Belum pernah mengikuti lomba di SIKARYA.</p>
        <div v-for="(l, i) in detail.lomba" :key="i" class="pb-kartu">
          <div class="dt-atas">
            <div class="dt-judul">
              <b>{{ l.lomba }}</b>
              <small>{{ [l.bidang, l.kategori].filter(Boolean).join(' • ') }}</small>
            </div>
            <span class="pb-status" :class="'pb-status--' + hasilLomba(l).nada">{{ hasilLomba(l).teks }}</span>
          </div>
          <div v-if="l.judul" class="pb-baris"><span>Judul karya</span><b>{{ l.judul }}</b></div>
          <div v-if="l.tim" class="pb-baris"><span>Tim</span><b>{{ l.tim }}</b></div>
          <div class="pb-baris"><span>Guru pembimbing</span><b>{{ l.pembimbing || '-' }}</b></div>
          <div class="pb-baris"><span>Berkas karya</span><b>{{ LABEL_KARYA[l.statusKarya] ?? (l.statusKarya || 'Belum diunggah') }}</b></div>
          <div class="pb-baris"><span>Nilai akhir</span><b>{{ l.nilai !== null ? l.nilai.toFixed(1) + (l.diumumkan ? '' : ' (sementara)') : '-' }}</b></div>
          <div v-if="l.nomorSertifikat" class="pb-baris"><span>No. sertifikat</span><b>{{ l.nomorSertifikat }}</b></div>
          <div v-if="l.tanggalUmum" class="pb-baris"><span>Diumumkan</span><b>{{ fmtTanggal(l.tanggalUmum) }}</b></div>
        </div>

        <h3 class="pb-bagian">Sertifikat Prestasi Lain</h3>
        <p v-if="!detail.sertifikat.length" class="pb-kosong">Siswa belum mengunggah sertifikat prestasi dari luar SIKARYA.</p>
        <div v-for="(c, i) in detail.sertifikat" :key="'s' + i" class="pb-kartu">
          <div class="dt-atas">
            <div class="dt-judul">
              <b>{{ c.judul || c.peringkat || 'Sertifikat prestasi' }}</b>
              <small>{{ [c.lomba, c.tingkat && `Tingkat ${c.tingkat}`].filter(Boolean).join(' • ') }}</small>
            </div>
            <span class="pb-status" :class="'pb-status--' + (c.status === 'valid' ? 'hijau' : c.status === 'ditolak' ? 'merah' : 'kuning')">
              {{ c.status === 'valid' ? 'Terverifikasi' : c.status === 'ditolak' ? 'Ditolak' : 'Menunggu verifikasi' }}
            </span>
          </div>
          <small class="pb-ket">{{ [c.penyelenggara, c.tanggal && fmtTanggal(c.tanggal)].filter(Boolean).join(' • ') }}</small>
        </div>
      </template>
    </PanelBawah>
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { ref, computed } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  businessOutline,
  notificationsOutline,
  shieldCheckmarkOutline,
  shieldCheckmark,
  locationOutline,
  chevronDownOutline,
  colorPaletteOutline,
  trophyOutline,
  fingerPrintOutline,
  shapesOutline,
  createOutline,
  trendingUpOutline,
  ribbonOutline,
  medalOutline,
  starOutline,
  micOutline,
  musicalNoteOutline,
  brushOutline,
  desktopOutline,
  bookOutline,
  documentTextOutline,
  arrowForwardOutline,
  checkmarkCircleOutline,
  archiveOutline,
  cloudDoneOutline,
  folderOpenOutline,
  chevronForwardOutline,
  downloadOutline,
  flaskOutline,
  closeCircleOutline,
  lockClosedOutline,
  statsChartOutline,
} from 'ionicons/icons';

import PimpinanTabbar from './PimpinanTabbar.vue';
import PanelBawah from '../../components/PanelBawah.vue';
import KotakCari from '../../components/KotakCari.vue';
import { usePimpinanAksi, PIMPINAN_ROUTES } from '../../composables/usePimpinanAksi';
import {
  ambilDasbor, ambilTalentaPimpinan, ambilDetailTalenta, buatCsv, unduhBerkas, inisialNama, fmtTanggal,
  type Dasbor, type TalentaPimpinan, type DetailTalenta, type LombaSiswa,
} from '../../services/pimpinanService';
import { PesanError } from '../../lib/supabase';

const { toast, buka } = usePimpinanAksi();

const dasbor = ref<Dasbor | null>(null);
const talenta = ref<TalentaPimpinan[]>([]);
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    const [d, t] = await Promise.all([ambilDasbor(), ambilTalentaPimpinan()]);
    dasbor.value = d;
    talenta.value = t;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat bank talenta.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();

/* ---------- Filter ---------- */

const SAINS = /riset|inovasi|ilmiah|sains|teknologi|kir|robot|osn/i;
const filters = computed(() => {
  const kat = [...new Set(talenta.value.map((t) => t.kategori).filter(Boolean))].slice(0, 4);
  return [
    { key: 'wilayah', label: `Semua • TA ${tahunAjaran}`, icon: locationOutline, dropdown: false },
    { key: 'rekomendasi', label: 'Direkomendasikan', icon: checkmarkCircleOutline, dropdown: false },
    ...kat.map((k) => ({ key: `k:${k}`, label: k, icon: SAINS.test(k) ? flaskOutline : colorPaletteOutline, dropdown: false })),
  ];
});
const active = ref('wilayah');

function pilihFilter(key: string) {
  active.value = key;
}

const cari = ref('');
const cocokCari = (t: TalentaPimpinan) => {
  const q = cari.value.trim().toLowerCase();
  return !q || [t.nama, t.sekolah, t.lomba, t.bidang].some((x) => (x ?? '').toLowerCase().includes(q));
};

const tersaring = computed(() =>
  talenta.value.filter(cocokCari).filter((t) =>
    active.value === 'wilayah' ? true
      : active.value === 'rekomendasi' ? t.status === 'direkomendasikan'
        : t.kategori === active.value.slice(2),
  ),
);

/* ---------- Ringkasan ---------- */

const medals = computed(() => {
  const m = dasbor.value?.medali ?? { emas: 0, perak: 0, perunggu: 0, harapan: 0 };
  return [
    { label: 'Juara 1', value: m.emas, icon: ribbonOutline, tone: 'gold' },
    { label: 'Juara 2', value: m.perak, icon: ribbonOutline, tone: 'silver' },
    { label: 'Juara 3', value: m.perunggu, icon: medalOutline, tone: 'bronze' },
    { label: 'Harapan', value: m.harapan, icon: starOutline, tone: 'blue' },
  ];
});
const totalSertifikat = computed(() => (dasbor.value?.sertifikatValid ?? 0) + (dasbor.value?.sertifikatPemenang ?? 0));

const kurasi = computed(() => {
  const rekom = talenta.value.filter((t) => t.status === 'direkomendasikan');
  return {
    rekom: rekom.length,
    final: rekom.filter((t) => t.final).length,
    juara: talenta.value.filter((t) => t.jumlahJuara > 0).length,
    kategori: new Set(rekom.map((t) => t.kategori).filter(Boolean)).size,
  };
});

/* ---------- Daftar siswa ---------- */

const ikon = (t: TalentaPimpinan) => {
  const teks = `${t.lomba} ${t.bidang} ${t.kategori}`;
  if (SAINS.test(teks)) return { icon: flaskOutline, side: desktopOutline };
  if (/vokal|nyanyi|musik|lagu/i.test(teks)) return { icon: micOutline, side: musicalNoteOutline };
  if (/poster|desain|lukis|gambar|kriya/i.test(teks)) return { icon: brushOutline, side: desktopOutline };
  return { icon: documentTextOutline, side: bookOutline };
};

const STATUS = {
  direkomendasikan: { label: 'Direkomendasikan ke Seleksi Tingkat Provinsi', icon: arrowForwardOutline, tone: 'green' },
  kandidat: { label: 'Kandidat Kurasi Talenta Daerah', icon: checkmarkCircleOutline, tone: 'blue' },
  tidak_direkomendasikan: { label: 'Tidak Direkomendasikan Tahun Ini', icon: closeCircleOutline, tone: 'gray' },
} as const;

const siswa = computed(() =>
  tersaring.value.map((t) => {
    const i = ikon(t);
    const st = STATUS[t.status] ?? STATUS.kandidat;
    return {
      data: t,
      initial: inisialNama(t.nama),
      photo: '',
      name: t.nama,
      school: t.sekolah,
      score: t.skor !== null ? t.skor.toFixed(1) : '-',
      icon: i.icon,
      award: t.lomba
        ? `${t.peringkat ? `Peringkat ${t.peringkat} ` : ''}${t.lomba}${t.bidang ? ` — ${t.bidang}` : ''}`
        : `${t.sertifikatValid} Sertifikat Prestasi Valid`,
      sideIcon: i.side,
      status: t.final && t.status === 'direkomendasikan' ? 'Rekomendasi Final ke Provinsi' : st.label,
      statusIcon: t.final ? lockClosedOutline : st.icon,
      statusTone: st.tone,
      noteIcon: t.final ? cloudDoneOutline : archiveOutline,
      note: `${t.jumlahJuara} juara • ${t.sertifikatValid} sertifikat valid`,
    };
  }),
);
type KartuSiswa = (typeof siswa.value)[number];

const tampil = computed(() => siswa.value.slice(0, 3));

/* ---------- Popup detail prestasi ---------- */

const detailBuka = ref(false);
const pilihan = ref<KartuSiswa | null>(null);
const detail = ref<DetailTalenta | null>(null);
const memuatDetail = ref(false);
const galatDetail = ref('');

async function bukaDossier(s: KartuSiswa) {
  pilihan.value = s;
  detail.value = null;
  galatDetail.value = '';
  semuaBuka.value = false;
  detailBuka.value = true;
  memuatDetail.value = true;
  try {
    const d = await ambilDetailTalenta(s.data.idSiswa);
    // Abaikan jawaban lama bila pengguna sudah membuka siswa lain.
    if (pilihan.value?.data.idSiswa === s.data.idSiswa) detail.value = d;
  } catch (e) {
    galatDetail.value = e instanceof PesanError ? e.message : 'Gagal memuat detail prestasi.';
  } finally {
    memuatDetail.value = false;
  }
}

const ringkasDetail = computed(() => {
  const l = detail.value?.lomba ?? [];
  const nilai = l.map((x) => x.nilai).filter((x): x is number => x !== null);
  return {
    juara: l.filter((x) => x.diumumkan && x.peringkat !== null && x.peringkat <= 3).length,
    tertinggi: nilai.length ? Math.max(...nilai).toFixed(1) : '-',
  };
});

const kurasiDetail = computed(() => {
  const k = detail.value?.kurasi;
  if (!k) return { teks: 'Belum dikurasi', nada: 'abu', ket: 'Admin belum memberi keputusan kurasi untuk siswa ini.' };
  const ket = k.finalPada ? `Keputusan final sejak ${fmtTanggal(k.finalPada)}.` : k.sistem ? 'Diusulkan otomatis oleh sistem, menunggu finalisasi admin.' : 'Keputusan admin, belum difinalisasi.';
  if (k.status === 'direkomendasikan') return { teks: 'Direkomendasikan ke Provinsi', nada: 'hijau', ket };
  if (k.status === 'tidak_direkomendasikan') return { teks: 'Tidak direkomendasikan', nada: 'abu', ket };
  return { teks: 'Kandidat talenta', nada: 'biru', ket };
});

const LABEL_KARYA: Record<string, string> = { valid: 'Lolos validasi', menunggu: 'Menunggu validasi', revisi: 'Perlu revisi', ditolak: 'Ditolak' };

function hasilLomba(l: LombaSiswa) {
  if (l.diumumkan && l.peringkat !== null && l.peringkat <= 3) return { teks: `Juara ${l.peringkat}`, nada: 'hijau' };
  if (l.diumumkan && l.peringkat !== null && l.peringkat <= 6) return { teks: `Harapan ${l.peringkat - 3}`, nada: 'biru' };
  if (l.diumumkan) return { teks: 'Peserta', nada: 'biru' };
  if (l.nilai !== null) return { teks: 'Belum diumumkan', nada: 'kuning' };
  return { teks: l.statusLomba === 'selesai' ? 'Tidak dinilai' : 'Belum dinilai', nada: 'abu' };
}

/* ---------- Popup semua siswa ---------- */

const semuaBuka = ref(false);

function lihatSemua() {
  if (!siswa.value.length) return toast('Belum ada talenta pada filter ini.');
  semuaBuka.value = true;
}

function lihatRekomendasi() {
  active.value = 'rekomendasi';
  lihatSemua();
}

function ekspor() {
  if (!talenta.value.length) return toast('Belum ada data talenta untuk diunduh.', 'warning');
  const LABEL = { kandidat: 'Kandidat', direkomendasikan: 'Direkomendasikan', tidak_direkomendasikan: 'Tidak direkomendasikan' };
  const url = buatCsv([
    ['No', 'Nama', 'Sekolah', 'Skor Tertinggi', 'Peringkat', 'Lomba', 'Bidang', 'Jumlah Juara', 'Sertifikat Valid', 'Status Kurasi', 'Final'],
    ...tersaring.value.map((t, i) => [
      i + 1, t.nama, t.sekolah, t.skor ?? '', t.peringkat ?? '', t.lomba, t.bidang, t.jumlahJuara, t.sertifikatValid,
      LABEL[t.status] ?? t.status, t.final ? 'Ya' : 'Tidak',
    ]),
  ]);
  unduhBerkas(url, `Bank-Talenta-${new Date().toISOString().slice(0, 10)}.csv`);
}
</script>

<style>
/* Isi popup Prestasi (di-teleport ke body) */
.pb .pb-siswa { width: 100%; border: 0; border-bottom: 1px solid #eef1f5; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; justify-content: flex-start; }
.pb .pb-siswa__no {
  display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex: none;
  border-radius: 50%; background: #eef2f7; font-size: 12px; font-weight: 800; color: #434652;
}
.pb .pb-siswa .pb-siswa__isi { flex: 1; min-width: 0; color: #191c1e; }
.pb .pb-siswa__isi b, .pb .pb-siswa__isi small { display: block; text-align: left; }
.pb .pb-siswa .pb-siswa__isi small { font-size: 11px; color: #64748b; }
.pb .pb-siswa__skor { flex: none; color: #003178; }
.pb .pb-siswa ion-icon { flex: none; color: #94a3b8; }
.pb .dt-atas { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.pb .dt-judul { min-width: 0; }
.pb .dt-judul b { display: block; font-size: 14px; }
.pb .dt-judul small { display: block; margin-top: 1px; font-size: 11px; color: #64748b; }
.pb .dt-catatan { margin: 8px 0 0; font-size: 13px; font-style: italic; color: #334155; }
</style>

<style scoped>
.prestasi-content {
  --background: #f7f9fb;
}

.prestasi {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.prestasi ion-icon {
  flex-shrink: 0;
}

:where(.prestasi) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.prestasi) h1, :where(.prestasi) h2, :where(.prestasi) h3, :where(.prestasi) p {
  margin: 0;
}

/* Top bar */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 14px 10px;
  background: #fff;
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
  background: #003178;
  font-size: 22px;
  color: #fff;
}

.topbar__text {
  min-width: 0;
}

.topbar__eyebrow {
  display: block;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.3px;
  text-transform: uppercase;
  color: #00639a;
}

.topbar__title {
  overflow: hidden;
  font-size: 15px;
  line-height: 20px;
  font-weight: 800;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.topbar__btn {
  position: relative;
  display: flex;
  font-size: 22px;
  color: #434652;
}

.topbar__dot {
  position: absolute;
  top: 0;
  right: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #e5383b;
}

.topbar__avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 2px solid #b6d0f2;
  border-radius: 50%;
  background: #d9e8fb;
  font-size: 11px;
  font-weight: 800;
  color: #003178;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 14px 24px;
}

/* Akses */
.access {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 2px 0;
}

.access__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: #e6e9ee;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.access__chip ion-icon {
  font-size: 14px;
}

.access__cert {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.access__cert ion-icon {
  font-size: 15px;
  color: #f59e0b;
}

/* Judul */
.heading__title {
  font-size: 24px;
  line-height: 30px;
  font-weight: 800;
  color: #0b1a3d;
}

.heading__sub {
  margin-top: 2px !important;
  font-size: 13px;
  color: #475569;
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
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid #c3c6d4 !important;
  border-radius: 999px;
  background: #fff !important;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
}

.filters__item ion-icon {
  font-size: 18px;
}

.filters__item--active {
  background: #003178 !important;
  border-color: #003178 !important;
  font-weight: 700;
  color: #fff;
}

.filters__caret {
  font-size: 16px !important;
}

/* Otorisasi */
.auth {
  padding: 16px;
  border-radius: 22px;
  background: linear-gradient(145deg, #0d47a1 0%, #003178 100%);
  box-shadow: 0 8px 20px rgba(0, 49, 120, 0.25);
  color: #fff;
}

.auth__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.auth__pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 14px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: #ffd27a;
}

.auth__pill i {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #ffba38;
}

.auth__tte {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #d9e2ff;
}

.auth__tte ion-icon {
  font-size: 18px;
}

.auth__title {
  margin-top: 16px !important;
  font-size: 18px;
  line-height: 25px;
  font-weight: 800;
}

.auth__no {
  margin-top: 6px !important;
  font-family: 'JetBrains Mono', ui-monospace, 'Courier New', monospace;
  font-size: 11px;
  color: #b0c6ff;
}

.auth__info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding: 12px;
  margin-top: 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.12);
}

.auth__item {
  display: flex;
  align-items: center;
  gap: 10px;
}

.auth__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 10px;
  font-size: 18px;
}

.auth__icon--gold {
  background: #ffba38;
  color: #4a2f00;
}

.auth__icon--blue {
  background: rgba(255, 255, 255, 0.2);
  color: #b0c6ff;
}

.auth__text small {
  display: block;
  font-size: 11px;
  color: #b0c6ff;
}

.auth__text b {
  font-size: 13px;
}

.auth__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  margin-top: 14px;
  padding: 16px;
  border-radius: 14px;
  background: #fff !important;
  font-size: 14px;
  font-weight: 700;
  color: #003178 !important;
  transition: transform 0.15s ease;
}

.auth__btn:active {
  transform: scale(0.98);
}

.auth__btn ion-icon {
  font-size: 20px;
}

/* Section head */
.section-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-top: 6px;
}

.section-head--top {
  align-items: center;
  margin-top: 4px;
}

.section-head__title {
  font-size: 16px;
  line-height: 22px;
  font-weight: 800;
}

.section-head__title--icon {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.section-head__title--icon ion-icon {
  font-size: 20px;
  color: #003178;
}

.section-head__note {
  max-width: 100px;
  font-size: 11px;
  font-weight: 600;
  line-height: 15px;
  color: #00639a;
}

.section-head__link {
  font-size: 12px;
  font-weight: 700;
  color: #00639a;
  text-decoration: none;
}

/* Rekap */
.recap {
  padding: 14px;
  border: 1px solid #e6e9ee;
  border-radius: 20px;
  background: #fff;
}

.recap__main {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 16px;
  background: #f1f4f8;
}

.recap__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 14px;
  background: #d9e8fb;
  font-size: 24px;
  color: #003178;
}

.recap__text {
  flex: 1;
}

.recap__value {
  display: block;
  font-size: 26px;
  line-height: 30px;
  font-weight: 800;
}

.recap__text small {
  font-size: 12px;
  color: #475569;
}

.recap__badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  background: #d1fae5;
  font-size: 11px;
  font-weight: 700;
  color: #047857;
}

.medals {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-top: 12px;
}

.medal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 12px 4px;
  border-radius: 14px;
  background: #f1f4f8;
}

.medal__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-bottom: 4px;
  border-radius: 50%;
  font-size: 17px;
}

.medal__icon--gold {
  background: #fde8b8;
  color: #b45309;
}

.medal__icon--silver {
  background: #e2e8f0;
  color: #475569;
}

.medal__icon--bronze {
  background: #fde0cc;
  color: #9a3412;
}

.medal__icon--blue {
  background: #cfe3fb;
  color: #003178;
}

.medal__value {
  font-size: 18px;
  font-weight: 800;
}

.medal__label {
  font-size: 12px;
  color: #475569;
}

/* Siswa */
.student {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e6e9ee;
  border-radius: 20px;
  background: #fff;
}

.student__top {
  display: flex;
  align-items: center;
  gap: 12px;
}

.student__photo {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  flex: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #b6d0f2, #003178);
}

.student__img {
  width: 100%;
  height: 100%;
  border-radius: 12px;
  object-fit: cover;
}

.student__initial {
  font-size: 15px;
  font-weight: 800;
  color: #fff;
}

.student__rank {
  position: absolute;
  right: -4px;
  bottom: -4px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #f59e0b;
  font-size: 10px;
  font-style: normal;
  font-weight: 800;
  color: #fff;
}

.student__who {
  flex: 1;
  min-width: 0;
}

.student__name {
  display: block;
  font-size: 15px;
  line-height: 20px;
  font-weight: 600;
}

.student__school {
  font-size: 12px;
  color: #64748b;
}

.student__score {
  text-align: right;
}

.student__score b {
  display: block;
  font-size: 22px;
  line-height: 26px;
  font-weight: 800;
  color: #003178;
}

.student__score small {
  font-size: 11px;
  color: #475569;
}

.award {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border: 1px solid #e6e9ee;
  border-radius: 14px;
  background: #f1f4f8;
}

.award__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.award__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #003178;
}

.award__title ion-icon {
  font-size: 17px;
}

.award__side {
  font-size: 18px;
  color: #475569;
}

.award__status {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 16px;
}

.award__status ion-icon {
  font-size: 16px;
}

.award__status--green {
  background: #e3f6ec;
  color: #047857;
}

.award__status--blue {
  background: #e3effc;
  color: #003178;
}

.award__status--gray {
  background: #e6e9ee;
  color: #334155;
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
  font-size: 12px;
  color: #00639a;
}

.student__note ion-icon {
  font-size: 18px;
}

.student__btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 10px 18px;
  border-radius: 10px;
  background: #e6e9ee !important;
  font-size: 13px;
  font-weight: 600;
  color: #191c1e !important;
}

.student__btn ion-icon {
  font-size: 14px;
}

/* Unduh */
.export {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  padding: 16px;
  border-radius: 14px;
  background: #e6e9ee !important;
  font-size: 13px;
  font-weight: 600;
  color: #003178 !important;
}

.export ion-icon {
  font-size: 20px;
}

.sync {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 4px;
  font-size: 12px;
  line-height: 17px;
  color: #475569;
}

.sync ion-icon {
  flex: none;
  font-size: 16px;
}

.topbar__avatar,
.auth__no {
  cursor: pointer;
}

.auth__no {
  text-decoration: underline;
  text-decoration-color: rgba(176, 198, 255, 0.5);
}

.auth--done {
  background: linear-gradient(145deg, #047857 0%, #065f46 100%);
}

.empty {
  padding: 24px 16px;
  border: 1px dashed #c3c6d4;
  border-radius: 16px;
  font-size: 13px;
  text-align: center;
  color: #475569;
}

/* === Perbaikan ukuran tombol (otomatis) === */
.auth__btn { white-space: nowrap; font-size: 13.5px; }
.lap-link { display: flex; align-items: center; gap: 12px; width: 100%; margin: 12px 0; padding: 14px; border: 1px solid #d6e3ff; border-radius: 16px; background: #f3f7ff; text-align: left; color: #003178; }
.lap-link > ion-icon:first-child { flex: none; font-size: 24px; }
.lap-link span { display: flex; flex: 1; flex-direction: column; }
.lap-link b { font-size: 14px; }
.lap-link small { font-size: 12px; color: #434652; }
</style>
