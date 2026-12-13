<template>
  <ion-page>
    <ion-content :fullscreen="true" class="verif-content">
      <div class="verif">
        <AppTopbar peran="admin" judul="Verifikasi Data" subjudul="Akun guru, karya &amp; sertifikat">
          <template #akhir><AvatarAkun peran="admin" /></template>
        </AppTopbar>

        <nav class="tabs" role="tablist">
          <button
            v-for="t in TABS"
            :key="t.key"
            type="button"
            role="tab"
            class="tabs__item"
            :class="{ 'tabs__item--on': tab === t.key }"
            :aria-selected="tab === t.key"
            @click="tab = t.key"
          >
            <ion-icon :icon="t.icon" />
            <span>{{ t.label }}</span>
            <b v-if="jumlah[t.key]" class="tabs__count">{{ jumlah[t.key] }}</b>
          </button>
        </nav>

        <div class="body">
          <KotakCari
            v-if="tab !== 'sertifikat'" v-model="cari"
            :placeholder="tab === 'guru' ? 'Cari nama guru, NUPTK, atau sekolah...' : 'Cari nama siswa, NISN, sekolah, judul, atau lomba...'"
          />
          <p v-if="cari.trim() && tab !== 'sertifikat' && !hasilCari" class="empty">Tidak ada data yang cocok dengan “{{ cari.trim() }}”.</p>
          <PanelValidasiSertifikat v-show="tab === 'sertifikat'" ref="panelSertifikat" @jumlah="jumlahSertifikat = $event" />
          <!-- ===== Akun guru ===== -->
          <template v-if="tab === 'guru'">
            <p class="hint">
              <ion-icon :icon="informationCircleOutline" />
              Guru yang disetujui dapat masuk dengan NUPTK dan memverifikasi akun siswa di sekolahnya.
            </p>
            <p v-if="memuat && !guru.length" class="empty">Memuat pengajuan...</p>
            <p v-else-if="!guru.length" class="empty">Tidak ada pengajuan akun guru yang menunggu.</p>

            <article v-for="g in guruTampil" :key="g.id" class="card">
              <div class="card__top">
                <div class="avatar">{{ inisial(g.nama) }}</div>
                <div class="card__who">
                  <h2>{{ g.nama }}</h2>
                  <p>NUPTK {{ g.nuptk }}<template v-if="g.mapel"> • {{ g.mapel }}</template></p>
                </div>
                <span class="pill pill--amber">Menunggu</span>
              </div>
              <dl class="info">
                <div><dt>Sekolah</dt><dd>{{ g.sekolah }}<template v-if="g.jenjang"> ({{ g.jenjang }})</template></dd></div>
                <div><dt>NIK</dt><dd>{{ g.nik || '-' }}</dd></div>
                <div><dt>Email</dt><dd>{{ g.email || '-' }}</dd></div>
                <div><dt>WhatsApp</dt><dd>{{ g.wa || '-' }}</dd></div>
                <div v-if="g.nomorSk"><dt>No. SK</dt><dd>{{ g.nomorSk }}</dd></div>
                <div><dt>Diajukan</dt><dd>{{ fmtWaktu(g.diajukan) }}</dd></div>
              </dl>
              <p v-if="g.catatanGuru" class="note"><b>Catatan guru:</b> {{ g.catatanGuru }}</p>
              <button v-if="g.lokasiSk" type="button" class="file" @click="bukaBerkas(g.lokasiSk)">
                <ion-icon :icon="documentTextOutline" /> Lihat SK Pembimbing / Surat Tugas
              </button>
              <p v-else class="note note--warn">Guru belum mengunggah SK.</p>
              <div class="acts">
                <button type="button" class="act act--ok" @click="putuskanGuru(g, 'aktif')"><ion-icon :icon="checkmarkOutline" /> Setujui</button>
                <button type="button" class="act act--warn" @click="putuskanGuru(g, 'perbaikan')"><ion-icon :icon="createOutline" /> Perbaikan</button>
                <button type="button" class="act act--bad" @click="putuskanGuru(g, 'ditolak')"><ion-icon :icon="closeOutline" /> Tolak</button>
              </div>
            </article>
          </template>

          <!-- ===== Berkas karya ===== -->
          <!-- ===== Pengajuan perubahan data karya ===== -->
          <template v-else-if="tab === 'edit'">
            <p class="hint">
              <ion-icon :icon="informationCircleOutline" />
              Siswa mengajukan koreksi data karya yang sudah dikirim. Setujui untuk langsung memperbarui data karya, atau tolak dengan alasan.
            </p>
            <p v-if="memuat && !pengajuan.length" class="empty">Memuat pengajuan...</p>
            <p v-else-if="!pengajuan.length" class="empty">Tidak ada pengajuan perubahan data karya.</p>

            <article v-for="p in pengajuanTampil" :key="p.id" class="card">
              <div class="card__top">
                <div class="avatar">{{ inisial(p.nama) }}</div>
                <div class="card__who">
                  <h2>{{ p.nama }}</h2>
                  <p>{{ p.sekolah }}<template v-if="p.nisn"> • NISN {{ p.nisn }}</template></p>
                </div>
                <span class="pill pill--amber">Menunggu</span>
              </div>
              <dl class="info">
                <div><dt>Karya</dt><dd>{{ p.judulKarya }}</dd></div>
                <div><dt>Lomba</dt><dd>{{ [p.lomba, p.bidang].filter(Boolean).join(' • ') || '-' }}</dd></div>
                <div><dt>Diajukan</dt><dd>{{ fmtWaktu(p.dibuat) }}</dd></div>
              </dl>
              <ul class="ubah">
                <li v-for="u in daftarUbah(p)" :key="u.kunci">
                  <span class="ubah__label">{{ u.label }}</span>
                  <span class="ubah__lama"><small>Sebelum</small>{{ u.lama || '(kosong)' }}</span>
                  <span class="ubah__baru"><small>Menjadi</small>{{ u.baru || '(kosong)' }}</span>
                </li>
              </ul>
              <p class="note"><b>Alasan siswa:</b> {{ p.alasan }}</p>
              <div class="acts">
                <button type="button" class="act act--ok" @click="putuskanEdit(p, true)"><ion-icon :icon="checkmarkOutline" /> Setujui</button>
                <button type="button" class="act act--bad" @click="putuskanEdit(p, false)"><ion-icon :icon="closeOutline" /> Tolak</button>
              </div>
            </article>
          </template>

          <template v-else-if="tab === 'karya'">
            <p class="hint">
              <ion-icon :icon="informationCircleOutline" />
              Karya yang dinyatakan valid akan masuk ke antrean penilaian dewan juri.
            </p>
            <p v-if="memuat && !karya.length" class="empty">Memuat berkas karya...</p>
            <p v-else-if="!karya.length" class="empty">Tidak ada berkas karya yang menunggu validasi.</p>

            <article v-for="k in karyaTampil" :key="k.id" class="card">
              <div class="card__top">
                <div class="avatar avatar--blue"><ion-icon :icon="layersOutline" /></div>
                <div class="card__who">
                  <h2>{{ k.judul }}</h2>
                  <p>{{ k.lomba }} — {{ k.bidang }}</p>
                </div>
                <span class="pill pill--amber">Menunggu</span>
              </div>
              <dl class="info">
                <div><dt>Siswa</dt><dd>{{ k.siswa }}<template v-if="k.nisn"> ({{ k.nisn }})</template></dd></div>
                <div><dt>Sekolah</dt><dd>{{ k.sekolah }}</dd></div>
                <div v-if="k.namaTim"><dt>Tim</dt><dd>{{ k.namaTim }} • {{ 1 + k.anggotaTim.length }} orang</dd></div>
                <div v-if="k.anggotaTim.length"><dt>Anggota</dt><dd>{{ k.siswa }} (ketua), {{ k.anggotaTim.join(', ') }}</dd></div>
                <div v-if="k.pembimbing"><dt>Pembimbing</dt><dd>{{ k.pembimbing }}</dd></div>
                <div><dt>Diunggah</dt><dd>{{ k.pengunggah }} • {{ fmtWaktu(k.diunggah) }}</dd></div>
              </dl>
              <p v-if="k.deskripsi" class="note">{{ k.deskripsi }}</p>
              <div class="files">
                <button v-for="b in k.berkas" :key="b.path" type="button" class="file" @click="bukaBerkas(b.path)">
                  <ion-icon :icon="documentTextOutline" /> {{ b.nama }}
                </button>
                <button v-if="k.tautanVideo" type="button" class="file" @click="bukaTautan(k.tautanVideo)">
                  <ion-icon :icon="videocamOutline" /> Tautan video
                </button>
                <p v-if="!k.berkas.length && !k.tautanVideo" class="note note--warn">Tidak ada berkas terlampir.</p>
              </div>
              <div class="acts">
                <button type="button" class="act act--ok" @click="putuskanKarya(k, 'valid')"><ion-icon :icon="checkmarkOutline" /> Valid</button>
                <button type="button" class="act act--warn" @click="putuskanKarya(k, 'revisi')"><ion-icon :icon="createOutline" /> Revisi</button>
                <button type="button" class="act act--bad" @click="putuskanKarya(k, 'ditolak')"><ion-icon :icon="closeOutline" /> Tolak</button>
              </div>
            </article>
          </template>

          <!-- Sertifikat prestasi: PanelValidasiSertifikat di atas (selalu terpasang agar jumlah antrean terhitung). -->
        </div>
      </div>
    </ion-content>

    <AdminTabBar />
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import KotakCari from '../../components/KotakCari.vue';
import {
  personOutline, layersOutline, ribbonOutline, informationCircleOutline,
  documentTextOutline, checkmarkOutline, createOutline, closeOutline, videocamOutline,
} from 'ionicons/icons';
import AdminTabBar from './AdminTabBar.vue';
import PanelValidasiSertifikat from './PanelValidasiSertifikat.vue';
import { useAdminAksi } from '../../composables/useAdminAksi';
import {
  ambilGuruMenunggu, verifikasiAkunGuru, ambilKaryaMenunggu, validasiKarya, ambilUrlBerkasAdmin,
  ambilPengajuanEdit, putuskanEditKarya, type PengajuanEditAdmin,
  type GuruMenunggu, type KaryaMenunggu, type KeputusanGuru, type KeputusanKarya,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';

const route = useRoute();
const { formAlert, konfirmasi, jalankan, bukaUrl, toast } = useAdminAksi();

type Tab = 'guru' | 'karya' | 'sertifikat' | 'edit';
const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'guru', label: 'Akun Guru', icon: personOutline },
  { key: 'karya', label: 'Berkas Karya', icon: layersOutline },
  { key: 'sertifikat', label: 'Sertifikat', icon: ribbonOutline },
  { key: 'edit', label: 'Edit Karya', icon: createOutline },
];
const panelSertifikat = ref<InstanceType<typeof PanelValidasiSertifikat> | null>(null);
const jumlahSertifikat = ref(0);

