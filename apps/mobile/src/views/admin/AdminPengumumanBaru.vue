<template>
  <ion-page>
    <ion-content :fullscreen="true" class="pb-content">
      <div class="pb">
        <AppTopbar :judul="idUbah ? 'Ubah Pengumuman' : 'Buat Pengumuman'" subjudul="Admin SIKARYA • Kota Manado" kembali @kembali="tutup" />

        <p v-if="memuatData" class="pb__memuat">Memuat pengumuman...</p>

        <form v-else class="pb__body" novalidate @submit.prevent="simpan(false)">
          <section v-if="idUbah && asal?.status === 'terbit'" class="info info--ubah">
            <ion-icon :icon="createOutline" />
            <p>
              Pengumuman ini <b>sudah terbit</b>. Perubahan langsung tampil di portal dengan label <b>"Diperbarui"</b>,
              tanpa mengirim notifikasi atau email ulang.
            </p>
          </section>
          <section v-else class="info">
            <ion-icon :icon="megaphoneOutline" />
            <p>
              Pengumuman yang diterbitkan langsung tampil dan dikirim sebagai notifikasi ke <b>{{ teksPenerima }}</b>.
              <template v-if="kirimEmailSekolah"> Salinannya juga dikirim lewat <b>email</b> ke sekolah yang emailnya sudah terdaftar.</template>
            </p>
          </section>

          <!-- 1. Penerima -->
          <section class="kartu">
            <h2 class="kartu__judul"><span class="no">1</span> Kirim ke <i class="wajib">*</i></h2>
            <p class="kartu__sub">
              {{ terkunci ? 'Penerima pengumuman yang sudah terbit tidak bisa diubah. Tarik ke draf terlebih dahulu bila ingin mengganti.' : 'Pilih satu atau lebih peran. Hanya peran yang dipilih yang menerima notifikasi dan bisa membaca pengumuman ini.' }}
            </p>
            <div class="penerima" :class="{ 'penerima--kunci': terkunci, 'penerima--galat': galat.penerima }">
              <button
                v-for="o in OPSI_PENERIMA"
                :key="o.key"
                type="button"
                class="penerima__item"
                :class="{ 'penerima__item--on': f.penerima.includes(o.key) }"
                :disabled="terkunci"
                :aria-pressed="f.penerima.includes(o.key)"
                @click="togglePenerima(o.key)"
              >
                <span class="penerima__ikon"><ion-icon :icon="o.icon" /></span>
                <span class="penerima__teks"><b>{{ o.label }}</b><small>{{ o.ket }}</small></span>
                <ion-icon class="penerima__cek" :icon="f.penerima.includes(o.key) ? checkmarkCircle : ellipseOutline" />
              </button>
            </div>
            <button v-if="!terkunci" type="button" class="penerima__semua" @click="pilihSemua">
              <ion-icon :icon="semuaDipilih ? closeCircleOutline : peopleOutline" />
              {{ semuaDipilih ? 'Kosongkan pilihan' : 'Pilih semua peran' }}
            </button>
            <small v-if="galat.penerima" class="galat">{{ galat.penerima }}</small>
          </section>

          <!-- 2. Isi -->
          <section class="kartu">
            <h2 class="kartu__judul"><span class="no">2</span> Isi Pengumuman</h2>

            <label class="field">
              <span class="field__label">Judul <i class="wajib">*</i></span>
              <input v-model="f.judul" class="input" :class="{ 'input--galat': galat.judul }" type="text" maxlength="150" placeholder="Mis. Technical Meeting FLS2N Kota Manado" @input="galat.judul = ''" />
              <small v-if="galat.judul" class="galat">{{ galat.judul }}</small>
              <small v-else class="field__bantu">{{ f.judul.trim().length }}/150 karakter</small>
            </label>

            <label class="field">
              <span class="field__label">Isi pengumuman</span>
              <textarea v-model="f.ringkasan" class="input input--area" rows="6" maxlength="2000" placeholder="Tulis informasi lengkap: waktu, tempat, siapa yang wajib hadir, berkas yang dibawa, dll."></textarea>
              <small class="field__bantu">{{ f.ringkasan.length }}/2000 karakter</small>
            </label>
          </section>

          <!-- 2. Masa tampil -->
          <section class="kartu">
            <h2 class="kartu__judul"><span class="no">3</span> Masa Tampil</h2>
            <p class="kartu__sub">Setelah tanggal ini pengumuman otomatis pindah ke arsip, tetapi tetap bisa dibuka.</p>
            <div class="chips">
              <button
                v-for="o in DURASI"
                :key="o.label"
                type="button"
                class="chip"
                :class="{ 'chip--on': durasiAktif === o.hari }"
                @click="aturDurasi(o.hari)"
              >
                <ion-icon v-if="durasiAktif === o.hari" :icon="checkmarkOutline" /> {{ o.label }}
              </button>
            </div>
            <label v-if="f.sampai" class="field">
              <span class="field__label">Tampil sampai</span>
              <InputTanggal v-model="f.sampai" judul="Tampil sampai" :galat="!!galat.sampai" :min="hariIni" :boleh-kosong="false" @update:model-value="galat.sampai = ''" />
              <small v-if="galat.sampai" class="galat">{{ galat.sampai }}</small>
              <small v-else class="field__bantu">Tampil hingga {{ fmtTanggal(f.sampai) }} ({{ sisaHari }} hari lagi).</small>
            </label>
            <p v-else class="field__bantu">Pengumuman tampil terus sampai diarsipkan manual.</p>
          </section>

          <!-- 3. Pelengkap -->
          <section class="kartu">
            <h2 class="kartu__judul"><span class="no">4</span> Tautan &amp; Lampiran <small class="opsional">opsional</small></h2>

            <label class="field">
              <span class="field__label">Tautan rapat daring</span>
              <div class="input input--ikon" :class="{ 'input--galat': galat.tautan }">
                <ion-icon :icon="videocamOutline" />
                <input v-model="f.tautan" type="url" inputmode="url" placeholder="https://meet.google.com/..." @input="galat.tautan = ''" />
              </div>
              <small v-if="galat.tautan" class="galat">{{ galat.tautan }}</small>
            </label>

            <div class="field">
              <span class="field__label">Lampiran PDF (surat edaran, jadwal, daftar pemenang)</span>
              <div v-if="lampiran" class="berkas">
                <ion-icon class="berkas__ikon" :icon="documentTextOutline" />
                <span class="berkas__info"><b>{{ lampiran.name }}</b><small>{{ ukuran(lampiran.size) }}</small></span>
                <button type="button" class="berkas__hapus" aria-label="Hapus lampiran" @click="lampiran = null"><ion-icon :icon="closeCircle" /></button>
              </div>
              <div v-else-if="lampiranLama && !hapusLampiranLama" class="berkas">
                <ion-icon class="berkas__ikon" :icon="documentTextOutline" />
                <span class="berkas__info"><b>{{ asal?.namaLampiran || 'Lampiran PDF' }}</b><small>Lampiran saat ini • pilih berkas baru untuk mengganti</small></span>
                <button type="button" class="berkas__hapus" aria-label="Hapus lampiran" @click="hapusLampiranLama = true"><ion-icon :icon="closeCircle" /></button>
              </div>
              <button v-else type="button" class="unggah" @click="pilihLampiran">
                <ion-icon :icon="cloudUploadOutline" /> Pilih berkas PDF <small>maks. 10 MB</small>
              </button>
            </div>
          </section>

          <!-- Pratinjau -->
          <section class="pratinjau">
            <h3><ion-icon :icon="eyeOutline" /> Pratinjau di portal {{ teksPenerima || 'penerima' }}</h3>
            <article class="pr">
              <span class="pr__ikon"><ion-icon :icon="megaphoneOutline" /></span>
              <div class="pr__isi">
                <b class="pr__judul">{{ f.judul.trim() || 'Judul pengumuman' }}</b>
                <p class="pr__teks">{{ f.ringkasan.trim() || 'Isi pengumuman akan tampil di sini.' }}</p>
                <div class="pr__meta">
                  <span>{{ fmtTanggal(asal?.diterbitkan?.slice(0, 10) || hariIni) }}</span>
                  <span v-if="idUbah && asal?.status === 'terbit'">• Diperbarui</span>
                  <span v-if="f.sampai">• Berlaku s.d. {{ fmtTanggal(f.sampai) }}</span>
                </div>
                <div v-if="f.tautan.trim() || adaLampiran" class="pr__lampiran">
                  <span v-if="f.tautan.trim()"><ion-icon :icon="videocamOutline" /> Gabung rapat</span>
                  <span v-if="adaLampiran"><ion-icon :icon="documentTextOutline" /> Lampiran PDF</span>
                </div>
              </div>
            </article>
          </section>

          <div v-if="idUbah && asal?.status === 'terbit'" class="aksi">
            <button type="button" class="btn btn--pri" :disabled="menyimpan" @click="simpan(false)">
              <ion-icon :icon="saveOutline" /> {{ menyimpan ? 'Menyimpan...' : 'Simpan Perubahan' }}
            </button>
          </div>
          <div v-else class="aksi">
            <button type="button" class="btn btn--line" :disabled="menyimpan" @click="simpan(true)"><ion-icon :icon="saveOutline" /> Simpan Draf</button>
            <button type="submit" class="btn btn--pri" :disabled="menyimpan"><ion-icon :icon="sendOutline" /> {{ menyimpan ? 'Menyimpan...' : 'Terbitkan' }}</button>
          </div>
        </form>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter, useIonRouter } from '@ionic/vue';
