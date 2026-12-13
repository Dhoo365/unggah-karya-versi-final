<template>
  <ion-page>
    <ion-content :fullscreen="true" class="peserta-content">
      <div class="page">

        <!-- Header -->
        <AppTopbar peran="siswa" judul="Karya Saya" subjudul="Portal Siswa • Kota Manado">
          <template #akhir><AvatarAkun peran="siswa" /></template>
        </AppTopbar>

        <main class="main">

          <!-- Kartu Profil Siswa -->
          <section class="profile-card">
            <div class="profile-card__head">
              <span class="profile-card__avatar">{{ inisial(siswa.nama) }}</span>
              <div class="profile-card__info">
                <strong>{{ siswa.nama }}</strong>
                <small>NISN: {{ siswa.nisn }} • {{ siswa.sekolah }}</small>
              </div>
            </div>

            <div class="profile-card__stats">
              <div class="stat-box">
                <span class="stat-box__label">Total Capaian</span>
                <div class="stat-box__val">
                  <strong>{{ jumlahJuara }}</strong> <small>Juara</small>
                </div>
                <small class="stat-box__ket">Sepanjang menjadi peserta{{ juaraTahunIni ? ` • ${juaraTahunIni} tahun ${tahunIni}` : '' }}</small>
              </div>

              <div class="stat-box">
                <span class="stat-box__label">Karya Terkirim</span>
                <div class="stat-box__val">
                  <strong>{{ karya.length }}</strong> <small>Karya</small>
                </div>
                <small class="stat-box__ket">{{ berjalan.length }} sedang berjalan • {{ karya.length - berjalan.length }} selesai</small>
              </div>
            </div>

            <div class="profile-card__footer">
              <span>SIKARYA Dikda Sulut</span>
              <span class="badge-status" role="button" @click="buka(SISWA_ROUTES.profil)">
                <ion-icon :icon="checkmarkCircle" />
                Diverifikasi Guru
              </span>
            </div>
          </section>

          <KotakCari v-model="cari" placeholder="Cari judul karya, lomba, atau bidang..." />

          <!-- Filter Tab -->
          <div class="filter-tabs" role="tablist" aria-label="Filter karya">
            <button
              v-for="t in TABS"
              :key="t.key"
              type="button"
              role="tab"
              class="filter-btn"
              :class="{ 'filter-btn--active': filterAktif === t.key }"
              :aria-selected="filterAktif === t.key"
              @click="pilihTab(t.key)"
            >
              <ion-icon v-if="filterAktif === t.key" :icon="checkmark" />
              {{ t.label }} <span class="filter-badge">{{ jumlahTab(t.key) }}</span>
            </button>
          </div>

          <div class="tahun-bar">
            <label class="tahun-pilih">
              <ion-icon :icon="calendarOutline" />
              <select v-model="tahunAktif" @change="halaman = 1">
                <option value="semua">Semua tahun</option>
                <option v-for="t in daftarTahun" :key="t" :value="t">Tahun {{ t }}</option>
              </select>
            </label>
            <button type="button" class="tahun-bantu" @click="jelaskanStatus"><ion-icon :icon="helpCircleOutline" /> Arti status</button>
          </div>
          <p class="keterangan-tab">{{ KET_TAB[filterAktif] }}</p>

          <!-- Daftar karya (terbaru di atas, 5 per halaman) -->
          <div class="achievement-list">
            <p v-if="memuat" class="ach-card__desc sk-memuat">Memuat karya Anda...</p>
            <p v-else-if="!karyaFilter.length" class="ach-card__desc">
              {{ cari.trim() ? `Tidak ada karya yang cocok dengan “${cari.trim()}”.` : karya.length ? 'Tidak ada karya pada pilihan ini.' : 'Belum ada karya yang dikirim. Pilih lomba dan unggah karya pertama Anda dari tab Lomba.' }}
            </p>

            <article
              v-for="k in karyaHalaman"
              :key="k.idKaryaLomba"
              class="ach-card"
              :class="{ 'ach-card--gold': k.tahap === 'diumumkan' && juara(k) }"
            >
              <div class="ach-card__top">
                <span class="status" :class="TAHAP[k.tahap].kelas">
                  <ion-icon :icon="k.tahap === 'diumumkan' ? (juara(k) ? ribbonOutline : medalOutline) : TAHAP[k.tahap].ikon" />
                  {{ k.tahap === 'diumumkan' ? labelHasil(k) : TAHAP[k.tahap].label }}
                </span>
                <small class="ach-card__meta-top">{{ [k.kategori, k.tahun].filter(Boolean).join(' • ') }}</small>
              </div>
              <h3>{{ k.lomba }}</h3>
              <p class="ach-card__desc">{{ k.bidang }} • Karya: "{{ k.judulKarya }}"</p>
              <p class="ach-card__ket">{{ keteranganTahap(k) }}</p>
              <p v-if="k.pengajuan[0]?.status === 'menunggu'" class="aju-tanda">
                <ion-icon :icon="hourglassOutline" /> Pengajuan perubahan data sedang diperiksa admin
              </p>
              <p v-else-if="k.pengajuan[0] && baruDiputuskan(k)" class="aju-tanda" :class="'aju-tanda--' + k.pengajuan[0].status">
                <ion-icon :icon="k.pengajuan[0].status === 'disetujui' ? checkmarkCircle : closeCircleOutline" />
                Pengajuan perubahan {{ k.pengajuan[0].status === 'disetujui' ? 'disetujui' : 'ditolak' }} admin
              </p>

              <template v-if="k.tahap === 'diumumkan'">
                <div v-if="k.nilai !== null" class="score-box">
                  <span class="score-box__label">Nilai Akhir Dewan Juri</span>
                  <strong class="score-box__val">{{ k.nilai }} <small>/ 100</small></strong>
                </div>
                <blockquote v-if="k.catatanJuri" class="quote-box">
                  <ion-icon :icon="chatboxEllipsesOutline" />
                  <p>"{{ k.catatanJuri }}"</p>
                </blockquote>
                <div v-if="k.idSertifikat" class="ach-card__actions" :class="{ 'ach-card__actions--single': !(juara(k) && k.adaSk) }">
                  <button v-if="juara(k) && k.adaSk" type="button" class="btn-outline" @click="lihatSk(String(k.idLomba))">
                    <ion-icon :icon="documentTextOutline" />
                    Lihat SK
                  </button>
                  <button type="button" class="btn-primary-sm" @click="unduhSertifikat(String(k.idSertifikat))">
                    <ion-icon :icon="cloudDownloadOutline" />
                    {{ juara(k) ? 'Unduh E-Sertifikat Juara' : 'Unduh Sertifikat Partisipasi' }}
                  </button>
                </div>
                <button v-if="k.idSertifikat" type="button" class="lapor" @click="laporKesalahan(k)">
                  Ada kesalahan data di sertifikat? Laporkan ke admin
                </button>
              </template>

              <div class="kartu-aksi">
                <button type="button" class="detail-toggle" @click="toggleDetail(k.idKaryaLomba)">
                  <ion-icon :icon="dibuka.has(k.idKaryaLomba) ? chevronUpOutline : chevronDownOutline" />
                  {{ dibuka.has(k.idKaryaLomba) ? 'Tutup tahapan lomba' : 'Lihat tahapan lomba' }}
                </button>
                <button type="button" class="lihat-karya" @click="dipilihId = k.idKaryaLomba">
                  <ion-icon :icon="documentTextOutline" /> Detail karya
                </button>
              </div>
              <ol v-if="dibuka.has(k.idKaryaLomba)" class="tahapan">
                <li v-for="t in daftarTahap(k.jadwal)" :key="t.kode" :class="'tahapan--' + t.keadaan">
                  <i></i>
                  <div><b>{{ t.label }}</b><small>{{ t.rentang }}</small></div>
                </li>
              </ol>
            </article>

            <!-- Halaman -->
            <nav v-if="jumlahHalaman > 1" class="halaman" aria-label="Halaman karya">
              <button type="button" :disabled="halaman === 1" @click="halaman--"><ion-icon :icon="chevronBackOutline" /> Sebelumnya</button>
              <span>{{ halaman }} / {{ jumlahHalaman }}</span>
              <button type="button" :disabled="halaman === jumlahHalaman" @click="halaman++">Berikutnya <ion-icon :icon="chevronForwardOutline" /></button>
            </nav>
            <small v-if="karyaFilter.length" class="halaman__info">
              Menampilkan {{ (halaman - 1) * PER_HALAMAN + 1 }}–{{ Math.min(halaman * PER_HALAMAN, karyaFilter.length) }} dari {{ karyaFilter.length }} karya • terbaru di atas
            </small>
          </div>

          <!-- Banner SNBP & Beasiswa -->
          <section class="snbp-banner">
            <div class="snbp-banner__icon">
              <ion-icon :icon="schoolOutline" />
            </div>

            <div class="snbp-banner__text">
              <strong>Kebutuhan SNBP &amp; Beasiswa</strong>
              <p>
                Sertifikat juara diterbitkan Admin Dikda Sulut dan portofolio dapat dicetak sebagai
                PDF untuk melengkapi berkas SNBP atau beasiswa.
              </p>
            </div>
          </section>

          <!-- Tombol Cetak Portofolio -->
          <button type="button" class="btn-cta-gold" @click="cetakPortofolio">
            <ion-icon :icon="printOutline" />
            <span>Cetak Portofolio Prestasi Resmi (PDF)</span>
          </button>

        </main>
      </div>
    </ion-content>
    <SiswaTabbar />

    <PanelKaryaSiswa :karya="dipilih" :nama-siswa="siswa.nama" @tutup="dipilihId = null" @diperbarui="muat" />
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { cetakPortofolio as cetakPortofolioPdf } from '../../lib/portofolio';
import { bukaSertifikat } from '../../lib/sertifikat';
import { ref, reactive, computed, watch } from 'vue';
import KotakCari from '../../components/KotakCari.vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { ambilAkunSiswa, ambilKaryaSaya, laporKesalahanSertifikat } from '../../services/siswaService';
import type { KaryaSaya, TahapKarya } from '../../services/siswaService';
import { daftarTahap } from '../../lib/tahapanLomba';
import { fmtTanggal } from '../../lib/tanggal';
import { PesanError } from '../../lib/supabase';
import {
  arrowBack,
  documentTextOutline,
  checkmarkCircle,
  checkmark,
  ribbonOutline,
  medalOutline,
  chatboxEllipsesOutline,
  cloudDownloadOutline,
  documentAttachOutline,
  timeOutline,
  calendarOutline,
  hourglassOutline,
  schoolOutline,
  printOutline,
  cloudUploadOutline,
  folder,
  personOutline,
  shieldCheckmarkOutline,
  alertCircleOutline,
  closeCircleOutline,
  helpCircleOutline,
  chevronDownOutline,
  chevronUpOutline,
  chevronBackOutline,
  chevronForwardOutline,
} from 'ionicons/icons';

