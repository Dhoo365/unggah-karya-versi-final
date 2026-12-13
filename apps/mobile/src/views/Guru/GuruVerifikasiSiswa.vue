<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar class="topbar">
        <ion-buttons slot="start">
          <ion-button aria-label="Kembali" @click="kembali(GURU_ROUTES.beranda)">
            <ion-icon slot="icon-only" :icon="arrowBack" />
          </ion-button>
        </ion-buttons>
        <div class="topbar__title">
          <h1>Verifikasi Akun Siswa</h1>
          <p>{{ sekolah || 'Sekolah Anda' }} <i class="dot" /> SIKARYA</p>
        </div>
        <ion-buttons slot="end">
          <ion-button aria-label="Muat ulang" @click="muat()"><ion-icon slot="icon-only" :icon="refreshOutline" /></ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="page">
      <ion-refresher slot="fixed" @ionRefresh="muatUlang">
        <ion-refresher-content />
      </ion-refresher>

      <div class="wrap">
        <!-- Ringkasan -->
        <section class="period">
          <div class="period__icon"><ion-icon :icon="peopleOutline" /></div>
          <div>
            <strong>{{ daftar.length }} pendaftar menunggu</strong>
            <p>Periksa identitas &amp; kartu pelajar sebelum menyetujui</p>
          </div>
          <span v-if="jumlahPerbaikan" class="period__badge">{{ jumlahPerbaikan }} perbaikan</span>
        </section>

        <!-- Akun guru belum aktif -->
        <div v-if="!guruAktif && !memuat" class="alert" role="alert">
          <ion-icon :icon="warningOutline" />
          <div>
            <b>Akun guru Anda belum disetujui</b>
            <p>Verifikasi siswa dapat dilakukan setelah akun Anda disetujui admin.</p>
          </div>
        </div>

        <KotakCari v-if="daftar.length" v-model="cari" placeholder="Cari nama, NISN, atau kelas siswa..." class="cari" />

        <p v-if="memuat" class="empty sk-memuat">Memuat pendaftar...</p>

        <TransitionGroup name="list">
          <article v-for="s in daftarTampil" :key="s.id" class="card" :class="{ 'card--ulang': s.pernahDiperbaiki }">
            <div class="card__status">
              <span class="pill" :class="s.pernahDiperbaiki ? 'pill--ulang' : 'pill--menunggu'">
                <ion-icon :icon="s.pernahDiperbaiki ? refreshOutline : hourglassOutline" />
                {{ s.pernahDiperbaiki ? 'Perbaikan Dikirim' : 'Pendaftar Baru' }}
              </span>
              <span class="date"><ion-icon :icon="timeOutline" /> {{ formatTanggal(s.pernahDiperbaiki ? s.diperbaruiPada : s.didaftarPada) }}</span>
            </div>

            <div class="card__title">
              <h3>{{ s.nama }}</h3>
            </div>

            <p class="meta"><ion-icon :icon="idCardOutline" /> NISN {{ s.nisn }}</p>
            <p class="meta meta--muted">
              <ion-icon :icon="schoolOutline" /> {{ [s.jenjang, s.kelas && `Kelas ${s.kelas}`].filter(Boolean).join(' • ') || '-' }}
            </p>
            <p class="meta meta--muted"><ion-icon :icon="mailOutline" /> {{ s.email || '-' }}</p>
            <p v-if="s.wa" class="meta meta--muted"><ion-icon :icon="logoWhatsapp" /> {{ s.wa }}</p>

            <div v-if="s.catatanSiswa" class="quote">
              <b>Tanggapan siswa:</b>
              <p>"{{ s.catatanSiswa }}"</p>
            </div>

            <div class="file">
              <ion-icon :icon="attachOutline" />
              <span class="file__name">{{ s.namaKartuPelajar || 'Kartu pelajar belum diunggah' }}</span>
              <button v-if="s.kartuPelajar" class="file__btn" type="button" @click="lihatKartu(s)">
                <ion-icon :icon="eyeOutline" /> Lihat
              </button>
            </div>

            <div class="btnrow">
              <button class="btn-green" type="button" :disabled="sibuk" @click="setujui(s)">
                <ion-icon :icon="checkmarkCircleOutline" /> Setujui
              </button>
              <button class="btn-soft" type="button" :disabled="sibuk" @click="mintaPerbaikan(s)">
                <ion-icon :icon="createOutline" /> Minta Perbaikan
              </button>
            </div>
            <button class="btn-tolak" type="button" :disabled="sibuk" @click="tolak(s)">
              <ion-icon :icon="closeCircleOutline" /> Tolak Pendaftaran
            </button>
          </article>
        </TransitionGroup>

        <p v-if="!memuat && daftar.length && !daftarTampil.length" class="empty">
          Tidak ada pendaftar yang cocok dengan “{{ cari.trim() }}”.
        </p>
        <p v-if="!memuat && guruAktif && !daftar.length" class="empty">
          Tidak ada pendaftar yang menunggu verifikasi. 🎉
        </p>

        <p class="note">
          <ion-icon :icon="informationCircleOutline" />
          Hanya siswa yang mendaftar dengan sekolah yang sama dengan Anda yang tampil di sini. Setiap keputusan
          tercatat atas nama Anda dan terlihat oleh siswa.
        </p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import KotakCari from '../../components/KotakCari.vue';