const tab = ref<Tab>('guru');
const memuat = ref(false);
const guru = ref<GuruMenunggu[]>([]);
const karya = ref<KaryaMenunggu[]>([]);
const pengajuan = ref<PengajuanEditAdmin[]>([]);

/* Pencarian (tab sertifikat punya pencarian sendiri) */
const cari = ref('');
const cocok = (...teks: (string | undefined | null)[]) => {
  const q = cari.value.trim().toLowerCase();
  return !q || teks.some((x) => (x ?? '').toLowerCase().includes(q));
};
const guruTampil = computed(() => guru.value.filter((g) => cocok(g.nama, g.nuptk, g.sekolah, g.mapel, g.email)));
const pengajuanTampil = computed(() => pengajuan.value.filter((p) => cocok(p.nama, p.nisn, p.sekolah, p.judulKarya, p.lomba, p.bidang)));
const karyaTampil = computed(() => karya.value.filter((k) => cocok(k.judul, k.siswa, k.nisn, k.sekolah, k.lomba, k.bidang, k.namaTim)));
/** Ada hasil pada tab aktif? (dipakai untuk pesan "tidak cocok") */
const hasilCari = computed(() =>
  tab.value === 'guru' ? guruTampil.value.length : tab.value === 'edit' ? pengajuanTampil.value.length : karyaTampil.value.length,
);

