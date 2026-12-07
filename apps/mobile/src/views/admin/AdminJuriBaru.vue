<template>
  <ion-page>
    <ion-content :fullscreen="true" class="jb-content">
      <div class="jb">
        <AppTopbar judul="Tambah Juri Baru" subjudul="Admin SIKARYA • Kota Manado" kembali @kembali="tutup" />

        <!-- Berhasil -->
        <main v-if="hasil" class="jb__body">
          <section class="sukses">
            <div class="sukses__ikon"><ion-icon :icon="checkmarkCircle" /></div>
            <h2 class="sukses__judul">Juri berhasil ditambahkan</h2>
            <p class="sukses__teks">
              Undangan akun dikirim ke <b>{{ hasil.email }}</b>. Juri mengatur kata sandi dari email tersebut, lalu masuk
              dengan ID di bawah ini.
            </p>
            <div class="sukses__id">
              <span>ID login juri</span>
              <b>{{ hasil.nomor }}</b>
              <button type="button" class="sukses__salin" @click="salin(hasil.nomor)">
                <ion-icon :icon="copyOutline" /> Salin
              </button>
            </div>
            <dl class="ringkas">
              <div><dt>Nama</dt><dd>{{ hasil.nama }}</dd></div>
              <div><dt>Bidang penilaian</dt><dd>{{ labelKategori(hasil.kategori) }}</dd></div>
              <div><dt>Keahlian</dt><dd>{{ hasil.bidang }}</dd></div>
              <div><dt>Instansi</dt><dd>{{ hasil.instansi }}</dd></div>
            </dl>
          </section>
          <div class="aksi">
            <button type="button" class="btn btn--line" @click="ulang"><ion-icon :icon="personAddOutline" /> Tambah juri lain</button>
            <button type="button" class="btn btn--pri" @click="tutup"><ion-icon :icon="peopleOutline" /> Ke daftar juri</button>
          </div>
        </main>

        <!-- Formulir -->
        <form v-else class="jb__body" novalidate @submit.prevent="simpan">
          <section class="info">
            <ion-icon :icon="mailOutline" />
            <p>
              Akun juri dibuat oleh admin. Juri akan menerima <b>email undangan</b> untuk mengatur kata sandi, lalu bisa
              langsung menilai karya pada bidang yang ditugaskan.
            </p>
          </section>

          <!-- 1. Bidang penilaian -->
          <section class="kartu">
            <h2 class="kartu__judul"><span class="no">1</span> Bidang Penilaian <i class="wajib">*</i></h2>
            <p class="kartu__sub">Menentukan karya lomba mana yang bisa ditugaskan kepada juri ini.</p>
            <div class="pilihan">
              <button
                v-for="k in KATEGORI"
                :key="k.key"
                type="button"
                class="pilihan__item"
                :class="{ 'pilihan__item--on': f.kategori === k.key }"
                @click="f.kategori = k.key; galat.kategori = ''"
              >
                <span class="pilihan__ikon"><ion-icon :icon="k.icon" /></span>
                <b>{{ k.label }}</b>
                <small>{{ k.ket }}</small>
              </button>
            </div>
            <p v-if="galat.kategori" class="galat">{{ galat.kategori }}</p>
          </section>

          <!-- 2. Data diri -->
          <section class="kartu">
            <h2 class="kartu__judul"><span class="no">2</span> Data Diri &amp; Akun</h2>

            <label class="field">
              <span class="field__label">Nama lengkap &amp; gelar <i class="wajib">*</i></span>
              <input v-model="f.nama" class="input" :class="{ 'input--galat': galat.nama }" type="text" maxlength="120" placeholder="Mis. Dr. Maria Lumenta, M.Sn." @input="galat.nama = ''" />
              <small v-if="galat.nama" class="galat">{{ galat.nama }}</small>
            </label>

            <label class="field">
              <span class="field__label">Email <i class="wajib">*</i></span>
              <input v-model="f.email" class="input" :class="{ 'input--galat': galat.email }" type="email" inputmode="email" autocomplete="off" placeholder="nama@contoh.com" @input="galat.email = ''" />
              <small v-if="galat.email" class="galat">{{ galat.email }}</small>
              <small v-else class="field__bantu">Undangan dan tautan atur kata sandi dikirim ke email ini.</small>
            </label>

            <label class="field">
              <span class="field__label">NIP / NIDN</span>
              <input v-model="f.nip" class="input" :class="{ 'input--galat': galat.nip }" type="text" inputmode="numeric" maxlength="22" placeholder="Kosongkan jika tidak ada" @input="galat.nip = ''" />
              <small v-if="galat.nip" class="galat">{{ galat.nip }}</small>
              <small v-else class="field__bantu">{{ bantuNip }}</small>
            </label>
          </section>

          <!-- 3. Keahlian -->
          <section class="kartu">
            <h2 class="kartu__judul"><span class="no">3</span> Keahlian &amp; Instansi</h2>

            <label class="field">
              <span class="field__label">Instansi / asal <i class="wajib">*</i></span>
              <input v-model="f.instansi" class="input" :class="{ 'input--galat': galat.instansi }" type="text" maxlength="150" placeholder="Mis. Universitas Negeri Manado" @input="galat.instansi = ''" />
              <small v-if="galat.instansi" class="galat">{{ galat.instansi }}</small>
            </label>

            <label class="field">
              <span class="field__label">Bidang keahlian <i class="wajib">*</i></span>
              <input v-model="f.bidang" class="input" :class="{ 'input--galat': galat.bidang }" type="text" maxlength="150" placeholder="Mis. Tari Kreasi Minahasa" @input="galat.bidang = ''" />
              <small v-if="galat.bidang" class="galat">{{ galat.bidang }}</small>
            </label>

            <label class="field">
              <span class="field__label">Peran dalam dewan juri</span>
              <input v-model="f.peran" class="input" type="text" maxlength="80" list="daftar-peran" placeholder="Opsional, mis. Ketua Dewan Juri" />
              <datalist id="daftar-peran">
                <option v-for="p in PERAN" :key="p" :value="p" />
              </datalist>
            </label>
          </section>

          <!-- Langkah berikutnya -->
          <section class="langkah">
            <h3>Setelah disimpan</h3>
            <ol>
              <li>Juri menerima email undangan dan mengatur kata sandi.</li>
              <li>Juri masuk lewat portal <b>Dewan Juri</b> dengan ID login.</li>
              <li>Tugaskan juri ke bidang lomba dari halaman <b>Kelola Dewan Juri</b>.</li>
            </ol>
          </section>

          <div class="aksi">
            <button type="button" class="btn btn--line" @click="tutup">Batal</button>
            <button type="submit" class="btn btn--pri" :disabled="menyimpan">
              <ion-icon :icon="sendOutline" /> {{ menyimpan ? 'Menyimpan...' : 'Tambah & Kirim Undangan' }}
            </button>
          </div>
        </form>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  checkmarkCircle, copyOutline, personAddOutline, peopleOutline, mailOutline, sendOutline, bodyOutline,
  musicalNotesOutline, colorPaletteOutline, flaskOutline, ellipsisHorizontalCircleOutline,
} from 'ionicons/icons';
import AppTopbar from '../../components/AppTopbar.vue';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import { tambahJuri, type KategoriJuri } from '../../services/adminService';

