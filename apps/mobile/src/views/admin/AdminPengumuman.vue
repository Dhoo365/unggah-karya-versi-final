<template>
  <ion-page>
    <ion-content :fullscreen="true" class="kp-content">
      <div class="kp">
        <AppTopbar judul="Kelola Pengumuman" subjudul="Admin SIKARYA • Kota Manado" kembali @kembali="kembali(ADMIN_ROUTES.dashboard)" />

        <div class="kp__body">
          <button type="button" class="baru" @click="buka(ADMIN_ROUTES.pengumumanBaru, 'Buat pengumuman')">
            <ion-icon :icon="addCircleOutline" /> Buat Pengumuman Baru
          </button>

          <div class="cari">
            <ion-icon :icon="searchOutline" />
            <input v-model="query" type="search" placeholder="Cari judul atau isi pengumuman..." />
            <button v-if="query" type="button" class="cari__hapus" aria-label="Hapus pencarian" @click="query = ''">
              <ion-icon :icon="closeCircle" />
            </button>
          </div>

          <div class="saring">
            <button
              v-for="s in SARING"
              :key="s.key"
              type="button"
              class="saring__item"
              :class="{ 'saring__item--on': saring === s.key }"
              @click="saring = s.key"
            >
              {{ s.label }} <b>{{ hitung(s.key) }}</b>
            </button>
          </div>

          <div class="saring saring--kecil" role="group" aria-label="Saring penerima">
            <span class="saring__judul"><ion-icon :icon="peopleOutline" /> Penerima</span>
            <button
              v-for="o in SARING_PENERIMA"
              :key="o.key"
              type="button"
              class="saring__item"
              :class="{ 'saring__item--on': untuk === o.key }"
              @click="untuk = o.key"
            >
              {{ o.label }}
            </button>
          </div>

          <p v-if="memuat && !semua.length" class="kosong">Memuat pengumuman...</p>
          <p v-else-if="!semua.length" class="kosong">Belum ada pengumuman. Tekan "Buat Pengumuman Baru".</p>
          <p v-else-if="!tersaring.length" class="kosong">Tidak ada pengumuman yang cocok.</p>

          <button v-for="p in halamanIni" :key="p.id" type="button" class="item" :class="'item--' + jenis(p)" @click="dipilih = p">
            <span class="item__ikon"><ion-icon :icon="p.status === 'terbit' ? megaphoneOutline : createOutline" /></span>
            <span class="item__teks">
              <b>{{ p.judul }}</b>
              <small class="item__isi">{{ p.ringkasan || 'Tanpa isi' }}</small>
              <small class="item__untuk"><ion-icon :icon="peopleOutline" /> {{ labelPenerima(p.penerima) }}</small>
              <small class="item__meta">
                {{ p.status === 'terbit' ? `Terbit ${fmtTgl(p.waktu)}` : `Draf • dibuat ${fmtTgl(p.dibuat)}` }}
                <template v-if="p.diperbarui"> • diperbarui {{ fmtTgl(p.diperbarui) }}</template>
              </small>
            </span>
            <span class="lencana" :class="'lencana--' + jenis(p)">{{ LABEL[jenis(p)] }}</span>
          </button>

          <nav v-if="jumlahHalaman > 1" class="halaman" aria-label="Halaman pengumuman">
            <button type="button" :disabled="halaman === 1" @click="halaman--"><ion-icon :icon="chevronBackOutline" /> Sebelumnya</button>
            <span>{{ halaman }} / {{ jumlahHalaman }}</span>
            <button type="button" :disabled="halaman === jumlahHalaman" @click="halaman++">Berikutnya <ion-icon :icon="chevronForwardOutline" /></button>
          </nav>
          <small v-if="tersaring.length" class="halaman__ket">
            Menampilkan {{ (halaman - 1) * PER_HALAMAN + 1 }}–{{ Math.min(halaman * PER_HALAMAN, tersaring.length) }} dari {{ tersaring.length }} pengumuman
          </small>
        </div>
      </div>
    </ion-content>

    <!-- Detail pengumuman -->
    <Teleport to="body">
      <Transition name="dp-fade">
        <div v-if="dipilih" class="dp-latar" @click="dipilih = null"></div>
      </Transition>
      <Transition name="dp-naik">
        <section v-if="dipilih" class="dp" role="dialog" aria-modal="true" :aria-label="'Detail pengumuman ' + dipilih.judul">
          <i class="dp__pegangan" aria-hidden="true"></i>
          <div class="dp__kepala">
            <span class="lencana" :class="'lencana--' + jenis(dipilih)">{{ LABEL[jenis(dipilih)] }}</span>
            <button type="button" class="dp__x" aria-label="Tutup" @click="dipilih = null"><ion-icon :icon="closeOutline" /></button>
          </div>
          <h2 class="dp__judul">{{ dipilih.judul }}</h2>

          <div class="dp__isi">
            <p class="dp__teks">{{ dipilih.ringkasan || 'Pengumuman ini tidak memiliki isi.' }}</p>

            <a v-if="dipilih.tautanRapat" :href="dipilih.tautanRapat" target="_blank" rel="noopener" class="dp__lampiran">
              <ion-icon :icon="videocamOutline" /> <span>Tautan rapat daring<small>{{ dipilih.tautanRapat }}</small></span>
            </a>
            <a v-if="dipilih.lampiranUrl" :href="dipilih.lampiranUrl" target="_blank" rel="noopener" class="dp__lampiran">
              <ion-icon :icon="documentTextOutline" /> <span>{{ dipilih.namaLampiran || 'Lampiran PDF' }}<small>Buka lampiran</small></span>
            </a>

            <dl class="dp__meta">
              <div><dt>Dikirim ke</dt><dd>{{ labelPenerima(dipilih.penerima) }}</dd></div>
              <div><dt>Status</dt><dd>{{ dipilih.status === 'terbit' ? 'Terbit' : 'Draf (belum tampil di portal)' }}</dd></div>
              <div><dt>Dibuat</dt><dd>{{ fmtWaktu(dipilih.dibuat) }}</dd></div>
              <div v-if="dipilih.diterbitkan"><dt>Diterbitkan</dt><dd>{{ fmtWaktu(dipilih.diterbitkan) }}</dd></div>
              <div v-if="dipilih.diperbarui"><dt>Diperbarui</dt><dd>{{ fmtWaktu(dipilih.diperbarui) }}</dd></div>
              <div><dt>Tampil sampai</dt><dd>{{ dipilih.tampilSampai ? fmtTgl(dipilih.tampilSampai) : 'Tanpa batas' }}</dd></div>
            </dl>
          </div>

          <div class="dp__aksi">
            <button type="button" class="dp__btn dp__btn--hapus" @click="hapus(dipilih)"><ion-icon :icon="trashOutline" /> Hapus</button>
            <button v-if="dipilih.status === 'terbit'" type="button" class="dp__btn dp__btn--garis" @click="tarik(dipilih)">
              <ion-icon :icon="arrowUndoOutline" /> Tarik ke draf
            </button>
            <button v-else type="button" class="dp__btn dp__btn--garis" @click="terbitkan(dipilih)">
              <ion-icon :icon="sendOutline" /> Terbitkan
            </button>
            <button type="button" class="dp__btn" @click="ubah(dipilih)"><ion-icon :icon="createOutline" /> Edit</button>
          </div>
        </section>
      </Transition>
    </Teleport>
  </ion-page>
