<template>
  <ion-page>
    <ion-content :fullscreen="true" class="pn-content">
      <div class="pn">
        <AppTopbar judul="Pantau Penilaian" :subjudul="lomba?.judul ?? 'Memuat...'" kembali @kembali="kembali(ADMIN_ROUTES.dashboard)" />

        <p v-if="memuat && !bidang.length" class="pn__memuat">Memuat progres penilaian...</p>

        <div v-else class="pn__body">
          <!-- Ringkasan -->
          <section class="ringkas">
            <p class="ringkas__tahap"><ion-icon :icon="timeOutline" /> {{ tahapKini }}</p>
            <p v-if="lomba" class="ringkas__jadwal">Penjurian: <b>{{ jadwalPenjurian }}</b> • Pengumuman: <b>{{ fmtTanggal(lomba.jadwal.pengumuman) || 'belum ditentukan' }}</b></p>
            <div class="ringkas__grid">
              <div><b>{{ total.valid }}</b><span>Karya valid</span></div>
              <div><b>{{ total.dinilai }}</b><span>Nilai akhir lengkap</span></div>
              <div :class="{ warn: total.validasi }"><b>{{ total.validasi }}</b><span>Belum diverifikasi</span></div>
              <div :class="{ warn: total.menunggu }"><b>{{ total.menunggu }}</b><span>Juri belum menjawab</span></div>
            </div>
            <div class="track"><div :style="{ width: persen(total.dinilai, total.valid) + '%' }"></div></div>
            <small class="ringkas__ket">{{ persen(total.dinilai, total.valid) }}% karya sudah dinilai semua juri</small>
          </section>

          <!-- Per bidang -->
          <article v-for="b in bidang" :key="b.idBidang" class="bidang">
            <header class="bidang__head">
              <div>
                <h3>{{ b.bidang }}</h3>
                <small>{{ b.karyaDinilai }} / {{ b.karyaValid }} karya selesai dinilai</small>
              </div>
              <span class="badge" :class="'badge--' + statusBidang(b).tone">{{ statusBidang(b).label }}</span>
            </header>
            <div class="track track--tipis"><div :style="{ width: persen(b.karyaDinilai, b.karyaValid) + '%' }"></div></div>

            <p v-if="!b.rubrikTerkunci" class="peringatan">
              <ion-icon :icon="alertCircleOutline" /> Rubrik belum dikunci — juri belum bisa menilai.
              <a href="#" @click.prevent="buka(`${ADMIN_ROUTES.lomba}/${idLomba}`, 'Kelola lomba')">Atur kriteria</a>
            </p>
            <p v-if="b.karyaMenungguValidasi" class="peringatan">
              <ion-icon :icon="alertCircleOutline" /> {{ b.karyaMenungguValidasi }} karya belum diverifikasi admin.
              <a href="#" @click.prevent="buka(ADMIN_ROUTES.verifikasi, 'Verifikasi')">Verifikasi</a>
            </p>

            <span class="mini-label">Dewan juri</span>
            <p v-if="!b.juri.length" class="peringatan"><ion-icon :icon="alertCircleOutline" /> Belum ada juri untuk bidang ini.</p>
            <ul class="juri">
              <li v-for="j in b.juri" :key="j.idPenugasan" class="juri__item">
                <div class="juri__info">
                  <b>{{ j.nama }}</b>
                  <small>{{ j.keahlian || 'Keahlian belum diisi' }}</small>
                  <small v-if="j.status === 'ditolak'" class="juri__alasan">Alasan: “{{ j.alasan || '-' }}”</small>
                </div>
                <div class="juri__kanan">
                  <span class="badge badge--kecil" :class="'badge--' + TONE_PENUGASAN[j.status]">{{ LABEL_PENUGASAN[j.status] }}</span>
                  <small v-if="j.status === 'diterima'" class="juri__prog">
                    {{ j.final }}/{{ b.karyaValid }} dikunci<template v-if="j.draf"> • {{ j.draf }} draf</template>
                  </small>
                </div>
              </li>
            </ul>
            <button type="button" class="btn btn--line" @click="mintaJuri(b)"><ion-icon :icon="personAddOutline" /> Minta juri untuk bidang ini</button>

            <button type="button" class="btn btn--soft" @click="toggleHasil(b.idBidang)">
              <ion-icon :icon="podiumOutline" /> {{ hasil[b.idBidang] ? 'Sembunyikan hasil' : 'Lihat hasil & peringkat' }}
            </button>
            <table v-if="hasil[b.idBidang]" class="hasil">
              <thead><tr><th>#</th><th>Karya & peserta</th><th>Nilai</th></tr></thead>
              <tbody>
                <tr v-for="h in hasil[b.idBidang]" :key="h.idKarya" :class="{ juara: h.peringkat && h.peringkat <= 3 }">
                  <td>{{ h.peringkat ?? '–' }}</td>
                  <td>
                    <b>{{ h.judul }}</b>
                    <small>{{ h.tim ? `Tim ${h.tim} • ` : '' }}{{ h.siswa }} — {{ h.sekolah }}</small>
                  </td>
                  <td>
                    <b v-if="h.nilai !== null">{{ h.nilai.toFixed(2) }}</b>
                    <small v-else>{{ h.juriFinal }}/{{ juriBersedia(b) }} juri</small>
                  </td>
                </tr>
                <tr v-if="!hasil[b.idBidang]!.length"><td colspan="3" class="kosong">Belum ada karya valid.</td></tr>
              </tbody>
            </table>
          </article>

          <p v-if="!memuat && !bidang.length" class="pn__memuat">Lomba ini belum memiliki bidang.</p>

          <!-- Umumkan -->
          <section class="umumkan">
            <h3><ion-icon :icon="megaphoneOutline" /> Pengumuman Hasil</h3>
            <template v-if="lomba?.status === 'selesai'">
              <p class="ok"><ion-icon :icon="checkmarkCircleOutline" /> Hasil lomba sudah diumumkan. E-sertifikat terbit otomatis.</p>
            </template>
            <template v-else>
              <ul v-if="penghambat.length" class="penghambat">
                <li v-for="p in penghambat" :key="p">{{ p }}</li>
              </ul>
              <p v-else class="ok"><ion-icon :icon="checkmarkCircleOutline" /> Semua karya sudah dinilai semua juri. Periksa peringkat di atas, lalu umumkan.</p>
              <button type="button" class="btn btn--pri" :disabled="penghambat.length > 0" @click="umumkan">
                <ion-icon :icon="megaphoneOutline" /> Umumkan Hasil Lomba
              </button>
            </template>
            <button type="button" class="btn btn--line" @click="buka(`${ADMIN_ROUTES.sertifikat}?lomba=${idLomba}`, 'Template sertifikat')">
              <ion-icon :icon="ribbonOutline" /> Atur template sertifikat
            </button>
          </section>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import AppTopbar from '../../components/AppTopbar.vue';