const { kembali, jalankan, konfirmasi, toast } = useAdminAksi();

const KATEGORI: { key: KategoriJuri; label: string; ket: string; icon: string }[] = [
  { key: 'tari', label: 'Seni Tari', ket: 'Tari tradisional & kreasi', icon: bodyOutline },
  { key: 'musik', label: 'Musik & Vokal', ket: 'Solo, paduan suara, instrumen', icon: musicalNotesOutline },
  { key: 'kriya', label: 'Kriya & Vokasi', ket: 'Kerajinan, desain, vokasi', icon: colorPaletteOutline },
  { key: 'kir', label: 'KIR', ket: 'Karya ilmiah remaja', icon: flaskOutline },
  { key: 'lainnya', label: 'Lainnya', ket: 'Bidang di luar daftar', icon: ellipsisHorizontalCircleOutline },
];
const labelKategori = (k: KategoriJuri) => KATEGORI.find((x) => x.key === k)?.label ?? 'Lainnya';
const PERAN = ['Ketua Dewan Juri', 'Anggota Dewan Juri', 'Juri Tamu'];
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const kosong = () => ({ kategori: '' as KategoriJuri | '', nama: '', email: '', nip: '', instansi: '', bidang: '', peran: '' });
const f = reactive(kosong());
const galat = reactive({ kategori: '', nama: '', email: '', nip: '', instansi: '', bidang: '' });
const menyimpan = ref(false);
const hasil = ref<null | { nomor: string; nama: string; email: string; kategori: KategoriJuri; bidang: string; instansi: string }>(null);