import { useSiswaAksi, SISWA_ROUTES } from '../../composables/useSiswaAksi';
import SiswaTabbar from './SiswaTabbar.vue';
import PanelKaryaSiswa from './PanelKaryaSiswa.vue';

const { kembali, ganti, buka, bukaDokumen, pilihMenu, info, toast, formAlert, jalankan } = useSiswaAksi();

type Tab = 'berjalan' | 'riwayat' | 'semua';
const TABS: { key: Tab; label: string }[] = [
  { key: 'berjalan', label: 'Sedang Berjalan' },
  { key: 'riwayat', label: 'Riwayat & Hasil' },
  { key: 'semua', label: 'Semua' },
];
const KET_TAB: Record<Tab, string> = {
  berjalan: 'Karya pada lomba yang hasilnya belum diumumkan: verifikasi berkas, penjurian, atau menunggu pengumuman.',
  riwayat: 'Lomba yang hasilnya sudah diumumkan, dari yang terbaru. Sertifikat bisa langsung diunduh.',
  semua: 'Semua karya yang pernah Anda kirim sepanjang menjadi peserta.',
};
const PER_HALAMAN = 5;

const TAHAP: Record<TahapKarya, { label: string; kelas: string; ikon: string; arti: string }> = {
  verifikasi: { label: 'Verifikasi Berkas', kelas: 'status-amber-light', ikon: shieldCheckmarkOutline, arti: 'Admin sedang memeriksa kelengkapan dan kesesuaian berkas karya.' },
  revisi: { label: 'Perlu Revisi', kelas: 'status-red', ikon: alertCircleOutline, arti: 'Berkas perlu diperbaiki sebelum batas revisi; lihat catatan admin.' },
  ditolak: { label: 'Tidak Lolos Verifikasi', kelas: 'status-red', ikon: closeCircleOutline, arti: 'Berkas tidak memenuhi syarat sehingga karya tidak dinilai juri.' },
  penjurian: { label: 'Dalam Penjurian', kelas: 'status-amber-light', ikon: timeOutline, arti: 'Berkas lolos verifikasi; dewan juri sedang/akan menilai karya sesuai jadwal penjurian.' },
  menunggu_pengumuman: { label: 'Menunggu Pengumuman', kelas: 'status-blue', ikon: hourglassOutline, arti: 'Penjurian selesai; admin merekap nilai semua juri lalu mengumumkan pemenang.' },
  diumumkan: { label: 'Diumumkan', kelas: 'status-blue', ikon: medalOutline, arti: 'Hasil resmi sudah dirilis: nilai, peringkat, dan e-sertifikat tersedia.' },
};

