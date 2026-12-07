<template>
  <ion-page>
    <ion-content :fullscreen="true" class="lap-content">
      <AppTopbar judul="Laporan Prestasi" :subjudul="admin ? 'Admin • dibuat otomatis' : 'Pimpinan • dibuat otomatis'" kembali @kembali="keluar" />

      <div class="lap">
        <!-- Filter (satu baris di atas semua grafik) -->
        <div class="filter">
          <label>
            <span>Tahun</span>
            <select v-model="tahun" @change="muat">
              <option :value="null">Semua tahun</option>
              <option v-for="t in data?.pilihanTahun ?? []" :key="t" :value="t">{{ t }}</option>
            </select>
          </label>
          <label>
            <span>Kategori lomba</span>
            <select v-model="kategori" @change="muat">
              <option :value="null">Semua kategori</option>
              <option v-for="k in data?.pilihanKategori ?? []" :key="k" :value="k">{{ k }}</option>
            </select>
          </label>
        </div>

        <p v-if="memuat && !data" class="kosong">Memuat laporan...</p>
        <p v-else-if="galat" class="kosong kosong--galat">{{ galat }}</p>

        <template v-if="data">
          <!-- Ringkasan -->
          <section class="tiles" :class="{ redup: memuat }">
            <div><b>{{ data.ringkasan.peserta }}</b><small>Pendaftaran</small></div>
            <div><b>{{ data.ringkasan.siswa }}</b><small>Siswa</small></div>
            <div><b>{{ data.ringkasan.sekolah }}</b><small>Sekolah</small></div>
            <div><b>{{ data.ringkasan.juara }}</b><small>Juara 1–3</small></div>
          </section>
          <p class="cakupan">{{ cakupan }}</p>

          <!-- 1. Sekolah berprestasi -->
          <section class="kartu">
            <div class="kartu__head">
              <div>
                <h2>Sekolah Berprestasi</h2>
                <p>Jumlah juara 1–3 per sekolah. Ketuk sekolah untuk melihat juara apa saja.</p>
              </div>
              <button type="button" class="unduh" @click="unduhSekolah"><ion-icon :icon="downloadOutline" /> CSV</button>
            </div>
            <p v-if="!sekolahJuara.length" class="kosong">Belum ada juara pada pilihan ini.</p>
            <ol class="hbar">
              <li v-for="(s, i) in sekolahJuara.slice(0, 10)" :key="s.id" :class="{ on: sekolahPilih === s.id }" @click="pilihSekolah(s.id)">
                <span class="hbar__no">{{ i + 1 }}</span>
                <div class="hbar__isi">
                  <div class="hbar__label"><b>{{ s.nama }}</b><span>{{ s.juara }} juara</span></div>
                  <div class="hbar__track" :title="`${s.nama}: ${s.juara} juara`">
                    <i :style="{ width: lebar(s.juara, maksJuara) }"></i>
                  </div>
                  <small>Juara 1: {{ s.emas }} • Juara 2: {{ s.perak }} • Juara 3: {{ s.perunggu }} • {{ s.peserta }} pendaftaran</small>
                </div>
              </li>
            </ol>
          </section>

          <!-- 2. Juara per sekolah / kategori -->
          <section class="kartu">
            <div class="kartu__head">
              <div>
                <h2>Daftar Juara</h2>
                <p>Cari juara berdasarkan sekolah, dikelompokkan per kategori lomba.</p>
              </div>
              <button type="button" class="unduh" @click="unduhJuara"><ion-icon :icon="downloadOutline" /> CSV</button>
            </div>
            <select v-model="sekolahPilih" class="pilih-sekolah" aria-label="Pilih sekolah">
              <option :value="null">Semua sekolah</option>
              <option v-for="s in data.sekolah" :key="s.id" :value="s.id">{{ s.nama }} ({{ s.juara }} juara)</option>
            </select>
            <p v-if="sekolahTerpilih" class="ket-sekolah">
              <b>{{ sekolahTerpilih.nama }}</b>
              {{ sekolahTerpilih.juara
                ? `menang di kategori: ${sekolahTerpilih.kategoriJuara.join(', ')}.`
                : `belum meraih juara (${sekolahTerpilih.peserta} pendaftaran).` }}
            </p>
            <p v-if="!juaraTampil.length" class="kosong">Tidak ada juara untuk pilihan ini.</p>
            <div v-for="g in juaraPerKategori" :key="g.kategori" class="grup">
              <h3>{{ g.kategori }} <small>{{ g.daftar.length }}</small></h3>
              <ul>
                <li v-for="(j, i) in g.daftar" :key="i">
                  <span class="peringkat" :class="'peringkat--' + j.peringkat">{{ j.peringkat }}</span>
                  <div>
                    <b>{{ j.siswa }}</b>
                    <small>{{ j.bidang }} • {{ j.lomba }} • {{ j.tahun }}</small>
                    <small v-if="!sekolahPilih">{{ j.sekolah }}</small>
                  </div>
                  <em v-if="j.nilai !== null">{{ j.nilai }}</em>
                </li>
              </ul>
            </div>
          </section>

          <!-- 3. Tren peserta per tahun -->
          <section class="kartu">
            <div class="kartu__head">
              <div>
                <h2>Tren Peserta per Tahun</h2>
                <p>Naik/turunnya pendaftaran tiap {{ modeTren === 'kategori' ? 'kategori' : 'bidang' }} lomba (semua tahun).</p>
              </div>
              <button type="button" class="unduh" @click="unduhTren"><ion-icon :icon="downloadOutline" /> CSV</button>
            </div>
            <div class="seg">
              <button type="button" :class="{ on: modeTren === 'kategori' }" @click="gantiModeTren('kategori')">Per kategori</button>
              <button type="button" :class="{ on: modeTren === 'bidang' }" @click="gantiModeTren('bidang')">Per bidang</button>
            </div>
            <select v-model="namaTren" class="pilih-sekolah" aria-label="Pilih kategori atau bidang">
              <option :value="null">Semua {{ modeTren === 'kategori' ? 'kategori' : 'bidang' }} (total)</option>
              <option v-for="x in namaTrenList" :key="x" :value="x">{{ x }}</option>
            </select>

            <p v-if="!deret.length" class="kosong">Belum ada data peserta.</p>
            <div v-else class="vbar" role="img" :aria-label="`Jumlah pendaftaran per tahun: ${deret.map((d) => `${d.tahun} ${d.peserta}`).join(', ')}`">
              <div v-for="(d, i) in deret" :key="d.tahun" class="vbar__kol" :title="`${d.tahun}: ${d.peserta} pendaftaran`">
                <span class="vbar__nilai">{{ d.peserta }}</span>
                <div class="vbar__track"><i :style="{ height: lebar(d.peserta, maksDeret) }"></i></div>
                <span class="vbar__tahun">{{ d.tahun }}</span>
                <small v-if="i > 0" class="vbar__ubah" :class="arah(d.peserta - deret[i - 1].peserta)">
                  {{ simbol(d.peserta - deret[i - 1].peserta) }} {{ Math.abs(d.peserta - deret[i - 1].peserta) }}
                </small>
              </div>
            </div>

            <!-- Tabel naik-turun (juga versi teks dari grafik) -->
            <table v-if="perubahan.length" class="tabel">
              <thead>
                <tr><th>{{ modeTren === 'kategori' ? 'Kategori' : 'Bidang' }}</th><th>Terakhir</th><th>Sebelumnya</th><th>Perubahan</th></tr>
              </thead>
              <tbody>
                <tr v-for="p in perubahan" :key="p.nama">
                  <td>{{ p.nama }}</td>
                  <td>{{ p.peserta }} <small>({{ p.tahun }})</small></td>
                  <td>{{ p.pesertaSebelum ?? '–' }}<small v-if="p.tahunSebelum"> ({{ p.tahunSebelum }})</small></td>
                  <td :class="arah(p.selisih ?? 0)">
                    <template v-if="p.selisih !== null">{{ simbol(p.selisih) }} {{ Math.abs(p.selisih) }}<small v-if="p.persen !== null"> ({{ p.persen }}%)</small></template>
                    <template v-else>Baru</template>
                  </td>
                </tr>
              </tbody>
            </table>
            <p v-if="turun.length" class="saran">
              <ion-icon :icon="alertCircleOutline" />
              Pendaftaran turun pada: <b>{{ turun.join(', ') }}</b>. Pertimbangkan promosi lebih luas, atau evaluasi apakah bidang tersebut tetap diadakan.
            </p>
          </section>
        </template>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter, useIonRouter } from '@ionic/vue';
