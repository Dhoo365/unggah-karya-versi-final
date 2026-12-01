<template>
  <ion-page>
    <ion-content :fullscreen="true" class="lomba-content">
      <div class="page">
        <AppTopbar judul="Admin SIKARYA" subjudul="Kelola Lomba • Kota Manado">
          <template #akhir><button class="app-topbar__btn" type="button" aria-label="Menu" @click="drawer = true"><ion-icon :icon="menuOutline" /></button></template>
        </AppTopbar>

        <main class="main">
          <section class="hero">
            <i class="hero__glow"></i>
            <div class="hero__top">
              <div class="hero__left" role="button" tabindex="0" aria-label="Buka profil admin" @click="buka(ADMIN_ROUTES.profil, 'Profil admin')">
                <div class="hero__seal"><ion-icon :icon="ribbon" /></div>
                <div>
                  <div class="hero__name"><b>{{ akun?.nama || 'Administrator' }}</b><span class="hero__city">Kota Manado</span></div>
                  <p>{{ akun?.unit || 'Dinas Pendidikan Daerah Prov. Sulawesi Utara' }}</p>
                </div>
              </div>
              <span class="hero__active"><i></i> Aktif {{ new Date().getFullYear() }}</span>
            </div>
            <div class="hero__foot">
              <span class="hero__access"><ion-icon :icon="shieldCheckmarkOutline" /> Hak Akses Verifikator Utama</span>
              <a href="#quick" @click.prevent="keBuatLomba">Pusat Kontrol <ion-icon :icon="arrowForwardOutline" /></a>
            </div>
          </section>

          <section class="stack8">
            <div class="search">
              <ion-icon :icon="searchOutline" />
              <input v-model="query" type="text" placeholder="Cari lomba, juknis, atau nama dewan juri..." />
            </div>
            <div class="filters">
              <button v-for="j in jenjang" :key="j" type="button" :class="{ on: active === j }" @click="active = j">
                <ion-icon v-if="active === j" :icon="checkmarkOutline" />{{ j }}
              </button>
            </div>
          </section>

          <section>
            <div class="sec-head">
              <h2>Statistik Kinerja Lomba</h2>
              <span class="sec-head__year">Tahun Ajaran {{ tahunAjaran }}</span>
            </div>
            <div class="stats">
              <div v-for="s in stats" :key="s.label" class="stat">
                <div class="stat__ico" :class="s.tone"><ion-icon :icon="s.icon" /></div>
                <div><b>{{ s.value }}</b><span>{{ s.label }}</span></div>
              </div>
            </div>
          </section>

          <section class="create create--verif">
            <div class="create__left">
              <div class="create__ico"><ion-icon :icon="antreanVerifikasi ? alertCircleOutline : shieldHalfOutline" /></div>
              <div>
                <h3>Verifikasi Data</h3>
                <p>{{ stat.guruMenunggu }} akun guru • {{ stat.karyaMenunggu }} berkas karya • {{ stat.sekolah }} sekolah</p>
              </div>
            </div>
            <button class="create__btn" type="button" @click="buka(ADMIN_ROUTES.verifikasi, 'Halaman Verifikasi')">
              {{ antreanVerifikasi ? `${antreanVerifikasi} Antre` : 'Buka' }}
            </button>
          </section>

          <section id="quick" ref="quickRef" class="create">
            <div class="create__left">
              <div class="create__ico"><ion-icon :icon="addCircleOutline" /></div>
              <div><h3>Buat Lomba Baru</h3><p>Unggah juknis, atur kuota, dan tanggal seleksi</p></div>
            </div>
            <button class="create__btn" type="button" @click="buatLombaBaru">+ Buat</button>
          </section>

          <section class="stack12">
            <div class="sec-head sec-head--top">
              <div>
                <h2 class="lg">Data Lomba Terkini</h2>
                <p class="muted">Kelola status kuota kecamatan/sub-rayon, jadwal &amp; juknis</p>
              </div>
              <a class="manage" href="#" @click.prevent="buka(ADMIN_ROUTES.lomba, 'Halaman semua lomba')">Kelola Semua</a>
            </div>

            <article v-for="l in lombaTampil" :key="l.id" class="card stack12">
              <div class="between top">
                <div class="row gap8">
                  <span class="pill" :class="l.levelTone">{{ l.level }}</span>
                  <span class="pill" :class="l.statusTone">{{ l.status }}</span>
                </div>
                <div class="row">
                  <button class="mini" type="button" aria-label="Ubah lomba" @click="editLomba(l)"><ion-icon :icon="createOutline" /></button>
                  <button class="mini mini--danger" type="button" aria-label="Hapus lomba" @click="hapus(l)"><ion-icon :icon="trashOutline" /></button>
                </div>
              </div>

              <div>
                <h3 class="lg">{{ l.title }}</h3>
                <p class="muted">{{ l.meta }}</p>
              </div>

              <template v-if="l.quota">
                <div class="stack4">
                  <div class="between top small">
                    <span class="muted2">{{ l.quota.label }}</span>
                    <b :class="'c-' + l.quota.tone">{{ l.quota.value }}</b>
                  </div>
                  <div class="track"><div :class="'bg-' + l.quota.tone" :style="{ width: l.quota.pct + '%' }"></div></div>
                </div>
                <div class="card__foot">
                  <span class="card__file" :class="l.foot.tone" role="button" tabindex="0" @click="bukaFileLomba(l)"><ion-icon :icon="l.foot.icon" />{{ l.foot.text }}</span>
                  <button class="more" type="button" @click="aksiFoot(l)">{{ l.foot.btn }} <ion-icon :icon="chevronForwardOutline" /></button>
                </div>
              </template>
              <div v-else class="between top small">
                <span class="muted2">Peserta Terdaftar: <strong>{{ l.data.terisi }} Siswa</strong></span>
                <button class="link" type="button" @click="kelolaKuota(l)">Rincian per Bidang</button>
              </div>
              <div v-if="!l.quota" class="card__foot">
                <span class="card__file" :class="l.foot.tone" role="button" tabindex="0" @click="bukaFileLomba(l)"><ion-icon :icon="l.foot.icon" />{{ l.foot.text }}</span>
                <button class="more" type="button" @click="aksiFoot(l)">{{ l.foot.btn }} <ion-icon :icon="chevronForwardOutline" /></button>
              </div>
            </article>

            <p v-if="memuat && !lombas.length" class="empty">Memuat data lomba...</p>
            <p v-else-if="!lombas.length" class="empty">Belum ada lomba. Tekan "+ Buat" untuk membuat lomba pertama.</p>
            <p v-else-if="!lombaTampil.length" class="empty">Tidak ada lomba yang cocok dengan pencarian / filter.</p>
          </section>

          <section class="card stack8">
            <div class="between">
              <div class="row gap8">
                <div class="sq sq--amber"><ion-icon :icon="hammerOutline" /></div>
                <h2 class="lg">Penetapan Dewan Juri</h2>
              </div>
              <span class="count">{{ stat.juriAktif }} Aktif</span>
            </div>
            <div class="jury">
              <div class="between gap8">
                <div>
                  <p class="jury__title">Penugasan Dewan Juri per Bidang Lomba</p>
                  <p class="muted">
                    {{ jumlahPenugasan }} penugasan aktif<template v-if="bidangTanpaJuri"> • {{ bidangTanpaJuri }} bidang belum memiliki juri</template>
                  </p>
                </div>
                <span v-if="!bidangTanpaJuri && jumlahPenugasan" class="done"><ion-icon :icon="checkmarkCircle" /> Lengkap</span>
              </div>
              <div class="between jury__foot">
                <div class="avatars"><div v-for="a in juri" :key="a.i" :class="a.tone">{{ a.i }}</div></div>
                <button class="assign" type="button" @click="buka(ADMIN_ROUTES.juri, 'Halaman Kelola Dewan Juri')">Tentukan Penugasan Juri <ion-icon :icon="arrowForwardOutline" /></button>
              </div>
            </div>
            <div class="row gap8">
              <button class="act act--soft" type="button" @click="bukaDok('sk-dewan-juri', 'Membuka SK Dewan Juri...')"><ion-icon :icon="personAddOutline" /> SK Dewan Juri</button>
              <button class="act act--line" type="button" @click="bukaDok('pakta-integritas-juri', 'Membuka Pakta Integritas...')"><ion-icon :icon="idCardOutline" /> Pakta Integritas</button>
            </div>
          </section>

          <section class="card stack8">
            <div class="between">
              <div class="row gap8">
                <div class="sq sq--blue"><ion-icon :icon="clipboardOutline" /></div>
                <div><h2 class="lg">Kriteria &amp; Rubrik Skor</h2><p class="muted">Bobot penilaian per bidang lomba</p></div>
              </div>
              <button class="tune" type="button" aria-label="Ubah rubrik" @click="buka(ADMIN_ROUTES.kriteria, 'Halaman Kriteria & Rubrik')"><ion-icon :icon="optionsOutline" /></button>
            </div>
            <div class="stack8">
              <p v-if="!kriteria.length" class="muted">Belum ada kriteria penilaian. Atur rubrik per bidang di menu Kriteria.</p>
              <p v-else class="muted">Contoh: {{ kriteriaUntuk }}</p>
              <div v-for="k in kriteria" :key="k.title" class="crit">
                <div class="between"><b>{{ k.title }}</b><b :class="'c-' + k.tone">{{ k.pct }}%</b></div>
                <div class="track track--thin"><div :class="'bg-' + k.tone" :style="{ width: k.pct + '%' }"></div></div>
                <span>{{ k.desc }}</span>
              </div>
            </div>
          </section>

          <section class="card stack12">
            <div class="between"><h2 class="lg">Status Pengumuman Hasil</h2><span class="outline">Publikasi Portal</span></div>
            <div class="stack8">
              <p v-if="!pengumuman.length" class="muted">Belum ada pengumuman.</p>
              <div v-for="p in pengumuman" :key="p.id" class="ann" :class="p.box" @click="aksiPengumuman(p)">
                <div class="row gap12">
                  <div class="ann__ico" :class="p.tone"><ion-icon :icon="p.icon" /></div>
                  <div class="ann__text"><b>{{ p.title }}</b><span>{{ p.sub }}</span></div>
                </div>
                <span class="pill pill--bold" :class="p.tone">{{ p.badge }}</span>
              </div>
            </div>
            <button class="release" type="button" @click="rilis"><ion-icon :icon="cloudUploadOutline" /> Rilis Pengumuman Resmi Baru</button>
          </section>
        </main>
      </div>
    </ion-content>

    <div class="overlay" :class="{ show: drawer }" @click="drawer = false"></div>
    <aside class="drawer" :class="{ show: drawer }">
      <div class="drawer__head">
        <div class="row gap8">
          <div class="drawer__emblem"><ion-icon :icon="businessOutline" /></div>
          <div class="drawer__who">
            <strong>{{ akun?.nama || 'Administrator' }}</strong>
            <span>{{ akun?.unit || 'Admin SIKARYA' }}</span>
            <small>{{ akun?.email }}</small>
          </div>
        </div>
        <button class="icon-btn" type="button" aria-label="Tutup" @click="drawer = false"><ion-icon :icon="closeOutline" /></button>
      </div>
      <nav class="drawer__nav">
        <a v-for="(m, i) in menus" :key="m.label" href="#" :class="{ on: i === 0 }" @click.prevent="pilihMenuDrawer(m)">
          <ion-icon :icon="m.icon" /><span>{{ m.label }}</span>
        </a>
      </nav>
      <div class="drawer__foot">
        <div class="drawer__ver"><span>Wilayah: Rayon Kota Manado</span><b>Ver. 3.4.1</b></div>
        <button class="logout" type="button" @click="keluarDariDrawer"><ion-icon :icon="logOutOutline" /><span>Keluar Portal Admin</span></button>
      </div>
    </aside>

    <AdminTabBar/>
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import { computed, reactive, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { shieldCheckmarkOutline, notificationsOutline, menuOutline, closeOutline, ribbon, arrowForwardOutline, searchOutline, checkmarkOutline, trophyOutline, peopleOutline, hammerOutline, ribbonOutline, checkmarkCircleOutline, checkmarkCircle, addCircleOutline, createOutline, trashOutline, documentTextOutline, chevronForwardOutline, personAddOutline, idCardOutline, clipboardOutline, optionsOutline, megaphoneOutline, cloudUploadOutline, businessOutline, gridOutline, statsChartOutline, settingsOutline, logOutOutline, shieldHalfOutline, alertCircleOutline } from 'ionicons/icons';
import AdminTabBar from './AdminTabBar.vue';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import {
  buatLomba, ubahLomba, hapusLomba, rilisPengumuman, terbitkanPengumuman, ambilUrlDokumenAdmin,
  ambilAkunAdmin, ambilStatistikAdmin, ambilDaftarLombaAdmin, ambilPengumumanAdmin, ambilDaftarJuri,
  ambilRingkasanKriteria, unggahJuknis, urlJuknis, tambahBidangLomba, hapusBidangLomba, ambilProgresPenilaian, umumkanHasil,
  JENJANG_LOMBA, type LombaAdmin, type StatusLomba, type AkunAdmin, type StatistikAdmin,
  type PengumumanAdmin, type JuriAdmin,
} from '../../services/adminService';
import { namaBerkas, PesanError } from '../../lib/supabase';
import { periodePendaftaran } from '../../lib/tanggal';

const { buka, bukaNotifikasi, keluar, formAlert, pilihRadio, pilihMenu, konfirmasi, jalankan, bukaUrl, pilihBerkas, info, toast } = useAdminAksi();

const drawer = ref(false);
const query = ref('');
const quickRef = ref<HTMLElement | null>(null);

const jenjang = ['Semua Jenjang', ...JENJANG_LOMBA.map((j) => j.label)];
const active = ref(jenjang[0]);

const LABEL_JENJANG: Record<string, string> = Object.fromEntries(JENJANG_LOMBA.map((j) => [j.kode, j.label]));
const KODE_JENJANG: Record<string, string> = Object.fromEntries(JENJANG_LOMBA.map((j) => [j.label, j.kode]));

const toneJenjang: Record<string, string> = {
  SMA: 'tone-blue',
  SMK: 'tone-sky',
  SLB: 'tone-amber',
};

const STATUS: Record<StatusLomba, { label: string; tone: string }> = {
  draf: { label: 'Draf', tone: 'tone-dim' },
  dibuka: { label: 'Pendaftaran Buka', tone: 'tone-green' },
  ditutup: { label: 'Tahap Penjurian', tone: 'tone-amber' },
  selesai: { label: 'Selesai', tone: 'tone-gray' },
};

/* ---------- Data dari database ---------- */

const akun = ref<AkunAdmin | null>(null);
const stat = reactive<StatistikAdmin>({
  lombaAktif: 0, siswaTerdaftar: 0, juriAktif: 0, sertifikatValid: 0,
  guruMenunggu: 0, siswaMenunggu: 0, karyaMenunggu: 0, sekolah: 0,
});
const lombaDb = ref<LombaAdmin[]>([]);
const pengumumanDb = ref<PengumumanAdmin[]>([]);
const juriDb = ref<JuriAdmin[]>([]);
const kriteriaDb = ref<{ judul: string; bobot: number; maks: number; deskripsi: string }[]>([]);
const kriteriaUntuk = ref('');
const memuat = ref(true);

const tahunAjaran = computed(() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
});