const nipBersih = computed(() => f.nip.replace(/\s/g, ''));
const bantuNip = computed(() => {
  if (!nipBersih.value) return 'Jika dikosongkan, ID login dibuat otomatis (mis. JUR-MDO-07).';
  if (/^\d{18}$/.test(nipBersih.value)) return 'NIP 18 digit — dipakai sebagai ID login juri.';
  if (/^\d{10}$/.test(nipBersih.value)) return 'NIDN 10 digit — dipakai sebagai ID login juri.';
  return `${nipBersih.value.length} digit`;
});

const adaIsian = () => !!(f.kategori || f.nama || f.email || f.nip || f.instansi || f.bidang || f.peran);

onIonViewWillEnter(() => {
  if (hasil.value) ulang();
});

function periksa() {
  galat.kategori = f.kategori ? '' : 'Pilih bidang penilaian juri.';
  galat.nama = f.nama.trim().length >= 3 ? '' : 'Nama juri wajib diisi (min. 3 huruf).';
  galat.email = POLA_EMAIL.test(f.email.trim()) ? '' : 'Email juri tidak valid.';
  galat.nip = !nipBersih.value || /^\d{10}$|^\d{18}$/.test(nipBersih.value) ? '' : 'NIP 18 digit atau NIDN 10 digit.';
  galat.instansi = f.instansi.trim() ? '' : 'Instansi wajib diisi.';
  galat.bidang = f.bidang.trim() ? '' : 'Bidang keahlian wajib diisi.';
  return !Object.values(galat).some(Boolean);
}

async function simpan() {
  if (menyimpan.value) return;
  if (!periksa()) {
    toast('Periksa kembali isian yang ditandai merah.', 'warning');
    return;
  }
  const data = {
    nama: f.nama.trim(),
    email: f.email.trim(),
    nip: nipBersih.value,
    instansi: f.instansi.trim(),
    bidang: f.bidang.trim(),
    peran: f.peran.trim(),
    kategori: f.kategori as KategoriJuri,
  };
  menyimpan.value = true;
  try {
    const r = await jalankan('Membuat akun juri...', () => tambahJuri(data));
    if (!r) return;
    hasil.value = { nomor: r.nomor, nama: data.nama, email: data.email, kategori: data.kategori, bidang: data.bidang, instansi: data.instansi };
  } finally {
    menyimpan.value = false;
  }
}

async function salin(teks: string) {
  try {
    await navigator.clipboard.writeText(teks);
    toast('ID login disalin.', 'success');
  } catch {
    toast(`ID login: ${teks}`, 'primary');
  }
}

function ulang() {
  Object.assign(f, kosong());
  Object.keys(galat).forEach((k) => (galat[k as keyof typeof galat] = ''));
  hasil.value = null;
}

async function tutup() {
  if (!hasil.value && adaIsian()) {
    const ok = await konfirmasi('Batalkan penambahan juri?', 'Isian yang sudah diketik tidak disimpan.', 'Batalkan', true);
    if (!ok) return;
  }
  ulang();
  kembali(ADMIN_ROUTES.juri);
}
</script>