import { downloadOutline, alertCircleOutline } from 'ionicons/icons';
import AppTopbar from '../components/AppTopbar.vue';
import { ambilLaporan, deretTren, perubahanTren, type Laporan } from '../services/laporanService';
import { buatCsv, unduhBerkas } from '../services/pimpinanService';
import { PesanError } from '../lib/supabase';

const route = useRoute();
const ionRouter = useIonRouter();
/** Halaman dipakai dua peran: /admin/laporan (admin) dan /laporan (pimpinan). */
const admin = computed(() => route.path.startsWith('/admin'));

const data = ref<Laporan | null>(null);
const memuat = ref(false);
const galat = ref('');
const tahun = ref<number | null>(null);
const kategori = ref<string | null>(null);
const sekolahPilih = ref<number | null>(null);
const modeTren = ref<'kategori' | 'bidang'>('kategori');
const namaTren = ref<string | null>(null);

async function muat() {
  memuat.value = true;
  galat.value = '';
  try {
    data.value = await ambilLaporan(tahun.value, kategori.value);
  } catch (e) {
    galat.value = e instanceof PesanError ? e.message : 'Gagal memuat laporan.';
  } finally {
    memuat.value = false;
  }
}
onIonViewWillEnter(muat);

function keluar() {
  if (window.history.length > 1) ionRouter.back();
  else ionRouter.navigate(admin.value ? '/beranda' : '/prestasi', 'back', 'replace');
}