import { useRoute } from 'vue-router';
import InputTanggal from '../../components/InputTanggal.vue';
import {
  megaphoneOutline, checkmarkOutline, videocamOutline, documentTextOutline, closeCircle, cloudUploadOutline,
  eyeOutline, saveOutline, sendOutline, createOutline, schoolOutline, personOutline, hammerOutline,
  briefcaseOutline, checkmarkCircle, ellipseOutline, closeCircleOutline, peopleOutline,
} from 'ionicons/icons';
import AppTopbar from '../../components/AppTopbar.vue';
import { useAdminAksi, ADMIN_ROUTES, detailPengumumanBerikut } from '../../composables/useAdminAksi';
import {
  rilisPengumuman, ambilPengumumanSatu, ubahPengumuman, terbitkanPengumuman, labelPenerima,
  type PengumumanAdmin, type PenerimaPengumuman,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';
import { hariIniWita, tambahHari } from '../../lib/tahapanLomba';
import { fmtTanggal } from '../../lib/tanggal';

const { kembali, jalankan, konfirmasi, toast, pilihBerkas } = useAdminAksi();
const ionRouter = useIonRouter();

/** Setelah disimpan: buka Kelola Pengumuman dengan detail pengumuman ini terbuka. */
function keDetail(id: number) {
  detailPengumumanBerikut.id = id;
  const sebelum = window.history.state?.back;
  if (typeof sebelum === 'string' && sebelum.split('?')[0] === ADMIN_ROUTES.pengumuman) kembali(ADMIN_ROUTES.pengumuman);
  else ionRouter.navigate(ADMIN_ROUTES.pengumuman, 'forward', 'replace');
}

const hariIni = hariIniWita();
const DURASI = [
  { label: '7 hari', hari: 7 },
  { label: '14 hari', hari: 14 },
  { label: '30 hari', hari: 30 },
  { label: '60 hari', hari: 60 },
  { label: 'Tanpa batas', hari: 0 },
];

const OPSI_PENERIMA: { key: PenerimaPengumuman; label: string; ket: string; icon: string }[] = [
  { key: 'siswa', label: 'Siswa', ket: 'Peserta lomba', icon: personOutline },
  { key: 'guru', label: 'Guru', ket: 'Guru pembimbing', icon: schoolOutline },
  { key: 'juri', label: 'Juri', ket: 'Dewan juri aktif', icon: hammerOutline },
  { key: 'pimpinan', label: 'Pimpinan', ket: 'Pimpinan Dikda', icon: briefcaseOutline },
];

const kosong = () => ({
  judul: '', ringkasan: '', tautan: '', sampai: tambahHari(hariIni, 30),
  penerima: ['siswa', 'guru'] as PenerimaPengumuman[],
});
const f = reactive(kosong());
const galat = reactive({ judul: '', tautan: '', sampai: '', penerima: '' });

const urutPenerima = (p: PenerimaPengumuman[]) => OPSI_PENERIMA.map((o) => o.key).filter((k) => p.includes(k));
const semuaDipilih = computed(() => f.penerima.length === OPSI_PENERIMA.length);
const teksPenerima = computed(() => {
  const l = labelPenerima(f.penerima);
  return l === 'Semua peran' ? 'semua peran (siswa, guru, juri & pimpinan)' : l.toLowerCase().replace(/ · /g, ', ');
});
/** Email kepala sekolah hanya untuk pengumuman yang menyasar sekolah (siswa/guru). */
const kirimEmailSekolah = computed(() => f.penerima.includes('siswa') || f.penerima.includes('guru'));

function togglePenerima(k: PenerimaPengumuman) {
  if (terkunci.value) return;
  f.penerima = urutPenerima(f.penerima.includes(k) ? f.penerima.filter((x) => x !== k) : [...f.penerima, k]);
  galat.penerima = '';
}
function pilihSemua() {
  f.penerima = semuaDipilih.value ? [] : OPSI_PENERIMA.map((o) => o.key);
  galat.penerima = '';
}
const lampiran = ref<File | null>(null);
const menyimpan = ref(false);

/* ---------- Mode ubah (/admin/pengumuman/:id) ---------- */
const route = useRoute();
const idUbah = computed(() => (/^\d+$/.test(String(route.params.id ?? '')) ? Number(route.params.id) : 0));
const asal = ref<PengumumanAdmin | null>(null);
const memuatData = ref(false);
const hapusLampiranLama = ref(false);
const lampiranLama = computed(() => !!asal.value?.lampiranPath);
const adaLampiran = computed(() => !!lampiran.value || (lampiranLama.value && !hapusLampiranLama.value));
/** Penerima dikunci saat pengumuman sudah terbit (notifikasi sudah terkirim). */
const terkunci = computed(() => !!idUbah.value && asal.value?.status === 'terbit');

onIonViewWillEnter(async () => {
  if (!idUbah.value) {
    asal.value = null;
    return;
  }
  memuatData.value = true;
  try {
    const p = await ambilPengumumanSatu(idUbah.value);
    if (!p) {
      toast('Pengumuman tidak ditemukan.', 'danger');
      kembali(ADMIN_ROUTES.pengumuman);
      return;
    }
    asal.value = p;
    Object.assign(f, { judul: p.judul, ringkasan: p.ringkasan, tautan: p.tautanRapat, sampai: p.tampilSampai, penerima: [...p.penerima] });
    Object.assign(galat, { judul: '', tautan: '', sampai: '', penerima: '' });
    lampiran.value = null;
    hapusLampiranLama.value = false;
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal memuat pengumuman.', 'danger');
  } finally {
    memuatData.value = false;
  }
});

const sisaHari = computed(() =>
  f.sampai ? Math.round((Date.parse(f.sampai) - Date.parse(hariIni)) / 86_400_000) : 0,
);
/** Chip yang menyala: cocok dengan selisih hari, atau 0 bila tanpa batas. */
const durasiAktif = computed(() => (f.sampai ? sisaHari.value : 0));

function aturDurasi(hari: number) {
  f.sampai = hari ? tambahHari(hariIni, hari) : '';
  galat.sampai = '';
}

const ukuran = (b: number) => (b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

async function pilihLampiran() {
  const berkas = await pilihBerkas('application/pdf', 10);
  if (berkas) lampiran.value = berkas;
}

function periksa() {
  galat.judul = f.judul.trim().length >= 5 ? '' : 'Judul minimal 5 karakter.';
  const t = f.tautan.trim();
  galat.tautan = !t || /^https?:\/\/\S+$/i.test(t) ? '' : 'Tautan rapat harus diawali https://';
  // Saat mengubah, tanggal lama yang sudah lewat boleh dibiarkan.
  galat.sampai = !f.sampai || f.sampai >= hariIni || (idUbah.value && f.sampai === asal.value?.tampilSampai)
    ? '' : 'Tanggal tampil tidak boleh sebelum hari ini.';
  galat.penerima = f.penerima.length ? '' : 'Pilih minimal satu penerima.';
  return !galat.judul && !galat.tautan && !galat.sampai && !galat.penerima;
}

const pesanTerbit = () =>
  `"${f.judul.trim()}" dikirim ke ${teksPenerima.value}${kirimEmailSekolah.value ? ' dan ke email sekolah' : ''}. `
  + 'Penerima tidak bisa diubah setelah terbit.';

async function simpan(draf: boolean) {
  if (menyimpan.value) return;
  if (!periksa()) {
    toast('Periksa kembali isian yang ditandai merah.', 'warning');
    return;
  }
  if (idUbah.value) return simpanUbah(draf);
  if (!draf) {
    const ok = await konfirmasi(
      'Terbitkan pengumuman?',
      pesanTerbit(),
      'Terbitkan',
    );
    if (!ok) return;
  }
  menyimpan.value = true;
  try {
    const r = await jalankan(
      draf ? 'Menyimpan draf...' : 'Menerbitkan pengumuman...',
      () => rilisPengumuman({
        judul: f.judul.trim(), ringkasan: f.ringkasan.trim(), draf, tautanRapat: f.tautan,
        lampiran: lampiran.value, tampilSampai: f.sampai, penerima: f.penerima,
      }),
      draf ? 'Draf pengumuman disimpan.' : 'Pengumuman berhasil diterbitkan.',
    );
    if (!r) return;
    bersihkan();
    keDetail(r.id);
  } finally {
    menyimpan.value = false;
  }
}

/** Simpan perubahan; untuk draf, `draf=false` sekaligus menerbitkan (notifikasi terkirim saat terbit pertama). */
async function simpanUbah(draf: boolean) {
  const p = asal.value;
  if (!p) return;
  const terbitkan = p.status === 'draf' && !draf;
  if (terbitkan) {
    const ok = await konfirmasi(
      'Terbitkan pengumuman?',
      pesanTerbit(),
      'Terbitkan',
    );
    if (!ok) return;
  }
  menyimpan.value = true;
  try {
    const r = await jalankan(
      terbitkan ? 'Menerbitkan pengumuman...' : 'Menyimpan perubahan...',
      async () => {
        await ubahPengumuman(p.id, {
          judul: f.judul.trim(), ringkasan: f.ringkasan.trim(), tautanRapat: f.tautan, tampilSampai: f.sampai,
          lampiran: lampiran.value ? lampiran.value : hapusLampiranLama.value ? null : undefined,
          penerima: terkunci.value ? undefined : f.penerima,
        });
        if (terbitkan) await terbitkanPengumuman(p.id);
        return { ok: true };
      },
      terbitkan ? 'Pengumuman berhasil diterbitkan.' : 'Perubahan pengumuman disimpan.',
    );
    if (!r) return;
    keDetail(p.id);
  } finally {
    menyimpan.value = false;
  }
}

function bersihkan() {
  Object.assign(f, kosong());
  Object.assign(galat, { judul: '', tautan: '', sampai: '', penerima: '' });
  lampiran.value = null;
}

const adaIsian = () => !!(f.judul.trim() || f.ringkasan.trim() || f.tautan.trim() || lampiran.value);

const adaPerubahan = () => {
  const p = asal.value;
  if (!p) return false;
  return f.judul.trim() !== p.judul || f.ringkasan.trim() !== p.ringkasan || f.tautan.trim() !== p.tautanRapat
    || f.sampai !== p.tampilSampai || !!lampiran.value || hapusLampiranLama.value
    || f.penerima.join() !== p.penerima.join();
};

async function tutup() {
  if (idUbah.value) {
    if (adaPerubahan()) {
      const ok = await konfirmasi('Buang perubahan?', 'Perubahan yang belum disimpan akan hilang.', 'Buang', true);
      if (!ok) return;
    }
    kembali(ADMIN_ROUTES.pengumuman);
    return;
  }
  if (adaIsian()) {
    const ok = await konfirmasi('Batalkan pengumuman?', 'Isian yang sudah diketik tidak disimpan. Pilih "Simpan Draf" bila ingin melanjutkan nanti.', 'Batalkan', true);
    if (!ok) return;
  }
  bersihkan();
  kembali(ADMIN_ROUTES.dashboard);
}
</script>

<style scoped>
.pb-content { --background: #f4f6fa; }
.pb { min-height: 100%; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.pb__body { display: flex; flex-direction: column; gap: 14px; padding: 16px 16px calc(env(safe-area-inset-bottom, 0px) + 28px); }
.pb ion-icon { flex-shrink: 0; }
:where(.pb) button { font-family: inherit; border: 0; background: none; padding: 0; color: inherit; cursor: pointer; }
:where(.pb) button:disabled { opacity: 0.6; cursor: not-allowed; }
:where(.pb) h2, :where(.pb) h3, :where(.pb) p { margin: 0; }

.info { display: flex; gap: 10px; padding: 14px; border: 1px solid #c9d6f2; border-radius: 14px; background: #eef3fd; font-size: 12.5px; line-height: 19px; color: #0f2f6b; }
.info ion-icon { margin-top: 1px; font-size: 20px; color: #003178; }
.info--ubah { border-color: #f5d48a; background: #fff8e6; color: #6b4a00; }
.info--ubah ion-icon { color: #b45309; }
.pb__memuat { padding: 32px 16px; text-align: center; color: #64748b; }

.kartu { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.kartu__judul { display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 800; color: #003178; }
.kartu__sub { margin-top: -4px !important; font-size: 12px; line-height: 18px; color: #64748b; }
.no { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 8px; background: #003178; font-size: 13px; color: #fff; }
.wajib { font-style: normal; color: #b42318; }
.opsional { margin-left: auto; font-size: 11px; font-weight: 600; color: #64748b; }

.field { display: flex; flex-direction: column; gap: 6px; }
.field__label { font-size: 12px; font-weight: 700; color: #334155; }
.field__bantu { font-size: 11.5px; color: #64748b; }
.input {
  width: 100%; box-sizing: border-box; min-height: 46px; padding: 10px 12px;
  border: 1px solid #c9ced8; border-radius: 10px; background: #fff;
  font: inherit; font-size: 14px; color: #191c1e; outline: none;
}
.input:focus, .input--ikon:focus-within { border-color: #00639a; box-shadow: 0 0 0 1px #00639a; }
.input--area { resize: vertical; line-height: 20px; }
.input--galat { border-color: #d93025; background: #fff8f7; }
.input--ikon { display: flex; align-items: center; gap: 8px; padding: 0 12px; }
.input--ikon ion-icon { font-size: 18px; color: #64748b; }
.input--ikon input { flex: 1; min-width: 0; min-height: 44px; border: 0; background: none; font: inherit; font-size: 14px; outline: none; }
.galat { font-size: 12px; font-weight: 600; color: #b42318; }

/* Penerima */
.penerima { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.penerima__item { position: relative; display: flex !important; align-items: center; gap: 10px; width: 100%; min-width: 0; padding: 11px 30px 11px 10px !important; border: 1.5px solid #dfe3ea !important; border-radius: 14px; background: #fff !important; text-align: left; transition: border-color 0.15s, background 0.15s; }
.penerima__item--on { border-color: #003178 !important; background: #eef3fd !important; }
.penerima__ikon { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: #f1f4f9; color: #475569; font-size: 18px; flex: none; }
.penerima__item--on .penerima__ikon { background: #003178; color: #fff; }
.penerima__teks { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.penerima__teks b { font-size: 13.5px; color: #191c1e; }
.penerima__teks small { overflow: hidden; font-size: 11px; color: #64748b; text-overflow: ellipsis; white-space: nowrap; }
.penerima__cek { position: absolute; top: 8px; right: 8px; font-size: 18px; color: #c3c6d4; }
.penerima__item--on .penerima__cek { color: #003178; }
.penerima--kunci .penerima__item { opacity: 1 !important; cursor: default !important; }
.penerima--kunci .penerima__item:not(.penerima__item--on) { opacity: 0.45 !important; }
.penerima--galat .penerima__item { border-color: #f1b4b4 !important; }
.penerima__semua { display: inline-flex !important; align-self: flex-start; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; color: #003178 !important; }
.penerima__semua ion-icon { font-size: 16px; }

.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { display: inline-flex !important; align-items: center; gap: 6px; padding: 8px 14px !important; border: 1px solid #c9ced8 !important; border-radius: 999px; background: #fff !important; font-size: 13px; font-weight: 600; color: #334155; }
.chip--on { border-color: #003178 !important; background: #003178 !important; color: #fff !important; }

.unggah { display: flex !important; align-items: center; justify-content: center; gap: 8px; min-height: 56px; border: 1.5px dashed #b6c8ef !important; border-radius: 12px; background: #f6f9ff !important; font-size: 13px; font-weight: 700; color: #003178 !important; }
.unggah ion-icon { font-size: 20px; }
.unggah small { font-weight: 500; color: #64748b; }
.berkas { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #dfe3ec; border-radius: 12px; background: #f8fafc; }
.berkas__ikon { font-size: 24px; color: #b42318; }
.berkas__info { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.berkas__info b { overflow: hidden; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; }
.berkas__info small { font-size: 11px; color: #64748b; }
.berkas__hapus { display: flex; font-size: 22px; color: #94a3b8 !important; }

.pratinjau { display: flex; flex-direction: column; gap: 8px; }
.pratinjau h3 { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; color: #64748b; }
.pr { display: flex; gap: 12px; padding: 14px; border: 1px solid #e3e7ee; border-left: 4px solid #003178; border-radius: 14px; background: #fff; }
.pr__ikon { display: flex; flex: none; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; background: #e3ecff; font-size: 19px; color: #003178; }
.pr__isi { flex: 1; min-width: 0; }
.pr__judul { display: block; font-size: 14px; color: #191c1e; }
.pr__teks { margin-top: 4px !important; font-size: 12.5px; line-height: 18px; color: #475569; white-space: pre-line; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.pr__meta { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; font-size: 11px; color: #64748b; }
.pr__lampiran { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.pr__lampiran span { display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; border-radius: 999px; background: #eef3ff; font-size: 11px; font-weight: 700; color: #003178; }

.aksi { display: flex; gap: 10px; }
.btn { display: inline-flex !important; flex: 1; align-items: center; justify-content: center; gap: 8px; min-height: 50px; padding: 12px !important; border-radius: 14px; font-size: 14px; font-weight: 800; }
.btn--pri { background: #003178 !important; color: #fff !important; box-shadow: 0 6px 16px rgba(0, 49, 120, 0.22); }
.btn--line { border: 1px solid #c3c6d4 !important; background: #fff !important; color: #003178 !important; }
.btn ion-icon { font-size: 18px; }
</style>
