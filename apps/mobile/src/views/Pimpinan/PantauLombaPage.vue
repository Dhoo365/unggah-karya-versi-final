<template>
  <ion-page>
    <ion-content :fullscreen="true" class="pantau-content">
      <div class="pantau">
        <AppTopbar peran="pimpinan" judul="Pantau Lomba" subjudul="Portal Pimpinan • Kota Manado">
          <template #akhir><AvatarAkun peran="pimpinan" /></template>
        </AppTopbar>

        <div class="body">
          <!-- Hero -->
          <section class="hero">
            <ion-icon class="hero__mark" :icon="shieldOutline" />
            <div class="hero__top">
              <span class="hero__pill"><i></i> Pemantauan Real-Time</span>
              <small class="hero__period">TA {{ tahunAjaran }}</small>
            </div>
            <h2 class="hero__title">Pengawasan Lomba Aktif</h2>
            <p class="hero__text">Monitoring komprehensif kurasi karya, dewan juri, dan kepatuhan sekolah.</p>
            <div class="hero__stats">
              <div class="hero__stat">
                <small>Total Ajang</small>
                <b>{{ hero.ajang }} <span>Lomba</span></b>
              </div>
              <div class="hero__stat">
                <small>Karya Dinilai</small>
                <b class="hero__stat-gold">{{ hero.dinilai }}</b>
              </div>
              <div class="hero__stat">
                <small>Sekolah Aktif</small>
                <b class="hero__stat-gold">{{ hero.sekolah }}</b>
              </div>
            </div>
          </section>

          <!-- Kategori -->
          <section>
            <div class="section-head">
              <span class="section-head__label">Kategori Bidang Lomba</span>
              <a class="section-head__link" href="#" @click.prevent="pilihJenjang">{{ jenjang }} <ion-icon :icon="chevronDownOutline" /></a>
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
                <ion-icon :icon="f.icon" /> {{ f.label }}
              </button>
            </div>
          </section>

          <!-- Aksi cepat -->
          <section class="quick">
            <button class="quick__item" type="button" @click="pilihLombaUntukJuri">
              <span class="quick__icon quick__icon--gray"><ion-icon :icon="eyeOutline" /></span>
              <span class="quick__text">
                <b>Pantau Juri</b>
                <small>Progres penilaian per juri</small>
              </span>
            </button>
            <button class="quick__item" type="button" @click="bukaBeritaAcara">
              <span class="quick__icon quick__icon--amber"><ion-icon :icon="checkboxOutline" /></span>
              <span class="quick__text">
                <b>Hasil Lomba</b>
                <small>Lomba yang tuntas dinilai</small>
              </span>
            </button>
          </section>

          <!-- Progres cabang -->
          <div class="section-head section-head--title">
            <h2 class="section-head__title">Progres Lomba</h2>
            <span class="section-head__sync" role="button" @click="segarkan"><ion-icon :icon="syncOutline" :class="{ spin: memuat }" /> Diperbarui {{ diperbarui }}</span>
          </div>

          <p v-if="!lombaTampil.length" class="kosong">
            {{ memuat ? 'Memuat data lomba...' : 'Belum ada lomba untuk filter ini.' }}
          </p>

          <template v-for="l in lombaTampil" :key="l.id">
            <!-- Penilaian tuntas / selesai -->
            <article v-if="l.tahap === 'final'" class="lomba">
              <div class="lomba__top">
                <span class="lomba__cat">{{ l.kategori || 'Lomba' }}</span>
                <span class="status status--green"><i></i> {{ l.status === 'selesai' ? 'Hasil Diumumkan' : 'Penilaian Tuntas' }}</span>
              </div>
              <h3 class="lomba__title">{{ l.nama }}</h3>
              <p class="lomba__level">{{ l.tingkat }}</p>

              <div class="info">
                <div class="info__item">
                  <small class="info__label"><ion-icon :icon="archiveOutline" /> Karya Valid</small>
                  <b class="info__value">{{ l.valid }}/{{ l.karya }} <span class="info__green">({{ l.sekolah }} Sekolah)</span></b>
                </div>
                <div class="info__item">
                  <small class="info__label"><ion-icon :icon="hammerOutline" /> Kinerja Juri</small>
                  <b class="info__value">{{ l.juriSelesai }}/{{ l.juri.length }} Selesai <span class="info__muted">• Rata {{ l.rata ?? '-' }}</span></b>
                </div>
              </div>

              <div class="winner">
                <ion-icon :icon="trophyOutline" />
                <p>
                  <b>{{ l.status === 'selesai' ? 'Pemenang Diumumkan:' : 'Pemenang Terbentuk:' }}</b>
                  {{ l.juara }} peserta peringkat 1–3{{ l.status === 'selesai' ? '.' : ', menunggu pengumuman admin.' }}
                </p>
              </div>

              <button class="cta" type="button" @click="tinjauRekap(l)"><ion-icon :icon="documentTextOutline" /> Lihat Ringkasan Hasil</button>
            </article>

            <!-- Penjurian berjalan -->
            <article v-else-if="l.tahap === 'penjurian'" class="lomba lomba--orange">
              <div class="lomba__top">
                <span class="lomba__cat">{{ l.kategori || 'Lomba' }}</span>
                <span class="status status--amber"><i></i> Penjurian ({{ l.progres }}%)</span>
              </div>
              <h3 class="lomba__title">{{ l.nama }}</h3>
              <p class="lomba__level">{{ l.tingkat }}</p>

              <div class="progress">
                <div class="progress__row">
                  <span>Kemajuan Evaluasi Karya</span>
                  <b>{{ l.dinilai }} / {{ l.valid }} Karya Dinilai</b>
                </div>
                <div class="progress__track"><div class="progress__fill" :style="{ width: l.progres + '%' }"></div></div>
              </div>

              <div class="info">
                <div class="info__item">
                  <small class="info__label"><ion-icon :icon="peopleOutline" /> Status Dewan Juri</small>
                  <b class="info__value info__value--sm">{{ l.juriSelesai }} dari {{ l.juri.length }} telah tuntas</b>
                  <b v-if="l.juri.length - l.juriSelesai" class="info__red">({{ l.juri.length - l.juriSelesai }} masih menilai)</b>
                </div>
                <div class="info__item">
                  <small class="info__label"><ion-icon class="info__label-red" :icon="timerOutline" /> Jadwal Pengumuman</small>
                  <b class="info__deadline">{{ l.sisa }}</b>
                  <small class="info__note">{{ l.pengumumanLabel }}</small>
                </div>
              </div>

              <div class="duo">
                <button class="duo__btn duo__btn--gray" type="button" @click="pantauJuri(l.id)"><ion-icon :icon="eyeOutline" /> Pantau Juri</button>
                <button class="duo__btn duo__btn--blue" type="button" @click="tinjauRekap(l)"><ion-icon :icon="documentTextOutline" /> Ringkasan</button>
              </div>
            </article>

            <!-- Pendaftaran / validasi berkas -->
            <article v-else class="lomba lomba--blue">
              <div class="lomba__top">
                <span class="lomba__cat">{{ l.kategori || 'Lomba' }}</span>
                <span class="status status--blue"><i></i> {{ l.status === 'draf' ? 'Persiapan' : 'Pendaftaran & Validasi Berkas' }}</span>
              </div>
              <h3 class="lomba__title">{{ l.nama }}</h3>
              <p class="lomba__level">{{ l.tingkat }}</p>

              <div class="athlete">
                <span class="athlete__icon"><ion-icon :icon="walkOutline" /></span>
                <div class="athlete__text">
                  <small>Total Peserta Terdaftar</small>
                  <b>{{ l.peserta }} Siswa</b>
                </div>
                <div class="athlete__side" role="button" @click="tinjauRekap(l)">
                  <span class="athlete__pass">{{ l.valid }} Lolos Berkas</span>
                  <small class="athlete__clar">{{ l.menunggu }} menunggu • {{ l.bermasalah }} revisi/ditolak</small>
                </div>
              </div>
            </article>
          </template>

          <!-- Keterlibatan sekolah -->
          <section class="coverage">
            <div class="coverage__head">
              <span class="coverage__icon"><ion-icon :icon="schoolOutline" /></span>
              <div class="coverage__title">
                <b>Analisis Keterlibatan Sekolah</b>
                <small>Distribusi partisipasi sekolah {{ jenjangSingkat || 'semua jenjang' }}</small>
              </div>
              <b class="coverage__percent">{{ coveragePercent }}%</b>
            </div>

            <div class="coverage__row">
              <span>Cakupan Wilayah</span>
              <b>{{ totalInvolved }} dari {{ totalSchools }} Sekolah Terlibat</b>
            </div>
            <div class="coverage__bar">
              <div class="coverage__seg coverage__seg--navy" :style="{ width: negeriWidth + '%' }"></div>
              <div class="coverage__seg coverage__seg--sky" :style="{ width: swastaWidth + '%' }"></div>
            </div>
            <div class="coverage__legend">
              <span><i class="dot dot--navy"></i> Negeri: {{ pct(negeri) }}% ({{ negeri.done }}/{{ negeri.total }})</span>
              <span><i class="dot dot--sky"></i> Swasta: {{ pct(swasta) }}% ({{ swasta.done }}/{{ swasta.total }})</span>
            </div>

            <div class="coverage__note">
              <ion-icon :icon="informationCircleOutline" />
              <p v-if="belumIkut.length">{{ belumIkut.length }} sekolah belum mengirimkan karya: {{ belumIkut.slice(0, 6).join(', ') }}{{ belumIkut.length > 6 ? ', …' : '' }}.</p>
              <p v-else>Semua sekolah terdaftar sudah mengirimkan karya.</p>
            </div>
          </section>
        </div>
      </div>
    </ion-content>
    <PimpinanTabbar />

    <!-- Panel pantau juri -->
    <Teleport to="body">
      <div v-if="panelId !== null" class="panel-juri" role="dialog" aria-modal="true" aria-label="Pantau juri" @click.self="panelId = null">
        <div class="pj">
          <div class="pj__head">
            <div>
              <h2 class="pj__judul">Pantau Juri</h2>
              <p class="pj__sub">Progres penilaian tiap juri</p>
            </div>
            <button type="button" class="pj__tutup" aria-label="Tutup" @click="panelId = null"><ion-icon :icon="closeOutline" /></button>
          </div>
          <div class="pj__pilih">
            <button
              v-for="l in lombaJuri" :key="l.id" type="button" class="pj__chip"
              :class="{ aktif: l.id === panelId }" @click="panelId = l.id"
            >{{ l.nama }}</button>
          </div>
          <div v-if="panelLomba" class="pj__isi">
            <div class="pj__ringkas">
              <span><b>{{ panelLomba.juri.length }}</b> juri</span>
              <span><b>{{ panelLomba.dinilai }}/{{ panelLomba.valid }}</b> karya bernilai akhir</span>
              <span><b>{{ progresLomba(panelLomba) }}%</b> tuntas</span>
            </div>
            <div v-for="j in panelLomba.juri" :key="j.nama" class="pj__juri">
              <div class="pj__baris">
                <b class="pj__nama">{{ j.nama }}</b>
                <span class="pj__status" :class="'pj__status--' + statusJuri(j).nada">{{ statusJuri(j).teks }}</span>
              </div>
              <div class="pj__trek"><div class="pj__isian" :style="{ width: (j.total ? (j.selesai / j.total) * 100 : 0) + '%' }"></div></div>
              <small class="pj__ket">{{ j.total ? `${j.selesai} dari ${j.total} karya sudah dinilai` : 'Belum ada karya valid untuk dinilai' }}</small>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  businessOutline,
  notificationsOutline,
  shieldOutline,
  gridOutline,
  colorPaletteOutline,
  basketballOutline,
  checkboxOutline,
  syncOutline,
  archiveOutline,
  hammerOutline,
  trophyOutline,
  documentTextOutline,
  peopleOutline,
  timerOutline,
  eyeOutline,
  sendOutline,
  walkOutline,
  schoolOutline,
  informationCircleOutline,
  chevronDownOutline,
  flaskOutline,
  closeOutline,
} from 'ionicons/icons';
import PimpinanTabbar from './PimpinanTabbar.vue';
import { usePimpinanAksi } from '../../composables/usePimpinanAksi';
import { ambilDasbor, progresLomba, fmtTanggal, type Dasbor, type LombaPantau, type JuriPantau } from '../../services/pimpinanService';
import { PesanError } from '../../lib/supabase';