const cakupan = computed(() =>
  `Data ${tahun.value ? `tahun ${tahun.value}` : 'semua tahun'} • ${kategori.value ?? 'semua kategori'}. Lomba draf tidak dihitung; juara dihitung setelah hasil diumumkan.`,
);

const lebar = (v: number, maks: number) => `${maks ? Math.max(2, Math.round((v / maks) * 100)) : 0}%`;
const arah = (d: number) => (d > 0 ? 'naik' : d < 0 ? 'turun' : 'tetap');
const simbol = (d: number) => (d > 0 ? '▲' : d < 0 ? '▼' : '=');

/* Sekolah */
const sekolahJuara = computed(() => (data.value?.sekolah ?? []).filter((s) => s.juara > 0));
const maksJuara = computed(() => Math.max(0, ...sekolahJuara.value.map((s) => s.juara)));
const sekolahTerpilih = computed(() => data.value?.sekolah.find((s) => s.id === sekolahPilih.value) ?? null);
function pilihSekolah(id: number) {
  sekolahPilih.value = sekolahPilih.value === id ? null : id;
}

/* Juara */
const juaraTampil = computed(() => (data.value?.juara ?? []).filter((j) => !sekolahPilih.value || j.idSekolah === sekolahPilih.value));
const juaraPerKategori = computed(() => {
  const g = new Map<string, typeof juaraTampil.value>();
  for (const j of juaraTampil.value) g.set(j.kategori, [...(g.get(j.kategori) ?? []), j]);
  return [...g.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([kategori, daftar]) => ({ kategori, daftar }));
});

