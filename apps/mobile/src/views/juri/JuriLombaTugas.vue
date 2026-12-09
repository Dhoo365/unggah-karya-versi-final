<template>
  <ion-page>
    <ion-content :fullscreen="true" class="tugas-content">
      <div class="tugas">
        <AppTopbar peran="juri" judul="Lomba Tugas" subjudul="Portal Juri • Kota Manado">
          <template #akhir><AvatarAkun peran="juri" /></template>
        </AppTopbar>

        <div class="body">
          <!-- Profil juri -->
          <section class="profile" role="button" @click="buka(JURI_ROUTES.profil, 'Profil juri')">
            <div class="profile__top">
              <div class="profile__photo">
                <img v-if="juri.photo" class="profile__img" :src="juri.photo" :alt="juri.name" />
                <span v-else class="profile__initial">{{ juri.initial }}</span>
                <i class="profile__badge"></i>
              </div>
              <div class="profile__info">
                <h2 class="profile__name">{{ juri.name }}</h2>
                <b class="profile__role">{{ juri.role }}</b>
                <p class="profile__meta">NIP: {{ juri.nip }}</p>
                <p class="profile__meta">{{ juri.org }}</p>
              </div>
            </div>
            <div class="profile__foot">
              <span class="chip-ok">Pakta Integritas Aktif</span>
              <span class="profile__access"><ion-icon :icon="keyOutline" /> Hak Akses Penuh</span>
            </div>
          </section>

          <!-- Permintaan menjadi juri (harus dijawab lewat sistem) -->
          <section v-if="permintaan.length" class="minta">
            <div class="section-head">
              <h2 class="section-head__title">Permintaan Menjadi Juri</h2>
              <span class="section-head__note section-head__note--orange">{{ permintaan.length }} menunggu jawaban</span>
            </div>
            <article v-for="p in permintaan" :key="p.idPenugasan" class="minta__kartu">
              <span class="minta__lomba"><ion-icon :icon="mailOpenOutline" /> {{ p.lomba }}</span>
              <h3 class="minta__bidang">{{ p.bidang }}</h3>
              <p v-if="p.deskripsiBidang" class="minta__desc">{{ p.deskripsiBidang }}</p>
              <ul class="minta__fakta">
                <li><ion-icon :icon="calendarOutline" /> Penjurian: <b>{{ rentangPenjurian(p) }}</b></li>
                <li v-if="p.jenjang.length"><ion-icon :icon="schoolOutline" /> Jenjang {{ p.jenjang.join(' / ') }}</li>
                <li v-if="p.diminta"><ion-icon :icon="timeOutline" /> Diminta {{ fmtTanggal(p.diminta) }}</li>
              </ul>
              <div class="minta__aksi">
                <button type="button" class="minta__btn minta__btn--tolak" @click="jawab(p, false)"><ion-icon :icon="closeCircleOutline" /> Tidak Bersedia</button>
                <button type="button" class="minta__btn minta__btn--terima" @click="jawab(p, true)"><ion-icon :icon="checkmarkCircleOutline" /> Bersedia</button>
              </div>
            </article>
          </section>

          <!-- Peringatan batas waktu -->
          <section v-if="tenggat" class="deadline" role="button" @click="bukaJadwal">
            <div class="deadline__icon"><ion-icon :icon="alarmOutline" /></div>
            <div class="deadline__text">
              <b class="deadline__title">Jadwal Pengumuman Hasil</b>
              <p class="deadline__desc">Selesaikan dan kunci semua nilai sebelum <b>{{ tenggat.tanggal }}</b>.</p>
            </div>
            <span class="deadline__badge">{{ tenggat.badge }}</span>
          </section>

          <PengumumanTerbaru ke="/juripengumuman" />

          <!-- Rekapitulasi -->
          <section>
            <div class="section-head">
              <h2 class="section-head__title">Rekapitulasi Tugas Juri</h2>
              <span class="section-head__note section-head__note--blue">Tahun Ajaran {{ tahunAjaran }}</span>
            </div>
            <div class="recap">
              <div v-for="r in recap" :key="r.label" class="recap__card" role="button" @click="bukaRekap(r.to)">
                <div class="recap__head">
                  <ion-icon class="recap__icon" :class="'recap__icon--' + r.tone" :icon="r.icon" />
                  <span class="recap__tag" :class="'recap__tag--' + r.tone">{{ r.tag }}</span>
                </div>
                <b class="recap__value" :class="'recap__value--' + r.tone">{{ r.value }}</b>
                <span class="recap__label">{{ r.label }}</span>
              </div>
            </div>
          </section>

          <!-- Cabang lomba -->
          <section>
            <div class="section-head">
              <h2 class="section-head__title">Cabang Lomba Ditugaskan</h2>
              <span class="section-head__note">{{ lombas.length }} Aktif</span>
            </div>
            <label v-if="lombas.length" class="cari">
              <ion-icon :icon="searchOutline" />
              <input v-model="kataCari" type="search" placeholder="Cari lomba, bidang, atau jenjang" />
              <button v-if="kataCari" type="button" class="cari__hapus" aria-label="Hapus pencarian" @click="kataCari = ''">
                <ion-icon :icon="closeCircleOutline" />
              </button>
            </label>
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
          </section>

          <p v-if="!lombas.length" class="kosong">
            {{ permintaan.length ? 'Jawab permintaan di atas untuk mulai menilai.' : 'Belum ada lomba yang ditugaskan kepada Anda. Hubungi admin SIKARYA.' }}
          </p>
          <p v-else-if="!tampil.length" class="kosong">Tidak ada lomba yang cocok dengan "{{ kataCari }}".</p>
          <article v-for="l in tampil" :key="l.title" class="lomba">
            <div class="lomba__top">
              <span class="lomba__tag" :class="'lomba__tag--' + l.tone"><ion-icon :icon="l.tagIcon" /> {{ l.tag }}</span>
              <span class="lomba__status" :class="'lomba__status--' + l.tone"><i></i> {{ l.status }}</span>
            </div>

            <h3 class="lomba__title">{{ l.title }}</h3>
            <p class="lomba__line lomba__line--blue"><ion-icon :icon="l.lineIcon" /> {{ l.line }}</p>
            <p class="lomba__line"><ion-icon :icon="calendarOutline" /> Penjurian: {{ l.penjurian }}</p>
            <p class="lomba__line" :class="{ 'lomba__line--link': l.docJenis }" @click="l.docJenis && bukaDokumen(l.docJenis)">
              <ion-icon :icon="documentTextOutline" /> {{ l.doc }}
            </p>

            <div class="progress">
              <div class="progress__head">
                <span class="progress__label">Progres Penilaian Juri</span>
                <b class="progress__value">{{ l.done }} / {{ l.total }} Peserta ({{ percent(l) }}%)</b>
              </div>
              <div class="progress__track">
                <div class="progress__fill" :class="'progress__fill--' + l.tone" :style="{ width: percent(l) + '%' }"></div>
              </div>
              <div class="progress__foot">
                <small class="progress__left">{{ l.left }}</small>
                <small class="progress__note" :class="'progress__note--' + l.noteTone">{{ l.note }}</small>
              </div>
            </div>

            <button class="lomba__cta" type="button" @click="bukaAntrean(l.key)">
              <ion-icon :icon="l.ctaIcon" /> Buka Antrean Karya Peserta
            </button>
          </article>

          <!-- Instruksi -->
          <section class="info">
            <h2 class="info__title"><ion-icon :icon="megaphoneOutline" /> Instruksi Tim Teknis SIKARYA Sulut</h2>
            <p class="info__text">
              Nilai setiap karya diisi per kriteria sesuai rubrik yang dikunci admin. Simpan sebagai draf bila belum
              selesai, lalu kunci nilai final. Nilai akhir peserta adalah rata-rata skor semua juri di bidang tersebut
              dan baru tampil ke peserta setelah diumumkan admin.
            </p>
            <div class="info__foot">
              <span class="info__org">Sekretariat Dikda Sulut</span>
              <a class="info__link" href="#" @click.prevent="bukaDokumen('panduan-rubrik')">Unduh Panduan Rubrik PDF</a>
            </div>
          </section>
        </div>
      </div>
    </ion-content>

    <juri-tabbar/>
  </ion-page>