</template>

<script setup lang="ts">
/** Kelola semua pengumuman: daftar berhalaman, saring, detail, edit, terbitkan/tarik, hapus. */
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter, useIonRouter } from '@ionic/vue';
import {
  addCircleOutline, searchOutline, closeCircle, megaphoneOutline, createOutline, chevronBackOutline, chevronForwardOutline,
  closeOutline, videocamOutline, documentTextOutline, trashOutline, arrowUndoOutline, sendOutline, peopleOutline,
} from 'ionicons/icons';
import AppTopbar from '../../components/AppTopbar.vue';
import { useAdminAksi, ADMIN_ROUTES, detailPengumumanBerikut } from '../../composables/useAdminAksi';
import {
  ambilPengumumanAdmin, terbitkanPengumuman, tarikPengumuman, hapusPengumuman, labelPenerima, PENERIMA_PENGUMUMAN,
  type PengumumanAdmin, type PenerimaPengumuman,
} from '../../services/adminService';
import { PesanError } from '../../lib/supabase';
import { hariIniWita } from '../../lib/tahapanLomba';

const { kembali, buka, konfirmasi, jalankan, toast } = useAdminAksi();
const route = useRoute();
const ionRouter = useIonRouter();

type Jenis = 'terbit' | 'draf' | 'arsip';
type Saring = 'semua' | Jenis;
const SARING: { key: Saring; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  { key: 'terbit', label: 'Terbit' },
  { key: 'draf', label: 'Draf' },
  { key: 'arsip', label: 'Diarsipkan' },
];
const LABEL: Record<Jenis, string> = { terbit: 'Terbit', draf: 'Draf', arsip: 'Diarsipkan' };
const PER_HALAMAN = 10;
const SARING_PENERIMA: { key: 'semua' | PenerimaPengumuman; label: string }[] = [
  { key: 'semua', label: 'Semua' },
  ...PENERIMA_PENGUMUMAN,
];
const untuk = ref<'semua' | PenerimaPengumuman>('semua');