const jumlah = computed<Record<Tab, number>>(() => ({
  guru: guru.value.length,
  karya: karya.value.length,
  sertifikat: jumlahSertifikat.value,
  edit: pengajuan.value.length,
}));

async function muat() {
  if (memuat.value) return;
  memuat.value = true;
  try {
    const [g, k, pe] = await Promise.all([ambilGuruMenunggu(), ambilKaryaMenunggu(), ambilPengajuanEdit(), panelSertifikat.value?.muat()]);
    guru.value = g;
    karya.value = k;
    pengajuan.value = pe;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data verifikasi.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(() => {
  const t = String(route.query.tab ?? '');
  if (TABS.some((x) => x.key === t)) tab.value = t as Tab;
  muat();
});

/* ---------- Bantuan ---------- */

const inisial = (nama: string) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

const fmtWaktu = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
  }) + ' WITA';

async function bukaBerkas(path: string) {
  const url = await jalankan('Membuka berkas...', () => ambilUrlBerkasAdmin(path));
  if (url) bukaUrl(url);
}

function bukaTautan(url: string) {
  if (!/^https?:\/\//i.test(url)) return toast('Tautan video tidak valid.', 'danger');
  bukaUrl(url);
}

/** Minta alasan (perbaikan / revisi / tolak). Null jika dibatalkan. */
async function mintaCatatan(judul: string, pesan: string) {
  return formAlert(
    judul,
    [{ name: 'catatan', type: 'textarea', placeholder: 'Tuliskan alasan / bagian yang harus diperbaiki' }],
    'Kirim',
    (v) => ((v.catatan ?? '').trim().length < 5 ? 'Catatan minimal 5 karakter.' : ''),
    pesan,
  );
}

/* ---------- Guru ---------- */

async function putuskanGuru(g: GuruMenunggu, keputusan: KeputusanGuru) {
  let catatan = '';
  if (keputusan === 'aktif') {
    const ok = await konfirmasi('Setujui akun guru?', `${g.nama} (${g.sekolah}) akan dapat masuk dengan NUPTK.`, 'Setujui');
    if (!ok) return;
  } else {
    const d = await mintaCatatan(
      keputusan === 'perbaikan' ? 'Minta Perbaikan' : 'Tolak Pengajuan',
      keputusan === 'perbaikan'
        ? 'Guru akan melihat catatan ini dan dapat mengirim koreksi.'
        : 'Pengajuan ditolak permanen. Catatan ditampilkan kepada guru.',
    );
    if (!d) return;
    catatan = d.catatan.trim();
  }
  const sukses = { aktif: 'Akun guru disetujui.', perbaikan: 'Permintaan perbaikan dikirim.', ditolak: 'Pengajuan ditolak.' }[keputusan];
  const r = await jalankan('Menyimpan keputusan...', () => verifikasiAkunGuru(g.id, keputusan, catatan), sukses);
  if (r) guru.value = guru.value.filter((x) => x.id !== g.id);
}

/* ---------- Karya ---------- */

async function putuskanKarya(k: KaryaMenunggu, keputusan: KeputusanKarya) {
  let catatan = '';
  if (keputusan === 'valid') {
    const ok = await konfirmasi('Nyatakan berkas valid?', `"${k.judul}" akan diteruskan ke dewan juri.`, 'Valid');
    if (!ok) return;
  } else {
    const d = await mintaCatatan(
      keputusan === 'revisi' ? 'Minta Revisi Berkas' : 'Tolak Karya',
      keputusan === 'revisi'
        ? 'Siswa / guru dapat mengunggah ulang berkas setelah membaca catatan ini.'
        : 'Karya ditolak dan tidak akan dinilai.',
    );
    if (!d) return;
    catatan = d.catatan.trim();
  }
  const sukses = { valid: 'Berkas karya dinyatakan valid.', revisi: 'Permintaan revisi dikirim.', ditolak: 'Karya ditolak.' }[keputusan];
  const r = await jalankan('Menyimpan hasil validasi...', () => validasiKarya(k.id, keputusan, catatan), sukses);
  if (r) karya.value = karya.value.filter((x) => x.id !== k.id);
}

/* ---------- Pengajuan perubahan data karya ---------- */

const LABEL_KOLOM: Record<string, string> = {
  judul: 'Judul karya', deskripsi: 'Deskripsi', tautan_video: 'Tautan', nama_tim: 'Nama tim', anggota_tim: 'Anggota tim', nama_guru: 'Guru pembimbing',
};
const teksNilai = (v: unknown) => (Array.isArray(v) ? v.join(', ') : String(v ?? ''));
const daftarUbah = (p: PengajuanEditAdmin) =>
  Object.keys(p.dataBaru)
    .filter((k) => LABEL_KOLOM[k])
    .map((k) => ({ kunci: k, label: LABEL_KOLOM[k], lama: teksNilai(p.dataLama[k]), baru: teksNilai(p.dataBaru[k]) }));

async function putuskanEdit(p: PengajuanEditAdmin, setuju: boolean) {
  let catatan = '';
  if (setuju) {
    const ok = await konfirmasi('Setujui perubahan?', `Data karya "${p.judulKarya}" milik ${p.nama} akan langsung diperbarui.`, 'Setujui');
    if (!ok) return;
  } else {
    const d = await formAlert(
      'Tolak Pengajuan',
      [{ name: 'catatan', type: 'textarea', placeholder: 'Alasan penolakan (dikirim ke siswa)' }],
      'Tolak',
      (v) => ((v.catatan ?? '').trim().length < 3 ? 'Tuliskan alasan penolakan.' : ''),
    );
    if (!d) return;
    catatan = d.catatan.trim();
  }
  const r = await jalankan(
    'Menyimpan keputusan...',
    () => putuskanEditKarya(p.id, setuju, catatan),
    setuju ? 'Perubahan disetujui; data karya diperbarui.' : 'Pengajuan ditolak.',
  );
  if (r) pengajuan.value = pengajuan.value.filter((x) => x.id !== p.id);
}

</script>

<style scoped>
.verif-content {
  --background: #f7f9fb;
}

.verif {
  min-height: 100%;
  padding-bottom: 96px;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #0b1c30;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 16px 12px;
  background: #003178;
  color: #fff;
}

.topbar__text {
  flex: 1;
  min-width: 0;
}

.topbar__title {
  margin: 0;
  font-size: 17px;
  font-weight: 800;
}

.topbar__subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  opacity: 0.8;
}