import { computed, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  timeOutline, alertCircleOutline, personAddOutline, podiumOutline, megaphoneOutline, checkmarkCircleOutline,
  ribbonOutline,
} from 'ionicons/icons';
import { useAdminAksi, ADMIN_ROUTES } from '../../composables/useAdminAksi';
import {
  ambilLombaAdmin, ambilMonitorPenilaian, ambilHasilBidang, ambilDaftarJuri, tugaskanJuri, umumkanHasil, LABEL_PENUGASAN,
  type LombaAdmin, type MonitorBidang, type HasilBidangAdmin, type StatusPenugasan,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';
import { fmtTanggal } from '../../lib/tanggal';
import { tahapSekarang } from '../../lib/tahapanLomba';

const { kembali, buka, jalankan, konfirmasi, pilihRadio, toast, info } = useAdminAksi();
const route = useRoute();

const TONE_PENUGASAN: Record<StatusPenugasan, string> = { menunggu: 'amber', diterima: 'green', ditolak: 'red' };

const idLomba = computed(() => Number(route.params.id));
const lomba = ref<LombaAdmin | null>(null);
const bidang = ref<MonitorBidang[]>([]);
const hasil = reactive<Record<number, HasilBidangAdmin[] | undefined>>({});
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    const [l, m] = await Promise.all([ambilLombaAdmin(idLomba.value), ambilMonitorPenilaian(idLomba.value)]);
    lomba.value = l;
    bidang.value = m;
    // Segarkan tabel hasil yang sedang terbuka.
    for (const id of Object.keys(hasil).map(Number)) if (hasil[id]) hasil[id] = await ambilHasilBidang(id);
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat progres penilaian.', 'danger');
  } finally {
    memuat.value = false;
  }
}
onIonViewWillEnter(muat);

const persen = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const juriBersedia = (b: MonitorBidang) => b.juri.filter((j) => j.status === 'diterima' && j.aktif).length;

const tahapKini = computed(() => (lomba.value ? tahapSekarang(lomba.value.jadwal).teks : ''));
const jadwalPenjurian = computed(() => {
  const j = lomba.value?.jadwal;
  if (!j?.mulaiPenjurian) return 'belum dijadwalkan';
  return j.selesaiPenjurian && j.selesaiPenjurian !== j.mulaiPenjurian
    ? `${fmtTanggal(j.mulaiPenjurian, true)} – ${fmtTanggal(j.selesaiPenjurian, true)}`
    : fmtTanggal(j.mulaiPenjurian);
});