</template>

<script setup lang="ts">
import PengumumanTerbaru from '../../components/PengumumanTerbaru.vue';
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { ref, computed, reactive } from 'vue';
import { IonPage, IonContent, IonIcon, useIonRouter, onIonViewWillEnter } from '@ionic/vue';
import {
  hammerOutline,
  notificationsOutline,
  keyOutline,
  alarmOutline,
  clipboardOutline,
  checkmarkCircleOutline,
  timeOutline,
  checkmarkOutline,
  ribbonOutline,
  colorPaletteOutline,
  schoolOutline,
  constructOutline,
  documentTextOutline,
  playCircleOutline,
  listOutline,
  megaphoneOutline,
  flaskOutline,
  mailOpenOutline,
  calendarOutline,
  closeCircleOutline,
  searchOutline,
} from 'ionicons/icons';

import JuriTabbar from './JuriTabbar.vue';
import { useJuriAksi, JURI_ROUTES } from '../../composables/useJuriAksi';
import { ambilAkunJuri, ambilAntrean, ambilTugasJuri, tanggapiPenugasan, inisialJuri, type KaryaJuri } from '../../services/juriService';
import { fmtTanggal } from '../../lib/tanggal';
import { PesanError } from '../../lib/supabase';

const ionRouter = useIonRouter();
const { bukaNotifikasi, bukaJadwal, bukaDokumen, buka, toast, pastikanPakta, konfirmasi, formAlert, jalankan } = useJuriAksi();

