<template>
  <ion-page>
    <ion-content :fullscreen="true" class="ts-content">
      <div class="ts">
        <AppTopbar judul="Template Sertifikat" subjudul="Admin SIKARYA • Kota Manado" kembali @kembali="tutup" />

        <main class="ts__body">
          <!-- Penjelasan alur -->
          <section class="alur">
            <h2><ion-icon :icon="ribbonOutline" /> Cara kerja</h2>
            <ol>
              <li><b>Unggah</b> desain sertifikat kosong (PNG/JPG) yang sudah berisi logo, tanda tangan &amp; stempel.</li>
              <li><b>Geser</b> tulisan contoh (nama, sekolah, predikat, …) ke posisi yang pas.</li>
              <li>Saat hasil diumumkan, siswa &amp; guru <b>mengunduh</b> sertifikat dengan nama siswa masing-masing.</li>
            </ol>
          </section>

          <!-- Pilih lomba & jenis -->
          <section class="kartu">
            <label class="field">
              <span class="field__label">Lomba</span>
              <select v-model.number="idLomba" class="input" @change="muatTemplate">
                <option v-if="!lomba.length" :value="0">Belum ada lomba</option>
                <option v-for="l in lomba" :key="l.id" :value="l.id">{{ l.judul }}</option>
              </select>
            </label>

            <div class="seg" role="tablist">
              <button
                v-for="j in JENIS"
                :key="j.kode"
                type="button"
                role="tab"
                class="seg__item"
                :class="{ 'seg__item--on': jenis === j.kode }"
                @click="jenis = j.kode; terpilih = 'nama'"
              >
                <ion-icon :icon="j.ikon" /> {{ j.label }}
                <i v-if="draf[j.kode].url" class="seg__ok" aria-label="Template ada"></i>
              </button>
            </div>
            <p class="status" :class="{ 'status--ok': d.id }">
              <ion-icon :icon="d.id ? checkmarkCircle : informationCircleOutline" />
              <span v-if="d.id">Template {{ labelJenis }} aktif. Sertifikat {{ labelJenis.toLowerCase() }} lomba ini memakai desain di bawah.</span>
              <span v-else>Belum ada template {{ labelJenis.toLowerCase() }} — siswa mendapat sertifikat bawaan SIKARYA.</span>
            </p>
          </section>

          <p v-if="memuat" class="kosong">Memuat template...</p>

          <!-- Unggah -->
          <section v-else-if="!d.url" class="unggah" role="button" tabindex="0" @click="pilihGambar" @keyup.enter="pilihGambar">
            <ion-icon :icon="cloudUploadOutline" />
            <b>Unggah desain sertifikat {{ labelJenis.toLowerCase() }}</b>
            <small>PNG / JPG, maks. 5 MB. Disarankan ukuran A4 mendatar (mis. 3508 × 2480 px).</small>
            <small>Kosongkan bagian nama siswa pada desain.</small>
            <button v-if="jenis === 'partisipasi' && draf.juara.url" type="button" class="link" @click.stop="pakaiDesainJuara">
              atau pakai desain yang sama dengan Juara
            </button>
          </section>

          <!-- Editor -->
          <template v-else>
            <section class="kartu kartu--rapat">
              <div class="kepala">
                <b>Atur posisi tulisan</b>
                <small>Geser tulisan pada gambar. Ketuk untuk memilih.</small>
              </div>
              <div
                ref="kanvas"
                class="kanvas"
                :style="{ aspectRatio: `${d.lebar} / ${d.tinggi}` }"
                @pointermove="geser"
                @pointerup="lepas"
                @pointercancel="lepas"
              >
                <img :src="d.url" alt="Template sertifikat" draggable="false" />
                <span
                  v-for="i in isianAktif"
                  :key="i.kode"
                  class="kanvas__isian"
                  :class="{ 'kanvas__isian--on': terpilih === i.kode }"
                  :style="gayaIsian(i.kode)"
                  @pointerdown.prevent="pegang($event, i.kode)"
                >{{ contoh(i.kode) }}</span>
              </div>
              <div class="ganti">
                <button type="button" class="btn btn--line btn--kecil" @click="pilihGambar"><ion-icon :icon="imageOutline" /> Ganti gambar</button>
                <small>{{ d.lebar }} × {{ d.tinggi }} px</small>
              </div>
            </section>

            <!-- Isian yang ditampilkan -->
            <section class="kartu">
              <span class="field__label">Tulisan yang ditampilkan</span>
              <div class="chips">
                <button
                  v-for="i in ISIAN"
                  :key="i.kode"
                  type="button"
                  class="chip"
                  :class="{ 'chip--on': d.tataLetak[i.kode].aktif, 'chip--pilih': terpilih === i.kode }"
                  @click="alihIsian(i.kode)"
                >
                  <ion-icon :icon="d.tataLetak[i.kode].aktif ? checkmarkOutline : addOutline" /> {{ i.label }}
                </button>
              </div>
            </section>

            <!-- Gaya isian terpilih -->
            <section v-if="gaya" class="kartu">
              <div class="kepala">
                <b>{{ labelIsian(terpilih) }}</b>
                <small>Posisi {{ gaya.x.toFixed(0) }}% , {{ gaya.y.toFixed(0) }}%</small>
              </div>
              <label class="field">
                <span class="field__label">Ukuran huruf <em>{{ gaya.ukuran.toFixed(1) }}</em></span>
                <input v-model.number="gaya.ukuran" type="range" min="0.8" max="8" step="0.1" @input="ubah" />
              </label>
              <div class="baris">
                <label class="warna">
                  <input v-model="gaya.warna" type="color" @input="ubah" />
                  <span>Warna</span>
                </label>
                <button type="button" class="btn btn--line btn--kecil" :class="{ 'btn--on': gaya.tebal }" @click="gaya.tebal = !gaya.tebal; ubah()">
                  <b>B</b> Tebal
                </button>
                <button type="button" class="btn btn--line btn--kecil" @click="gaya.x = 50; ubah()">
                  <ion-icon :icon="swapHorizontalOutline" /> Tengahkan
                </button>
              </div>
            </section>

            <div class="aksi">
              <button type="button" class="btn btn--line" @click="lihatContoh"><ion-icon :icon="eyeOutline" /> Lihat contoh</button>
              <button type="button" class="btn btn--pri" :disabled="menyimpan || !d.ubah" @click="simpan">
                <ion-icon :icon="saveOutline" /> {{ menyimpan ? 'Menyimpan...' : d.ubah ? 'Simpan template' : 'Tersimpan' }}
              </button>
            </div>
            <button v-if="d.id" type="button" class="hapus" @click="hapus"><ion-icon :icon="trashOutline" /> Hapus template {{ labelJenis.toLowerCase() }}</button>
          </template>
        </main>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  ribbonOutline, trophyOutline, peopleOutline, checkmarkCircle, informationCircleOutline, cloudUploadOutline,
  imageOutline, checkmarkOutline, addOutline, swapHorizontalOutline, eyeOutline, saveOutline, trashOutline,
} from 'ionicons/icons';
import AppTopbar from '../../components/AppTopbar.vue';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import { ambilDaftarLombaAdmin, type LombaAdmin } from '../../services/adminService';
import {
  ambilTemplateLomba, simpanTemplate, hapusTemplate, ukuranGambar, tataLetakAwal, ISIAN,
  type JenisSertifikat, type KodeIsian, type TataLetak, type TemplateSertifikat,
} from '../../services/sertifikatService';
import { bukaContohTemplate } from '../../lib/sertifikat';
import { PesanError } from '../../lib/supabase';

