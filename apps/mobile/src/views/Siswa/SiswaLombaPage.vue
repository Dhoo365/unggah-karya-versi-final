<template>
  <ion-page>
    <ion-content :fullscreen="true" class="lomba-content">
      <div class="lomba">
        <AppTopbar peran="siswa" judul="Lomba" subjudul="Portal Siswa • Kota Manado">
          <template #akhir><AvatarAkun peran="siswa" /></template>
        </AppTopbar>

        <div class="body">
          <section class="intro">
            <h2>Pilih Lomba yang Ingin Diikuti</h2>
            <p>Ketuk kartu lomba untuk melihat ketentuan, jadwal, dan bidang, lalu tekan <b>Daftar</b> pada bidang pilihan Anda.</p>
          </section>

          <KotakCari v-model="cari" placeholder="Cari nama lomba, kategori, atau bidang..." />

          <div class="saring" role="tablist" aria-label="Saring lomba">
            <button
              v-for="s in SARINGAN" :key="s.key" type="button" role="tab" class="saring__chip"
              :class="{ aktif: saring === s.key }" :aria-selected="saring === s.key" @click="saring = s.key"
            >{{ s.label }} <span class="saring__n">{{ jumlah[s.key] }}</span></button>
          </div>

          <template v-if="memuat">
            <div v-for="n in 3" :key="n" class="kartu sk-memuat" style="height: 150px"></div>
          </template>

          <p v-else-if="gagal" class="kosong">Gagal memuat daftar lomba. <a href="#" @click.prevent="muat">Coba lagi</a></p>
          <p v-else-if="!tampil.length" class="kosong">
            {{ cari.trim() ? `Tidak ada lomba yang cocok dengan “${cari.trim()}”.` : saring === 'ikut' ? 'Anda belum mengikuti lomba apa pun.' : 'Belum ada lomba pada pilihan ini.' }}
          </p>

          <article
            v-for="l in tampil" v-else :key="l.data.id" class="kartu" role="button" tabindex="0"
            :aria-label="`Lihat lomba ${l.data.nama}`" @click="lembar = l" @keydown.enter="lembar = l"
          >
            <div class="kartu__atas">
              <span class="pil pil--kategori">{{ l.data.kategori || 'Lomba' }}</span>
              <span class="pil" :class="'pil--' + l.status.nada">{{ l.status.teks }}</span>
            </div>
            <h3 class="kartu__judul">{{ l.data.nama }}</h3>
            <p v-if="l.data.deskripsi" class="kartu__desk">{{ l.data.deskripsi }}</p>
            <div class="kartu__bidang">
              <span v-for="b in l.data.bidang" :key="b.id" class="bidang" :class="{ 'bidang--ikut': sudahKirim(b.id) }">
                <ion-icon v-if="sudahKirim(b.id)" :icon="checkmarkCircle" /> {{ b.nama }}
              </span>
            </div>
            <div class="kartu__bawah">
              <span><ion-icon :icon="calendarOutline" /> {{ l.belumBuka ? `Dibuka ${fmtTanggal(l.data.mulai)}` : `Batas unggah ${fmtTanggal(l.data.jadwal.batasUnggah || l.data.batas)}` }}</span>
              <span class="kartu__aksi">{{ l.ikut ? 'Lihat' : 'Lihat & Daftar' }} <ion-icon :icon="chevronForwardOutline" /></span>
            </div>
          </article>
        </div>
      </div>
    </ion-content>
    <SiswaTabbar />

    <!-- Popup detail lomba -->
    <PanelBawah
      :model-value="lembar !== null" :label="lembar?.data.kategori || 'Detail Lomba'" :judul="lembar?.data.nama ?? ''"
      :sub="lembar ? `Jenjang ${lembar.data.jenjang.length ? lembar.data.jenjang.join(' / ') : 'semua'}` : ''"
      @update:model-value="lembar = null"
    >
      <template v-if="lembar">
        <img
          v-if="lembar.data.poster" class="sl-poster" :src="lembar.data.poster" :alt="`Poster ${lembar.data.nama}`"
          @click="poster = { src: lembar.data.poster, judul: `Poster ${lembar.data.nama}` }"
        />
        <p v-if="lembar.data.deskripsi" class="sl-teks">{{ lembar.data.deskripsi }}</p>

        <h3 class="pb-bagian">Jadwal</h3>
        <div class="pb-baris"><span>Pendaftaran</span><b>{{ periodePendaftaran(lembar.data.mulai, lembar.data.jadwal.batasDaftar || lembar.data.batas) }}</b></div>
        <div class="pb-baris"><span>Batas unggah karya</span><b>{{ fmtTanggal(lembar.data.jadwal.batasUnggah || lembar.data.batas) || '-' }}, {{ teksJamBatas(lembar.data.jadwal) }}</b></div>
        <div class="pb-baris"><span>Pengumuman hasil</span><b>{{ fmtTanggal(lembar.data.jadwal.pengumuman || lembar.data.pengumuman) || 'Belum ditentukan' }}</b></div>
        <div v-if="lembar.data.kuotaMaks" class="pb-baris"><span>Kuota per sekolah</span><b>{{ lembar.data.kuotaMaks }} peserta</b></div>

        <template v-if="lembar.data.syarat.length">
          <h3 class="pb-bagian">Persyaratan</h3>
          <ul class="sl-syarat">
            <li v-for="(s, i) in lembar.data.syarat" :key="i">{{ s }}</li>
          </ul>
        </template>

        <button v-if="lembar.data.adaJuknis" type="button" class="pb-tombol sl-juknis" @click="unduhJuknis(lembar.data.id)">
          <ion-icon :icon="documentTextOutline" /> Unduh Petunjuk Teknis (Juknis)
        </button>

        <h3 class="pb-bagian">Pilih Bidang Lomba</h3>
        <div v-for="b in lembar.data.bidang" :key="b.id" class="pb-kartu">
          <div class="sl-bidang">
            <div class="sl-bidang__teks">
              <b>{{ b.nama }}</b>
              <small>{{ labelPeserta(b.jenisPeserta, b.minAnggota, b.maksAnggota) }} • {{ ringkasJenis(b.jenisKarya) }}</small>
            </div>
            <button
              type="button" class="sl-daftar" :class="'sl-daftar--' + tombol(lembar, b.id).nada"
              :disabled="tombol(lembar, b.id).nonaktif" @click="daftarBidang(lembar, b.id)"
            >{{ tombol(lembar, b.id).teks }}</button>
          </div>
          <p v-if="b.deskripsi" class="sl-bidang__desk">{{ b.deskripsi }}</p>
        </div>
      </template>
    </PanelBawah>

    <LihatGambar :src="poster.src" :judul="poster.judul" @tutup="poster = { src: '', judul: '' }" />
  </ion-page>
