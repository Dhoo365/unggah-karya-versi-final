<template>
  <ion-page>
    <ion-content :fullscreen="true" class="eks-content">
      <div class="eks">
        <AppTopbar peran="pimpinan" judul="Beranda" subjudul="Portal Pimpinan • Kota Manado">
          <template #akhir><AvatarAkun peran="pimpinan" /></template>
        </AppTopbar>

        <div class="body">
          <!-- Sapaan -->
          <section class="sapa">
            <div class="sapa__teks">
              <p class="sapa__salam">{{ salam }}, Yth.</p>
              <h2 class="sapa__nama">{{ pimpinan.nama || 'Pimpinan' }}</h2>
              <p class="sapa__jabatan">{{ pimpinan.jabatan }}</p>
            </div>
            <button class="sapa__muat" type="button" aria-label="Muat ulang data" @click="sinkron">
              <ion-icon :icon="syncOutline" :class="{ spin: memuat }" />
            </button>
          </section>

          <!-- Pilih lomba -->
          <div class="pilih" role="tablist" aria-label="Pilih lomba">
            <button type="button" class="pilih__chip" :class="{ aktif: idLomba === null }" @click="idLomba = null">Semua Lomba</button>
            <button
              v-for="l in data?.lomba ?? []" :key="l.id" type="button" class="pilih__chip"
              :class="{ aktif: idLomba === l.id }" @click="idLomba = l.id"
            >{{ l.nama }}</button>
          </div>

          <KotakCari v-model="cari" placeholder="Cari sekolah atau juri..." />

          <!-- Angka utama -->
          <section class="angka">
            <div v-for="a in angka" :key="a.label" class="angka__kotak">
              <span class="angka__ikon"><ion-icon :icon="a.icon" /></span>
              <b class="angka__nilai">{{ a.nilai }}</b>
              <span class="angka__label">{{ a.label }}</span>
            </div>
          </section>

          <!-- Peserta per sekolah -->
          <section class="kartu">
            <div class="kartu__head">
              <h2 class="kartu__judul"><ion-icon :icon="schoolOutline" /> Peserta per Sekolah</h2>
              <span class="kartu__jumlah">{{ sekolah.length }} sekolah • {{ totalPeserta }} siswa</span>
            </div>
            <p v-if="!sekolah.length" class="kosong">Belum ada peserta{{ idLomba ? ' di lomba ini' : '' }}.</p>
            <p v-else-if="!sekolahCari.length" class="kosong">Tidak ada sekolah yang cocok dengan “{{ cari }}”.</p>
            <div v-for="(s, i) in sekolahCari" :key="s.id" class="baris">
              <span class="baris__no">{{ i + 1 }}</span>
              <div class="baris__isi">
                <div class="baris__atas">
                  <b class="baris__nama">{{ s.nama }}</b>
                  <b class="baris__nilai">{{ s.siswa }} siswa</b>
                </div>
                <div class="baris__trek"><div class="baris__isian" :style="{ width: (s.siswa / maksSiswa) * 100 + '%' }"></div></div>
              </div>
            </div>
          </section>

          <!-- Dewan juri -->
          <section class="kartu">
            <div class="kartu__head">
              <h2 class="kartu__judul"><ion-icon :icon="peopleOutline" /> Dewan Juri</h2>
              <span class="kartu__jumlah">{{ juri.length }} orang</span>
            </div>
            <p v-if="!juri.length" class="kosong">Belum ada juri yang ditugaskan{{ idLomba ? ' di lomba ini' : '' }}.</p>
            <p v-else-if="!juriCari.length" class="kosong">Tidak ada juri yang cocok dengan “{{ cari }}”.</p>
            <div v-for="j in juriCari" :key="j.id" class="juri">
              <span class="juri__avatar">{{ inisialNama(j.nama) }}</span>
              <div class="juri__isi">
                <b class="juri__nama">{{ j.nama }}</b>
                <small v-if="j.instansi || j.keahlian" class="juri__instansi">{{ [j.instansi, j.keahlian].filter(Boolean).join(' • ') }}</small>
                <div class="juri__tugas">
                  <span v-for="t in j.tugas" :key="t.kunci" class="juri__chip" :class="{ 'juri__chip--tunggu': !t.diterima }">
                    {{ t.teks }}<template v-if="!t.diterima"> (belum konfirmasi)</template>
                  </span>
                </div>
              </div>
            </div>
          </section>

          <button class="unduh" type="button" :disabled="!data" @click="unduhRekap">
            <ion-icon :icon="downloadOutline" /> Unduh Rekap (Excel)
          </button>
        </div>
      </div>
    </ion-content>

    <PimpinanTabbar />
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import PimpinanTabbar from './PimpinanTabbar.vue';
import KotakCari from '../../components/KotakCari.vue';
import { ref, computed } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { syncOutline, trophyOutline, schoolOutline, peopleOutline, personOutline, hammerOutline, downloadOutline } from 'ionicons/icons';
import { usePimpinanAksi } from '../../composables/usePimpinanAksi';
import { ambilAkunPimpinan, ambilRingkasan, buatCsv, unduhBerkas, inisialNama, type Ringkasan } from '../../services/pimpinanService';
import { PesanError } from '../../lib/supabase';