const route = useRoute();
const { kembali, jalankan, konfirmasi, toast, pilihBerkas } = useAdminAksi();

const JENIS: { kode: JenisSertifikat; label: string; ikon: string }[] = [
  { kode: 'juara', label: 'Juara (1–3)', ikon: trophyOutline },
  { kode: 'partisipasi', label: 'Partisipasi', ikon: peopleOutline },
];

interface Draf {
  id: number | null;
  url: string;
  pathLama: string;
  berkas: File | null;
  lebar: number;
  tinggi: number;
  tataLetak: TataLetak;
  ubah: boolean;
}
const drafKosong = (): Draf => ({ id: null, url: '', pathLama: '', berkas: null, lebar: 0, tinggi: 0, tataLetak: tataLetakAwal(), ubah: false });

const lomba = ref<LombaAdmin[]>([]);
const idLomba = ref(0);
const jenis = ref<JenisSertifikat>('juara');
const draf = reactive<Record<JenisSertifikat, Draf>>({ juara: drafKosong(), partisipasi: drafKosong() });
const terpilih = ref<KodeIsian>('nama');
const memuat = ref(false);
const menyimpan = ref(false);
const kanvas = ref<HTMLElement | null>(null);
const urlLokal: string[] = [];

const d = computed(() => draf[jenis.value]);
const labelJenis = computed(() => (jenis.value === 'juara' ? 'Juara' : 'Partisipasi'));
const isianAktif = computed(() => ISIAN.filter((i) => d.value.tataLetak[i.kode].aktif));
const gaya = computed(() => (d.value.tataLetak[terpilih.value].aktif ? d.value.tataLetak[terpilih.value] : null));
const labelIsian = (k: KodeIsian) => ISIAN.find((i) => i.kode === k)?.label ?? k;
const contoh = (k: KodeIsian) => (k === 'predikat' && jenis.value === 'partisipasi' ? 'Peserta' : ISIAN.find((i) => i.kode === k)?.contoh ?? '');