const juri = reactive({
  name: '',
  role: 'Dewan Juri',
  nip: '-',
  org: '',
  initial: '',
  photo: '',
});

const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();

type Tugas = Awaited<ReturnType<typeof ambilTugasJuri>>[number];
const tugas = ref<Tugas[]>([]);
const karya = ref<KaryaJuri[]>([]);
let paktaDitanya = false;

async function muat() {
  try {
    const [a, t, k] = await Promise.all([ambilAkunJuri(), ambilTugasJuri(), ambilAntrean()]);
    Object.assign(juri, {
      name: a.nama,
      role: a.peran || 'Dewan Juri',
      nip: a.nomor || '-',
      org: [a.instansi, a.bidangKeahlian].filter(Boolean).join(' • ') || 'Dewan Juri SIKARYA',
      initial: inisialJuri(a.nama),
    });
    tugas.value = t;
    karya.value = k;
    if (!a.paktaDisetujui && !paktaDitanya) {
      paktaDitanya = true;
      pastikanPakta();
    }
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data juri.', 'danger');
  }
}

onIonViewWillEnter(muat);

/* ---------- Permintaan menjadi juri ---------- */

const permintaan = computed(() => tugas.value.filter((t) => t.kesediaan === 'menunggu' && t.status !== 'selesai'));
/** Hanya penugasan yang sudah disetujui juri yang menjadi tugas menilai. */
const tugasAktif = computed(() => tugas.value.filter((t) => t.kesediaan === 'diterima'));

function rentangPenjurian(t: { mulaiPenjurian: string | null; selesaiPenjurian: string | null }) {
  if (!t.mulaiPenjurian) return 'Belum dijadwalkan';
  return t.selesaiPenjurian && t.selesaiPenjurian !== t.mulaiPenjurian
    ? `${fmtTanggal(t.mulaiPenjurian, true)} – ${fmtTanggal(t.selesaiPenjurian, true)}`
    : fmtTanggal(t.mulaiPenjurian);
}

async function jawab(p: Tugas, bersedia: boolean) {
  let alasan = '';
  if (bersedia) {
    const ok = await konfirmasi(
      'Bersedia menjadi juri?',
      `Anda akan menilai ${p.bidang} — ${p.lomba} pada jadwal penjurian ${rentangPenjurian(p)}. Karya akan muncul di menu Antrean.`,
      'Saya Bersedia',
    );
    if (!ok) return;
  } else {
    const d = await formAlert(
      'Tidak Bersedia',
      [{ name: 'alasan', type: 'textarea', placeholder: 'Alasan, mis. bentrok jadwal / di luar bidang keahlian' }],
      'Kirim',
      (v) => ((v.alasan ?? '').trim().length < 5 ? 'Tuliskan alasan minimal 5 karakter.' : ''),
    );
    if (!d) return;
    alasan = d.alasan.trim();
  }
  const r = await jalankan(
    'Mengirim jawaban...',
    () => tanggapiPenugasan(p.idPenugasan, bersedia, alasan),
    bersedia ? 'Terima kasih, Anda terdaftar sebagai juri bidang ini.' : 'Jawaban dikirim ke admin.',
  );
  if (r) await muat();
}