const total = computed(() => ({
  valid: bidang.value.reduce((n, b) => n + b.karyaValid, 0),
  dinilai: bidang.value.reduce((n, b) => n + b.karyaDinilai, 0),
  validasi: bidang.value.reduce((n, b) => n + b.karyaMenungguValidasi, 0),
  menunggu: bidang.value.reduce((n, b) => n + b.juri.filter((j) => j.status === 'menunggu').length, 0),
}));

function statusBidang(b: MonitorBidang): { label: string; tone: string } {
  if (!juriBersedia(b)) return { label: 'Belum ada juri', tone: 'red' };
  if (!b.karyaValid) return { label: 'Belum ada karya', tone: 'gray' };
  if (b.karyaDinilai >= b.karyaValid) return { label: 'Lengkap', tone: 'green' };
  return { label: `${b.karyaValid - b.karyaDinilai} belum`, tone: 'amber' };
}

/** Alasan hasil belum bisa diumumkan (kosong = siap). */
const penghambat = computed(() => {
  const d: string[] = [];
  if (!bidang.value.length) d.push('Lomba belum memiliki bidang.');
  for (const b of bidang.value) {
    const menunggu = b.juri.filter((j) => j.status === 'menunggu').length;
    if (!juriBersedia(b)) d.push(`${b.bidang}: belum ada juri yang bersedia.`);
    if (menunggu) d.push(`${b.bidang}: ${menunggu} permintaan juri belum dijawab.`);
    if (b.karyaValid > b.karyaDinilai) d.push(`${b.bidang}: ${b.karyaValid - b.karyaDinilai} karya belum selesai dinilai semua juri.`);
  }
  if (bidang.value.length && !total.value.valid) d.push('Belum ada karya valid yang dinilai.');
  return d;
});

async function toggleHasil(idBidang: number) {
  if (hasil[idBidang]) {
    hasil[idBidang] = undefined;
    return;
  }
  const r = await jalankan('Memuat hasil...', () => ambilHasilBidang(idBidang));
  if (r) hasil[idBidang] = r;
}

/** Pilih juri aktif; yang bidang keahliannya cocok dengan nama bidang ditaruh paling atas. */
async function mintaJuri(b: MonitorBidang) {
  const semua = await jalankan('Memuat daftar juri...', ambilDaftarJuri);
  if (!semua) return;
  const sudah = new Set(b.juri.filter((j) => j.status !== 'ditolak').map((j) => j.idJuri));
  const kata = b.bidang.toLowerCase().split(/[^a-z0-9]+/).filter((k) => k.length > 2);
  const cocok = (keahlian: string) => kata.some((k) => keahlian.toLowerCase().includes(k));
  const opsi = semua
    .filter((j) => j.status === 'aktif' && !sudah.has(j.id))
    .sort((x, y) => Number(cocok(y.bidangKeahlian)) - Number(cocok(x.bidangKeahlian)) || x.nama.localeCompare(y.nama))
    .map((j) => ({
      label: `${cocok(j.bidangKeahlian) ? '★ ' : ''}${j.nama} — ${j.bidangKeahlian || 'keahlian belum diisi'}`,
      value: String(j.id),
    }));
  if (!opsi.length) return info('Minta Juri', 'Semua juri aktif sudah diminta untuk bidang ini. Tambahkan juri baru di menu Juri.');
  const id = await pilihRadio(`Juri untuk ${b.bidang}`, opsi, 'Kirim Permintaan');
  if (!id) return;
  const r = await jalankan(
    'Mengirim permintaan...',
    () => tugaskanJuri(Number(id), b.idBidang),
    'Permintaan dikirim. Juri menerima notifikasi untuk menyatakan kesediaan.',
  );
  if (r) await muat();
}

async function umumkan() {
  const ok = await konfirmasi(
    'Umumkan hasil lomba?',
    `Peringkat semua bidang akan tampil ke siswa & guru, e-sertifikat terbit otomatis, dan status lomba menjadi "Selesai". Tindakan ini tidak bisa dibatalkan.`,
    'Umumkan',
  );
  if (!ok) return;
  const r = await jalankan('Mengumumkan hasil...', () => umumkanHasil(idLomba.value));
  if (!r) return;
  toast(`${r.jumlah} hasil diumumkan.`, 'success');
  await muat();
}
</script>