const filterAktif = ref<Tab>('berjalan');
const tahunAktif = ref('semua');
const halaman = ref(1);
const dibuka = reactive(new Set<number>());

const siswa = reactive({ nama: '', nisn: '', sekolah: '' });
const karya = ref<KaryaSaya[]>([]);
const memuat = ref(true);

const tahunIni = String(new Date().getFullYear());
const juara = (k: KaryaSaya) => k.peringkat !== null && k.peringkat >= 1 && k.peringkat <= 3;
const berjalan = computed(() => karya.value.filter((k) => k.tahap !== 'diumumkan'));
const jumlahJuara = computed(() => karya.value.filter((k) => k.tahap === 'diumumkan' && juara(k)).length);
const juaraTahunIni = computed(() => karya.value.filter((k) => k.tahap === 'diumumkan' && juara(k) && k.tahun === tahunIni).length);
const daftarTahun = computed(() => [...new Set(karya.value.map((k) => k.tahun).filter(Boolean))].sort().reverse());

const cocokTab = (k: KaryaSaya, t: Tab) => (t === 'semua' ? true : t === 'berjalan' ? k.tahap !== 'diumumkan' : k.tahap === 'diumumkan');
const cari = ref('');
const cocokCari = (k: KaryaSaya) => {
  const q = cari.value.trim().toLowerCase();
  return !q || [k.judulKarya, k.lomba, k.bidang, k.kategori, k.tahun].some((x) => (x ?? '').toLowerCase().includes(q));
};
watch(cari, () => { halaman.value = 1; });