const selesai = computed(() => karya.value.filter((k) => k.final).length);
const recap = computed(() => {
  const total = karya.value.length;
  const pct = total ? Math.round((selesai.value / total) * 100) : 0;
  return [
    { label: 'Total Karya', value: total, tag: 'Beban', tone: 'blue', icon: clipboardOutline, to: JURI_ROUTES.antrean },
    { label: 'Selesai', value: selesai.value, tag: `${pct}%`, tone: 'green', icon: checkmarkCircleOutline, to: JURI_ROUTES.riwayat },
    { label: 'Belum Nilai', value: total - selesai.value, tag: 'Wajib', tone: 'orange', icon: timeOutline, to: JURI_ROUTES.antrean },
  ];
});

/** Tanggal pengumuman terdekat dari lomba yang masih berjalan. */
const tenggat = computed(() => {
  const t = tugasAktif.value
    .filter((x) => x.status !== 'selesai' && x.pengumuman)
    .map((x) => x.pengumuman as string)
    .sort()[0];
  if (!t) return null;
  const d = new Date(t);
  const hari = Math.ceil((d.getTime() - Date.now()) / 86400000);
  return {
    tanggal: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' }),
    badge: hari < 0 ? 'Lewat' : hari === 0 ? 'Hari Ini' : `${hari} Hari Lagi`,
  };
});

const SAINS = /riset|inovasi|ilmiah|sains|teknologi|kir|robot/i;
const STATUS_LOMBA: Record<string, string> = {
  draf: 'Persiapan', dibuka: 'Pendaftaran & Penjurian', ditutup: 'Penjurian Berlangsung', selesai: 'Selesai',
};

const lombas = computed(() => {
  const grup = new Map<number, Tugas[]>();
  for (const t of tugasAktif.value) grup.set(t.idLomba, [...(grup.get(t.idLomba) ?? []), t]);
  return [...grup.entries()].map(([idLomba, daftar], i) => {
    const t0 = daftar[0];
    const milik = karya.value.filter((k) => k.idLomba === idLomba);
    const done = milik.filter((k) => k.final).length;
    const sains = SAINS.test(`${t0.lomba} ${t0.kategori}`);
    const rubrikSiap = daftar.every((d) => d.rubrikTerkunci);
    return {
      key: String(idLomba),
      filter: t0.lomba.length > 24 ? `${t0.lomba.slice(0, 22)}…` : t0.lomba,
      tag: t0.kategori || 'Lomba',
      tagIcon: sains ? flaskOutline : i % 2 ? colorPaletteOutline : ribbonOutline,
      tone: i % 2 ? 'amber' : 'blue',
      status: STATUS_LOMBA[t0.status] ?? 'Penjurian',
      title: t0.lomba,
      lineIcon: sains ? constructOutline : schoolOutline,
      line: t0.jenjang.length ? `Jenjang ${t0.jenjang.join(' / ')}` : 'Semua jenjang',
      penjurian: rentangPenjurian(t0),
      doc: `Bidang: ${daftar.map((d) => d.bidang).join(', ')}${rubrikSiap ? '' : ' • rubrik belum dikunci'}`,
      docJenis: null as null,
      done,
      total: milik.length,
      left: milik.length ? `Sisa ${milik.length - done} karya` : 'Belum ada karya valid',
      note: rubrikSiap ? 'Rubrik Siap' : 'Menunggu Rubrik',
      noteTone: rubrikSiap ? 'green' : 'orange',
      ctaIcon: sains ? listOutline : playCircleOutline,
    };
  });
});

const filters = computed(() => [{ key: 'semua', label: 'Semua Lomba' }, ...lombas.value.map((l) => ({ key: l.key, label: l.filter }))]);
const active = ref('semua');
const kataCari = ref('');
const tampil = computed(() => {
  const q = kataCari.value.trim().toLowerCase();
  return lombas.value.filter(
    (l) =>
      (active.value === 'semua' || l.key === active.value) &&
      (!q || [l.title, l.tag, l.doc, l.line, l.status].join(' ').toLowerCase().includes(q)),
  );
});

const percent = (l: { done: number; total: number }) => (l.total ? Math.round((l.done / l.total) * 100) : 0);

function bukaAntrean(idLomba: string) {
  ionRouter.navigate(`${JURI_ROUTES.antrean}?lomba=${idLomba}`, 'forward', 'push');
}

function bukaRekap(to: string) {
  buka(to);
}

</script>

<style scoped>
.tugas-content {
  --background: #f7f9fb;
}

