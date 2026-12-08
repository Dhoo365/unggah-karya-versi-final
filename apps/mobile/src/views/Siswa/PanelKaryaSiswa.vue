<template>
  <Teleport to="body">
    <Transition name="pk-fade">
      <div v-if="karya" class="pk-latar" @click="tutup"></div>
    </Transition>
    <Transition name="pk-naik">
      <section v-if="karya" class="pk" role="dialog" aria-modal="true" :aria-label="mode === 'detail' ? 'Detail karya' : 'Ajukan perubahan data karya'">
        <i class="pk__pegangan" aria-hidden="true"></i>

        <header class="pk__kepala">
          <div class="pk__judul">
            <small>{{ karya.lomba }} • {{ karya.bidang }}</small>
            <b>{{ mode === 'detail' ? 'Detail Karya' : 'Ajukan Perubahan Data' }}</b>
          </div>
          <button type="button" class="pk__x" aria-label="Tutup" @click="tutup"><ion-icon :icon="closeOutline" /></button>
        </header>

        <!-- ================= DETAIL ================= -->
        <div v-if="mode === 'detail'" class="pk__isi">
          <!-- Status pengajuan terakhir -->
          <div v-if="terakhir" class="aju" :class="'aju--' + terakhir.status">
            <div class="aju__kepala">
              <ion-icon :icon="IKON_AJU[terakhir.status]" />
              <b>{{ LABEL_AJU[terakhir.status] }}</b>
              <small>{{ fmtWaktu(terakhir.diputuskan || terakhir.dibuat) }}</small>
            </div>
            <ul class="aju__ubah">
              <li v-for="u in daftarUbah(terakhir)" :key="u.kunci">
                <span>{{ u.label }}</span>
                <s>{{ u.lama || '(kosong)' }}</s>
                <b>{{ u.baru || '(kosong)' }}</b>
              </li>
            </ul>
            <p class="aju__ket"><b>Alasan:</b> {{ terakhir.alasan }}</p>
            <p v-if="terakhir.catatanAdmin" class="aju__ket"><b>Catatan admin:</b> {{ terakhir.catatanAdmin }}</p>
          </div>

          <dl class="data">
            <div class="data__baris">
              <dt>Judul karya</dt>
              <dd>{{ karya.judulKarya || '-' }}</dd>
            </div>
            <div class="data__baris">
              <dt>Deskripsi / sinopsis</dt>
              <dd class="data__panjang">{{ karya.deskripsi || '-' }}</dd>
            </div>
            <div v-if="karya.tautan" class="data__baris">
              <dt>Tautan karya</dt>
              <dd><a :href="karya.tautan" target="_blank" rel="noopener" class="data__tautan"><ion-icon :icon="linkOutline" /> {{ karya.tautan }}</a></dd>
            </div>
            <div v-if="karya.berkasUtama || karya.berkasPendukung.length" class="data__baris">
              <dt>Berkas</dt>
              <dd class="data__berkas">
                <button v-if="karya.berkasUtama" type="button" class="berkas" @click="bukaBerkas(karya.berkasUtama)">
                  <ion-icon :icon="documentAttachOutline" /> <span>{{ namaBerkas(karya.berkasUtama) || 'Berkas karya' }}</span>
                </button>
                <button v-for="b in karya.berkasPendukung" :key="b.path" type="button" class="berkas" @click="bukaBerkas(b.path)">
                  <ion-icon :icon="documentOutline" /> <span>{{ b.nama }}</span>
                </button>
              </dd>
            </div>

            <template v-if="karya.jenisPeserta === 'tim'">
              <div class="data__baris">
                <dt>Nama tim</dt>
                <dd>{{ karya.namaTim || '-' }}</dd>
              </div>
              <div class="data__baris">
                <dt>Anggota tim ({{ 1 + karya.anggotaTim.length }} orang)</dt>
                <dd>
                  <ol class="anggota">
                    <li><b>{{ namaSiswa }}</b> <small>Ketua</small></li>
                    <li v-for="(a, i) in karya.anggotaTim" :key="i">{{ a }}</li>
                  </ol>
                </dd>
              </div>
            </template>
            <div v-else class="data__baris">
              <dt>Peserta</dt>
              <dd>{{ namaSiswa }} <small class="data__abu">(perorangan)</small></dd>
            </div>

            <div class="data__baris">
              <dt>Guru pembimbing</dt>
              <dd>{{ karya.namaGuru || '-' }}<small v-if="karya.nipGuru" class="data__abu"> • NIP/NUPTK {{ karya.nipGuru }}</small></dd>
            </div>
            <div class="data__baris">
              <dt>Dikirim</dt>
              <dd>{{ karya.diunggah ? fmtWaktu(karya.diunggah) : '-' }}</dd>
            </div>
          </dl>

          <p v-if="alasanTerkunci" class="pk__info"><ion-icon :icon="informationCircleOutline" /> {{ alasanTerkunci }}</p>
          <p v-else class="pk__info">
            <ion-icon :icon="informationCircleOutline" />
            Ada data yang salah? Ajukan perubahan. Admin akan memeriksa dan menyetujui atau menolak pengajuan Anda.
          </p>
        </div>

        <!-- ================= FORM PENGAJUAN ================= -->
        <form v-else class="pk__isi" @submit.prevent="kirim">
          <p class="pk__info"><ion-icon :icon="createOutline" /> Ubah hanya data yang salah. Berkas karya tidak dapat diganti lewat pengajuan ini.</p>

          <label class="f">
            <span class="f__label">Judul karya</span>
            <input v-model="f.judul" class="f__input" type="text" maxlength="255" />
          </label>
          <label class="f">
            <span class="f__label">Deskripsi / sinopsis</span>
            <textarea v-model="f.deskripsi" class="f__input f__area" rows="4" maxlength="5000"></textarea>
          </label>
          <label class="f">
            <span class="f__label">Tautan karya <small>(opsional)</small></span>
            <input v-model="f.tautan" class="f__input" type="url" placeholder="https://..." />
          </label>

          <template v-if="karya.jenisPeserta === 'tim'">
            <label class="f">
              <span class="f__label">Nama tim</span>
              <input v-model="f.namaTim" class="f__input" type="text" maxlength="100" />
            </label>
            <div class="f">
              <span class="f__label">Anggota tim <small>{{ 1 + anggotaTerisi }} orang{{ batasTeks ? ` • ${batasTeks}` : '' }}</small></span>
              <div class="ang ang--ketua"><span class="ang__no">1</span><span class="ang__nama">{{ namaSiswa }}</span><small>Ketua</small></div>
              <div v-for="(_, i) in f.anggota" :key="i" class="ang">
                <span class="ang__no">{{ i + 2 }}</span>
                <input v-model="f.anggota[i]" class="f__input ang__input" type="text" maxlength="100" placeholder="Nama lengkap anggota" />
                <button type="button" class="ang__hapus" aria-label="Hapus anggota" @click="f.anggota.splice(i, 1)"><ion-icon :icon="trashOutline" /></button>
              </div>
              <button v-if="bisaTambah" type="button" class="ang__tambah" @click="f.anggota.push('')"><ion-icon :icon="addOutline" /> Tambah anggota</button>
            </div>
          </template>

          <div class="f">
            <span class="f__label">Guru pembimbing</span>
            <button type="button" class="f__input guru-pilih" :class="{ 'guru-pilih--buka': bukaGuru }" @click="bukaGuru = !bukaGuru">
              <span>{{ guruTerpilih ? labelGuru(guruTerpilih) : karya.namaGuru || 'Pilih guru pembimbing' }}</span>
              <ion-icon :icon="bukaGuru ? chevronUpOutline : chevronDownOutline" />
            </button>
            <div v-if="bukaGuru" class="guru-panel">
              <div class="guru-cari">
                <ion-icon :icon="searchOutline" />
                <input v-model="cariGuru" type="search" placeholder="Cari nama atau mapel guru..." />
              </div>
              <p v-if="memuatGuru" class="guru-kosong">Memuat daftar guru...</p>
              <button
                v-for="g in guruTampil"
                :key="g.id"
                type="button"
                class="guru-opsi"
                :class="{ 'guru-opsi--on': f.idGuru === g.id }"
                @click="f.idGuru = g.id; bukaGuru = false; cariGuru = ''"
              >
                <b>{{ g.nama }}</b><small>{{ g.mapel || 'Guru' }}</small>
              </button>
              <p v-if="!memuatGuru && !guruTampil.length" class="guru-kosong">Guru tidak ditemukan.</p>
            </div>
          </div>

          <label class="f">
            <span class="f__label">Alasan perubahan <i class="wajib">*</i></span>
            <textarea v-model="f.alasan" class="f__input f__area" rows="3" maxlength="1000" placeholder="Mis. salah ketik judul, anggota tim kurang satu orang, guru pembimbing keliru."></textarea>
          </label>
          <p v-if="galat" class="f__galat"><ion-icon :icon="alertCircleOutline" /> {{ galat }}</p>
        </form>

        <footer class="pk__kaki">
          <template v-if="mode === 'detail'">
            <button type="button" class="pk__btn pk__btn--garis" @click="tutup">Tutup</button>
            <button type="button" class="pk__btn" :disabled="!!alasanTerkunci" @click="mulaiEdit">
              <ion-icon :icon="createOutline" /> Ajukan perubahan
            </button>
          </template>
          <template v-else>
            <button type="button" class="pk__btn pk__btn--garis" @click="mode = 'detail'">Batal</button>
            <button type="button" class="pk__btn" @click="kirim"><ion-icon :icon="sendOutline" /> Kirim pengajuan</button>
          </template>
        </footer>
      </section>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