const semua = ref<PengumumanAdmin[]>([]);
const memuat = ref(false);
const query = ref('');
const saring = ref<Saring>('semua');
const halaman = ref(1);
const dipilih = ref<PengumumanAdmin | null>(null);

/** Diarsipkan = terbit tetapi sudah lewat tanggal tampil. */
const jenis = (p: PengumumanAdmin): Jenis =>
  p.status === 'draf' ? 'draf' : p.tampilSampai && p.tampilSampai < hariIniWita() ? 'arsip' : 'terbit';

const cocokCari = (p: PengumumanAdmin) => {
  const q = query.value.trim().toLowerCase();
  return (!q || `${p.judul} ${p.ringkasan}`.toLowerCase().includes(q))
    && (untuk.value === 'semua' || p.penerima.includes(untuk.value));
};
const hitung = (s: Saring) => semua.value.filter((p) => cocokCari(p) && (s === 'semua' || jenis(p) === s)).length;
const tersaring = computed(() => semua.value.filter((p) => cocokCari(p) && (saring.value === 'semua' || jenis(p) === saring.value)));
const jumlahHalaman = computed(() => Math.max(1, Math.ceil(tersaring.value.length / PER_HALAMAN)));
const halamanIni = computed(() => tersaring.value.slice((halaman.value - 1) * PER_HALAMAN, halaman.value * PER_HALAMAN));
watch([query, saring, untuk], () => (halaman.value = 1));
watch(jumlahHalaman, (n) => { if (halaman.value > n) halaman.value = n; });

/** ?id dari alamat hanya dibuka sekali (tidak muncul lagi setiap halaman dibuka ulang). */
let idAlamatTerakhir = 0;

async function muat() {
  memuat.value = true;
  try {
    semua.value = await ambilPengumumanAdmin(1000);
    // Baru disimpan dari form, atau dibuka dari beranda dengan ?id=… → langsung tampilkan detailnya.
    const idForm = detailPengumumanBerikut.id;
    detailPengumumanBerikut.id = 0;
    const idAlamat = Number(route.query.id) || 0;
    const id = idForm || (idAlamat !== idAlamatTerakhir ? idAlamat : 0);
    idAlamatTerakhir = idAlamat;
    if (id) {
      dipilih.value = semua.value.find((p) => p.id === id) ?? null;
    } else if (dipilih.value) {
      dipilih.value = semua.value.find((p) => p.id === dipilih.value!.id) ?? null;
    }
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat pengumuman.', 'danger');
  } finally {
    memuat.value = false;
  }
}
onIonViewWillEnter(muat);