const { toast } = usePimpinanAksi();

const pimpinan = ref({ nama: '', jabatan: '' });
const data = ref<Ringkasan | null>(null);
const idLomba = ref<number | null>(null);
const memuat = ref(false);

async function muat() {
  memuat.value = true;
  try {
    const [a, r] = await Promise.all([ambilAkunPimpinan(), ambilRingkasan()]);
    pimpinan.value = { nama: a.nama, jabatan: [a.jabatan || 'Pimpinan', a.unit].filter(Boolean).join(' • ') };
    data.value = r;
    if (idLomba.value !== null && !r.lomba.some((l) => l.id === idLomba.value)) idLomba.value = null;
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat ringkasan.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(() => muat());

async function sinkron() {
  if (memuat.value) return;
  await muat();
  if (data.value) toast('Data terbaru dimuat.', 'success');
}

const salam = computed(() => {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Makassar' }));
  return h < 11 ? 'Selamat Pagi' : h < 15 ? 'Selamat Siang' : h < 19 ? 'Selamat Sore' : 'Selamat Malam';
});

const namaLomba = computed(() => new Map((data.value?.lomba ?? []).map((l) => [l.id, l.nama])));

/* Data sesuai lomba yang dipilih (hanya lomba yang tampil di pilihan). */
const pesertaF = computed(() =>
  (data.value?.peserta ?? []).filter((p) => (idLomba.value === null ? namaLomba.value.has(p.idLomba) : p.idLomba === idLomba.value)),
);
const juriF = computed(() =>
  (data.value?.juri ?? []).filter((j) => (idLomba.value === null ? namaLomba.value.has(j.idLomba) : j.idLomba === idLomba.value)),
);

const totalPeserta = computed(() => new Set(pesertaF.value.map((p) => p.idSiswa)).size);

const sekolah = computed(() => {
  const peta = new Map<number, { id: number; nama: string; jenjang: string; ids: Set<number> }>();
  for (const p of pesertaF.value) {
    const s = peta.get(p.idSekolah) ?? { id: p.idSekolah, nama: p.sekolah, jenjang: p.jenjang, ids: new Set<number>() };
    s.ids.add(p.idSiswa);
    peta.set(p.idSekolah, s);
  }
  return [...peta.values()]
    .map((s) => ({ id: s.id, nama: s.nama, jenjang: s.jenjang, siswa: s.ids.size }))
    .sort((a, b) => b.siswa - a.siswa || a.nama.localeCompare(b.nama));
});
const maksSiswa = computed(() => Math.max(1, ...sekolah.value.map((s) => s.siswa)));

const juri = computed(() => {
  const peta = new Map<number, { id: number; nama: string; instansi: string; keahlian: string; tugas: { kunci: string; teks: string; diterima: boolean }[] }>();
  for (const j of juriF.value) {
    const r = peta.get(j.idJuri) ?? { id: j.idJuri, nama: j.nama, instansi: j.instansi, keahlian: j.keahlian, tugas: [] };
    const teks = idLomba.value === null ? `${namaLomba.value.get(j.idLomba)} — ${j.bidang}` : j.bidang;
    r.tugas.push({ kunci: `${j.idLomba}-${j.bidang}`, teks, diterima: j.diterima });
    peta.set(j.idJuri, r);
  }
  return [...peta.values()].sort((a, b) => a.nama.localeCompare(b.nama));
});

/* Pencarian: menyaring daftar sekolah & juri (angka ringkasan tetap utuh). */
const cari = ref('');
const cocok = (...teks: string[]) => {
  const q = cari.value.trim().toLowerCase();
  return !q || teks.some((x) => x.toLowerCase().includes(q));
};
const sekolahCari = computed(() => sekolah.value.filter((s) => cocok(s.nama, s.jenjang)));
const juriCari = computed(() => juri.value.filter((j) => cocok(j.nama, j.instansi, j.keahlian, ...j.tugas.map((x) => x.teks))));

const angka = computed(() => [
  { label: 'Lomba', nilai: idLomba.value === null ? data.value?.lomba.length ?? 0 : 1, icon: trophyOutline },
  { label: 'Sekolah', nilai: sekolah.value.length, icon: schoolOutline },
  { label: 'Peserta', nilai: totalPeserta.value, icon: personOutline },
  { label: 'Juri', nilai: juri.value.length, icon: hammerOutline },
]);

function unduhRekap() {
  if (!data.value) return;
  const judul = idLomba.value === null ? 'Semua lomba' : namaLomba.value.get(idLomba.value) ?? '';
  const baris: (string | number | null)[][] = [
    ['REKAP LOMBA SIKARYA', judul, `Diunduh ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Makassar' })}`],
    [],
    ['Jumlah sekolah', sekolah.value.length], ['Jumlah peserta (siswa)', totalPeserta.value], ['Jumlah juri', juri.value.length],
    [],
    ['No', 'Sekolah', 'Jenjang', 'Jumlah Peserta'],
    ...sekolah.value.map((s, i) => [i + 1, s.nama, s.jenjang, s.siswa]),
    [],
    ['No', 'Nama Juri', 'Instansi', 'Keahlian', 'Tugas Menilai'],
    ...juri.value.map((j, i) => [i + 1, j.nama, j.instansi, j.keahlian, j.tugas.map((t) => t.teks + (t.diterima ? '' : ' (belum konfirmasi)')).join('; ')]),
  ];
  unduhBerkas(buatCsv(baris), `Rekap-Lomba-${new Date().toISOString().slice(0, 10)}.csv`);
}
</script>

<style scoped>
.eks-content { --background: #f7f9fb; }
.eks {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}
.eks ion-icon { flex-shrink: 0; }
:where(.eks) button { font-family: inherit; border: 0; background: none; padding: 0; color: inherit; cursor: pointer; }
:where(.eks) h2, :where(.eks) p { margin: 0; }

.body { display: flex; flex-direction: column; gap: 14px; padding: 16px 14px 24px; }

/* Sapaan */
.sapa {
  display: flex; align-items: center; gap: 12px;
  padding: 16px; border-radius: 20px; background: #0b2a5b; color: #fff;
}
.sapa__teks { flex: 1; min-width: 0; }
.sapa__salam { font-size: 11px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; color: #f5c242; }
.sapa__nama { margin-top: 2px !important; font-size: 19px; line-height: 25px; font-weight: 800; }
.sapa__jabatan { margin-top: 2px !important; font-size: 12px; color: #c9d6ee; }
.sapa__muat {
  display: flex; align-items: center; justify-content: center;
  width: 44px; height: 44px; flex: none; border-radius: 50%;
  background: rgba(255, 255, 255, 0.14) !important; font-size: 20px; color: #fff !important;
}

/* Pilih lomba */
.pilih { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 2px; scrollbar-width: none; }
.pilih::-webkit-scrollbar { display: none; }
.pilih__chip {
  flex: none; padding: 9px 14px; border: 1px solid #d5dbe5 !important; border-radius: 999px;
  background: #fff !important; font-size: 12px; font-weight: 700; color: #434652 !important; white-space: nowrap;
}
.pilih__chip.aktif { border-color: #0b2a5b !important; background: #0b2a5b !important; color: #fff !important; }

/* Angka utama */
.angka { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.angka__kotak {
  display: flex; flex-direction: column; gap: 4px;
  padding: 14px; border: 1px solid #e6e9ee; border-radius: 18px; background: #fff;
}
.angka__ikon {
  display: flex; align-items: center; justify-content: center;
  width: 34px; height: 34px; border-radius: 10px; background: #dbeafe; font-size: 18px; color: #003178;
}
.angka__nilai { margin-top: 6px; font-size: 30px; line-height: 1; font-weight: 800; color: #003178; }
.angka__label { font-size: 13px; font-weight: 700; color: #475569; }

/* Kartu */
.kartu { padding: 16px; border: 1px solid #e6e9ee; border-radius: 20px; background: #fff; }
.kartu__head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.kartu__judul { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 800; }
.kartu__judul ion-icon { font-size: 18px; color: #003178; }
.kartu__jumlah {
  padding: 3px 10px; border-radius: 999px; background: #dbeafe;
  font-size: 11px; font-weight: 700; color: #003178; white-space: nowrap;
}
.kosong { padding: 12px 0 2px; font-size: 13px; color: #64748b; }

/* Baris sekolah */
.baris { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid #eef1f5; }
.baris:last-child { border-bottom: 0; }
.baris__no {
  display: flex; align-items: center; justify-content: center;
  width: 28px; height: 28px; flex: none; border-radius: 50%; background: #eef2f7;
  font-size: 12px; font-weight: 800; color: #434652;
}
.baris__isi { flex: 1; min-width: 0; }
.baris__atas { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.baris__nama { font-size: 13px; }
.baris__nilai { flex: none; font-size: 13px; color: #003178; }
.baris__trek { height: 6px; margin-top: 6px; border-radius: 999px; overflow: hidden; background: #e2e6ec; }
.baris__isian { height: 100%; border-radius: 999px; background: #00639a; }

/* Juri */
.juri { display: flex; gap: 12px; padding: 12px 0; border-bottom: 1px solid #eef1f5; }
.juri:last-child { border-bottom: 0; }
.juri__avatar {
  display: flex; align-items: center; justify-content: center;
  width: 38px; height: 38px; flex: none; border-radius: 50%; background: #fde0b0;
  font-size: 12px; font-weight: 800; color: #7a4f00;
}
.juri__isi { flex: 1; min-width: 0; }
.juri__nama { display: block; font-size: 14px; }
.juri__instansi { display: block; margin-top: 1px; font-size: 11px; color: #64748b; }
.juri__tugas { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
.juri__chip { padding: 3px 10px; border-radius: 999px; background: #eef2f7; font-size: 11px; font-weight: 600; color: #334155; }
.juri__chip--tunggu { background: #fdeab8; color: #7a4f00; }

/* Unduh */
.unduh {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  min-height: 48px; border-radius: 16px; background: #003178 !important; color: #fff !important;
  font-size: 14px; font-weight: 700;
}
.unduh ion-icon { font-size: 20px; }
.unduh:disabled { opacity: 0.6; }

.spin { animation: spin 0.9s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