/** Panel detail karya siswa + formulir pengajuan perubahan data ke admin. */
import { computed, reactive, ref, watch } from 'vue';
import { IonIcon } from '@ionic/vue';
import {
  closeOutline, linkOutline, documentAttachOutline, documentOutline, informationCircleOutline, createOutline, sendOutline,
  trashOutline, addOutline, chevronDownOutline, chevronUpOutline, searchOutline, alertCircleOutline, hourglassOutline,
  checkmarkCircleOutline, closeCircleOutline,
} from 'ionicons/icons';
import {
  ajukanEditKarya, ambilGuruPembimbing, ambilUrlBerkasKarya,
  type KaryaSaya, type PengajuanEdit, type StatusPengajuan, type DataEditKarya,
} from '../../services/siswaService';
import { namaBerkas } from '../../lib/supabase';
import { useSiswaAksi } from '../../composables/useSiswaAksi';

const props = defineProps<{ karya: KaryaSaya | null; namaSiswa: string }>();
const emit = defineEmits<{ (e: 'tutup'): void; (e: 'diperbarui'): void }>();

const { jalankan, bukaUrl } = useSiswaAksi();

const mode = ref<'detail' | 'edit'>('detail');
watch(() => props.karya?.idKaryaLomba, () => { mode.value = 'detail'; });
const tutup = () => emit('tutup');