</template>

<script setup lang="ts">
/**
 * Tab "Lomba" siswa: katalog lomba lebih dulu, lalu siswa memilih lomba & bidang
 * sebelum membuka formulir unggah karya (/unggahkarya?id=…&bidang=…).
 */
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import KotakCari from '../../components/KotakCari.vue';
import PanelBawah from '../../components/PanelBawah.vue';
import LihatGambar from '../../components/LihatGambar.vue';
import SiswaTabbar from './SiswaTabbar.vue';
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter, useIonRouter } from '@ionic/vue';
import { calendarOutline, chevronForwardOutline, checkmarkCircle, documentTextOutline } from 'ionicons/icons';
import { useSiswaAksi, SISWA_ROUTES } from '../../composables/useSiswaAksi';
import { labelPeserta, ringkasJenis } from '../../lib/jenisKarya';
import { fmtTanggal, periodePendaftaran, belumDibuka } from '../../lib/tanggal';
import { hariIniWita, teksJamBatas } from '../../lib/tahapanLomba';
import {
  ambilDaftarLomba, ambilAkunSiswa, ambilKaryaSaya, ambilUrlJuknis,
  type LombaSiswa, type AkunSiswa, type KaryaSaya,
} from '../../services/siswaService';

const { jalankan, bukaUrl, info } = useSiswaAksi();
const ionRouter = useIonRouter();

type Kartu = {
  data: LombaSiswa;
  belumBuka: boolean;
  ditutup: boolean;
  cocok: boolean;
  ikut: boolean;
  status: { teks: string; nada: string };
};

const daftar = ref<LombaSiswa[]>([]);
const akun = ref<AkunSiswa | null>(null);
const karya = ref<KaryaSaya[]>([]);
const memuat = ref(true);
const gagal = ref(false);
const cari = ref('');
const saring = ref<'semua' | 'dibuka' | 'segera' | 'ikut'>('semua');
const lembar = ref<Kartu | null>(null);
const poster = ref({ src: '', judul: '' });