.tugas {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.tugas ion-icon {
  flex-shrink: 0;
}

:where(.tugas) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.tugas) h1, :where(.tugas) h2, :where(.tugas) h3, :where(.tugas) p {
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
  gap: 10px;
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

.topbar__row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.topbar__title {
  font-size: 20px;
  line-height: 24px;
  font-weight: 800;
  color: #0d47a1;
}

.topbar__city {
  padding: 1px 8px;
  border-radius: 6px;
  background: #d9e2ff;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: #0d47a1;
}

.topbar__subtitle {
  font-size: 12px;
  line-height: 16px;
  color: #434652;
}

.topbar__bell {
  position: relative;
  display: flex;
  font-size: 26px;
  color: #434652;
}

.topbar__dot {
  position: absolute;
  top: 0;
  right: 2px;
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

/* Profil */
.profile {
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.profile__top {
  display: flex;
  align-items: center;
  gap: 14px;
}

.profile__photo {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  flex: none;
  border-radius: 50%;
  background: linear-gradient(135deg, #f59e0b, #0d47a1);
  border: 2px solid #0d47a1;
}

.profile__img {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
}

.profile__initial {
  font-size: 20px;
  font-weight: 800;
  color: #fff;
}

.profile__badge {
  position: absolute;
  right: -2px;
  bottom: -2px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #ffba38;
  border: 2px solid #fff;
}

.profile__name {
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
}

.profile__role {
  display: block;
  font-size: 13px;
  color: #0d47a1;
}

.profile__meta {
  font-size: 12px;
  line-height: 17px;
  color: #434652;
}

.profile__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e0e3e5;
}

.chip-ok {
  padding: 6px 16px;
  border-radius: 999px;
  background: #d1fae5;
  font-size: 12px;
  font-weight: 700;
  color: #065f46;
}

.profile__access {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #737783;
}

.profile__access ion-icon {
  font-size: 18px;
}

/* Deadline */
.deadline {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #f3d98a;
  border-radius: 14px;
  background: #fff3cd;
}

.deadline__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 10px;
  background: #ffe9a8;
  font-size: 22px;
  color: #92400e;
}

.deadline__text {
  flex: 1;
}

.deadline__title {
  display: block;
  font-size: 13px;
  color: #7a3e00;
}

.deadline__desc {
  font-size: 12px;
  line-height: 17px;
  color: #7a3e00;
}

.deadline__badge {
  flex: none;
  padding: 4px 10px;
  border-radius: 999px;
  background: #f59e0b;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}

/* Section head */
.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.section-head__title {
  font-size: 17px;
  font-weight: 700;
}

.section-head__note {
  font-size: 13px;
  color: #737783;
}

.section-head__note--blue {
  font-size: 12px;
  font-weight: 600;
  color: #0d47a1;
}

/* Rekap */
.recap {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.recap__card {
  display: flex;
  flex-direction: column;
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 14px;
  background: #fff;
}

.recap__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 24px;
}

.recap__icon {
  font-size: 22px;
}

.recap__icon--blue {
  color: #0d47a1;
}

.recap__icon--green {
  color: #047857;
}

.recap__icon--orange {
  color: #b45309;
}

.recap__tag {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
}

.recap__tag--blue {
  background: transparent;
  font-weight: 500;
  color: #434652;
}

.recap__tag--green {
  background: #d1fae5;
  color: #047857;
}

.recap__tag--orange {
  background: #ffdad6;
  color: #93000a;
}

.recap__value {
  margin-top: 12px;
  font-size: 24px;
  line-height: 1;
  font-weight: 800;
}

.recap__value--green {
  color: #0d47a1;
}

.recap__value--orange {
  color: #b45309;
}

.recap__label {
  margin-top: 6px;
  font-size: 12px;
  color: #434652;
}

/* Pencarian */
.cari { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; padding: 0 12px; height: 44px; border: 1px solid #c3c6d4; border-radius: 12px; background: #fff; }
.cari:focus-within { border-color: #003178; box-shadow: 0 0 0 3px rgba(0, 49, 120, 0.12); }
.cari > ion-icon { flex: none; font-size: 18px; color: #737783; }
.cari input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font-size: 14px; color: #191c1e; }
.cari input::-webkit-search-cancel-button { display: none; }
.cari__hapus { display: flex; padding: 0; border: 0 !important; background: transparent !important; color: #737783; font-size: 18px; }

/* Filters */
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
  max-width: 140px;
  padding: 10px 18px;
  border: 1px solid #c3c6d4 !important;
  border-radius: 10px;
  background: #fff !important;
  font-size: 13px;
  font-weight: 500;
  line-height: 15px;
  text-align: center;
  color: #191c1e;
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

/* Kartu lomba */
.lomba {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.lomba__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.lomba__tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 700;
}

.lomba__tag--blue {
  background: #d9e2ff;
  color: #001a6e;
}

.lomba__tag--amber {
  background: #ffe9b8;
  color: #7a3e00;
}

.lomba__tag ion-icon {
  font-size: 15px;
}

.lomba__status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.lomba__status i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.lomba__status--blue {
  background: #d1fae5;
  color: #047857;
}

.lomba__status--amber {
  background: #fff1c9;
  color: #7a3e00;
}

.lomba__title {
  font-size: 18px;
  line-height: 24px;
  font-weight: 800;
}

.lomba__line {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: #434652;
}

.lomba__line ion-icon {
  font-size: 18px;
}

.lomba__line--blue {
  color: #00639a;
}

.lomba__line--blue ion-icon {
  color: #00639a;
}

.profile,
.deadline,
.recap__card,
.lomba__line--link {
  cursor: pointer;
}

.recap__card:active,
.profile:active {
  opacity: 0.8;
}

.lomba__line--link {
  text-decoration: underline;
  text-decoration-color: #c3c6d4;
}

/* Progres */
.progress {
  padding: 12px;
  margin-top: 4px;
  border: 1px solid #e0e3e5;
  border-radius: 12px;
  background: #f2f4f6;
}

.progress__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.progress__label {
  font-size: 13px;
  color: #434652;
}

.progress__value {
  font-size: 14px;
  color: #003178;
}

.progress__track {
  height: 8px;
  margin: 10px 0 8px;
  border-radius: 999px;
  overflow: hidden;
  background: #dfe3e8;
}

.progress__fill {
  height: 100%;
  border-radius: 999px;
}

.progress__fill--blue {
  background: #003178;
}

.progress__fill--amber {
  background: #0a6aa8;
}

.progress__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.progress__left {
  font-size: 11px;
  color: #737783;
}

.progress__note {
  font-size: 11px;
  font-weight: 700;
}

.progress__note--orange {
  color: #b45309;
}

.progress__note--green {
  color: #047857;
}

/* CTA */
.lomba__cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  margin-top: 6px;
  padding: 16px;
  border-radius: 12px;
  background: #003178 !important;
  font-size: 15px;
  font-weight: 700;
  color: #fff !important;
  transition: transform 0.15s ease;
}

.lomba__cta:active {
  transform: scale(0.98);
}

.lomba__cta ion-icon {
  font-size: 22px;
}

/* Instruksi */
.info {
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.info__title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 15px;
  font-weight: 700;
  color: #003178;
}

.info__title ion-icon {
  font-size: 20px;
}

.info__text {
  margin-top: 12px !important;
  font-size: 13px;
  line-height: 22px;
  color: #434652;
}

.info__foot {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e0e3e5;
}

.info__org {
  font-size: 12px;
  line-height: 18px;
  color: #434652;
}

.info__link {
  max-width: 130px;
  font-size: 12px;
  line-height: 18px;
  color: #0d47a1;
  text-decoration: underline;
}

/* === Perbaikan ukuran tombol (otomatis) === */
.filters__item { max-width: none; white-space: nowrap; }
.kosong {
  margin: 8px 0 16px;
  padding: 16px;
  border-radius: 12px;
  border: 1px dashed #c3c6d4;
  text-align: center;
  font-size: 13px;
  color: #64748b;
}
/* Permintaan menjadi juri */
.minta { display: flex; flex-direction: column; gap: 10px; }
.section-head__note--orange { background: #fff1c9 !important; color: #7a3e00 !important; }
.minta__kartu { display: flex; flex-direction: column; gap: 8px; padding: 16px; border: 1.5px solid #f3d98a; border-radius: 16px; background: #fffbf0; }
.minta__lomba { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: #7a3e00; }
.minta__bidang { font-size: 18px; line-height: 24px; font-weight: 800; color: #191c1e; }
.minta__desc { font-size: 12px; line-height: 18px; color: #434652; }
.minta__fakta { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; font-size: 12px; color: #434652; }
.minta__fakta li { display: flex; align-items: center; gap: 6px; }
.minta__aksi { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 4px; }
.minta__btn { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 12px; border-radius: 12px; font-size: 13px; font-weight: 700; }
.minta__btn ion-icon { font-size: 18px; }
.minta__btn--tolak { border: 1px solid #f1b4b4 !important; background: #fff !important; color: #b42318 !important; }
.minta__btn--terima { background: #047857 !important; color: #fff !important; }
</style>