.topbar__btn {
  width: 40px;
  height: 40px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  font-size: 20px;
}

.spin {
  animation: putar 0.9s linear infinite;
}

@keyframes putar {
  to {
    transform: rotate(360deg);
  }
}

.tabs {
  position: sticky;
  top: calc(env(safe-area-inset-top, 0px) + 64px);
  z-index: 4;
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 10px 16px;
  background: #f7f9fb;
  border-bottom: 1px solid #e2e8f0;
}

.tabs::-webkit-scrollbar { display: none; }

/* Daftar perubahan yang diajukan */
.ubah { display: flex; flex-direction: column; gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
.ubah li { display: flex; flex-direction: column; gap: 4px; padding: 10px; border: 1px solid #e3e7ee; border-radius: 12px; background: #f8fafc; }
.ubah__label { font-size: 11px; font-weight: 800; letter-spacing: 0.3px; text-transform: uppercase; color: #003178; }
.ubah__lama, .ubah__baru { display: flex; flex-direction: column; font-size: 13px; line-height: 1.45; word-break: break-word; white-space: pre-line; }
.ubah__lama { color: #94a3b8; text-decoration: line-through; }
.ubah__baru { font-weight: 600; color: #0f172a; }
.ubah small { font-size: 10px; font-weight: 700; text-decoration: none; text-transform: uppercase; color: #64748b; }

.tabs__item {
  flex: 1 0 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  padding: 0 8px;
  border-radius: 12px;
  border: 1px solid #c3c6d4;
  background: #fff;
  color: #434652;
  font-size: 12px;
  font-weight: 700;
}

.tabs__item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tabs__item ion-icon {
  flex: none;
  font-size: 16px;
}

.tabs__item--on {
  background: #003178;
  border-color: #003178;
  color: #fff;
}

.tabs__count {
  flex: none;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #ba1a1a;
  color: #fff;
  font-size: 10px;
  line-height: 18px;
}

.tabs__count--muted {
  background: #94a3b8;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
}

.hint {
  display: flex;
  gap: 8px;
  margin: 0;
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(206, 229, 255, 0.45);
  color: #004a75;
  font-size: 12px;
  line-height: 17px;
}

.hint ion-icon {
  flex: none;
  font-size: 16px;
  margin-top: 1px;
}

.empty {
  margin: 24px 0;
  text-align: center;
  font-size: 13px;
  color: #64748b;
}

.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid rgba(195, 198, 212, 0.7);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.card__top {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.card__who {
  flex: 1;
  min-width: 0;
}

.card__who h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  line-height: 20px;
  word-break: break-word;
}

.card__who p {
  margin: 2px 0 0;
  font-size: 12px;
  color: #64748b;
  word-break: break-word;
}

.avatar {
  width: 42px;
  height: 42px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: #ffddb3;
  color: #855300;
  font-weight: 800;
  font-size: 14px;
}

.avatar--blue {
  background: #dae2ff;
  color: #003178;
  font-size: 20px;
}

.pill {
  flex: none;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 800;
  background: #e2e8f0;
  color: #334155;
}

.pill--amber {
  background: #ffddb3;
  color: #855300;
}

.pill--sma {
  background: #dae2ff;
  color: #003178;
}

.pill--smk {
  background: #cee5ff;
  color: #00639a;
}

.pill--slb {
  background: #ffddb3;
  color: #855300;
}

.info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 12px;
  margin: 0;
}

.info div {
  min-width: 0;
}

.info dt {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
}

.info dd {
  margin: 1px 0 0;
  font-size: 12px;
  font-weight: 600;
  color: #1e293b;
  word-break: break-word;
}

.note {
  margin: 0;
  padding: 8px 10px;
  border-radius: 10px;
  background: #f1f5f9;
  font-size: 12px;
  line-height: 17px;
  color: #334155;
  word-break: break-word;
}

.note--warn {
  background: #fff7ed;
  color: #9a3412;
}

.files {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.file {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px dashed #93a3c4;
  background: #f7f9fb;
  color: #003178;
  font-size: 12px;
  font-weight: 700;
  text-align: left;
  word-break: break-all;
}

.file ion-icon {
  flex: none;
  font-size: 16px;
}

.acts {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.act {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 40px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 800;
}

.act ion-icon {
  font-size: 16px;
}

.act--ok {
  background: #16a34a;
  color: #fff;
}

.act--warn {
  background: #ffddb3;
  color: #855300;
}

.act--bad {
  background: #ffdad6;
  color: #93000a;
}

.act:active,
.file:active,
.row:active,
.add:active {
  transform: scale(0.98);
}

.search {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 12px;
  border-radius: 12px;
  border: 1px solid #c3c6d4;
  background: #fff;
}

.search ion-icon {
  color: #737783;
  font-size: 18px;
}

.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 14px;
  color: #0b1c30;
}

.chips {
  display: flex;
  gap: 8px;
}

.chips button {
  height: 32px;
  padding: 0 14px;
  border-radius: 999px;
  border: 1px solid #c3c6d4;
  background: #fff;
  font-size: 12px;
  font-weight: 700;
  color: #434652;
}

.chips button.on {
  background: #003178;
  border-color: #003178;
  color: #fff;
}

.add {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 44px;
  border-radius: 12px;
  background: #003178;
  color: #fff;
  font-size: 13px;
  font-weight: 800;
}

.add ion-icon {
  font-size: 18px;
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid rgba(195, 198, 212, 0.7);
  background: #fff;
  text-align: left;
  color: #0b1c30;
}

.row__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.row__text b {
  font-size: 13px;
  font-weight: 700;
  word-break: break-word;
}

.row__text small {
  font-size: 11px;
  color: #64748b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.row > ion-icon {
  flex: none;
  color: #94a3b8;
}
/* Email otomatis sekolah */
.email-box { margin: 4px 0 12px; padding: 14px; border: 1px solid #d6e3ff; border-radius: 14px; background: #f3f7ff; }
.email-box__head { display: flex; align-items: center; gap: 10px; }
.email-box__head > ion-icon { flex: none; font-size: 22px; color: #003178; }
.email-box__head b { display: block; font-size: 14px; color: #003178; }
.email-box__head small { font-size: 12px; color: #434652; }
.email-box__ket { margin: 8px 0 0; font-size: 12px; line-height: 17px; color: #434652; }
.email-box__warn { margin: 8px 0 0; font-size: 12px; font-weight: 700; color: #b45309; }
.email-box__stat { display: flex; gap: 12px; margin-top: 10px; font-size: 12px; color: #434652; }
.email-box__stat .amber { color: #b45309; }
.email-box__stat .red { color: #b42318; }
.email-box__aksi { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.email-box__aksi button { display: flex; align-items: center; gap: 4px; padding: 7px 10px; border: 1px solid #c3c6d4; border-radius: 10px; background: #fff; font-size: 12px; font-weight: 700; color: #003178; }
.mail-ok, .mail-no { display: flex; align-items: center; gap: 4px; margin-top: 2px; }
.mail-ok { color: #047857 !important; }
.mail-no { color: #b45309 !important; }
</style>