const fmtTgl = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T00:00:00+08:00` : iso).toLocaleDateString('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar',
  });
const fmtWaktu = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar',
  }) + ' WITA';

function ubah(p: PengumumanAdmin) {
  dipilih.value = null;
  ionRouter.navigate(`${ADMIN_ROUTES.pengumuman}/${p.id}`, 'forward');
}

async function terbitkan(p: PengumumanAdmin) {
  const sekolah = p.penerima.includes('siswa') || p.penerima.includes('guru');
  const ok = await konfirmasi(
    'Terbitkan pengumuman?',
    `"${p.judul}" dikirim ke ${labelPenerima(p.penerima)}${sekolah ? ' dan ke email sekolah' : ''}.`,
    'Terbitkan',
  );
  if (!ok) return;
  const r = await jalankan('Menerbitkan...', () => terbitkanPengumuman(p.id), 'Pengumuman diterbitkan.');
  if (r) await muat();
}

async function tarik(p: PengumumanAdmin) {
  const ok = await konfirmasi(
    'Tarik ke draf?',
    `"${p.judul}" tidak lagi tampil di portal ${labelPenerima(p.penerima)}. Penerima bisa diubah selama draf. Bila diterbitkan lagi nanti, notifikasi akan terkirim kembali.`,
    'Tarik',
    true,
  );
  if (!ok) return;
  const r = await jalankan('Menarik pengumuman...', () => tarikPengumuman(p.id), 'Pengumuman dikembalikan menjadi draf.');
  if (r) await muat();
}

async function hapus(p: PengumumanAdmin) {
  const ok = await konfirmasi('Hapus pengumuman?', `"${p.judul}" beserta lampirannya dihapus permanen.`, 'Hapus', true);
  if (!ok) return;
  const r = await jalankan('Menghapus...', () => hapusPengumuman(p.id), 'Pengumuman dihapus.');
  if (!r) return;
  dipilih.value = null;
  await muat();
}
</script>

<style scoped>
.kp-content { --background: #f4f6fa; }
.kp { min-height: 100%; font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e; }
.kp ion-icon { flex-shrink: 0; }
:where(.kp) button { font-family: inherit; cursor: pointer; }
.kp__body { display: flex; flex-direction: column; gap: 12px; padding: 16px 16px calc(env(safe-area-inset-bottom, 0px) + 28px); }

.baru {
  display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; border: 0; border-radius: 14px;
  background: #003178; font-size: 14px; font-weight: 700; color: #fff;
}
.cari { display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #d5dbe5; border-radius: 14px; background: #fff; }
.cari:focus-within { border-color: #003178; box-shadow: 0 0 0 3px rgba(0, 49, 120, 0.1); }
.cari > ion-icon { font-size: 18px; color: #64748b; }
.cari input { flex: 1; min-width: 0; height: 46px; border: 0; outline: 0; background: transparent; font: inherit; font-size: 13.5px; }
.cari__hapus { display: grid; place-items: center; padding: 4px; border: 0; background: none; font-size: 18px; color: #94a3b8; }
.saring { display: flex; gap: 8px; overflow-x: auto; margin: 0 -16px; padding: 0 16px; scrollbar-width: none; }
.saring::-webkit-scrollbar { display: none; }
.saring__item {
  display: inline-flex; flex: none; align-items: center; gap: 6px; padding: 8px 12px; border: 1px solid #c3c6d4; border-radius: 999px;
  background: #fff; font-size: 12.5px; font-weight: 700; color: #434652;
}
.saring__item b { padding: 0 6px; border-radius: 999px; background: #eef1f5; font-size: 11px; }
.saring__item--on { border-color: #003178; background: #003178; color: #fff; }
.saring__item--on b { background: rgba(255, 255, 255, 0.2); }
.kosong { margin: 0; padding: 20px 8px; font-size: 13px; text-align: center; color: #64748b; }

.item {
  display: flex; align-items: flex-start; gap: 12px; width: 100%; padding: 14px; border: 1px solid #e3e7ee; border-radius: 16px;
  background: #fff; text-align: left; color: inherit;
}
.item:active { transform: scale(0.99); }
.item--draf { border-style: dashed; }
.item__ikon { display: grid; flex: none; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: #e7f6ee; font-size: 19px; color: #047857; }
.item--draf .item__ikon { background: #fff4dc; color: #b45309; }
.item--arsip .item__ikon { background: #eef1f5; color: #64748b; }
.item__teks { display: flex; flex: 1; flex-direction: column; gap: 3px; min-width: 0; }
.item__teks b { font-size: 14px; line-height: 1.35; }
.item__isi {
  display: -webkit-box; overflow: hidden; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  font-size: 12px; line-height: 1.45; color: #475569;
}
.saring--kecil { align-items: center; margin-top: -4px; }
.saring--kecil .saring__item { padding-top: 5px; padding-bottom: 5px; font-size: 12px; }
.saring__judul { display: inline-flex; flex: none; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 700; color: #64748b; }
.item__untuk { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 700; color: #003178; }
.item__meta { font-size: 11px; color: #94a3b8; }
.lencana { flex: none; padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800; }
.lencana--terbit { background: #e7f6ee; color: #047857; }
.lencana--draf { background: #fff4dc; color: #b45309; }
.lencana--arsip { background: #eef1f5; color: #64748b; }

.halaman { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.halaman span { font-size: 12.5px; font-weight: 700; color: #334155; }
.halaman button {
  display: flex; align-items: center; gap: 4px; padding: 8px 12px; border: 1px solid #c3c6d4; border-radius: 10px;
  background: #fff; font-size: 12px; font-weight: 700; color: #003178;
}
.halaman button:disabled { opacity: 0.45; cursor: not-allowed; }
.halaman__ket { font-size: 11px; text-align: center; color: #94a3b8; }

/* Panel detail */
.dp-latar { position: fixed; inset: 0; z-index: 1000; background: rgba(15, 23, 42, 0.45); }
.dp {
  position: fixed; right: 0; bottom: 0; left: 0; z-index: 1001; display: flex; flex-direction: column; gap: 10px;
  max-width: 560px; max-height: 88vh; margin: 0 auto; box-sizing: border-box; padding: 8px 18px calc(env(safe-area-inset-bottom, 0px) + 14px);
  border-radius: 22px 22px 0 0; background: #fff; box-shadow: 0 -10px 30px rgba(15, 23, 42, 0.2);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
}
.dp button { font-family: inherit; cursor: pointer; }
.dp__pegangan { align-self: center; width: 40px; height: 4px; border-radius: 4px; background: #cbd2dc; }
.dp__kepala { display: flex; align-items: center; justify-content: space-between; }
.dp__x { display: grid; place-items: center; width: 34px; height: 34px; border: 0; border-radius: 50%; background: #eef1f5; font-size: 19px; color: #334155; }
.dp__judul { margin: 0; font-size: 18px; font-weight: 800; line-height: 1.3; color: #003178; }
.dp__isi { display: flex; flex-direction: column; gap: 10px; min-height: 0; overflow-y: auto; }
.dp__teks { margin: 0; font-size: 13.5px; line-height: 1.6; color: #1e293b; white-space: pre-line; word-break: break-word; }
.dp__lampiran {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #d5dbe5; border-radius: 12px;
  background: #f8fafc; font-size: 13px; font-weight: 700; color: #0d47a1; text-decoration: none;
}
.dp__lampiran ion-icon { font-size: 20px; }
.dp__lampiran span { display: flex; flex-direction: column; min-width: 0; }
.dp__lampiran small { overflow: hidden; font-size: 11px; font-weight: 500; color: #64748b; white-space: nowrap; text-overflow: ellipsis; }
.dp__meta { display: flex; flex-direction: column; margin: 0; padding: 4px 12px; border-radius: 12px; background: #f4f6fa; }
.dp__meta div { display: flex; justify-content: space-between; gap: 12px; padding: 7px 0; border-top: 1px solid #e6e9ef; font-size: 12px; }
.dp__meta div:first-child { border-top: 0; }
.dp__meta dt { color: #64748b; }
.dp__meta dd { margin: 0; font-weight: 700; text-align: right; }
.dp__aksi { display: flex; gap: 8px; }
.dp__btn {
  display: flex; flex: 1.3; align-items: center; justify-content: center; gap: 6px; min-height: 46px; border: 0; border-radius: 12px;
  background: #003178; font-size: 13px; font-weight: 700; color: #fff;
}
.dp__btn--garis { border: 1px solid #003178; background: #fff; color: #003178; }
.dp__btn--hapus { flex: 1; border: 1px solid #fecaca; background: #fff; color: #b91c1c; }
.dp-fade-enter-active, .dp-fade-leave-active { transition: opacity 0.2s ease; }
.dp-fade-enter-from, .dp-fade-leave-to { opacity: 0; }
.dp-naik-enter-active, .dp-naik-leave-active { transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1); }
.dp-naik-enter-from, .dp-naik-leave-to { transform: translateY(100%); }
</style>