import {
  IonPage, IonHeader, IonToolbar, IonContent, IonButtons, IonButton, IonIcon,
  IonRefresher, IonRefresherContent, onIonViewWillEnter,
} from '@ionic/vue';
import {
  arrowBack, refreshOutline, peopleOutline, warningOutline, hourglassOutline, timeOutline, idCardOutline,
  schoolOutline, mailOutline, logoWhatsapp, attachOutline, eyeOutline, checkmarkCircleOutline, createOutline,
  closeCircleOutline, informationCircleOutline,
} from 'ionicons/icons';
import { useGuruAksi, GURU_ROUTES } from '../../composables/useGuruAksi';
import {
  ambilSiswaMenunggu, verifikasiAkunSiswa, ambilUrlKartuPelajar, ambilAkunGuru,
  type PendaftarSiswa,
} from '../../services/guruService';

const { kembali, konfirmasi, formAlert, jalankan, toast, bukaUrl } = useGuruAksi();

const daftar = ref<PendaftarSiswa[]>([]);
const cari = ref('');
const daftarTampil = computed(() => {
  const q = cari.value.trim().toLowerCase();
  return daftar.value.filter((s) => !q || [s.nama, s.nisn, s.kelas, s.jenjang, s.email].some((x) => (x ?? '').toLowerCase().includes(q)));
});
const sekolah = ref('');
const guruAktif = ref(true);
const memuat = ref(true);
const sibuk = ref(false);

const jumlahPerbaikan = computed(() => daftar.value.filter((s) => s.pernahDiperbaiki).length);

const formatTanggal = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-';

async function muat() {
  memuat.value = true;
  try {
    const akun = await ambilAkunGuru();
    sekolah.value = akun.sekolah;
    guruAktif.value = akun.status === 'disetujui';
    daftar.value = guruAktif.value ? await ambilSiswaMenunggu() : [];
  } catch (e) {
    console.error(e);
    toast('Gagal memuat pendaftar. Periksa koneksi internet.', 'danger');
  } finally {
    memuat.value = false;
  }
}

async function muatUlang(e: CustomEvent) {
  await muat();
  (e.target as HTMLIonRefresherElement).complete();
}

onIonViewWillEnter(muat);

async function lihatKartu(s: PendaftarSiswa) {
  if (!s.kartuPelajar) return;
  const url = await jalankan('Membuka kartu pelajar...', () => ambilUrlKartuPelajar(s.kartuPelajar!));
  if (url) bukaUrl(url);
}