<style scoped>
.jb-content { --background: #f4f6fa; }
.jb { min-height: 100%; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.jb__body { display: flex; flex-direction: column; gap: 14px; padding: 16px 16px calc(env(safe-area-inset-bottom, 0px) + 28px); }
.jb ion-icon { flex-shrink: 0; }
:where(.jb) button { font-family: inherit; border: 0; background: none; padding: 0; color: inherit; cursor: pointer; }
:where(.jb) button:disabled { opacity: 0.6; cursor: not-allowed; }
:where(.jb) h2, :where(.jb) h3, :where(.jb) p { margin: 0; }

.info { display: flex; gap: 10px; padding: 14px; border: 1px solid #c9d6f2; border-radius: 14px; background: #eef3fd; font-size: 12.5px; line-height: 19px; color: #0f2f6b; }
.info ion-icon { margin-top: 1px; font-size: 20px; color: #003178; }

.kartu { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.kartu__judul { display: flex; align-items: center; gap: 10px; font-size: 16px; font-weight: 800; color: #003178; }
.kartu__sub { margin-top: -4px !important; font-size: 12px; line-height: 18px; color: #64748b; }
.no { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 8px; background: #003178; font-size: 13px; color: #fff; }
.wajib { font-style: normal; color: #b42318; }

.pilihan { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.pilihan__item {
  display: flex !important; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px !important;
  border: 1.5px solid #dfe3ec !important; border-radius: 14px; background: #fff !important; text-align: left;
}
.pilihan__item b { font-size: 13px; color: #191c1e; }
.pilihan__item small { font-size: 11px; line-height: 15px; color: #64748b; }
.pilihan__ikon { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; margin-bottom: 2px; border-radius: 10px; background: #eef3ff; font-size: 18px; color: #003178; }
.pilihan__item--on { border-color: #003178 !important; background: #eef3ff !important; box-shadow: 0 0 0 1px #003178; }
.pilihan__item--on .pilihan__ikon { background: #003178; color: #fff; }

.field { display: flex; flex-direction: column; gap: 6px; }
.field__label { font-size: 12px; font-weight: 700; color: #334155; }
.field__bantu { font-size: 11.5px; color: #64748b; }
.input {
  width: 100%; box-sizing: border-box; min-height: 46px; padding: 10px 12px;
  border: 1px solid #c9ced8; border-radius: 10px; background: #fff;
  font: inherit; font-size: 14px; color: #191c1e; outline: none;
}
.input:focus { border-color: #00639a; box-shadow: 0 0 0 1px #00639a; }
.input--galat { border-color: #d93025; background: #fff8f7; }
.galat { font-size: 12px; font-weight: 600; color: #b42318; }

.langkah { padding: 14px 16px; border: 1px dashed #c3c6d4; border-radius: 14px; background: #fff; }
.langkah h3 { font-size: 13px; font-weight: 800; color: #003178; }
.langkah ol { margin: 8px 0 0; padding-left: 18px; font-size: 12.5px; line-height: 20px; color: #434652; }

.aksi { display: flex; gap: 10px; }
.btn { display: inline-flex !important; flex: 1; align-items: center; justify-content: center; gap: 8px; min-height: 50px; padding: 12px !important; border-radius: 14px; font-size: 14px; font-weight: 800; }
.btn--pri { flex: 2; background: #003178 !important; color: #fff !important; box-shadow: 0 6px 16px rgba(0, 49, 120, 0.22); }
.btn--line { border: 1px solid #c3c6d4 !important; background: #fff !important; color: #003178 !important; }
.btn ion-icon { font-size: 18px; }

/* Berhasil */
.sukses { display: flex; flex-direction: column; align-items: center; padding: 22px 18px; border: 1px solid #e3e7ee; border-radius: 18px; background: #fff; text-align: center; }
.sukses__ikon { font-size: 56px; line-height: 1; color: #16a34a; }
.sukses__judul { margin-top: 8px !important; font-size: 19px; font-weight: 800; color: #003178; }
.sukses__teks { margin-top: 6px !important; font-size: 13px; line-height: 20px; color: #475569; }
.sukses__id { display: flex; flex-direction: column; align-items: center; gap: 4px; width: 100%; margin-top: 16px; padding: 14px; border-radius: 14px; background: #eef3ff; }
.sukses__id span { font-size: 11px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; color: #64748b; }
.sukses__id b { font-size: 22px; letter-spacing: 1px; color: #003178; }
.sukses__salin { display: inline-flex !important; align-items: center; gap: 6px; margin-top: 4px; padding: 6px 14px !important; border: 1px solid #b6c8ef !important; border-radius: 999px; background: #fff !important; font-size: 12px; font-weight: 700; color: #003178 !important; }
.ringkas { display: flex; flex-direction: column; gap: 6px; width: 100%; margin: 14px 0 0; text-align: left; }
.ringkas div { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #eef1f6; font-size: 12.5px; }
.ringkas div:last-child { border-bottom: 0; }
.ringkas dt { color: #64748b; }
.ringkas dd { margin: 0; font-weight: 700; text-align: right; }
</style>