const jumlahTab = (t: Tab) => karya.value.filter((k) => cocokCari(k) && cocokTab(k, t)).length;

/** Terbaru di atas (tanggal unggah), sesuai tab & tahun. */
const karyaFilter = computed(() =>
  karya.value
    .filter((k) => cocokCari(k) && cocokTab(k, filterAktif.value) && (tahunAktif.value === 'semua' || k.tahun === tahunAktif.value))
    .sort((a, b) => (b.diunggah || '').localeCompare(a.diunggah || '')),
);
const jumlahHalaman = computed(() => Math.max(1, Math.ceil(karyaFilter.value.length / PER_HALAMAN)));
const karyaHalaman = computed(() => karyaFilter.value.slice((halaman.value - 1) * PER_HALAMAN, halaman.value * PER_HALAMAN));

function pilihTab(t: Tab) {
  filterAktif.value = t;
  halaman.value = 1;
}

function toggleDetail(id: number) {
  if (dibuka.has(id)) dibuka.delete(id);
  else dibuka.add(id);
}

function keteranganTahap(k: KaryaSaya): string {
  const j = k.jadwal;
  switch (k.tahap) {
    case 'verifikasi':
      return 'Berkas sedang diperiksa admin.';
    case 'revisi':
      return `Perbaiki lalu unggah ulang berkas.${k.catatanValidasi ? ` Catatan admin: "${k.catatanValidasi}"` : ''}`;
    case 'ditolak':
      return k.catatanValidasi ? `Catatan admin: "${k.catatanValidasi}"` : 'Karya tidak lolos verifikasi berkas.';
    case 'penjurian':
      return j.mulaiPenjurian
        ? `Penjurian ${fmtTanggal(j.mulaiPenjurian, true)}${j.selesaiPenjurian ? ` – ${fmtTanggal(j.selesaiPenjurian, true)}` : ''}. Pengumuman ${fmtTanggal(j.pengumuman) || 'menyusul'}.`
        : `Pengumuman dijadwalkan ${formatPengumuman(k.tanggalPengumuman)}.`;
    case 'menunggu_pengumuman':
      return `Hasil diumumkan ${fmtTanggal(j.pengumuman) || 'segera'}. Anda akan mendapat notifikasi otomatis.`;
    default:
      return `Diumumkan${k.tanggalPengumuman ? ` ${fmtTanggal(k.tanggalPengumuman)}` : ''}.`;
  }
}