async function putuskan(s: PendaftarSiswa, keputusan: 'aktif' | 'perbaikan' | 'ditolak', catatan: string, batasHari = 3) {
  sibuk.value = true;
  const pesan = { aktif: 'Akun siswa disetujui.', perbaikan: 'Permintaan perbaikan terkirim ke siswa.', ditolak: 'Pendaftaran ditolak.' };
  const r = await jalankan('Menyimpan keputusan...', () => verifikasiAkunSiswa(s.id, keputusan, catatan, batasHari), pesan[keputusan]);
  sibuk.value = false;
  if (r) daftar.value = daftar.value.filter((x) => x.id !== s.id);
}

async function setujui(s: PendaftarSiswa) {
  const ok = await konfirmasi(
    'Setujui akun siswa?',
    `${s.nama} (NISN ${s.nisn}) akan bisa mengikuti lomba dan mengunggah karya.`,
    'Setujui',
  );
  if (ok) await putuskan(s, 'aktif', '');
}

async function mintaPerbaikan(s: PendaftarSiswa) {
  const isian = await formAlert(
    'Minta Perbaikan Data',
    [
      { name: 'catatan', type: 'textarea', placeholder: 'Apa yang perlu diperbaiki? (mis. kartu pelajar buram, kelas salah)' },
      { name: 'hari', type: 'number', placeholder: 'Batas waktu (hari)', value: '3', attributes: { min: 1, max: 14 } },
    ],
    'Kirim',
    (d) => {
      if ((d.catatan ?? '').trim().length < 5) return 'Catatan minimal 5 karakter.';
      const h = Number(d.hari);
      return h >= 1 && h <= 14 ? '' : 'Batas waktu 1–14 hari.';
    },
    `${s.nama} akan diminta memperbaiki data dan mengirim ulang.`,
  );
  if (isian) await putuskan(s, 'perbaikan', isian.catatan.trim(), Number(isian.hari));
}

async function tolak(s: PendaftarSiswa) {
  const isian = await formAlert(
    'Tolak Pendaftaran',
    [{ name: 'catatan', type: 'textarea', placeholder: 'Alasan penolakan (akan dibaca siswa)' }],
    'Tolak',
    (d) => ((d.catatan ?? '').trim().length < 5 ? 'Alasan minimal 5 karakter.' : ''),
    `Pendaftaran ${s.nama} akan ditolak. Siswa perlu mendaftar ulang.`,
  );
  if (isian) await putuskan(s, 'ditolak', isian.catatan.trim());
}
</script>