const {
  bukaAgenda, bukaNotifikasi, bukaMenuAkun, pilihMenu, pilihRadio, toast, info,
} = usePimpinanAksi();

const dasbor = ref<Dasbor | null>(null);
const memuat = ref(false);
const diperbarui = ref('-');

async function muat(paksa = false) {
  if (memuat.value) return;
  memuat.value = true;
  try {
    dasbor.value = await ambilDasbor(paksa);
    diperbarui.value = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' });
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data lomba.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(() => muat());

function segarkan() {
  muat(true);
}

const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();

/* ---------- Filter kategori & jenjang ---------- */

const SAINS = /riset|inovasi|ilmiah|sains|teknologi|kir|robot|osn/i;
const OLAHRAGA = /o2sn|olahraga|atletik|renang|bulu|pencak|karate|senam/i;
const filters = computed(() => {
  const kat = [...new Set((dasbor.value?.lomba ?? []).map((l) => l.kategori).filter(Boolean))];
  return [
    { key: 'semua', label: 'Semua Lomba', icon: gridOutline },
    ...kat.map((k) => ({
      key: k,
      label: k,
      icon: OLAHRAGA.test(k) ? basketballOutline : SAINS.test(k) ? flaskOutline : colorPaletteOutline,
    })),
  ];
});
const active = ref('semua');

const jenjang = ref('Semua Jenjang');
const jenjangSingkat = computed(() => (jenjang.value === 'Semua Jenjang' ? '' : jenjang.value));

async function pilihJenjang() {
  const p = await pilihRadio('Pilih Jenjang', [
    { label: 'Semua Jenjang', value: 'Semua Jenjang' },
    { label: 'SMA', value: 'SMA' },
    { label: 'SMK', value: 'SMK' },
    { label: 'SLB', value: 'SLB' },
  ]);
  if (p) jenjang.value = p;
}

/* ---------- Kartu lomba ---------- */

type Tahap = 'final' | 'penjurian' | 'awal';
const tahapLomba = (l: LombaPantau): Tahap =>
  l.status === 'selesai' || (l.valid > 0 && l.dinilai >= l.valid) ? 'final' : l.valid > 0 && l.juri.length ? 'penjurian' : 'awal';

function sisaWaktu(iso: string | null) {
  if (!iso) return 'Belum dijadwalkan';
  const jam = Math.round((Date.parse(iso) - Date.now()) / 3600000);
  if (jam < 0) return 'Lewat jadwal';
  if (jam < 48) return `${jam} Jam Tersisa`;
  return `${Math.ceil(jam / 24)} Hari Tersisa`;
}

const lombaTampil = computed(() =>
  (dasbor.value?.lomba ?? [])
    .filter((l) => active.value === 'semua' || l.kategori === active.value)
    .filter((l) => !jenjangSingkat.value || !l.jenjang.length || l.jenjang.includes(jenjangSingkat.value))
    .map((l) => ({
      ...l,
      tahap: tahapLomba(l),
      progres: progresLomba(l),
      tingkat: `${l.jenjang.length ? `Jenjang ${l.jenjang.join(' / ')}` : 'Semua jenjang'}${l.bidang ? ` • ${l.bidang}` : ''}`,
      juriSelesai: l.juri.filter((j) => j.total > 0 && j.selesai >= j.total).length,
      sisa: sisaWaktu(l.pengumuman),
      pengumumanLabel: l.pengumuman ? `Pengumuman: ${fmtTanggal(l.pengumuman)}` : 'Tanggal pengumuman belum diatur',
    }))
    .sort((a, b) => ({ penjurian: 0, awal: 1, final: 2 })[a.tahap] - ({ penjurian: 0, awal: 1, final: 2 })[b.tahap]),
);
type KartuLomba = (typeof lombaTampil.value)[number];

/* ---------- Ringkasan atas ---------- */

const sekolahTampil = computed(() =>
  (dasbor.value?.sekolah ?? []).filter((s) => !jenjangSingkat.value || s.jenjang === jenjangSingkat.value),
);
const hero = computed(() => {
  const d = dasbor.value;
  const s = sekolahTampil.value;
  const aktif = s.filter((x) => x.karya > 0).length;
  return {
    ajang: d?.lombaTotal ?? 0,
    dinilai: d?.karyaValid ? `${Math.round((d.karyaDinilai / d.karyaValid) * 100)}%` : '0%',
    sekolah: s.length ? `${Math.round((aktif / s.length) * 100)}%` : '0%',
  };
});

/* ---------- Keterlibatan sekolah ---------- */

const negeri = computed(() => {
  const s = sekolahTampil.value.filter((x) => x.negeri);
  return { done: s.filter((x) => x.karya > 0).length, total: s.length };
});
const swasta = computed(() => {
  const s = sekolahTampil.value.filter((x) => !x.negeri);
  return { done: s.filter((x) => x.karya > 0).length, total: s.length };
});
const totalSchools = computed(() => negeri.value.total + swasta.value.total);
const totalInvolved = computed(() => negeri.value.done + swasta.value.done);
const coveragePercent = computed(() =>
  totalSchools.value ? ((totalInvolved.value / totalSchools.value) * 100).toFixed(1) : '0.0',
);
const negeriWidth = computed(() => (totalSchools.value ? (negeri.value.done / totalSchools.value) * 100 : 0));
const swastaWidth = computed(() => (totalSchools.value ? (swasta.value.done / totalSchools.value) * 100 : 0));
const pct = (a: { done: number; total: number }) => (a.total ? Math.round((a.done / a.total) * 100) : 0);
const belumIkut = computed(() => sekolahTampil.value.filter((x) => x.karya === 0).map((x) => x.nama));

/* ---------- Aksi (baca-saja) ---------- */

function tinjauRekap(l: KartuLomba) {
  const juri = l.juri.length
    ? l.juri.map((j) => `${j.nama} ${j.selesai}/${j.total}`).join(', ')
    : 'belum ada juri ditugaskan';
  info(
    l.nama,
    [
      `${l.peserta} peserta dari ${l.sekolah} sekolah; ${l.karya} karya terunggah, ${l.valid} valid, ${l.menunggu} menunggu validasi, ${l.bermasalah} revisi/ditolak.`,
      `${l.dinilai} karya bernilai akhir (rata-rata ${l.rata ?? '-'}), ${l.juara} peserta peringkat 1–3.`,
      `Juri: ${juri}.`,
      l.diumumkan ? `${l.diumumkan} hasil sudah diumumkan.` : 'Hasil belum diumumkan.',
    ].join(' '),
  );
}

/* ---------- Panel pantau juri ---------- */

/** Lomba (bukan draf) yang sudah punya juri: yang masih dinilai lebih dulu, yang selesai terakhir. */
const urutJuri = (l: LombaPantau) => (l.status === 'selesai' ? 2 : l.valid > l.dinilai ? 0 : 1);
const lombaJuri = computed(() =>
  (dasbor.value?.lomba ?? [])
    .filter((l) => l.status !== 'draf' && l.juri.length)
    .sort((a, b) => urutJuri(a) - urutJuri(b)),
);
const panelId = ref<number | null>(null);
const panelLomba = computed(() => lombaJuri.value.find((l) => l.id === panelId.value) ?? null);

function statusJuri(j: JuriPantau) {
  if (!j.total) return { teks: 'Menunggu karya', nada: 'abu' };
  if (j.selesai >= j.total) return { teks: 'Selesai', nada: 'hijau' };
  return { teks: 'Sedang menilai', nada: 'kuning' };
}

function pantauJuri(idLomba: number) {
  if (!dasbor.value) return toast('Data lomba belum dimuat. Coba muat ulang.', 'warning');
  if (!lombaJuri.value.some((l) => l.id === idLomba)) return info('Pantau Juri', 'Belum ada juri yang ditugaskan untuk lomba ini.');
  panelId.value = idLomba;
}

function pilihLombaUntukJuri() {
  const pertama = lombaJuri.value[0];
  if (!dasbor.value) return toast('Data lomba belum dimuat. Coba muat ulang.', 'warning');
  if (!pertama) return info('Pantau Juri', 'Belum ada juri yang ditugaskan ke lomba mana pun.');
  pantauJuri(pertama.id);
}

async function bukaBeritaAcara() {
  const daftar = lombaTampil.value.filter((l) => l.tahap === 'final');
  if (!daftar.length) return toast('Belum ada lomba yang penilaiannya tuntas.');
  const p = await pilihMenu('Hasil Lomba', daftar.map((l) => ({ text: `${l.nama} — ${l.status === 'selesai' ? 'diumumkan' : 'menunggu pengumuman'}`, value: String(l.id) })));
  const l = daftar.find((x) => String(x.id) === p);
  if (l) tinjauRekap(l);
}

</script>

<style>
/* Panel pantau juri (di-teleport ke body, jadi tidak scoped) */
.panel-juri {
  position: fixed; inset: 0; z-index: 30000; display: flex; align-items: flex-end; justify-content: center;
  background: rgba(15, 23, 42, 0.45); font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
}
.panel-juri .pj {
  width: 100%; max-width: 560px; max-height: 85vh; display: flex; flex-direction: column;
  padding: 18px 16px calc(env(safe-area-inset-bottom, 0px) + 18px); border-radius: 22px 22px 0 0; background: #fff;
}
.panel-juri .pj__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.panel-juri .pj__judul { margin: 0; font-size: 18px; font-weight: 800; color: #0b2a5b; }
.panel-juri .pj__sub { margin: 2px 0 0; font-size: 12px; color: #64748b; }
.panel-juri .pj__tutup {
  display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; flex: none;
  border: 0; border-radius: 50%; background: #eef2f7; font-size: 22px; color: #334155; cursor: pointer;
}
.panel-juri .pj__pilih { display: flex; gap: 8px; overflow-x: auto; margin: 14px 0 4px; padding-bottom: 4px; scrollbar-width: none; }
.panel-juri .pj__chip {
  flex: none; padding: 8px 14px; border: 1px solid #d5dbe5; border-radius: 999px; background: #fff;
  font: inherit; font-size: 12px; font-weight: 700; color: #434652; white-space: nowrap; cursor: pointer;
}
.panel-juri .pj__chip.aktif { border-color: #0b2a5b; background: #0b2a5b; color: #fff; }
.panel-juri .pj__isi { overflow-y: auto; }
.panel-juri .pj__ringkas {
  display: flex; flex-wrap: wrap; gap: 6px 14px; margin: 8px 0 4px; padding: 10px 12px; border-radius: 12px;
  background: #f4f6f9; font-size: 12px; color: #475569;
}
.panel-juri .pj__ringkas b { color: #003178; }
.panel-juri .pj__juri { padding: 12px 0; border-bottom: 1px solid #eef1f5; }
.panel-juri .pj__juri:last-child { border-bottom: 0; }
.panel-juri .pj__baris { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.panel-juri .pj__nama { font-size: 14px; }
.panel-juri .pj__status { flex: none; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
.panel-juri .pj__status--hijau { background: #d1fae5; color: #047857; }
.panel-juri .pj__status--kuning { background: #fdeab8; color: #7a4f00; }
.panel-juri .pj__status--abu { background: #eef2f7; color: #475569; }
.panel-juri .pj__trek { height: 8px; margin-top: 8px; border-radius: 999px; overflow: hidden; background: #e2e6ec; }
.panel-juri .pj__isian { height: 100%; border-radius: 999px; background: #00639a; }
.panel-juri .pj__ket { display: block; margin-top: 5px; font-size: 11px; color: #64748b; }
</style>

<style scoped>
.pantau-content {
  --background: #f7f9fb;
}

.pantau {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.pantau ion-icon {
  flex-shrink: 0;
}

:where(.pantau) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.pantau) h1, :where(.pantau) h2, :where(.pantau) h3, :where(.pantau) p {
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
  border-bottom: 1px solid #e6e9ee;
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
  gap: 16px;
  padding: 0 14px 24px;
}

/* Hero */
.hero {
  position: relative;
  overflow: hidden;
  padding: 16px;
  border-radius: 0 0 22px 22px;
  background: linear-gradient(135deg, #0d47a1 0%, #003178 100%);
  color: #fff;
  margin: 0 -14px;
}

.hero__mark {
  position: absolute;
  top: 50px;
  right: 24px;
  font-size: 90px;
  color: rgba(255, 255, 255, 0.08);
}

.hero__top {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.hero__pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
}

.hero__pill i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffba38;
}

.hero__period {
  font-size: 11px;
  color: #b0c6ff;
}

.hero__title {
  position: relative;
  margin-top: 14px !important;
  font-size: 24px;
  line-height: 30px;
  font-weight: 800;
}

.hero__text {
  position: relative;
  margin-top: 4px !important;
  font-size: 12px;
  line-height: 17px;
  color: #b0c6ff;
}

.hero__stats {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 10px;
  margin-top: 14px;
}

.hero__stat {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
}

.hero__stat small {
  display: block;
  font-size: 11px;
  color: #b0c6ff;
}

.hero__stat b {
  font-size: 24px;
  line-height: 30px;
  font-weight: 800;
}

.hero__stat b span {
  font-size: 12px;
  font-weight: 500;
  color: #d9e2ff;
}

.hero__stat-gold {
  color: #ffd27a;
}

/* Kategori */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.section-head--title {
  margin: 4px 0 -4px;
}

.section-head__label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #475569;
}

.section-head__link {
  font-size: 12px;
  font-weight: 700;
  color: #003178;
  text-decoration: none;
}

.section-head__title {
  font-size: 17px;
  font-weight: 800;
}

.section-head__sync {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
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
  gap: 8px;
  padding: 10px 16px;
  border: 1px solid #c3c6d4 !important;
  border-radius: 12px;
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

/* Aksi cepat */
.quick {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.quick__item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #e6e9ee !important;
  border-radius: 16px;
  background: #fff !important;
  text-align: left;
}

.quick__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 12px;
  font-size: 22px;
}

.quick__icon--gray {
  background: #e8ecf2;
  color: #003178;
}

.quick__icon--amber {
  background: #fde0b0;
  color: #5b3a00;
}

.quick__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.quick__text b {
  font-size: 14px;
}

.quick__text small {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #64748b;
}

/* Kartu lomba */
.lomba {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 16px;
  border: 1px solid #e6e9ee;
  border-radius: 18px;
  background: #fff;
  overflow: hidden;
}

.lomba--orange::before,
.lomba--blue::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 4px;
}

.lomba--orange::before {
  background: linear-gradient(90deg, #b45309, #f59e0b);
}

.lomba--blue::before {
  background: linear-gradient(90deg, #0d47a1, #4aa8e8);
}

.lomba__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.lomba__cat {
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: #00639a;
}

.lomba__title {
  margin-top: 12px !important;
  font-size: 20px;
  line-height: 26px;
  font-weight: 800;
}

.lomba__level {
  margin-top: 2px !important;
  font-size: 12px;
  color: #64748b;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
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

.status--amber {
  background: #fff1c9;
  color: #92400e;
}

.status--blue {
  background: #dbeafe;
  color: #003178;
}

/* Info grid */
.info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  padding: 12px 14px;
  margin-top: 14px;
  border-radius: 14px;
  background: #f1f4f8;
}

.info__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.info__label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: #475569;
}

.info__label ion-icon {
  font-size: 15px;
  color: #003178;
}

.info__label .info__label-red {
  color: #ba1a1a;
}

.info__value {
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
}

.info__value--sm {
  font-size: 13px;
}

.info__value span {
  font-size: 11px;
  font-weight: 500;
}

.info__green {
  color: #047857;
}

.info__muted {
  color: #64748b;
}

.info__red {
  font-size: 12px;
  color: #ba1a1a;
}

.info__deadline {
  font-size: 18px;
  line-height: 22px;
  font-weight: 800;
  color: #ba1a1a;
}

.info__note {
  font-size: 11px;
  color: #475569;
}

/* Pemenang */
.winner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  margin-top: 12px;
  border: 1px solid #f3d98a;
  border-radius: 14px;
  background: #fff3d6;
}

.winner ion-icon {
  font-size: 22px;
  color: #7a4f00;
}

.winner p {
  font-size: 12px;
  line-height: 17px;
  color: #5b3a00;
}

.winner b {
  font-size: 13px;
  color: #2b1a00;
}

.cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  margin-top: 14px;
  padding: 16px;
  border-radius: 14px;
  background: #003178 !important;
  font-size: 14px;
  font-weight: 700;
  color: #fff !important;
  transition: transform 0.15s ease;
}

.cta:active {
  transform: scale(0.98);
}

.cta ion-icon {
  font-size: 20px;
}

/* Progres */
.progress {
  margin-top: 14px;
}

.progress__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.progress__row b {
  color: #ba1a1a;
}

.progress__track {
  height: 8px;
  margin-top: 6px;
  border-radius: 999px;
  overflow: hidden;
  background: #e2e6ec;
}

.progress__fill {
  height: 100%;
  border-radius: 999px;
  background: #e8710a;
}

.duo {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-top: 12px;
}

.duo__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 700;
}

.duo__btn ion-icon {
  font-size: 18px;
}

.duo__btn--gray {
  background: #e8ecf2 !important;
  color: #191c1e !important;
}

.duo__btn--blue {
  background: #8fcbff !important;
  color: #002b4d !important;
}

/* Atlet */
.athlete {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin-top: 14px;
  border-radius: 14px;
  background: #f1f4f8;
}

.athlete__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  flex: none;
  border-radius: 12px;
  background: #dbeafe;
  font-size: 24px;
  color: #003178;
}

.athlete__text {
  flex: 1;
}

.athlete__text small {
  display: block;
  font-size: 11px;
  color: #475569;
}

.athlete__text b {
  font-size: 16px;
  font-weight: 700;
}

.athlete__side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
}

.athlete__side small {
  font-size: 11px;
  color: #475569;
}

.athlete__pass {
  padding: 3px 10px;
  border: 1px solid #b8e6cb;
  border-radius: 8px;
  background: #e6f7ee;
  font-size: 11px;
  font-weight: 700;
  color: #047857;
}

/* Cakupan */
.coverage {
  padding: 16px;
  border: 1px solid #e6e9ee;
  border-radius: 18px;
  background: #fff;
}

.coverage__head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.coverage__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 12px;
  background: #e8ecf2;
  font-size: 22px;
  color: #003178;
}

.coverage__title {
  flex: 1;
}

.coverage__title b {
  display: block;
  font-size: 15px;
  line-height: 19px;
}

.coverage__title small {
  font-size: 12px;
  color: #64748b;
}

.coverage__percent {
  font-size: 26px;
  font-weight: 800;
  color: #003178;
}

.coverage__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  font-size: 13px;
}

.coverage__row b {
  font-size: 13px;
  color: #003178;
}

.coverage__bar {
  display: flex;
  height: 10px;
  margin-top: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: #e2e6ec;
}

.coverage__seg--navy {
  background: #003178;
}

.coverage__seg--sky {
  background: #4aa8e8;
}

.coverage__legend {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-top: 10px;
  font-size: 12px;
  font-weight: 500;
}

.coverage__legend span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.dot--navy {
  background: #003178;
}

.dot--sky {
  background: #4aa8e8;
}

.coverage__note {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  margin-top: 14px;
  border-radius: 12px;
  background: #eceff3;
}

.coverage__note ion-icon {
  flex: none;
  margin-top: 2px;
  font-size: 18px;
  color: #00639a;
}

.coverage__note p {
  font-size: 12px;
  line-height: 18px;
  color: #475569;
}

.topbar__avatar,
.section-head__sync,
.athlete__side {
  cursor: pointer;
}

.section-head__link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.athlete__clar {
  text-decoration: underline;
}

.spin {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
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