function jelaskanStatus() {
  info(
    'Arti Status Karya',
    (Object.values(TAHAP) as { label: string; arti: string }[]).map((t) => `${t.label}: ${t.arti}`).join(' • ') +
      ' • Setelah diumumkan, karya pindah dari "Sedang Berjalan" ke "Riwayat & Hasil".',
  );
}

function labelHasil(k: KaryaSaya) {
  if (juara(k)) return `Juara ${k.peringkat}`;
  if (k.peringkat) return `Peringkat ${k.peringkat}`;
  return 'Peserta';
}

const formatPengumuman = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA'
    : 'Belum dijadwalkan';

/* ---------- Detail karya & pengajuan perubahan ---------- */
const dipilihId = ref<number | null>(null);
const dipilih = computed(() => karya.value.find((k) => k.idKaryaLomba === dipilihId.value) ?? null);
/** Keputusan admin ditandai di kartu selama 14 hari. */
const baruDiputuskan = (k: KaryaSaya) => {
  const t = k.pengajuan[0]?.diputuskan;
  return !!t && Date.now() - new Date(t).getTime() < 14 * 864e5;
};

onIonViewWillEnter(() => muat(true));

async function muat(awal: boolean | Event = false) {
  memuat.value = awal === true || !karya.value.length;
  try {
    const [akun, daftar] = await Promise.all([ambilAkunSiswa(), ambilKaryaSaya()]);
    Object.assign(siswa, { nama: akun.nama, nisn: akun.nisn, sekolah: akun.sekolah });
    karya.value = daftar;
    // Tampilkan tab yang berisi: bila tidak ada yang sedang berjalan, buka riwayat.
    if (awal === true) {
      if (!daftar.some((k) => k.tahap !== 'diumumkan') && daftar.length) filterAktif.value = 'riwayat';
      halaman.value = 1;
    }
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat karya Anda.', 'danger');
  } finally {
    memuat.value = false;
  }
}