async function muat() {
  memuat.value = true;
  try {
    const [a, s, l, p, j, k] = await Promise.all([
      ambilAkunAdmin(),
      ambilStatistikAdmin(),
      ambilDaftarLombaAdmin(),
      ambilPengumumanAdmin(),
      ambilDaftarJuri(),
      ambilRingkasanKriteria(),
    ]);
    akun.value = a;
    Object.assign(stat, s);
    lombaDb.value = l;
    pengumumanDb.value = p;
    juriDb.value = j;
    kriteriaDb.value = k.kriteria;
    kriteriaUntuk.value = k.untuk;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data dashboard.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

const stats = computed(() => [
  { value: stat.lombaAktif, label: 'Lomba Aktif', icon: trophyOutline, tone: 'tone-blue' },
  { value: stat.siswaTerdaftar, label: 'Siswa Terdaftar', icon: peopleOutline, tone: 'tone-sky' },
  { value: stat.juriAktif, label: 'Dewan Juri Aktif', icon: hammerOutline, tone: 'tone-amber' },
  { value: stat.sertifikatValid, label: 'Sertifikat Valid', icon: checkmarkCircleOutline, tone: 'tone-green' },
]);

const antreanVerifikasi = computed(() => stat.guruMenunggu + stat.karyaMenunggu);

const fmtTgl = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' });

/** Bentuk tampilan kartu lomba (dipakai template). */
const lombas = computed(() =>
  lombaDb.value.map((l) => {
    const kode = l.jenjang[0] ?? '';
    const level = l.jenjang.length > 1 ? 'Multi-jenjang' : LABEL_JENJANG[kode] ?? 'Semua Jenjang';
    const st = STATUS[l.status] ?? STATUS.draf;
    const pct = l.kuota ? Math.min(100, Math.round((l.terisi / l.kuota) * 100)) : 0;
    const bidang = l.bidang.map((b) => b.nama).join(', ');
    return {
      id: l.id,
      data: l,
      level,
      levelTone: l.jenjang.length > 1 ? 'tone-gray' : toneJenjang[kode] ?? 'tone-gray',
      status: st.label,
      statusTone: st.tone,
      title: l.judul,
      meta: [
        l.jenjang.map((j) => LABEL_JENJANG[j] ?? j).join(', ') || 'Semua jenjang',
        `Pendaftaran ${periodePendaftaran(l.mulai, l.batas)}`,
        bidang ? `Bidang: ${bidang}` : 'Belum ada bidang lomba',
      ].join(' • '),
      quota: l.kuota
        ? { label: 'Kuota Terisi:', value: `${l.terisi} / ${l.kuota} Peserta`, pct, tone: pct >= 90 ? 'sec' : 'pri' }
        : null,
      foot: l.juknis
        ? { icon: documentTextOutline, text: namaBerkas(l.juknis), tone: 'file', btn: 'Kelola Lomba' }
        : { icon: cloudUploadOutline, text: 'Unggah juknis (PDF)', tone: 'file', btn: 'Kelola Lomba' },
    };
  }),
);
type KartuLomba = (typeof lombas.value)[number];

const lombaTampil = computed(() => {
  const q = query.value.trim().toLowerCase();
  const kode = KODE_JENJANG[active.value];
  return lombas.value.filter(
    (l) =>
      (active.value === jenjang[0] || l.data.jenjang.includes(kode)) &&
      (!q || `${l.title} ${l.meta} ${l.foot.text}`.toLowerCase().includes(q)),
  );
});

/* ---------- Ringkasan juri ---------- */

const TONE_AVATAR = ['av-pri', 'av-sec', 'av-tert'];
const inisial = (nama: string) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

const juri = computed(() =>
  juriDb.value
    .filter((j) => j.status === 'aktif')
    .slice(0, 3)
    .map((j, i) => ({ i: inisial(j.nama), tone: TONE_AVATAR[i % 3] })),
);

const bidangTanpaJuri = computed(() => {
  const ditugaskan = new Set(juriDb.value.filter((j) => j.status === 'aktif').flatMap((j) => j.tugas.map((t) => t.idBidang)));
  return lombaDb.value
    .filter((l) => l.status !== 'selesai')
    .flatMap((l) => l.bidang)
    .filter((b) => !ditugaskan.has(b.id)).length;
});

const jumlahPenugasan = computed(() =>
  juriDb.value.filter((j) => j.status === 'aktif').reduce((n, j) => n + j.tugas.length, 0),
);

/* ---------- Kriteria ---------- */

const TONE_KRITERIA = ['pri', 'sec', 'tert'];
const kriteria = computed(() => {
  const total = kriteriaDb.value.reduce((n, k) => n + (k.bobot || 0), 0) || 1;
  return kriteriaDb.value.slice(0, 3).map((k, i) => ({
    title: k.judul,
    pct: Math.round(((k.bobot || 0) / total) * 100),
    tone: TONE_KRITERIA[i % 3],
    desc: k.deskripsi || `Nilai maksimum ${k.maks || 100} poin`,
  }));
});

/* ---------- Pengumuman ---------- */

const pengumuman = computed(() =>
  pengumumanDb.value.map((p) => ({
    id: p.id,
    status: p.status,
    title: p.judul,
    sub: p.status === 'terbit' ? `Diterbitkan • ${fmtTgl(p.waktu)}` : `Draf • dibuat ${fmtTgl(p.waktu)}`,
    badge: p.status === 'terbit' ? 'Diterbitkan' : 'Draf',
    icon: p.status === 'terbit' ? megaphoneOutline : createOutline,
    box: p.status === 'terbit' ? 'ann--solid' : 'ann--dashed',
    tone: p.status === 'terbit' ? 'tone-green' : 'tone-amber',
  })),
);

const menus = [
  { icon: gridOutline, label: 'Dashboard Utama', to: ADMIN_ROUTES.dashboard },
  { icon: shieldHalfOutline, label: 'Verifikasi Data', to: ADMIN_ROUTES.verifikasi },
  { icon: checkmarkCircleOutline, label: 'Sertifikat & Validasi', to: ADMIN_ROUTES.peserta },
  { icon: ribbonOutline, label: 'Kurasi Talenta Daerah', to: ADMIN_ROUTES.talenta },
  { icon: statsChartOutline, label: 'Laporan Rekapitulasi', to: ADMIN_ROUTES.laporan },
  { icon: settingsOutline, label: 'Profil & Keamanan Akun', to: ADMIN_ROUTES.profil },
];

/* ---------- Drawer ---------- */

function pilihMenuDrawer(m: (typeof menus)[number]) {
  drawer.value = false;
  if (m.to === ADMIN_ROUTES.dashboard) return; // sudah di sini
  buka(m.to, m.label);
}

function keluarDariDrawer() {
  drawer.value = false;
  keluar();
}

/* ---------- Lomba ---------- */

function keBuatLomba() {
  quickRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

const hariIni = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });
const tambahHari = (n: number) =>
  new Date(Date.now() + n * 86400000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' });

/** Tiga isian tanggal: pendaftaran dibuka, batas pendaftaran, pengumuman (opsional). */
const inputJadwal = (mulai: string, batas: string, pengumuman: string) => [
  { name: 'mulai', type: 'date' as const, value: mulai, attributes: { 'aria-label': 'Pendaftaran dibuka' } },
  { name: 'batas', type: 'date' as const, value: batas, attributes: { 'aria-label': 'Batas pendaftaran' } },
  { name: 'pengumuman', type: 'date' as const, value: pengumuman, attributes: { 'aria-label': 'Tanggal pengumuman' } },
];

const PESAN_JADWAL =
  'Isian tanggal berurutan: (1) pendaftaran dibuka, (2) batas pendaftaran & pengumpulan karya pukul 23.59 WITA, (3) pengumuman hasil (boleh dikosongkan).';

function cekJadwal(v: Record<string, string>): string {
  if (!v.mulai) return 'Tanggal pendaftaran dibuka wajib diisi.';
  if (!v.batas) return 'Tanggal batas pendaftaran wajib diisi.';
  if (v.batas < v.mulai) return 'Batas pendaftaran tidak boleh sebelum tanggal dibuka.';
  if (v.pengumuman && v.pengumuman < v.batas) return 'Tanggal pengumuman harus sesudah batas pendaftaran.';
  return '';
}
const keTanggal = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' }) : '';

const pisahBidang = (teks: string) =>
  teks.split(/[,\n;]+/).map((b) => b.trim()).filter(Boolean);

async function buatLombaBaru() {
  const tingkat = await pilihRadio(
    'Jenjang Lomba',
    [
      { label: 'Semua jenjang (SMA, SMK, SLB)', value: 'semua' },
      ...JENJANG_LOMBA.map((j) => ({ label: j.label, value: j.kode })),
    ],
    'Lanjut',
  );
  if (!tingkat) return;

  const d = await formAlert(
    'Buat Lomba Baru',
    [
      { name: 'judul', type: 'text', placeholder: 'Nama lomba, mis. FLS2N Seni Lukis 2026' },
      { name: 'bidang', type: 'textarea', placeholder: 'Bidang / mata lomba, pisahkan dengan koma. Mis. Tari Kreasi, Vokal Solo' },
      { name: 'kuota', type: 'number', placeholder: 'Kuota peserta (kosongkan jika tanpa batas)', min: 1 },
      ...inputJadwal(hariIni(), tambahHari(30), ''),
    ],
    'Buat',
    (v) => {
      if ((v.judul ?? '').trim().length < 5) return 'Nama lomba minimal 5 karakter.';
      if (!pisahBidang(v.bidang ?? '').length) return 'Isi minimal satu bidang lomba.';
      if (v.kuota && !(Number(v.kuota) > 0)) return 'Kuota harus lebih dari 0.';
      return cekJadwal(v);
    },
    PESAN_JADWAL,
  );
  if (!d) return;

  const data = {
    judul: d.judul.trim(),
    jenjang: tingkat === 'semua' ? JENJANG_LOMBA.map((j) => j.kode) : [tingkat],
    kuota: d.kuota ? Number(d.kuota) : null,
    mulai: d.mulai,
    batas: d.batas,
    pengumuman: d.pengumuman || null,
    bidang: pisahBidang(d.bidang),
  };
  const r = await jalankan('Membuat lomba...', () => buatLomba(data), 'Lomba baru berhasil dibuat.');
  if (!r) return;
  active.value = jenjang[0];
  await muat();

  const unggah = await konfirmasi('Unggah juknis sekarang?', 'Juknis (PDF) akan tampil di halaman lomba siswa & guru.', 'Pilih Berkas');
  if (unggah) await pilihJuknis(r.id);
}

async function pilihJuknis(idLomba: number) {
  const file = await pilihBerkas('application/pdf', 10);
  if (!file) return;
  const r = await jalankan('Mengunggah juknis...', () => unggahJuknis(idLomba, file), 'Juknis berhasil diunggah.');
  if (r) await muat();
}

async function editLomba(l: KartuLomba) {
  const p = await pilihMenu(l.title, [
    { text: 'Ubah nama, kuota & jadwal', value: 'data' },
    { text: 'Ubah status lomba', value: 'status' },
    { text: l.data.juknis ? 'Ganti juknis (PDF)' : 'Unggah juknis (PDF)', value: 'juknis' },
    { text: 'Tambah bidang lomba', value: 'bidang+' },
    ...(l.data.status !== 'selesai' ? [{ text: 'Umumkan hasil penilaian', value: 'umumkan' }] : []),
    ...(l.data.bidang.length ? [{ text: 'Hapus bidang lomba', value: 'bidang-', danger: true }] : []),
  ]);
  if (p === 'data') ubahDataLomba(l);
  else if (p === 'status') ubahStatusLomba(l);
  else if (p === 'juknis') pilihJuknis(l.id);
  else if (p === 'bidang+') tambahBidang(l);
  else if (p === 'bidang-') hapusBidang(l);
  else if (p === 'umumkan') umumkan(l);
}

async function umumkan(l: KartuLomba) {
  const pr = await jalankan('Memeriksa progres penilaian...', () => ambilProgresPenilaian(l.id));
  if (!pr) return;
  if (!pr.hasilDraf) {
    return info(
      'Belum Bisa Diumumkan',
      `${pr.karyaSelesai} dari ${pr.karyaValid} karya valid sudah memiliki nilai akhir. Nilai akhir muncul setelah semua juri di bidangnya mengunci nilai.`,
    );
  }
  const belum = pr.karyaValid - pr.karyaSelesai;
  const ok = await konfirmasi(
    'Umumkan hasil lomba?',
    `${pr.hasilDraf} hasil akan tampil ke siswa & guru, dan status lomba menjadi "Selesai".` +
      (belum > 0 ? ` Perhatian: ${belum} karya valid belum selesai dinilai semua juri.` : ''),
    'Umumkan',
    belum > 0,
  );
  if (!ok) return;
  const r = await jalankan('Mengumumkan hasil...', () => umumkanHasil(l.id));
  if (!r) return;
  toast(`${r.jumlah} hasil lomba diumumkan.`, 'success');
  await muat();
}

async function ubahDataLomba(l: KartuLomba) {
  const d = await formAlert(
    'Ubah Lomba',
    [
      { name: 'judul', type: 'text', placeholder: 'Nama lomba', value: l.data.judul },
      { name: 'kuota', type: 'number', placeholder: 'Kuota (kosongkan jika tanpa batas)', value: l.data.kuota ?? '', min: 1 },
      ...inputJadwal(l.data.mulai ?? '', keTanggal(l.data.batas), keTanggal(l.data.pengumuman)),
    ],
    'Simpan',
    (v) => {
      if ((v.judul ?? '').trim().length < 5) return 'Nama lomba minimal 5 karakter.';
      if (v.kuota && Number(v.kuota) < l.data.terisi) return `Kuota tidak boleh kurang dari yang sudah terisi (${l.data.terisi}).`;
      return cekJadwal(v);
    },
    PESAN_JADWAL,
  );
  if (!d) return;
  const data = {
    judul: d.judul.trim(),
    kuota: d.kuota ? Number(d.kuota) : null,
    mulai: d.mulai,
    batas: d.batas,
    pengumuman: d.pengumuman || null,
  };
  const r = await jalankan('Menyimpan perubahan...', () => ubahLomba(l.id, data), 'Data lomba diperbarui.');
  if (r) await muat();
}

async function ubahStatusLomba(l: KartuLomba) {
  const st = await pilihRadio(
    'Status Lomba',
    (Object.keys(STATUS) as StatusLomba[])
      .sort((a, b) => (a === l.data.status ? -1 : b === l.data.status ? 1 : 0))
      .map((k) => ({ label: STATUS[k].label + (k === 'dibuka' ? ' (siswa bisa mendaftar)' : ''), value: k })),
    'Simpan',
  );
  if (!st || st === l.data.status) return;
  const r = await jalankan('Menyimpan status...', () => ubahLomba(l.id, { status: st as StatusLomba }), 'Status lomba diperbarui.');
  if (r) await muat();
}

async function tambahBidang(l: KartuLomba) {
  const d = await formAlert(
    'Tambah Bidang Lomba',
    [{ name: 'nama', type: 'text', placeholder: 'Nama bidang, mis. Tari Kreasi' }],
    'Tambah',
    (v) => ((v.nama ?? '').trim().length < 3 ? 'Nama bidang minimal 3 karakter.' : ''),
  );
  if (!d) return;
  const r = await jalankan('Menambah bidang...', () => tambahBidangLomba(l.id, d.nama), 'Bidang lomba ditambahkan.');
  if (r) await muat();
}

async function hapusBidang(l: KartuLomba) {
  const id = await pilihRadio(
    'Hapus Bidang',
    l.data.bidang.map((b) => ({ label: `${b.nama} (${b.peserta} peserta)`, value: String(b.id) })),
    'Hapus',
  );
  if (!id) return;
  const r = await jalankan('Menghapus bidang...', () => hapusBidangLomba(Number(id)), 'Bidang lomba dihapus.');
  if (r) await muat();
}

async function hapus(l: KartuLomba) {
  const ok = await konfirmasi(
    'Hapus lomba?',
    `"${l.title}" beserta bidang, kriteria, dan penugasan jurinya akan dihapus. Lomba yang sudah memiliki peserta tidak bisa dihapus.`,
    'Hapus',
    true,
  );
  if (!ok) return;
  const r = await jalankan('Menghapus lomba...', () => hapusLomba(l.id), 'Lomba dihapus.');
  if (r) await muat();
}

function aksiFoot(l: KartuLomba) {
  editLomba(l);
}

function kelolaKuota(l: KartuLomba) {
  const rincian = l.data.bidang.map((b) => `${b.nama}: ${b.peserta}`).join(', ') || 'belum ada bidang';
  const kuota = l.data.kuota ? ` dari kuota ${l.data.kuota}` : ' (tanpa batas kuota)';
  info('Peserta per Bidang', `${l.title}. Total ${l.data.terisi} peserta${kuota}. ${rincian}.`);
}

function bukaFileLomba(l: KartuLomba) {
  if (l.data.juknis) bukaUrl(urlJuknis(l.data.juknis));
  else pilihJuknis(l.id);
}

async function bukaDok(jenis: string, pesan: string) {
  const url = await jalankan(pesan, () => ambilUrlDokumenAdmin(jenis));
  if (url) bukaUrl(url);
}

/* ---------- Pengumuman ---------- */

async function rilis() {
  const d = await formAlert(
    'Rilis Pengumuman Resmi',
    [
      { name: 'judul', type: 'text', placeholder: 'Judul pengumuman' },
      { name: 'ringkasan', type: 'textarea', placeholder: 'Isi pengumuman' },
      { name: 'tautan', type: 'url', placeholder: 'Tautan rapat daring (opsional, https://...)' },
    ],
    'Lanjut',
    (v) => {
      if ((v.judul ?? '').trim().length < 5) return 'Judul minimal 5 karakter.';
      const t = (v.tautan ?? '').trim();
      if (t && !/^https?:\/\/\S+$/i.test(t)) return 'Tautan rapat harus diawali https://';
      return '';
    },
  );
  if (!d) return;

  // Lampiran PDF opsional (surat edaran, jadwal, daftar pemenang, dll.)
  const pakaiLampiran = await pilihMenu('Lampiran PDF', [
    { text: 'Tanpa lampiran', value: 'tidak' },
    { text: 'Pilih berkas PDF (maks. 10 MB)', value: 'ya' },
  ]);
  if (!pakaiLampiran) return;
  let lampiran: File | null = null;
  if (pakaiLampiran === 'ya') {
    lampiran = await pilihBerkas('application/pdf', 10);
    if (!lampiran) return;
  }

  const cara = await pilihMenu(`"${d.judul.trim()}"`, [
    { text: 'Terbitkan sekarang (tampil di portal siswa & guru)', value: 'terbit' },
    { text: 'Simpan sebagai draf', value: 'draf' },
  ]);
  if (!cara) return;

  const r = await jalankan(
    cara === 'terbit' ? 'Menerbitkan pengumuman...' : 'Menyimpan draf...',
    () => rilisPengumuman({
      judul: d.judul.trim(), ringkasan: (d.ringkasan ?? '').trim(), draf: cara === 'draf',
      tautanRapat: d.tautan ?? '', lampiran,
    }),
    cara === 'terbit' ? 'Pengumuman berhasil diterbitkan.' : 'Draf pengumuman disimpan.',
  );
  if (r) pengumumanDb.value = await ambilPengumumanAdmin();
}

async function aksiPengumuman(p: (typeof pengumuman.value)[number]) {
  if (p.status !== 'draf') return;
  const ok = await konfirmasi('Terbitkan pengumuman?', `"${p.title}" akan langsung tampil di portal siswa & guru.`, 'Terbitkan');
  if (!ok) return;
  const r = await jalankan('Menerbitkan pengumuman...', () => terbitkanPengumuman(p.id), 'Pengumuman diterbitkan.');
  if (r) pengumumanDb.value = await ambilPengumumanAdmin();
}
</script>

<style scoped>
.lomba-content {
  --background: #f7f9fb;
}

.page {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  color: #191c1e;
}

ion-icon {
  flex: none;
  font-size: 20px;
}

button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

h1, h2, h3, p {
  margin: 0;
}

.row {
  display: flex;
  align-items: center;
}

.between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.top {
  align-items: flex-start;
}

.gap8 {
  gap: 8px;
}

.gap12 {
  gap: 12px;
}

.stack4 {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stack8 {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stack12 {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.muted {
  font-size: 12px;
  line-height: 16px;
  color: #434652;
}

.muted2 {
  color: #434652;
}

.outline {
  font-size: 11px;
  color: #737783;
}

.small {
  font-size: 11px;
  font-weight: 500;
}

.small b {
  white-space: nowrap;
  font-weight: 700;
}

.small strong {
  color: #191c1e;
}

.lg {
  font-size: 16px;
  line-height: 24px;
  font-weight: 700;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(env(safe-area-inset-top, 0px) + 8px) 16px 8px;
  background: #fff;
  border-bottom: 1px solid #c3c6d4;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand__logo {
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: #d9e2ff;
  color: #003178;
  display: flex;
  align-items: center;
  justify-content: center;
}

.brand__logo ion-icon {
  font-size: 22px;
}

.brand__text {
  display: flex;
  flex-direction: column;
}

.brand__text strong {
  font-size: 18px;
  line-height: 24px;
  font-weight: 700;
  color: #003178;
  letter-spacing: -0.2px;
}

.brand__text span {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10b981;
}

.bar__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  position: relative;
  display: flex;
  padding: 8px;
  border-radius: 50%;
  color: #434652;
  transition: transform 0.15s, background 0.15s;
}

.icon-btn ion-icon {
  font-size: 24px;
}

.icon-btn:active {
  background: #e6e8ea;
  transform: scale(0.95);
}

.badge {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ba1a1a;
  box-shadow: 0 0 0 2px #fff;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 16px 24px;
}

.hero {
  position: relative;
  overflow: hidden;
  padding: 16px;
  border-radius: 16px;
  color: #fff;
  background: linear-gradient(135deg, #003178 0%, #0d47a1 50%, #00639a 100%);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
}

.hero__glow {
  position: absolute;
  right: -24px;
  bottom: -24px;
  width: 144px;
  height: 144px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
  filter: blur(24px);
  pointer-events: none;
}

.hero__top {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
}

.hero__left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hero__seal {
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(12px);
  color: #ffba38;
}

.hero__seal ion-icon {
  font-size: 28px;
}

.hero__name {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.hero__name b {
  font-size: 12px;
  letter-spacing: 0.3px;
}

.hero__city {
  padding: 2px 6px;
  border-radius: 999px;
  font-size: 11px;
  background: rgba(206, 229, 255, 0.2);
  color: #cee5ff;
  border: 1px solid rgba(206, 229, 255, 0.3);
}

.hero p {
  margin-top: 2px;
  font-size: 12px;
  line-height: 16px;
  color: #d9e2ff;
}

.hero__active {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  white-space: nowrap;
  background: rgba(16, 185, 129, 0.2);
  color: #a7f3d0;
  border: 1px solid rgba(52, 211, 153, 0.3);
}

.hero__active i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #34d399;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  50% {
    opacity: 0.4;
  }
}

.hero__foot {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  font-size: 12px;
}

.hero__access {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #d9e2ff;
}

.hero__access ion-icon,
.hero__foot a ion-icon {
  font-size: 14px;
}

.hero__foot a {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 11px;
  font-weight: 500;
  color: #ffba38;
  text-decoration: none;
}

.search {
  position: relative;
}

.search ion-icon {
  position: absolute;
  left: 14px;
  top: 14px;
  color: #434652;
}

.search input {
  width: 100%;
  height: 48px;
  box-sizing: border-box;
  padding: 0 16px 0 44px;
  font: inherit;
  font-size: 14px;
  color: #191c1e;
  background: #fff;
  border: 1px solid #c3c6d4;
  border-radius: 12px;
  outline: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}

.search input::placeholder {
  color: rgba(67, 70, 82, 0.6);
}

.search input:focus {
  border-color: #00639a;
  box-shadow: 0 0 0 1px #00639a;
}

.filters {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 2px 0;
  scrollbar-width: none;
}

.filters::-webkit-scrollbar {
  display: none;
}

.filters button {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 8px;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
  color: #434652;
  background: #fff;
  border: 1px solid #c3c6d4;
  transition: transform 0.15s;
}

.filters button:active {
  transform: scale(0.95);
}

.filters button.on {
  color: #fff;
  background: #003178;
  border-color: #003178;
}

.filters ion-icon {
  font-size: 14px;
}

.tone-blue {
  background: #d9e2ff;
  color: #003178;
}

.tone-sky {
  background: #cee5ff;
  color: #00639a;
}

.tone-amber {
  background: #fef3c7;
  color: #92400e;
}

.tone-green {
  background: #d1fae5;
  color: #065f46;
}

.tone-gray {
  background: #e6e8ea;
  color: #434652;
}

.tone-dim {
  background: #b0c6ff;
  color: #001945;
}

.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.sec-head--top {
  align-items: flex-start;
  margin: 0;
}

.sec-head h2 {
  font-size: 14px;
  line-height: 20px;
  font-weight: 700;
}

.sec-head h2.lg {
  font-size: 16px;
  line-height: 24px;
}

.sec-head__year {
  font-size: 11px;
  font-weight: 600;
  color: #00639a;
}

.manage {
  font-size: 11px;
  font-weight: 700;
  color: #003178;
  text-decoration: none;
  white-space: nowrap;
}

.stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.stat {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #fff;
  border: 1px solid rgba(195, 198, 212, 0.6);
  border-radius: 12px;
}

.stat__ico {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.stat__ico ion-icon {
  font-size: 22px;
}

.stat b {
  display: block;
  font-size: 20px;
  line-height: 1;
  font-weight: 700;
}

.stat span {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.create {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 16px;
  border-radius: 16px;
  background: rgba(206, 229, 255, 0.4);
  border: 1px solid rgba(0, 99, 154, 0.2);
}

.create__left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.create__ico {
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #003178;
  color: #fff;
}

.create__ico ion-icon {
  font-size: 24px;
}

.create h3 {
  font-size: 14px;
  line-height: 20px;
  font-weight: 700;
  color: #001d32;
}

.create p {
  font-size: 12px;
  line-height: 16px;
  color: #004a75;
}

.create__btn {
  height: 40px;
  padding: 0 14px;
  border-radius: 12px;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  background: #003178;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  transition: transform 0.15s;
}

.create--verif {
  background: rgba(255, 221, 179, 0.35);
  border-color: rgba(133, 83, 0, 0.25);
}

.create--verif .create__ico,
.create--verif .create__btn {
  background: #855300;
}

.ann {
  cursor: pointer;
}

.create__btn:active {
  transform: scale(0.95);
}

.card {
  padding: 16px;
  background: #fff;
  border: 1px solid rgba(195, 198, 212, 0.7);
  border-radius: 16px;
}

.pill {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}

.pill--bold {
  padding: 4px 10px;
  font-weight: 700;
  white-space: nowrap;
}

.mini {
  display: flex;
  padding: 4px;
  border-radius: 8px;
  color: #434652;
}

.mini ion-icon {
  font-size: 18px;
}

.mini:active {
  color: #003178;
}

.mini--danger:active {
  color: #ba1a1a;
}

.track {
  width: 100%;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: #eceef0;
}

.track--thin {
  height: 6px;
  margin-top: 4px;
}

.track div {
  height: 100%;
  border-radius: 999px;
}

.c-pri {
  color: #003178;
}

.c-sec {
  color: #00639a;
}

.c-tert {
  color: #674600;
}

.bg-pri {
  background: #003178;
}

.bg-sec {
  background: #00639a;
}

.bg-tert {
  background: #ffba38;
}

.card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid rgba(195, 198, 212, 0.4);
}

.card__file {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.card__file ion-icon {
  font-size: 16px;
}

.card__file.file ion-icon {
  color: #00639a;
}

.card__file.ok {
  color: #047857;
}

.more {
  display: flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: 8px;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 500;
  color: #003178;
  background: #f2f4f6;
}

.more ion-icon {
  font-size: 14px;
}

.link {
  font-size: 11px;
  font-weight: 700;
  color: #00639a;
  text-align: right;
}

.sq {
  width: 32px;
  height: 32px;
  flex: none;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sq ion-icon {
  font-size: 18px;
}

.sq--amber {
  background: #ffdeac;
  color: #281900;
}

.sq--blue {
  background: #cee5ff;
  color: #001d32;
}

.count {
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(255, 222, 172, 0.4);
  color: #604100;
}

.jury {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
  background: #f2f4f6;
  border: 1px solid rgba(195, 198, 212, 0.5);
}

.jury__title {
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
}

.done {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  background: #d1fae5;
  color: #065f46;
}

.done ion-icon {
  font-size: 12px;
}

.jury__foot {
  padding-top: 8px;
  border-top: 1px solid rgba(195, 198, 212, 0.4);
}

.avatars {
  display: flex;
}

.avatars div {
  width: 28px;
  height: 28px;
  margin-left: -8px;
  border-radius: 50%;
  border: 2px solid #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}

.avatars div:first-child {
  margin-left: 0;
}

.av-pri {
  background: #003178;
}

.av-sec {
  background: #00639a;
}

.av-tert {
  background: #674600;
}

.assign {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: 11px;
  font-weight: 700;
  color: #003178;
}

.assign ion-icon {
  font-size: 14px;
}

.act {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 700;
}

.act ion-icon {
  font-size: 16px;
}

.act--soft {
  background: #d9e2ff;
  color: #001945;
}

.act--line {
  border: 1px solid #c3c6d4;
  color: #191c1e;
}

.tune {
  display: flex;
  padding: 6px;
  border-radius: 8px;
  color: #003178;
}

.tune ion-icon {
  font-size: 22px;
}

.crit {
  padding: 10px;
  border-radius: 12px;
  background: #f2f4f6;
}

.crit b {
  font-size: 12px;
  line-height: 16px;
}

.crit span {
  display: block;
  margin-top: 4px;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.ann {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px;
  border-radius: 12px;
}

.ann--solid {
  border: 1px solid rgba(195, 198, 212, 0.6);
}

.ann--dashed {
  border: 1px dashed #c3c6d4;
  background: rgba(242, 244, 246, 0.6);
}

.ann__ico {
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ann__text b {
  display: block;
  font-size: 12px;
  line-height: 16px;
}

.ann__text span {
  display: block;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
}

.release {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 0;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 700;
  color: #fff;
  background: #003178;
  transition: transform 0.15s;
}

.release:active {
  transform: scale(0.98);
}

.tabs {
  display: flex;
  justify-content: space-around;
  align-items: center;
  height: 80px;
  padding: 4px 16px env(safe-area-inset-bottom);
  background: #fff;
  border-top: 1px solid #c3c6d4;
  box-shadow: 0 -4px 6px rgba(0, 0, 0, 0.06);
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}

.tabs a {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 6px 10px;
  border-radius: 12px;
  color: #434652;
  cursor: pointer;
  transition: transform 0.15s;
}

.tabs a:active {
  transform: scale(0.95);
}

.tabs a.on {
  background: #0d47a1;
  color: #a1bbff;
}

.tabs ion-icon {
  font-size: 24px;
}

.tabs span {
  font-size: 11px;
  line-height: 14px;
  font-weight: 500;
}

.tabs a.on span {
  font-weight: 700;
}

.overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  background: rgba(45, 49, 51, 0.4);
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s;
}

.overlay.show {
  opacity: 1;
  pointer-events: auto;
}

.drawer {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 51;
  width: 288px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  padding: calc(env(safe-area-inset-top, 0px) + 16px) 16px 16px;
  background: #f7f9fb;
  border-right: 1px solid #c3c6d4;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.18);
  transform: translateX(-100%);
  transition: transform 0.2s ease-in-out;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}

.drawer.show {
  transform: translateX(0);
}

.drawer__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 16px;
  border-bottom: 1px solid #c3c6d4;
}

.drawer__emblem {
  width: 48px;
  height: 48px;
  flex: none;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: #0d47a1;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
}

.drawer__emblem ion-icon {
  font-size: 26px;
}

.drawer__who strong {
  display: block;
  font-size: 16px;
  line-height: 24px;
  font-weight: 700;
  color: #003178;
}

.drawer__who span {
  display: block;
  font-size: 11px;
  line-height: 14px;
  font-weight: 500;
  color: #434652;
}

.drawer__who small {
  font-size: 11px;
  font-weight: 500;
  color: #737783;
}

.drawer__nav {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 16px;
}

.drawer__nav a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #434652;
  text-decoration: none;
  transition: background 0.15s;
}

.drawer__nav a:active {
  background: #e6e8ea;
}

.drawer__nav a.on {
  background: #cee5ff;
  color: #001d32;
}

.drawer__foot {
  padding-top: 16px;
  border-top: 1px solid #c3c6d4;
}

.drawer__ver {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  padding: 4px 16px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 500;
  color: #434652;
  background: #f2f4f6;
}

.drawer__ver b {
  font-weight: 600;
  color: #00639a;
}

.logout {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 0;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 700;
  color: #ba1a1a;
}

.logout:active {
  background: #ffdad6;
}

/* ---------- Tambahan ---------- */
.ion-page {
  color-scheme: light;
}

.empty {
  padding: 16px 0;
  text-align: center;
  font-size: 12px;
  color: #737783;
}

.card__file[role='button'] {
  cursor: pointer;
}


/* === Perbaikan ukuran tombol (otomatis) === */
.filters button { min-height: 34px; }
.more { min-height: 32px; padding: 6px 12px; }
.mini { min-width: 34px; min-height: 34px; align-items: center; justify-content: center; }
.assign { min-height: 32px; }
</style>