function gayaIsian(k: KodeIsian) {
  const g = d.value.tataLetak[k];
  return { left: `${g.x}%`, top: `${g.y}%`, fontSize: `${g.ukuran}cqw`, color: g.warna, fontWeight: g.tebal ? 700 : 400 };
}

function dariTemplate(t?: TemplateSertifikat): Draf {
  if (!t) return drafKosong();
  return { id: t.id, url: t.url, pathLama: t.path, berkas: null, lebar: t.lebar, tinggi: t.tinggi, tataLetak: t.tataLetak, ubah: false };
}

async function muatTemplate() {
  if (!idLomba.value) return;
  memuat.value = true;
  try {
    const t = await ambilTemplateLomba(idLomba.value);
    draf.juara = dariTemplate(t.juara);
    draf.partisipasi = dariTemplate(t.partisipasi);
    terpilih.value = 'nama';
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal memuat template.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(async () => {
  try {
    lomba.value = await ambilDaftarLombaAdmin();
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal memuat daftar lomba.', 'danger');
    return;
  }
  const dariRute = Number(route.query.lomba ?? 0);
  idLomba.value = lomba.value.some((l) => l.id === dariRute) ? dariRute : lomba.value[0]?.id ?? 0;
  await muatTemplate();
});

onBeforeUnmount(() => urlLokal.forEach((u) => URL.revokeObjectURL(u)));

const ubah = () => (d.value.ubah = true);

async function pilihGambar() {
  const berkas = await pilihBerkas('image/png,image/jpeg', 5);
  if (!berkas) return;
  const url = URL.createObjectURL(berkas);
  urlLokal.push(url);
  try {
    const u = await ukuranGambar(url);
    Object.assign(d.value, { berkas, url, lebar: u.lebar, tinggi: u.tinggi, ubah: true });
    if (u.lebar < 1000) toast('Resolusi gambar rendah; hasil cetak bisa kurang tajam.', 'warning');
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gambar tidak bisa dibaca.', 'danger');
  }
}

function pakaiDesainJuara() {
  const j = draf.juara;
  Object.assign(draf.partisipasi, {
    berkas: j.berkas, url: j.url, pathLama: j.berkas ? '' : j.pathLama, lebar: j.lebar, tinggi: j.tinggi,
    tataLetak: JSON.parse(JSON.stringify(j.tataLetak)), ubah: true,
  });
}

function alihIsian(k: KodeIsian) {
  const g = d.value.tataLetak[k];
  if (!g.aktif) g.aktif = true;
  else if (terpilih.value === k) g.aktif = false;
  terpilih.value = k;
  ubah();
}

/* ---------- Geser tulisan ---------- */

let dipegang: KodeIsian | null = null;

function pegang(e: PointerEvent, k: KodeIsian) {
  terpilih.value = k;
  dipegang = k;
  kanvas.value?.setPointerCapture(e.pointerId);
}

function geser(e: PointerEvent) {
  if (!dipegang || !kanvas.value) return;
  const r = kanvas.value.getBoundingClientRect();
  const g = d.value.tataLetak[dipegang];
  g.x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
  g.y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
  ubah();
}

function lepas() {
  dipegang = null;
}

/* ---------- Simpan ---------- */

function lihatContoh() {
  try {
    bukaContohTemplate(
      { id: 0, idLomba: idLomba.value, jenis: jenis.value, path: '', url: d.value.url, lebar: d.value.lebar, tinggi: d.value.tinggi, tataLetak: d.value.tataLetak },
      jenis.value,
    );
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal membuka pratinjau.', 'danger');
  }
}

async function simpan() {
  if (menyimpan.value || !idLomba.value) return;
  menyimpan.value = true;
  try {
    const x = d.value;
    const r = await jalankan(
      'Menyimpan template...',
      () => simpanTemplate({
        idLomba: idLomba.value, jenis: jenis.value, berkas: x.berkas, pathLama: x.pathLama || undefined,
        lebar: x.lebar, tinggi: x.tinggi, tataLetak: x.tataLetak,
      }),
      `Template ${labelJenis.value.toLowerCase()} disimpan.`,
    );
    if (r) {
      const simpanJenis = jenis.value;
      const lain = simpanJenis === 'juara' ? 'partisipasi' : 'juara';
      const drafLain = { ...draf[lain] };
      await muatTemplate();
      jenis.value = simpanJenis;
      if (drafLain.ubah) draf[lain] = drafLain; // jangan buang perubahan tab lain yang belum disimpan
    }
  } finally {
    menyimpan.value = false;
  }
}

async function hapus() {
  const x = d.value;
  if (!x.id) return;
  const ok = await konfirmasi(
    `Hapus template ${labelJenis.value.toLowerCase()}?`,
    'Sertifikat yang diunduh setelah ini kembali memakai desain bawaan SIKARYA.',
    'Hapus',
    true,
  );
  if (!ok) return;
  const r = await jalankan('Menghapus template...', () => hapusTemplate({
    id: x.id!, idLomba: idLomba.value, jenis: jenis.value, path: x.pathLama, url: x.url, lebar: x.lebar, tinggi: x.tinggi, tataLetak: x.tataLetak,
  }), 'Template dihapus.');
  if (r) draf[jenis.value] = drafKosong();
}

async function tutup() {
  if (draf.juara.ubah || draf.partisipasi.ubah) {
    const ok = await konfirmasi('Keluar tanpa menyimpan?', 'Perubahan template yang belum disimpan akan hilang.', 'Keluar', true);
    if (!ok) return;
  }
  kembali(ADMIN_ROUTES.dashboard);
}
</script>

<style scoped>
.ts-content { --background: #f4f6fa; }
.ts { min-height: 100%; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.ts__body { display: flex; flex-direction: column; gap: 14px; padding: 16px 16px calc(env(safe-area-inset-bottom, 0px) + 28px); }
.ts ion-icon { flex-shrink: 0; }
:where(.ts) button { font-family: inherit; border: 0; background: none; padding: 0; color: inherit; cursor: pointer; }
:where(.ts) button:disabled { opacity: 0.55; cursor: not-allowed; }
:where(.ts) h2, :where(.ts) p { margin: 0; }

.alur { padding: 14px 16px; border: 1px solid #c9d6f2; border-radius: 14px; background: #eef3fd; color: #0f2f6b; }
.alur h2 { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 800; }
.alur ol { margin: 8px 0 0; padding-left: 18px; font-size: 12.5px; line-height: 19px; }

.kartu { display: flex; flex-direction: column; gap: 12px; padding: 16px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.kartu--rapat { padding: 12px; }
.kepala { display: flex; flex-direction: column; gap: 2px; }
.kepala b { font-size: 14px; color: #003178; }
.kepala small { font-size: 11.5px; color: #64748b; }

.field { display: flex; flex-direction: column; gap: 6px; }
.field__label { display: flex; justify-content: space-between; font-size: 12px; font-weight: 700; color: #334155; }
.field__label em { font-style: normal; color: #003178; }
.input { width: 100%; box-sizing: border-box; min-height: 46px; padding: 10px 12px; border: 1px solid #c9ced8; border-radius: 10px; background: #fff; font: inherit; font-size: 14px; color: #191c1e; outline: none; }
.input:focus { border-color: #00639a; box-shadow: 0 0 0 1px #00639a; }
input[type='range'] { width: 100%; accent-color: #003178; }

.seg { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; padding: 4px; border-radius: 12px; background: #eef1f5; }
.seg__item { position: relative; display: flex !important; align-items: center; justify-content: center; gap: 6px; padding: 10px !important; border-radius: 9px; font-size: 13px; font-weight: 700; color: #475569; }
.seg__item--on { background: #fff !important; color: #003178; box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12); }
.seg__ok { position: absolute; top: 6px; right: 8px; width: 7px; height: 7px; border-radius: 50%; background: #10b981; }

.status { display: flex; gap: 8px; padding: 10px 12px; border-radius: 12px; background: #fff8e6; font-size: 12px; line-height: 17px; color: #7a4f00; }
.status ion-icon { margin-top: 1px; font-size: 17px; }
.status--ok { background: #ecfdf3; color: #047857; }

.kosong { padding: 24px; text-align: center; font-size: 13px; color: #64748b; }

.unggah {
  display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 28px 18px;
  border: 2px dashed #9fb3d9; border-radius: 16px; background: #f6f9ff; text-align: center; cursor: pointer;
}
.unggah > ion-icon { font-size: 40px; color: #003178; }
.unggah b { font-size: 14px; color: #003178; }
.unggah small { font-size: 11.5px; color: #64748b; }
.link { margin-top: 6px; font-size: 12px !important; font-weight: 700; color: #00639a !important; text-decoration: underline; }

/* Kanvas editor */
.kanvas {
  position: relative; width: 100%; overflow: hidden; container-type: inline-size;
  border: 1px solid #dfe3ec; border-radius: 10px; background: #f1f4f8; touch-action: none; user-select: none;
}
.kanvas img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; pointer-events: none; }
.kanvas__isian {
  position: absolute; transform: translate(-50%, -50%); padding: 0.2em 0.35em; white-space: nowrap; line-height: 1.15;
  border: 1px dashed rgba(0, 49, 120, 0.45); border-radius: 4px; background: rgba(255, 255, 255, 0.35); cursor: grab;
}
.kanvas__isian--on { border: 1.5px solid #00639a; background: rgba(0, 99, 154, 0.12); box-shadow: 0 0 0 2px rgba(0, 99, 154, 0.2); }
.ganti { display: flex; align-items: center; justify-content: space-between; }
.ganti small { font-size: 11px; color: #64748b; }

.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex !important; align-items: center; gap: 5px; padding: 7px 12px !important; border: 1px solid #c9ced8 !important; border-radius: 999px; background: #fff !important; font-size: 12px; font-weight: 600; color: #64748b; }
.chip--on { border-color: #b6c8ef !important; background: #eef3ff !important; color: #003178; }
.chip--pilih { border-color: #003178 !important; box-shadow: 0 0 0 1px #003178; }

.baris { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.warna { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; color: #334155; }
.warna input { width: 36px; height: 32px; padding: 0; border: 1px solid #c9ced8; border-radius: 8px; background: #fff; }

.btn { display: inline-flex !important; align-items: center; justify-content: center; gap: 6px; min-height: 48px; padding: 10px 14px !important; border-radius: 12px; font-size: 14px; font-weight: 800; }
.btn ion-icon { font-size: 18px; }
.btn--kecil { min-height: 34px; padding: 6px 12px !important; font-size: 12px; font-weight: 700; }
.btn--line { border: 1px solid #c3c6d4 !important; background: #fff !important; color: #003178 !important; }
.btn--on { border-color: #003178 !important; background: #003178 !important; color: #fff !important; }
.btn--pri { background: #003178 !important; color: #fff !important; box-shadow: 0 6px 16px rgba(0, 49, 120, 0.22); }
.aksi { display: grid; grid-template-columns: 1fr 1.6fr; gap: 10px; }
.hapus { display: flex !important; align-items: center; justify-content: center; gap: 6px; padding: 8px !important; font-size: 12.5px; font-weight: 700; color: #b42318 !important; }
</style>