function inisial(nama: string) {
  return nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function lihatSk(id: string) {
  bukaDokumen('sk-pemenang', id);
}

/** E-sertifikat juara & partisipasi diterbitkan otomatis saat hasil diumumkan. */
async function unduhSertifikat(id: string) {
  try {
    await bukaSertifikat(id);
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal membuka sertifikat.', 'danger');
  }
}

async function laporKesalahan(k: KaryaSaya) {
  if (!k.idSertifikat) return;
  const d = await formAlert(
    'Laporkan Kesalahan Sertifikat',
    [{ name: 'pesan', type: 'textarea', placeholder: 'Mis. ejaan nama salah, seharusnya "...". Bidang lomba tertulis keliru.' }],
    'Kirim',
    (v) => ((v.pesan ?? '').trim().length < 10 ? 'Jelaskan kesalahannya (minimal 10 karakter).' : ''),
    'Sertifikat Anda tetap bisa diunduh. Laporan ini hanya untuk meminta admin memperbaiki data yang keliru.',
  );
  if (!d) return;
  await jalankan('Mengirim laporan...', () => laporKesalahanSertifikat(k.idSertifikat!, d.pesan.trim()), 'Laporan terkirim ke admin.');
}

function cetakPortofolio() {
  try {
    cetakPortofolioPdf(siswa, karya.value);
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal menyiapkan portofolio.', 'danger');
  }
}


</script>

<style scoped>
.peserta-content {
  --background: #f7f9fb;
}

.page {
  min-height: 100%;
  background: #f7f9fb;
  color: #191c1e;
  font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
}

ion-icon {
  flex: none;
  font-size: 20px;
}

button {
  border: 0;
  background: none;
  padding: 0;
  font-family: inherit;
  color: inherit;
  cursor: pointer;
  text-align: left;
}

h1,
h2,
h3,
p {
  margin: 0;
}

small {
  font-size: 11px;
}

/* ---------- Header ---------- */

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 12px 10px;
  background: #fff;
  border-bottom: 1px solid #d7dbe5;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.brand__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand__text strong {
  font-size: 15px;
  line-height: 20px;
  font-weight: 800;
  color: #003178;
}

.brand__text span {
  font-size: 11px;
  line-height: 14px;
  color: #50545d;
}

.bar__actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  display: flex;
  padding: 6px;
  color: #003178;
}

.icon-btn ion-icon {
  font-size: 22px;
}

.main {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 14px 14px 28px;
}

/* ---------- Profile Card ---------- */

.profile-card {
  padding: 16px;
  border-radius: 18px;
  background: linear-gradient(135deg, #002256 0%, #0b4fa6 100%);
  color: #fff;
  box-shadow: 0 4px 12px rgba(0, 49, 120, 0.2);
}

.profile-card__head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.profile-card__avatar {
  width: 44px;
  height: 44px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.profile-card__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.profile-card__info strong {
  font-size: 16px;
  font-weight: 800;
  line-height: 22px;
}

.profile-card__info small {
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.85);
}

.dok-aksi {
  display: grid;
  margin-top: 12px;
}
.dok-aksi__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 8px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
  font: inherit;
  font-size: 12px;
  font-weight: 700;
  color: inherit;
  cursor: pointer;
}
.dok-aksi__btn ion-icon {
  flex: none;
  font-size: 16px;
}
.profile-card__stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.stat-box {
  padding: 10px 12px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.15);
}

.stat-box__label {
  display: block;
  font-size: 10.5px;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 2px;
}

.stat-box__val {
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.stat-box__val strong {
  font-size: 16px;
  font-weight: 800;
}

.stat-box__val small {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.9);
}

.profile-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);
}

.badge-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  font-size: 10.5px;
  font-weight: 700;
}

.badge-status ion-icon {
  font-size: 13px;
  color: #72efb2;
}

/* ---------- Filter Tabs ---------- */

.filter-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: #eef0f4;
  border: 1px solid #dfe2e8;
}

.filter-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 38px;
  padding: 4px 6px;
  border-radius: 9px;
  font-size: 11.5px;
  font-weight: 700;
  color: #50545d;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.filter-btn ion-icon {
  font-size: 15px;
}

.filter-btn--active {
  background: #003178;
  color: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.filter-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: #dce7ff;
  color: #003178;
  font-size: 9.5px;
  font-weight: 800;
}

.filter-btn--active .filter-badge {
  background: #fff;
  color: #003178;
}