<style scoped>
.pn-content { --background: #f4f6fa; }
.pn { min-height: 100%; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.pn ion-icon { flex-shrink: 0; }
.pn__memuat { padding: 32px 16px; text-align: center; color: #64748b; }
.pn__body { display: flex; flex-direction: column; gap: 14px; padding: 16px 16px calc(env(safe-area-inset-bottom, 0px) + 28px); }
:where(.pn) button { font-family: inherit; border: 0; background: none; padding: 0; color: inherit; cursor: pointer; }
:where(.pn) button:disabled { opacity: 0.45; cursor: not-allowed; }
:where(.pn) h3, :where(.pn) p { margin: 0; }

.ringkas { display: flex; flex-direction: column; gap: 10px; padding: 16px; border-radius: 16px; background: linear-gradient(160deg, #0d47a1, #003178); color: #fff; }
.ringkas__tahap { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: #b9f5d8; }
.ringkas__jadwal { font-size: 12px; color: #d9e2ff; }
.ringkas__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.ringkas__grid div { display: flex; flex-direction: column; padding: 10px; border-radius: 12px; background: rgba(0, 20, 70, 0.35); }
.ringkas__grid b { font-size: 22px; font-weight: 800; }
.ringkas__grid span { font-size: 11px; color: #b0c6ff; }
.ringkas__grid .warn b { color: #ffba38; }
.ringkas__ket { font-size: 11px; color: #d9e2ff; }
.track { height: 8px; border-radius: 999px; background: rgba(255, 255, 255, 0.2); overflow: hidden; }
.track > div { height: 100%; border-radius: inherit; background: #34d399; }
.track--tipis { height: 6px; background: #e8ecf2; }
.track--tipis > div { background: #10b981; }

.bidang { display: flex; flex-direction: column; gap: 10px; padding: 16px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.bidang__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
.bidang__head h3 { font-size: 16px; font-weight: 800; color: #003178; }
.bidang__head small { font-size: 12px; color: #64748b; }
.mini-label { font-size: 11px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; color: #64748b; }

.badge { flex: none; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; white-space: nowrap; }
.badge--kecil { padding: 2px 8px; font-size: 10px; }
.badge--green { background: #e6f7ee; color: #047857; }
.badge--amber { background: #fff1c9; color: #7a3e00; }
.badge--red { background: #fdecec; color: #b42318; }
.badge--gray { background: #eef1f5; color: #475569; }

.peringatan { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 10px; background: #fff8e6; font-size: 12px; color: #7a3e00; }
.peringatan a { margin-left: auto; font-weight: 700; color: #003178; }

.juri { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
.juri__item { display: flex; justify-content: space-between; gap: 8px; padding: 10px; border: 1px solid #eceef0; border-radius: 12px; }
.juri__info { display: flex; min-width: 0; flex-direction: column; gap: 2px; }
.juri__info b { font-size: 13px; }
.juri__info small { font-size: 11px; color: #64748b; }
.juri__alasan { color: #b42318 !important; }
.juri__kanan { display: flex; flex: none; flex-direction: column; align-items: flex-end; gap: 4px; }
.juri__prog { font-size: 11px; font-weight: 600; color: #047857; }

.btn { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 14px; border-radius: 12px; font-size: 13px; font-weight: 700; }
.btn ion-icon { font-size: 18px; }
.btn--line { border: 1px solid #c3c6d4 !important; background: #fff !important; color: #003178; }
.btn--soft { background: #e8eefc !important; color: #003178; }
.btn--pri { width: 100%; padding: 14px; background: #003178 !important; color: #fff !important; font-size: 14px; }

.hasil { width: 100%; border-collapse: collapse; font-size: 12px; }
.hasil th { padding: 6px 4px; border-bottom: 1px solid #e3e7ee; text-align: left; font-size: 11px; color: #64748b; }
.hasil td { padding: 8px 4px; border-bottom: 1px solid #f0f2f5; vertical-align: top; }
.hasil td:first-child { width: 28px; font-weight: 800; color: #003178; }
.hasil td:last-child { width: 64px; text-align: right; }
.hasil td b { display: block; }
.hasil td small { display: block; color: #64748b; }
.hasil tr.juara td:first-child { color: #b45309; }
.hasil .kosong { text-align: center; color: #64748b; }

.umumkan { display: flex; flex-direction: column; gap: 10px; padding: 16px; border: 1px solid #e3e7ee; border-radius: 16px; background: #fff; }
.umumkan h3 { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 800; color: #003178; }
.penghambat { margin: 0; padding-left: 18px; font-size: 12px; line-height: 18px; color: #b42318; }
.ok { display: flex; align-items: flex-start; gap: 6px; font-size: 12px; line-height: 18px; color: #047857; }
</style>