/* Tren */
const titikTren = computed(() => (modeTren.value === 'kategori' ? data.value?.trenKategori : data.value?.trenBidang) ?? []);
const namaTrenList = computed(() => [...new Set(titikTren.value.map((t) => t.nama))].sort());
const deret = computed(() => deretTren(titikTren.value, namaTren.value));
const maksDeret = computed(() => Math.max(0, ...deret.value.map((d) => d.peserta)));
const perubahan = computed(() => perubahanTren(titikTren.value));
const turun = computed(() => perubahan.value.filter((p) => (p.selisih ?? 0) < 0).map((p) => p.nama));
function gantiModeTren(m: 'kategori' | 'bidang') {
  modeTren.value = m;
  namaTren.value = null;
}

/* Ekspor CSV (dibuka di Excel) */
const akhiran = () => `${tahun.value ?? 'semua-tahun'}${kategori.value ? '-' + kategori.value.replace(/\W+/g, '-') : ''}`;
function unduhSekolah() {
  unduhBerkas(
    buatCsv([
      ['Peringkat', 'Sekolah', 'Jenjang', 'Pendaftaran', 'Juara 1', 'Juara 2', 'Juara 3', 'Total Juara', 'Kategori Juara'],
      ...(data.value?.sekolah ?? []).map((s, i) => [i + 1, s.nama, s.jenjang, s.peserta, s.emas, s.perak, s.perunggu, s.juara, s.kategoriJuara.join(', ')]),
    ]),
    `sekolah-berprestasi-${akhiran()}.csv`,
  );
}
function unduhJuara() {
  unduhBerkas(
    buatCsv([
      ['Tahun', 'Kategori', 'Lomba', 'Bidang', 'Peringkat', 'Nama Siswa', 'Sekolah', 'Nilai'],
      ...juaraTampil.value.map((j) => [j.tahun, j.kategori, j.lomba, j.bidang, j.peringkat, j.siswa, j.sekolah, j.nilai]),
    ]),
    `daftar-juara-${akhiran()}.csv`,
  );
}
function unduhTren() {
  unduhBerkas(
    buatCsv([
      ['Tahun', modeTren.value === 'kategori' ? 'Kategori' : 'Bidang', 'Pendaftaran', 'Jumlah Sekolah'],
      ...titikTren.value.map((t) => [t.tahun, t.nama, t.peserta, t.sekolah]),
    ]),
    `tren-peserta-per-${modeTren.value}.csv`,
  );
}
</script>