/* ---------- Achievement List & Cards ---------- */

.achievement-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ach-card {
  padding: 16px;
  border-radius: 16px;
  background: #fff;
  border: 1px solid #dfe2e8;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}

.ach-card--gold {
  border: 1.5px solid #f6d060;
  box-shadow: 0 2px 8px rgba(246, 208, 96, 0.2);
}

.ach-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.ach-card__meta-top {
  font-weight: 600;
  color: #606572;
}

.ach-card h3 {
  font-size: 15px;
  line-height: 21px;
  font-weight: 800;
  color: #191c1e;
  margin-bottom: 4px;
}

.ach-card__desc {
  font-size: 11.5px;
  line-height: 16px;
  color: #50545d;
}

/* Status Pills */

.status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
  line-height: 15px;
}

.status ion-icon {
  font-size: 13px;
}

.status-amber {
  background: #fff3cd;
  color: #8a5a00;
}

.status-blue {
  background: #cfe3fb;
  color: #0b4fa6;
}

.status-amber-light {
  background: #fff8e1;
  color: #9c6500;
}

/* Score Box */

.score-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #f4f6fa;
  border: 1px solid #e1e5ed;
}

.score-box__label {
  font-size: 11.5px;
  font-weight: 600;
  color: #50545d;
}

.score-box__val {
  font-size: 18px;
  font-weight: 800;
  color: #003178;
}

.score-box__val small {
  font-size: 11px;
  font-weight: 600;
  color: #606572;
}

/* Quote Box */

.quote-box {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fafbfc;
  border-left: 3px solid #0b4fa6;
}

.quote-box ion-icon {
  font-size: 16px;
  color: #0b4fa6;
  margin-top: 1px;
}

.quote-box p {
  font-size: 11.5px;
  line-height: 16px;
  font-style: italic;
  color: #3d4452;
}

/* Schedule Box */

.schedule-box {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  background: #fff9e6;
  border: 1px solid #fce8b2;
}

.schedule-box__icon {
  width: 32px;
  height: 32px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #ffe89e;
  color: #8a5a00;
}

.schedule-box__icon ion-icon {
  font-size: 17px;
}

.schedule-box__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.schedule-box__text strong {
  font-size: 11px;
  font-weight: 700;
  color: #8a5a00;
}

.schedule-box__text span {
  font-size: 11.5px;
  font-weight: 600;
  color: #3d4452;
}

.pending-notice {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
  padding: 8px;
  border-radius: 8px;
  background: #f2f4f8;
  color: #606572;
  font-size: 11px;
  font-weight: 600;
}

.pending-notice ion-icon {
  font-size: 15px;
  color: #747985;
}

/* Card Actions */

.ach-card__actions {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 8px;
  margin-top: 12px;
}

.ach-card__actions--single {
  grid-template-columns: 1fr;
}

.btn-outline,
.btn-primary-sm,
.btn-light-blue {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 0 10px;
  border-radius: 10px;
  font-size: 11.5px;
  font-weight: 700;
}

.btn-outline {
  background: #fff;
  border: 1px solid #aeb4c1;
  color: #003178;
}

.btn-primary-sm {
  background: #003178;
  color: #fff;
}

.btn-light-blue {
  background: #e8f1fd;
  border: 1px solid #c5dbf8;
  color: #0b4fa6;
}

.btn-outline ion-icon,
.btn-primary-sm ion-icon,
.btn-light-blue ion-icon {
  font-size: 16px;
}

/* ---------- SNBP Banner ---------- */

.snbp-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border-radius: 16px;
  background: #eef5ff;
  border: 1px solid #cfe3fb;
}

.snbp-banner__icon {
  width: 36px;
  height: 36px;
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #003178;
  color: #fff;
}

.snbp-banner__icon ion-icon {
  font-size: 20px;
}

.snbp-banner__text strong {
  display: block;
  font-size: 13px;
  font-weight: 800;
  color: #003178;
  margin-bottom: 3px;
}