const SARINGAN = [
  { key: 'semua', label: 'Semua' },
  { key: 'dibuka', label: 'Dibuka' },
  { key: 'segera', label: 'Segera Dibuka' },
  { key: 'ikut', label: 'Sudah Saya Ikuti' },
] as const;

async function muat() {
  memuat.value = true;
  gagal.value = false;
  try {
    const [d, a, k] = await Promise.all([ambilDaftarLomba(), ambilAkunSiswa().catch(() => null), ambilKaryaSaya().catch(() => [])]);
    daftar.value = d;
    akun.value = a;
    karya.value = k;
  } catch (e) {
    console.error(e);
    gagal.value = true;
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

const sudahKirim = (idBidang: number) => karya.value.some((k) => k.idBidang === idBidang);

const kartu = computed<Kartu[]>(() =>
  daftar.value.map((l) => {
    const belumBuka = belumDibuka(l.mulai);
    const ditutup = !!l.jadwal.batasUnggah && l.jadwal.batasUnggah < hariIniWita();
    const j = akun.value?.jenjang;
    const cocok = !j || !l.jenjang.length || l.jenjang.includes(j);
    const ikut = l.bidang.some((b) => sudahKirim(b.id));
    const status = ikut ? { teks: 'Sudah Anda ikuti', nada: 'hijau' }
      : belumBuka ? { teks: 'Segera dibuka', nada: 'abu' }
        : ditutup ? { teks: 'Pendaftaran ditutup', nada: 'abu' }
          : !cocok ? { teks: 'Bukan jenjang Anda', nada: 'abu' }
            : { teks: 'Dibuka', nada: 'biru' };
    return { data: l, belumBuka, ditutup, cocok, ikut, status };
  }),
);

const cocokCari = (l: Kartu) => {
  const q = cari.value.trim().toLowerCase();
  return !q || [l.data.nama, l.data.kategori, l.data.deskripsi, ...l.data.bidang.map((b) => b.nama)].some((x) => (x ?? '').toLowerCase().includes(q));
};
const lolos = (l: Kartu, s: typeof saring.value) =>
  s === 'semua' ? true : s === 'dibuka' ? !l.belumBuka && !l.ditutup : s === 'segera' ? l.belumBuka : l.ikut;

const jumlah = computed(() => {
  const c = kartu.value.filter(cocokCari);
  return Object.fromEntries(SARINGAN.map((s) => [s.key, c.filter((l) => lolos(l, s.key)).length])) as Record<typeof saring.value, number>;
});

/** Urutan: lomba yang bisa didaftar lebih dulu, lalu yang diikuti, segera dibuka, ditutup. */
const peringkat = (l: Kartu) => (l.status.nada === 'biru' ? 0 : l.ikut ? 1 : l.belumBuka ? 2 : 3);
const tampil = computed(() =>
  kartu.value
    .filter((l) => cocokCari(l) && lolos(l, saring.value))
    .sort((a, b) => peringkat(a) - peringkat(b) || (a.data.batas ?? '').localeCompare(b.data.batas ?? '')),
);

function tombol(l: Kartu, idBidang: number) {
  if (sudahKirim(idBidang)) return { teks: 'Lihat Karya', nada: 'hijau', nonaktif: false };
  if (l.belumBuka) return { teks: 'Segera', nada: 'abu', nonaktif: true };
  if (l.ditutup) return { teks: 'Ditutup', nada: 'abu', nonaktif: true };
  if (!l.cocok) return { teks: 'Bukan jenjang Anda', nada: 'abu', nonaktif: true };
  return { teks: 'Daftar', nada: 'biru', nonaktif: false };
}

function daftarBidang(l: Kartu, idBidang: number) {
  lembar.value = null;
  if (sudahKirim(idBidang)) {
    ionRouter.navigate(SISWA_ROUTES.hasil, 'forward', 'push');
    return;
  }
  if (l.belumBuka) {
    info('Pendaftaran Belum Dibuka', `Pendaftaran lomba ini dibuka mulai ${fmtTanggal(l.data.mulai)}.`);
    return;
  }
  ionRouter.navigate(`${SISWA_ROUTES.unggah}?id=${l.data.id}&bidang=${idBidang}`, 'forward', 'push');
}

async function unduhJuknis(idLomba: number) {
  const url = await jalankan('Membuka juknis...', () => ambilUrlJuknis(idLomba));
  if (url) bukaUrl(url);
}
</script>

<style scoped>
.lomba-content { --background: #f7f9fb; }
.lomba { min-height: 100%; background: #f7f9fb; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.lomba ion-icon { flex-shrink: 0; }
.body { display: flex; flex-direction: column; gap: 12px; padding: 16px 14px 24px; }

.intro h2 { margin: 0; font-size: 18px; font-weight: 800; color: #0b2a5b; }
.intro p { margin: 4px 0 0; font-size: 12.5px; line-height: 18px; color: #475569; }

.saring { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
.saring::-webkit-scrollbar { display: none; }
.saring__chip {
  display: flex; align-items: center; gap: 6px; flex: none; padding: 8px 14px;
  border: 1px solid #d5dbe5; border-radius: 999px; background: #fff;
  font: inherit; font-size: 12px; font-weight: 700; color: #434652; white-space: nowrap; cursor: pointer;
}
.saring__chip.aktif { border-color: #003178; background: #003178; color: #fff; }
.saring__n { padding: 0 7px; border-radius: 999px; background: rgba(0, 49, 120, 0.1); font-size: 11px; }
.saring__chip.aktif .saring__n { background: rgba(255, 255, 255, 0.2); }

.kosong { padding: 24px 8px; font-size: 13px; text-align: center; color: #64748b; }

.kartu {
  padding: 14px; border: 1px solid #e2e6ec; border-radius: 16px; background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); cursor: pointer; transition: transform 0.12s ease;
}
.kartu:active { transform: scale(0.99); }
.kartu__atas { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pil { padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; white-space: nowrap; }
.pil--kategori { background: #eef2f7; color: #334155; }
.pil--biru { background: #dbeafe; color: #003178; }
.pil--hijau { background: #d1fae5; color: #047857; }
.pil--abu { background: #f1f5f9; color: #64748b; }
.kartu__judul { margin: 10px 0 0; font-size: 16px; line-height: 22px; font-weight: 800; color: #191c1e; }
.kartu__desk {
  margin: 4px 0 0; font-size: 12.5px; line-height: 18px; color: #50545d;
  display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
}
.kartu__bidang { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.bidang { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 999px; background: #f4f6f9; font-size: 11px; font-weight: 600; color: #334155; }
.bidang--ikut { background: #d1fae5; color: #047857; }
.kartu__bawah {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-top: 12px; padding-top: 10px; border-top: 1px solid #eef1f5; font-size: 12px; color: #64748b;
}
.kartu__bawah span { display: inline-flex; align-items: center; gap: 5px; }
.kartu__aksi { font-weight: 800; color: #00639a; }
</style>

<style>
/* Isi popup detail lomba siswa (di-teleport ke body) */
.pb .sl-poster { display: block; width: 100%; max-height: 220px; margin: 10px 0 4px; border-radius: 14px; object-fit: cover; cursor: zoom-in; }
.pb .sl-teks { margin: 8px 0 0; font-size: 13.5px; line-height: 21px; color: #1f2937; white-space: pre-line; }
.pb .sl-syarat { margin: 0; padding-left: 18px; font-size: 13px; line-height: 20px; color: #334155; }
.pb .sl-syarat li + li { margin-top: 4px; }
.pb .sl-juknis { background: #fff; border: 1px solid #003178; color: #003178; }
.pb .sl-bidang { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.pb .sl-bidang__teks { min-width: 0; }
.pb .sl-bidang__teks b { display: block; font-size: 14px; }
.pb .sl-bidang__teks small { display: block; margin-top: 2px; font-size: 11px; color: #64748b; }
.pb .sl-bidang__desk { margin: 8px 0 0; font-size: 12px; line-height: 17px; color: #50545d; }
.pb .sl-daftar {
  flex: none; min-width: 84px; min-height: 38px; padding: 0 14px; border: 0; border-radius: 10px;
  font: inherit; font-size: 12.5px; font-weight: 800; cursor: pointer;
}
.pb .sl-daftar--biru { background: #003178; color: #fff; }
.pb .sl-daftar--hijau { background: #d1fae5; color: #047857; }
.pb .sl-daftar--abu { background: #eef2f7; color: #64748b; cursor: default; }
</style>