const LABEL_AJU: Record<StatusPengajuan, string> = {
  menunggu: 'Pengajuan perubahan menunggu admin',
  disetujui: 'Pengajuan perubahan disetujui',
  ditolak: 'Pengajuan perubahan ditolak',
};
const IKON_AJU: Record<StatusPengajuan, string> = {
  menunggu: hourglassOutline, disetujui: checkmarkCircleOutline, ditolak: closeCircleOutline,
};
const LABEL_KOLOM: Record<string, string> = {
  judul: 'Judul', deskripsi: 'Deskripsi', tautan_video: 'Tautan', nama_tim: 'Nama tim', anggota_tim: 'Anggota tim', nama_guru: 'Guru pembimbing',
};
const teksNilai = (v: unknown) => (Array.isArray(v) ? v.join(', ') : String(v ?? ''));
function daftarUbah(p: PengajuanEdit) {
  return (Object.keys(p.dataBaru) as (keyof DataEditKarya)[])
    .filter((k) => LABEL_KOLOM[k])
    .map((k) => ({ kunci: k, label: LABEL_KOLOM[k], lama: teksNilai(p.dataLama[k]), baru: teksNilai(p.dataBaru[k]) }));
}

const terakhir = computed(() => props.karya?.pengajuan[0] ?? null);
const alasanTerkunci = computed(() => {
  const k = props.karya;
  if (!k) return '';
  if (k.tahap === 'diumumkan') return 'Hasil lomba sudah diumumkan, data karya tidak dapat diubah lagi.';
  if (terakhir.value?.status === 'menunggu') return 'Pengajuan perubahan Anda sedang diperiksa admin.';
  return '';
});

const fmtWaktu = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA';

async function bukaBerkas(path: string) {
  const url = await jalankan('Membuka berkas...', () => ambilUrlBerkasKarya(path));
  if (url) bukaUrl(url);
}

/* ---------- Formulir pengajuan ---------- */
const f = reactive({ judul: '', deskripsi: '', tautan: '', namaTim: '', anggota: [] as string[], idGuru: 0, alasan: '' });
const galat = ref('');