.snbp-banner__text p {
  font-size: 11.5px;
  line-height: 17px;
  color: #3d4452;
}

/* ---------- CTA Gold Button ---------- */

.btn-cta-gold {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 50px;
  padding: 0 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, #f6d060 0%, #e5b323 100%);
  color: #382600;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 3px 8px rgba(229, 179, 35, 0.3);
}

.btn-cta-gold ion-icon {
  font-size: 20px;
  color: #382600;
}

/* ---------- Bottom Navigation Bar ---------- */

.pending-notice,
.badge-status {
  cursor: pointer;
}

/* === Perbaikan ukuran tombol (otomatis) === */
.btn-outline, .btn-primary-sm { white-space: nowrap; }
/* Fase 3: status rinci, tahun, tahapan, halaman */
.stat-box__ket { display: block; margin-top: 2px; font-size: 10px; line-height: 13px; color: #64748b; }
.status-red { background: #fdecec; color: #b42318; }
.tahun-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; }
.tahun-pilih { display: flex; align-items: center; gap: 6px; padding: 6px 10px; border: 1px solid #c3c6d4; border-radius: 10px; background: #fff; color: #003178; }
.tahun-pilih select { border: 0; background: none; font: inherit; font-size: 13px; font-weight: 600; color: #003178; outline: none; }
.tahun-bantu { display: flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: #00639a; }
.tahun-bantu ion-icon { font-size: 18px; }
.keterangan-tab { margin: 6px 2px 0 !important; font-size: 12px; line-height: 17px; color: #64748b; }
.ach-card__ket { margin-top: 6px !important; font-size: 12px; line-height: 17px; color: #434652; }
.lapor { margin-top: 8px; font-size: 11px; font-weight: 600; text-decoration: underline; color: #64748b; }
.detail-toggle { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: #003178; }
.kartu-aksi { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; }
.lihat-karya {
  display: inline-flex; flex: none; align-items: center; gap: 5px; padding: 7px 12px; border: 1px solid #003178; border-radius: 999px;
  background: #fff; font: inherit; font-size: 12px; font-weight: 700; color: #003178; cursor: pointer;
}
.lihat-karya ion-icon { font-size: 15px; }
.aju-tanda { display: flex; align-items: center; gap: 6px; margin: 6px 0 0; padding: 6px 10px; border-radius: 10px; background: #fff7e6; font-size: 11.5px; font-weight: 700; color: #b45309; }
.aju-tanda ion-icon { flex: none; font-size: 15px; }
.aju-tanda--disetujui { background: #ecfdf5; color: #047857; }
.aju-tanda--ditolak { background: #fef2f2; color: #b91c1c; }
.detail-toggle ion-icon { font-size: 16px; }
.tahapan { display: flex; flex-direction: column; gap: 0; margin: 8px 0 0; padding: 0; list-style: none; }
.tahapan li { position: relative; display: flex; gap: 10px; padding: 6px 0 6px 2px; }
.tahapan li i { width: 10px; height: 10px; flex: none; margin-top: 4px; border-radius: 50%; background: #c3c6d4; }
.tahapan li div { display: flex; flex-direction: column; }
.tahapan li b { font-size: 12px; }
.tahapan li small { font-size: 11px; color: #64748b; }
.tahapan--selesai i { background: #94a3b8 !important; }
.tahapan--berjalan i { background: #10b981 !important; box-shadow: 0 0 0 3px #d1fae5; }
.tahapan--berjalan b { color: #047857; }
.tahapan--nanti i { background: #3b6fd4 !important; }
.halaman { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; }
.halaman button { display: flex; align-items: center; gap: 4px; padding: 8px 12px; border: 1px solid #c3c6d4; border-radius: 10px; background: #fff; font-size: 12px; font-weight: 700; color: #003178; }
.halaman button:disabled { opacity: 0.4; cursor: not-allowed; }
.halaman button ion-icon { font-size: 16px; }
.halaman span { font-size: 12px; font-weight: 700; color: #434652; }
.halaman__info { display: block; text-align: center; color: #64748b; }
</style>