<style scoped>
.cari { margin: 14px 0 4px; }
.ion-page {
  color: var(--ink);
  color-scheme: light;
  --navy: #0b2f7a;
  --green: #0f9d6b;
  --green-bg: #dcf5ea;
  --red: #b3171c;
  --red-bg: #fdecec;
  --amber-bg: #fdf1c4;
  --line: #dfe5ee;
  --ink: #0f172a;
  --muted: #64748b;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}
.page { --background: #f1f4f9; }
.wrap { padding: 12px 14px 24px; color: var(--ink); }
.dot { display: inline-block; width: 4px; height: 4px; margin: 0 3px; border-radius: 50%; background: currentColor; vertical-align: middle; }
button { font: inherit; cursor: pointer; }
button:disabled { opacity: 0.6; cursor: default; }
button:focus-visible { outline: 2px solid var(--navy); outline-offset: 2px; }

.topbar { --background: #fff; --color: var(--navy); --border-width: 0; padding: 4px 0; }
.topbar__title { padding: 0 4px; }
.topbar__title h1 { margin: 0; font-size: 18px; font-weight: 800; color: var(--navy); line-height: 1.2; }
.topbar__title p { margin: 2px 0 0; font-size: 11px; color: #3b6fb6; }

.period { display: flex; align-items: center; gap: 12px; padding: 10px 12px; background: #fff; border: 1px solid #cdd5e1; border-radius: 12px; }
.period__icon { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 9px; background: #dbe7fb; color: var(--navy); font-size: 20px; flex: none; }
.period strong { font-size: 13px; font-weight: 700; }
.period p { margin: 1px 0 0; font-size: 12px; color: #475569; }
.period__badge { margin-left: auto; padding: 3px 12px; border-radius: 12px; background: var(--amber-bg); color: #7a4b00; font-size: 12px; font-weight: 700; white-space: nowrap; }

.card { margin-top: 14px; padding: 14px; background: #fff; border: 1px solid var(--line); border-radius: 14px; }
.card--ulang { border: 2px solid #ecd37a; }
.card__status { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 700; line-height: 1.25; }
.pill ion-icon { flex: none; font-size: 13px; }
.pill--menunggu { background: #dbe7fb; color: #0b4fa6; }
.pill--ulang { background: var(--amber-bg); color: #7a4b00; border: 1px solid #ecd37a; }
.date { display: inline-flex; align-items: center; gap: 4px; flex: none; font-size: 12px; color: #475569; }

.card__title { margin: 12px 0 6px; }
.card__title h3 { margin: 0; font-size: 16.5px; font-weight: 800; line-height: 1.3; }
.meta { display: flex; align-items: center; gap: 6px; margin: 6px 0 0; font-size: 12.5px; min-width: 0; overflow-wrap: anywhere; }
.meta ion-icon { flex: none; color: #2a6fd1; font-size: 16px; }
.meta--muted { color: #475569; }

.quote { margin-top: 12px; padding: 10px 12px; border-left: 3px solid #ecd37a; border-radius: 6px; background: #fffbea; font-size: 12.5px; }
.quote b { font-weight: 800; color: #7a4b00; }
.quote p { margin: 4px 0 0; line-height: 1.5; font-style: italic; color: #334155; }

.file { display: flex; align-items: center; gap: 8px; margin-top: 12px; padding: 10px 12px; background: #eef1f6; border: 1px solid var(--line); border-radius: 10px; font-size: 12px; color: #334155; }
.file > ion-icon { flex: none; }
.file__name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.file__btn { display: inline-flex; align-items: center; gap: 4px; flex: none; padding: 6px 10px; border: 0; border-radius: 8px; background: #d8e8fb; color: #0b4fa6; font-size: 12px; font-weight: 700; }

.btnrow { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.btnrow button { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 6px 10px; border-radius: 10px; font-size: 12.5px; font-weight: 700; line-height: 1.2; }
.btn-green { border: 0; background: var(--green); color: #fff; }
.btn-soft { border: 0; background: #d8e8fb; color: #0b4fa6; }
.btn-tolak { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; min-height: 42px; margin-top: 10px; border: 1px solid #efb4b6; border-radius: 10px; background: var(--red-bg); color: var(--red); font-size: 12.5px; font-weight: 700; }

.alert { display: flex; gap: 10px; margin-top: 14px; padding: 12px; border: 1px solid #efb4b6; border-radius: 10px; background: var(--red-bg); color: var(--red); }
.alert > ion-icon { flex: none; font-size: 20px; margin-top: 1px; }
.alert b { font-size: 12.5px; font-weight: 800; }
.alert p { margin: 4px 0 0; font-size: 12.5px; line-height: 1.5; }

.empty { margin: 18px 0; text-align: center; font-size: 13px; color: var(--muted); }
.note { display: flex; gap: 8px; margin: 16px 2px 0; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: #e9eef6; font-size: 12px; line-height: 1.5; color: #475569; }
.note ion-icon { flex: none; font-size: 16px; margin-top: 1px; color: #3b6fb6; }

.btnrow button:active, .btn-tolak:active { transform: scale(0.98); }
.list-enter-active, .list-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.list-enter-from, .list-leave-to { opacity: 0; transform: translateY(8px); }
</style>