<style scoped>
.lap-content { --background: #f7f9fb; }
.lap { display: flex; flex-direction: column; gap: 14px; padding: 12px 16px 40px; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.filter { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.filter label { display: flex; flex-direction: column; gap: 4px; font-size: 11px; font-weight: 700; color: #434652; }
.filter select, .pilih-sekolah { width: 100%; padding: 9px 10px; border: 1px solid #c3c6d4; border-radius: 10px; background: #fff; font: inherit; font-size: 13px; color: #191c1e; }
.kosong { margin: 6px 0; font-size: 13px; color: #64748b; }
.kosong--galat { color: #b42318; font-weight: 600; }
.tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; transition: opacity 0.2s; }
.tiles.redup { opacity: 0.5; }
.tiles div { display: flex; flex-direction: column; align-items: center; padding: 10px 4px; border-radius: 12px; background: #fff; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06); }
.tiles b { font-size: 20px; color: #003178; }
.tiles small { font-size: 10px; color: #64748b; text-align: center; }
.cakupan { margin: -6px 2px 0; font-size: 11px; color: #64748b; }
.kartu { padding: 14px; border-radius: 16px; background: #fff; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06); }
.kartu__head { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.kartu h2 { margin: 0; font-size: 16px; color: #003178; }
.kartu__head p { margin: 2px 0 0; font-size: 12px; line-height: 16px; color: #64748b; }
.unduh { display: flex; flex: none; align-items: center; gap: 4px; height: 32px; padding: 0 10px; border: 1px solid #c3c6d4; border-radius: 10px; background: #fff; font-size: 12px; font-weight: 700; color: #003178; }

/* Batang horizontal: satu seri, satu warna; nilai ditulis dengan tinta teks */
.hbar { display: flex; flex-direction: column; gap: 4px; margin: 0; padding: 0; list-style: none; }
.hbar li { display: flex; gap: 10px; padding: 8px 6px; border-radius: 10px; cursor: pointer; }
.hbar li.on { background: #eef3ff; }
.hbar__no { flex: none; width: 20px; font-size: 13px; font-weight: 800; color: #434652; text-align: center; }
.hbar__isi { flex: 1; min-width: 0; }
.hbar__label { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; }
.hbar__label b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hbar__label span { flex: none; font-weight: 700; color: #191c1e; }
.hbar__track { height: 10px; margin: 4px 0; border-radius: 4px; background: #eef1f6; }
.hbar__track i { display: block; height: 100%; border-radius: 0 4px 4px 0; background: #2f5fbf; }
.hbar small { font-size: 11px; color: #64748b; }

.ket-sekolah { margin: 8px 0 0; font-size: 13px; line-height: 18px; }
.grup { margin-top: 12px; }
.grup h3 { display: flex; align-items: center; gap: 6px; margin: 0 0 6px; font-size: 13px; color: #003178; }
.grup h3 small { padding: 1px 7px; border-radius: 999px; background: #eef3ff; font-size: 11px; }
.grup ul { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
.grup li { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid #eef1f6; border-radius: 10px; }
.grup li div { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.grup li b { font-size: 13px; }
.grup li small { font-size: 11px; color: #64748b; }
.grup li em { font-style: normal; font-size: 12px; font-weight: 700; color: #434652; }
.peringkat { display: flex; flex: none; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; font-size: 12px; font-weight: 800; }
.peringkat--1 { background: #fdf0c2; color: #7a5400; }
.peringkat--2 { background: #e7eaef; color: #3d4552; }
.peringkat--3 { background: #f6dfcc; color: #7a3e12; }

.seg { display: flex; gap: 6px; margin-bottom: 8px; }
.seg button { flex: 1; padding: 8px; border: 1px solid #c3c6d4; border-radius: 10px; background: #fff; font-size: 12px; font-weight: 700; color: #434652; }
.seg button.on { border-color: #003178; background: #003178; color: #fff; }

/* Batang vertikal per tahun */
.vbar { display: flex; align-items: flex-end; gap: 10px; height: 190px; margin: 14px 0 6px; padding: 0 4px; border-bottom: 1px solid #e2e8f0; overflow-x: auto; }
.vbar__kol { display: flex; flex: 1; flex-direction: column; align-items: center; min-width: 44px; height: 100%; }
.vbar__nilai { font-size: 12px; font-weight: 700; color: #191c1e; }
.vbar__track { display: flex; flex: 1; align-items: flex-end; width: 26px; margin: 4px 0; }
.vbar__track i { display: block; width: 100%; border-radius: 4px 4px 0 0; background: #2f5fbf; }
.vbar__tahun { font-size: 11px; font-weight: 600; color: #434652; }
.vbar__ubah { min-height: 14px; font-size: 10px; font-weight: 700; }
.naik { color: #047857; }
.turun { color: #b42318; }
.tetap { color: #64748b; }

.tabel { width: 100%; margin-top: 12px; border-collapse: collapse; font-size: 12px; }
.tabel th { padding: 6px 4px; border-bottom: 1px solid #e2e8f0; font-size: 11px; text-align: left; color: #64748b; }
.tabel td { padding: 6px 4px; border-bottom: 1px solid #f1f5f9; }
.tabel small { color: #64748b; }
.saran { display: flex; gap: 6px; margin: 10px 0 0; padding: 10px; border-radius: 10px; background: #fff7ed; font-size: 12px; line-height: 17px; color: #7c2d12; }
.saran ion-icon { flex: none; font-size: 18px; }
</style>