const anggotaTerisi = computed(() => f.anggota.filter((a) => a.trim()).length);
const batasTeks = computed(() => {
  const k = props.karya;
  if (!k) return '';
  const { minAnggota: mi, maksAnggota: ma } = k;
  if (mi && ma) return mi === ma ? `wajib ${mi} orang` : `${mi}–${ma} orang`;
  if (ma) return `maks. ${ma} orang`;
  if (mi) return `min. ${mi} orang`;
  return '';
});
const bisaTambah = computed(() => 1 + f.anggota.length < (props.karya?.maksAnggota ?? 10));

const daftarGuru = ref<{ id: number; nama: string; mapel: string }[]>([]);
const memuatGuru = ref(false);
const bukaGuru = ref(false);
const cariGuru = ref('');
const labelGuru = (g: { nama: string; mapel: string }) => `${g.nama}${g.mapel ? ` (${g.mapel})` : ''}`;
const guruTerpilih = computed(() => daftarGuru.value.find((g) => g.id === f.idGuru) ?? null);
const guruTampil = computed(() => {
  const q = cariGuru.value.trim().toLowerCase();
  const urut = [...daftarGuru.value].sort((a, b) => a.nama.localeCompare(b.nama));
  return q ? urut.filter((g) => `${g.nama} ${g.mapel}`.toLowerCase().includes(q)) : urut;
});

async function mulaiEdit() {
  const k = props.karya;
  if (!k || alasanTerkunci.value) return;
  Object.assign(f, {
    judul: k.judulKarya, deskripsi: k.deskripsi, tautan: k.tautan, namaTim: k.namaTim,
    anggota: [...k.anggotaTim], idGuru: 0, alasan: '',
  });
  galat.value = '';
  bukaGuru.value = false;
  mode.value = 'edit';
  if (!daftarGuru.value.length) {
    memuatGuru.value = true;
    try {
      daftarGuru.value = await ambilGuruPembimbing();
      f.idGuru = daftarGuru.value.find((g) => g.nama === k.namaGuru)?.id ?? 0;
    } catch {
      daftarGuru.value = [];
    } finally {
      memuatGuru.value = false;
    }
  } else {
    f.idGuru = daftarGuru.value.find((g) => g.nama === k.namaGuru)?.id ?? 0;
  }
}

async function kirim() {
  const k = props.karya;
  if (!k) return;
  galat.value = '';
  const anggota = f.anggota.map((a) => a.trim()).filter(Boolean);
  const ubah = {
    judul: f.judul.trim() !== k.judulKarya ? f.judul.trim() : undefined,
    deskripsi: f.deskripsi.trim() !== k.deskripsi ? f.deskripsi.trim() : undefined,
    tautan: f.tautan.trim() !== k.tautan ? f.tautan.trim() : undefined,
    namaTim: k.jenisPeserta === 'tim' && f.namaTim.trim() !== k.namaTim ? f.namaTim.trim() : undefined,
    anggota: k.jenisPeserta === 'tim' && anggota.join('\n') !== k.anggotaTim.join('\n') ? anggota : undefined,
    idGuru: guruTerpilih.value && guruTerpilih.value.nama !== k.namaGuru ? guruTerpilih.value.id : undefined,
  };
  if (Object.values(ubah).every((v) => v === undefined)) {
    galat.value = 'Belum ada data yang diubah.';
    return;
  }
  if (ubah.judul !== undefined && !ubah.judul) return void (galat.value = 'Judul karya tidak boleh kosong.');
  if (ubah.tautan && !/^https?:\/\//i.test(ubah.tautan)) return void (galat.value = 'Tautan harus diawali http:// atau https://.');
  if (ubah.anggota) {
    const n = 1 + ubah.anggota.length;
    if (k.minAnggota && n < k.minAnggota) return void (galat.value = `Anggota tim minimal ${k.minAnggota} orang (termasuk ketua).`);
    if (k.maksAnggota && n > k.maksAnggota) return void (galat.value = `Anggota tim maksimal ${k.maksAnggota} orang (termasuk ketua).`);
  }
  if (f.alasan.trim().length < 5) return void (galat.value = 'Tuliskan alasan perubahan (minimal 5 karakter).');

  const r = await jalankan(
    'Mengirim pengajuan...',
    () => ajukanEditKarya(k.idKaryaLomba, f.alasan.trim(), ubah),
    'Pengajuan terkirim. Admin akan memeriksanya.',
  );
  if (!r) return;
  mode.value = 'detail';
  emit('diperbarui');
}
</script>

<style scoped>
.pk-latar { position: fixed; inset: 0; z-index: 1000; background: rgba(15, 23, 42, 0.45); }
.pk {
  position: fixed; right: 0; bottom: 0; left: 0; z-index: 1001; display: flex; flex-direction: column; gap: 12px;
  max-width: 560px; max-height: 90vh; margin: 0 auto; box-sizing: border-box;
  padding: 8px 16px calc(env(safe-area-inset-bottom, 0px) + 14px);
  border-radius: 22px 22px 0 0; background: #f7f9fb; box-shadow: 0 -10px 30px rgba(15, 23, 42, 0.2);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
}
.pk button { font-family: inherit; cursor: pointer; }
.pk__pegangan { align-self: center; width: 40px; height: 4px; border-radius: 4px; background: #cbd2dc; }
.pk__kepala { display: flex; align-items: flex-start; gap: 10px; }
.pk__judul { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.pk__judul small { overflow: hidden; font-size: 11.5px; color: #64748b; white-space: nowrap; text-overflow: ellipsis; }
.pk__judul b { font-size: 17px; font-weight: 800; color: #003178; }
.pk__x { display: grid; flex: none; place-items: center; width: 34px; height: 34px; border: 0; border-radius: 50%; background: #e8ecf2; font-size: 19px; color: #334155; }
.pk__isi { display: flex; flex-direction: column; gap: 12px; min-height: 0; overflow-y: auto; padding: 2px; }
.pk__info { display: flex; align-items: flex-start; gap: 8px; margin: 0; padding: 10px 12px; border-radius: 12px; background: #eef3ff; font-size: 12px; line-height: 1.5; color: #334155; }
.pk__info ion-icon { flex: none; margin-top: 1px; font-size: 16px; color: #003178; }

/* Data karya */
.data { display: flex; flex-direction: column; margin: 0; padding: 4px 14px; border: 1px solid #e3e7ee; border-radius: 14px; background: #fff; }
.data__baris { display: flex; flex-direction: column; gap: 3px; padding: 10px 0; border-top: 1px solid #eef0f3; }
.data__baris:first-child { border-top: 0; }
.data dt { font-size: 11px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; color: #64748b; }
.data dd { margin: 0; font-size: 13.5px; line-height: 1.5; color: #0f172a; word-break: break-word; }
.data__panjang { white-space: pre-line; }
.data__abu { font-size: 12px; color: #64748b; }
.data__tautan { display: inline-flex; align-items: flex-start; gap: 6px; font-weight: 600; color: #0d47a1; word-break: break-all; }
.data__tautan ion-icon { flex: none; margin-top: 3px; }
.data__berkas { display: flex; flex-direction: column; gap: 6px; }
.berkas { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border: 1px solid #d5dbe5; border-radius: 10px; background: #f7f9fb; font-size: 12.5px; font-weight: 600; color: #0d47a1; text-align: left; }
.berkas span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.berkas ion-icon { flex: none; font-size: 17px; }
.anggota { display: flex; flex-direction: column; gap: 3px; margin: 0; padding-left: 20px; }
.anggota small { margin-left: 4px; padding: 1px 6px; border-radius: 999px; background: #e8eefc; font-size: 10px; font-weight: 700; color: #003178; }

/* Status pengajuan */
.aju { display: flex; flex-direction: column; gap: 6px; padding: 12px; border: 1px solid; border-left-width: 4px; border-radius: 14px; background: #fff; }
.aju--menunggu { border-color: #fcd34d; border-left-color: #f59e0b; }
.aju--disetujui { border-color: #a7f3d0; border-left-color: #10b981; }
.aju--ditolak { border-color: #fecaca; border-left-color: #ef4444; }
.aju__kepala { display: flex; align-items: center; gap: 6px; }
.aju__kepala ion-icon { flex: none; font-size: 18px; }
.aju--menunggu .aju__kepala { color: #b45309; }
.aju--disetujui .aju__kepala { color: #047857; }
.aju--ditolak .aju__kepala { color: #b91c1c; }
.aju__kepala b { flex: 1; font-size: 13px; }
.aju__kepala small { font-size: 10.5px; color: #64748b; }
.aju__ubah { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
.aju__ubah li { display: flex; flex-direction: column; gap: 1px; padding: 6px 8px; border-radius: 8px; background: #f7f9fb; font-size: 12px; }
.aju__ubah span { font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #64748b; }
.aju__ubah s { color: #94a3b8; }
.aju__ubah b { color: #0f172a; }
.aju__ket { margin: 0; font-size: 12px; line-height: 1.5; color: #334155; }

/* Formulir */
.f { display: flex; flex-direction: column; gap: 6px; }
.f__label { font-size: 12px; font-weight: 700; color: #334155; }
.f__label small { margin-left: 4px; font-weight: 500; color: #64748b; }
.wajib { font-style: normal; color: #dc2626; }
.f__input {
  width: 100%; min-height: 44px; box-sizing: border-box; padding: 10px 12px; border: 1px solid #c4c6d0; border-radius: 12px;
  outline: 0; background: #fff; font: inherit; font-size: 14px; color: #191c1e;
}
.f__input:focus { border-color: #003178; box-shadow: 0 0 0 3px rgba(0, 49, 120, 0.1); }
.f__area { resize: vertical; line-height: 1.5; }
.f__galat { display: flex; align-items: center; gap: 6px; margin: 0; padding: 10px 12px; border-radius: 10px; background: #fef2f2; font-size: 12.5px; font-weight: 600; color: #b91c1c; }
.ang { display: flex; align-items: center; gap: 8px; }
.ang__no { display: grid; flex: none; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #e8eefc; font-size: 11.5px; font-weight: 800; color: #003178; }
.ang--ketua { padding: 8px 10px 8px 0; }
.ang__nama { flex: 1; font-size: 14px; font-weight: 600; }
.ang--ketua small { font-size: 11px; font-weight: 700; color: #003178; }
.ang__input { flex: 1; }
.ang__hapus { display: grid; flex: none; place-items: center; width: 38px; height: 38px; border: 1px solid #fecaca; border-radius: 10px; background: #fff; font-size: 17px; color: #b91c1c; }
.ang__tambah { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; border: 1.5px dashed #9fb3d9; border-radius: 12px; background: #f4f7fd; font-size: 13px; font-weight: 700; color: #003178; }
.guru-pilih { display: flex; align-items: center; justify-content: space-between; gap: 8px; text-align: left; }
.guru-pilih span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.guru-pilih--buka { border-color: #003178; }
.guru-panel { display: flex; flex-direction: column; gap: 4px; max-height: 260px; overflow-y: auto; padding: 8px; border: 1px solid #d5dbe5; border-radius: 12px; background: #fff; }
.guru-cari { position: sticky; top: 0; display: flex; align-items: center; gap: 8px; margin-bottom: 4px; padding: 0 10px; border: 1px solid #c4c6d0; border-radius: 10px; background: #f7f9fb; }
.guru-cari input { flex: 1; min-width: 0; height: 38px; border: 0; outline: 0; background: transparent; font: inherit; font-size: 13.5px; }
.guru-opsi { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 8px 10px; border: 1px solid transparent; border-radius: 10px; background: #fff; text-align: left; }
.guru-opsi b { font-size: 13.5px; color: #191c1e; }
.guru-opsi small { font-size: 11.5px; color: #64748b; }
.guru-opsi--on { border-color: #b9c9ea; background: #eef3ff; }
.guru-kosong { margin: 0; padding: 10px; font-size: 12.5px; text-align: center; color: #64748b; }

.pk__kaki { display: flex; gap: 8px; }
.pk__btn {
  display: flex; flex: 2; align-items: center; justify-content: center; gap: 6px; min-height: 46px; border: 0; border-radius: 12px;
  background: #003178; font-size: 13.5px; font-weight: 700; color: #fff;
}
.pk__btn:disabled { opacity: 0.45; cursor: not-allowed; }
.pk__btn--garis { flex: 1; border: 1px solid #cbd2dc; background: #fff; color: #334155; }
.pk-fade-enter-active, .pk-fade-leave-active { transition: opacity 0.2s ease; }
.pk-fade-enter-from, .pk-fade-leave-to { opacity: 0; }
.pk-naik-enter-active, .pk-naik-leave-active { transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1); }
.pk-naik-enter-from, .pk-naik-leave-to { transform: translateY(100%); }
</style>
