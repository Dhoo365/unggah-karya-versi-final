<template>
  <ion-page>
    <ion-content :fullscreen="true" class="unggah-content">
      <div class="unggah">
        <AppTopbar judul="Unggah Karya Siswa" :subjudul="akun?.sekolah || 'Portal Guru Pembimbing'" kembali @kembali="tutup" />

        <div class="body">
          <!-- Tidak ada lomba yang sedang menerima karya -->
          <section v-if="tutupPesan" class="tutup">
            <ion-icon :icon="calendarOutline" />
            <h2>Belum ada periode unggah karya yang dibuka</h2>
            <p>{{ tutupPesan }}</p>
            <button type="button" class="tutup__btn" @click="buka(GURU_ROUTES.lomba, 'Katalog Lomba')">Lihat Katalog Lomba</button>
          </section>

          <template v-else>
          <!-- Info lomba & ketentuan karya -->
          <section class="banner">
            <span class="banner__eyebrow"><ion-icon :icon="starOutline" /> {{ lomba.tag || 'Lomba' }}</span>
            <h2 class="banner__title">{{ lomba.title }}</h2>
            <p class="banner__text">Periode unggah: {{ lomba.periode }}</p>
            <p class="banner__text">Batas akhir: {{ lomba.deadline }}</p>
            <div v-if="lomba.idBidang" class="ketentuan">
              <span class="ketentuan__chip"><ion-icon :icon="peopleOutline" /> {{ labelPeserta(lomba.jenisPeserta, lomba.minAnggota, lomba.maksAnggota) }}</span>
              <span v-for="j in lomba.jenisKarya" :key="j" class="ketentuan__chip">
                <ion-icon :icon="IKON_JENIS[j]" /> {{ LABEL_JENIS_KARYA[j] }}
              </span>
            </div>
            <button v-if="adaPilihanLain" class="banner__ganti" type="button" @click="gantiLomba">Ganti lomba / bidang</button>
          </section>

          <!-- Data peserta -->
          <section class="panel">
            <div class="panel__head">
              <div class="panel__icon"><ion-icon :icon="peopleOutline" /></div>
              <div class="panel__text">
                <h2 class="panel__title">Data Peserta</h2>
                <p class="panel__desc">{{ lomba.jenisPeserta === 'tim' ? `Lomba beregu${teksAnggota(lomba.minAnggota, lomba.maksAnggota) ? ` (${teksAnggota(lomba.minAnggota, lomba.maksAnggota)} per tim)` : ''}: pilih ketua, isi nama tim & anggota` : 'Lomba perorangan: pilih siswa binaan' }}</p>
              </div>
            </div>

            <div class="form">
              <!-- Siswa binaan (ketua bila beregu) -->
              <div class="field">
                <span class="field__label">{{ lomba.jenisPeserta === 'tim' ? 'Ketua Tim (Siswa Binaan)' : 'Siswa Peserta' }} <i class="wajib">*</i></span>
                <button
                  type="button"
                  class="field__box guru__pilih"
                  :class="{ 'guru__pilih--buka': bukaSiswa }"
                  :disabled="!siswaCocok.length"
                  :aria-expanded="bukaSiswa"
                  @click="toggleSiswa"
                >
                  <span class="guru__nama" :class="{ 'guru__nama--kosong': !siswaTerpilih }">
                    {{ siswaTerpilih ? `${siswaTerpilih.nama} • Kelas ${siswaTerpilih.kelas}` : siswaCocok.length ? 'Pilih siswa binaan' : 'Belum ada siswa aktif yang sesuai jenjang lomba' }}
                  </span>
                  <ion-icon class="field__icon" :icon="bukaSiswa ? chevronUpOutline : chevronDownOutline" />
                </button>
                <div v-if="bukaSiswa" class="guru__panel">
                  <div class="guru__cari">
                    <ion-icon :icon="searchOutline" />
                    <input ref="inputCariSiswa" v-model="cariSiswa" type="search" placeholder="Cari nama, NISN, atau kelas..." />
                    <button v-if="cariSiswa" type="button" class="guru__hapus" aria-label="Hapus pencarian" @click="cariSiswa = ''">
                      <ion-icon :icon="closeOutline" />
                    </button>
                  </div>
                  <div class="guru__daftar">
                    <button
                      v-for="s in siswaTampil"
                      :key="s.id"
                      type="button"
                      class="guru__opsi"
                      :class="{ 'guru__opsi--on': form.idSiswa === s.id }"
                      @click="pilihSiswa(s.id)"
                    >
                      <span class="guru__avatar">{{ inisial(s.nama) }}</span>
                      <span class="guru__teks"><b>{{ s.nama }}</b><small>NISN {{ s.nisn || '-' }} • Kelas {{ s.kelas }}</small></span>
                      <ion-icon v-if="form.idSiswa === s.id" class="guru__cek" :icon="checkmarkCircle" />
                    </button>
                    <p v-if="!siswaTampil.length" class="guru__kosong">Siswa dengan kata "{{ cariSiswa }}" tidak ditemukan.</p>
                  </div>
                </div>
                <small class="field__hint">Hanya siswa aktif di sekolah Anda{{ lomba.jenjang.length ? ` dengan jenjang ${lomba.jenjang.join(' / ')}` : '' }}.</small>
              </div>

              <label v-if="lomba.jenisPeserta === 'tim'" class="field">
                <span class="field__label">Nama Tim / Kelompok <i class="wajib">*</i></span>
                <span class="field__box">
                  <input v-model="form.namaTim" class="field__input" type="text" maxlength="100" placeholder="Contoh: Paduan Suara SMAN 7 Manado" />
                  <ion-icon class="field__icon" :icon="idCardOutline" />
                </span>
              </label>

              <div v-if="lomba.jenisPeserta === 'tim'" class="field">
                <span class="field__label">
                  Anggota Tim <i class="wajib">*</i>
                  <small class="anggota__hitung">{{ 1 + form.anggota.length }}{{ lomba.maksAnggota ? ` / ${lomba.maksAnggota}` : '' }} orang</small>
                </span>
                <span class="field__box field__box--readonly">
                  <span class="anggota__no">1</span>
                  <input :value="`${siswaTerpilih?.nama || 'Pilih ketua di atas'} (ketua)`" class="field__input" type="text" readonly />
                </span>
                <span v-for="(_, i) in form.anggota" :key="i" class="field__box">
                  <span class="anggota__no">{{ i + 2 }}</span>
                  <input v-model="form.anggota[i]" class="field__input" type="text" maxlength="100" :placeholder="`Nama lengkap anggota ${i + 2}`" />
                  <button
                    v-if="1 + form.anggota.length > minTim"
                    type="button"
                    class="anggota__hapus"
                    :aria-label="`Hapus anggota ${i + 2}`"
                    @click="form.anggota.splice(i, 1)"
                  >
                    <ion-icon :icon="closeOutline" />
                  </button>
                </span>
                <button v-if="1 + form.anggota.length < maksTim" type="button" class="anggota__tambah" @click="form.anggota.push('')">
                  <ion-icon :icon="addOutline" /> Tambah anggota
                </button>
                <small class="field__hint">
                  {{ teksAnggota(lomba.minAnggota, lomba.maksAnggota) ? `Ketentuan lomba: ${teksAnggota(lomba.minAnggota, lomba.maksAnggota)} per tim, termasuk ketua.` : 'Siswa yang dipilih di atas tercatat sebagai ketua tim.' }}
                </small>
              </div>

              <label class="field">
                <span class="field__label">Asal Sekolah</span>
                <span class="field__box field__box--readonly">
                  <input :value="akun?.sekolah || '-'" class="field__input" type="text" readonly />
                  <ion-icon class="field__icon" :icon="schoolOutline" />
                </span>
              </label>

              <label class="field">
                <span class="field__label">Guru Pembimbing</span>
                <span class="field__box field__box--readonly">
                  <input :value="akun ? `${akun.nama}${akun.nuptk ? ` • NUPTK ${akun.nuptk}` : ''}` : '-'" class="field__input" type="text" readonly />
                  <ion-icon class="field__icon" :icon="personCircleOutline" />
                </span>
                <small class="field__hint">Anda otomatis tercatat sebagai guru pembimbing karya ini.</small>
              </label>
            </div>
          </section>

          <!-- Karya -->
          <section class="panel">
            <div class="panel__head">
              <div class="panel__icon"><ion-icon :icon="IKON_JENIS[lomba.jenisKarya[0] ?? 'dokumen']" /></div>
              <div class="panel__text">
                <h2 class="panel__title">Karya</h2>
                <p class="panel__desc">Bentuk karya: {{ ringkasJenis(lomba.jenisKarya) }}</p>
              </div>
            </div>

            <div class="form">
              <label class="field">
                <span class="field__label">Judul Karya <i class="wajib">*</i></span>
                <span class="field__box">
                  <input v-model="form.judulKarya" class="field__input" type="text" maxlength="255" placeholder="Judul karya siswa" />
                  <ion-icon class="field__icon" :icon="createOutline" />
                </span>
              </label>

              <!-- Berkas karya utama (dokumen / gambar) -->
              <div v-if="perluBerkas" class="field">
                <span class="field__label">Berkas Karya <i class="wajib">*</i></span>
                <div class="karya" :class="{ 'karya--ada': karyaFile }" role="button" @click="karyaInput?.click()">
                  <div v-if="pratinjau" class="karya__gambar" :style="{ backgroundImage: `url(${pratinjau})` }"></div>
                  <div v-else class="karya__ikon"><ion-icon :icon="karyaFile ? documentTextOutline : cloudUploadOutline" /></div>
                  <div class="karya__teks">
                    <b>{{ karyaFile ? karyaFile.name : 'Pilih berkas karya' }}</b>
                    <small>{{ karyaFile ? formatSize(karyaFile.size) + ' • ketuk untuk mengganti' : `${ringkasJenis(lomba.jenisKarya.filter((j) => j !== 'video'))} • maks. ${MAKS_KARYA_MB} MB` }}</small>
                  </div>
                </div>
                <input ref="karyaInput" class="hidden" type="file" :accept="acceptBerkas(lomba.jenisKarya)" @change="pilihKarya" />
              </div>

              <!-- Tautan video -->
              <label v-if="perluVideo" class="field">
                <span class="field__label">Tautan Video Karya (YouTube / Google Drive) <i class="wajib">*</i></span>
                <span class="field__box">
                  <ion-icon class="field__icon field__icon--left" :icon="linkOutline" />
                  <input v-model="form.videoUrl" class="field__input" type="url" placeholder="https://" />
                </span>
                <small class="field__hint">Atur akses video ke "Tidak Publik (Unlisted)" atau "Siapa saja yang memiliki tautan".</small>
              </label>

              <label class="field">
                <span class="field__row">
                  <span class="field__label">{{ lomba.jenisKarya.includes('dokumen') ? 'Ringkasan / Pengantar Karya' : 'Deskripsi Karya' }} <i class="wajib">*</i></span>
                  <small class="field__counter" :class="{ 'field__counter--over': jumlahKata > maxKata }">{{ jumlahKata }} / {{ maxKata }} Kata</small>
                </span>
                <textarea v-model="form.sinopsis" class="field__textarea" rows="5" placeholder="Ceritakan ide, makna, atau proses pembuatan karya (min. 20 kata)"></textarea>
              </label>
            </div>
          </section>

          <!-- Berkas administrasi -->
          <section class="panel">
            <div class="panel__head">
              <div class="panel__icon"><ion-icon :icon="documentAttachOutline" /></div>
              <div class="panel__text">
                <h2 class="panel__title">Berkas Administrasi</h2>
                <p class="panel__desc">Format PDF, maks. 5 MB per berkas</p>
              </div>
              <span class="panel__count">{{ berkas.length }} Berkas</span>
            </div>

            <div class="files">
              <div v-for="(b, i) in berkas" :key="b.name" class="file">
                <div class="file__icon"><ion-icon :icon="documentTextOutline" /><small>PDF</small></div>
                <div class="file__text">
                  <div class="file__top">
                    <b class="file__name">{{ b.name }}</b>
                    <span class="file__badge">{{ b.badge }}</span>
                  </div>
                  <p v-if="berkasFile[i]" class="file__meta">{{ berkasFile[i]!.name }} • {{ formatSize(berkasFile[i]!.size) }}</p>
                  <p v-else class="file__meta">Belum ada berkas dipilih</p>
                </div>
                <button class="file__change" type="button" @click="pilihFile(i)">{{ berkasFile[i] ? 'Ganti' : 'Pilih' }}</button>
              </div>
            </div>
            <input ref="fileInput" class="hidden" type="file" accept="application/pdf" @change="gantiFile" />

            <div class="notice">
              <ion-icon :icon="shieldCheckmarkOutline" />
              <p v-if="berkasLengkap">Seluruh berkas administrasi sudah dipilih.</p>
              <p v-else>Format surat orisinalitas dapat diunduh dari Dokumen Resmi di menu.</p>
            </div>
          </section>

          <!-- Aksi -->
          <div class="actions">
            <button class="actions__btn actions__btn--primary" type="button" :disabled="jumlahKata > maxKata || mengirim || !lomba.idBidang" @click="kirim">
              <ion-icon :icon="sendOutline" /> {{ mengirim ? 'Mengirim Karya...' : 'Kirim Karya ke Penjurian' }}
            </button>
            <button class="actions__btn actions__btn--outline" type="button" @click="simpanDraf">
              <ion-icon :icon="saveOutline" /> Simpan Draf Isian
            </button>
          </div>
          </template>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
/**
 * Unggah karya oleh guru pembimbing — alur sama dengan formulir siswa:
 * pilih lomba & bidang → data peserta (siswa binaan sebagai peserta/ketua tim) → karya → berkas administrasi.
 */
import AppTopbar from '../../components/AppTopbar.vue';
import { ref, reactive, computed, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  starOutline, peopleOutline, idCardOutline, schoolOutline, documentAttachOutline, documentTextOutline,
  shieldCheckmarkOutline, linkOutline, imageOutline, videocamOutline, cloudUploadOutline, sendOutline, saveOutline,
  createOutline, calendarOutline, addOutline, closeOutline, searchOutline, chevronDownOutline, chevronUpOutline,
  checkmarkCircle, personCircleOutline,
} from 'ionicons/icons';

import { useGuruAksi, GURU_ROUTES } from '../../composables/useGuruAksi';
import { useAkunGuru } from '../../composables/useAkunGuru';
import { kirimKaryaLengkap, ambilSiswaAktif, type SiswaRingkas } from '../../services/guruService';
import { ambilDaftarLomba, type LombaSiswa } from '../../services/siswaService';
import { sedangUnggah, hariIniWita } from '../../lib/tahapanLomba';
import { fmtTanggal } from '../../lib/tanggal';
import {
  LABEL_JENIS_KARYA, labelPeserta, teksAnggota, acceptBerkas, butuhBerkas, cekBerkasKarya, ringkasJenis, POLA_VIDEO,
  type JenisKarya, type JenisPeserta,
} from '../../lib/jenisKarya';

const route = useRoute();
const { kembali, buka, jalankan, toast, konfirmasi, pilihRadio } = useGuruAksi();
const { akun } = useAkunGuru();

const IKON_JENIS: Record<JenisKarya, string> = { dokumen: documentTextOutline, gambar: imageOutline, video: videocamOutline };
const maxKata = 200;
const MAKS_KARYA_MB = 20;
const KUNCI_DRAF = 'sikarya-draf-unggah-karya-guru';

const lomba = reactive({
  id: 0,
  idBidang: 0,
  tag: '',
  title: 'Memuat data lomba...',
  deadline: '-',
  periode: '-',
  jenjang: [] as string[],
  jenisKarya: ['dokumen'] as JenisKarya[],
  jenisPeserta: 'perorangan' as JenisPeserta,
  minAnggota: null as number | null,
  maksAnggota: null as number | null,
});
/** Batas jumlah orang per tim (termasuk ketua); bila admin tidak mengatur: 1–10. */
const minTim = computed(() => lomba.minAnggota ?? 1);
const maksTim = computed(() => lomba.maksAnggota ?? 10);

const form = reactive({ idSiswa: 0, namaTim: '', anggota: [] as string[], videoUrl: '', sinopsis: '', judulKarya: '' });

/** Sesuaikan jumlah kolom anggota dengan ketentuan bidang (tanpa menghapus nama yang sudah diisi). */
function rapikanAnggota() {
  if (lomba.jenisPeserta !== 'tim') {
    form.anggota = [];
    return;
  }
  const lain = form.anggota.slice(0, maksTim.value - 1);
  while (1 + lain.length < minTim.value) lain.push('');
  form.anggota = lain;
}
const adaPilihanLain = ref(false);
/** Pesan bila tidak ada lomba yang sedang menerima karya ('' = ada). */
const tutupPesan = ref('');

/* ---------- Siswa binaan (dengan pencarian) ---------- */
const daftarSiswa = ref<SiswaRingkas[]>([]);
const bukaSiswa = ref(false);
const cariSiswa = ref('');
const inputCariSiswa = ref<HTMLInputElement | null>(null);
const inisial = (nama: string) => nama.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();
/** Siswa yang jenjangnya sesuai lomba (lomba tanpa jenjang = semua). */
const siswaCocok = computed(() =>
  daftarSiswa.value.filter((s) => !lomba.jenjang.length || !s.jenjang || lomba.jenjang.includes(s.jenjang)),
);
const siswaTerpilih = computed(() => siswaCocok.value.find((s) => s.id === form.idSiswa) ?? null);
const siswaTampil = computed(() => {
  const q = cariSiswa.value.trim().toLowerCase();
  return q ? siswaCocok.value.filter((s) => `${s.nama} ${s.nisn} ${s.kelas}`.toLowerCase().includes(q)) : siswaCocok.value;
});
function toggleSiswa() {
  bukaSiswa.value = !bukaSiswa.value;
  cariSiswa.value = '';
  if (bukaSiswa.value) setTimeout(() => inputCariSiswa.value?.focus(), 50);
}
function pilihSiswa(id: number) {
  form.idSiswa = id;
  bukaSiswa.value = false;
  cariSiswa.value = '';
}

const perluBerkas = computed(() => butuhBerkas(lomba.jenisKarya));
const perluVideo = computed(() => lomba.jenisKarya.includes('video'));

const formatBatas = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA'
    : 'Belum ditentukan';

function terapkanBidang(l: LombaSiswa, idBidang: number) {
  const b = l.bidang.find((x) => x.id === idBidang) ?? l.bidang[0]!;
  const bidangBerubah = lomba.idBidang !== b.id;
  Object.assign(lomba, {
    id: l.id,
    idBidang: b.id,
    tag: [l.kategori, b.nama].filter(Boolean).join(' • '),
    title: l.nama,
    deadline: formatBatas(l.batas),
    periode: l.jadwal.mulaiUnggah && l.jadwal.batasUnggah
      ? `${fmtTanggal(l.jadwal.mulaiUnggah, true)} – ${fmtTanggal(l.jadwal.batasUnggah, true)}`
      : formatBatas(l.batas),
    jenjang: l.jenjang,
    jenisKarya: b.jenisKarya,
    jenisPeserta: b.jenisPeserta,
    minAnggota: b.minAnggota,
    maksAnggota: b.maksAnggota,
  });
  if (bidangBerubah) hapusKarya();
  rapikanAnggota();
  // Siswa yang jenjangnya tidak sesuai lomba baru dilepas.
  if (form.idSiswa && !siswaCocok.value.some((s) => s.id === form.idSiswa)) form.idSiswa = 0;
}

/** Pilih lomba (dari ?id= atau dari daftar) lalu bidangnya. */
async function muatLomba(paksaPilih = false): Promise<boolean> {
  let id = paksaPilih ? 0 : Number(route.query.id ?? 0);
  const semua = await jalankan('Memuat daftar lomba...', ambilDaftarLomba);
  if (!semua) return false;
  // Hanya lomba yang periode unggahnya sedang berjalan dan sudah punya bidang.
  const daftar = semua.filter((l) => sedangUnggah(l.jadwal) && l.bidang.length);
  adaPilihanLain.value = daftar.reduce((n, l) => n + l.bidang.length, 0) > 1;
  tutupPesan.value = '';

  // Dari tombol daftar di Katalog Lomba (?id=&bidang=): langsung ke lomba & bidang itu, tanpa memilih lagi.
  const idBidangQ = paksaPilih ? 0 : Number(route.query.bidang ?? 0);
  if (id && idBidangQ) {
    const target = semua.find((l) => l.id === id);
    const b = target?.bidang.find((x) => x.id === idBidangQ);
    if (!target || !b) {
      toast('Lomba atau bidang tersebut tidak ditemukan.', 'danger');
      return false;
    }
    if (!sedangUnggah(target.jadwal)) {
      tutupPesan.value = target.jadwal.mulaiUnggah && target.jadwal.mulaiUnggah > hariIniWita()
        ? `Unggah karya ${target.nama} dibuka ${fmtTanggal(target.jadwal.mulaiUnggah)}.`
        : `Periode unggah karya ${target.nama} sudah ditutup.`;
      return true;
    }
    terapkanBidang(target, b.id);
    return true;
  }

  if (!daftar.length) {
    const hari = hariIniWita();
    const berikut = semua
      .map((l) => ({ l, mulai: l.jadwal.mulaiUnggah || l.jadwal.mulaiDaftar }))
      .filter((x) => x.mulai && x.mulai > hari)
      .sort((a, b) => a.mulai.localeCompare(b.mulai))[0];
    tutupPesan.value = berikut
      ? `Unggah karya berikutnya dibuka ${fmtTanggal(berikut.mulai)} untuk ${berikut.l.nama}.`
      : 'Saat ini tidak ada lomba yang sedang menerima karya. Anda akan mendapat notifikasi saat lomba baru dibuka.';
    return true;
  }
  if (id && !daftar.some((l) => l.id === id)) {
    toast('Periode unggah lomba tersebut tidak sedang dibuka. Pilih lomba lain.', 'warning');
    id = 0;
  }
  if (!id) {
    if (daftar.length === 1) id = daftar[0]!.id;
    else {
      const p = await pilihRadio('Pilih Lomba', daftar.map((l) => ({ label: l.nama, value: String(l.id) })), 'Lanjut');
      if (!p) return false;
      id = Number(p);
    }
  }
  const l = daftar.find((x) => x.id === id);
  if (!l) {
    toast('Lomba tidak ditemukan.', 'danger');
    return false;
  }
  const dariQuery = paksaPilih ? undefined : l.bidang.find((b) => String(b.id) === String(route.query.bidang ?? ''));
  let idBidang = dariQuery?.id ?? l.bidang[0]!.id;
  if (!dariQuery && l.bidang.length > 1) {
    const p = await pilihRadio(
      'Pilih Bidang Lomba',
      l.bidang.map((b) => ({ label: `${b.nama} — ${ringkasJenis(b.jenisKarya)}`, value: String(b.id) })),
      'Lanjut',
    );
    if (!p) return false;
    idBidang = Number(p);
  }
  terapkanBidang(l, idBidang);
  return true;
}

async function gantiLomba() {
  await muatLomba(true);
  muatDraf();
}

function muatDraf() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI_DRAF) ?? 'null');
    if (d && d.idBidang === lomba.idBidang) {
      const idSiswa = form.idSiswa; // siswa dari ?nisn= didahulukan
      Object.assign(form, d.form, { anggota: Array.isArray(d.form?.anggota) ? d.form.anggota : [] });
      if (idSiswa) form.idSiswa = idSiswa;
    }
    rapikanAnggota();
  } catch {
    /* abaikan */
  }
  if (form.idSiswa && !siswaCocok.value.some((s) => s.id === form.idSiswa)) form.idSiswa = 0;
}

// Dari halaman lain: /guruunggahkarya?nisn=<siswa>&id=<lomba>&bidang=<bidang>. Draf isian dimuat ulang jika ada.
onIonViewWillEnter(async () => {
  try {
    daftarSiswa.value = await ambilSiswaAktif();
  } catch (e) {
    daftarSiswa.value = [];
    toast(e instanceof Error ? e.message : 'Gagal memuat data siswa.', 'warning');
  }
  if (!(await muatLomba())) return kembali(GURU_ROUTES.karya);
  if (tutupPesan.value) return;
  const nisn = String(route.query.nisn ?? '');
  const dariNisn = nisn ? siswaCocok.value.find((s) => s.nisn === nisn) : null;
  if (dariNisn) form.idSiswa = dariNisn.id;
  else if (nisn && daftarSiswa.value.some((s) => s.nisn === nisn)) toast('Jenjang siswa tersebut tidak sesuai dengan lomba ini.', 'warning');
  muatDraf();
});

/* ---------- Berkas karya utama ---------- */
const karyaFile = ref<File | null>(null);
const karyaInput = ref<HTMLInputElement | null>(null);
const pratinjau = ref('');

function hapusKarya() {
  karyaFile.value = null;
  if (pratinjau.value) URL.revokeObjectURL(pratinjau.value);
  pratinjau.value = '';
}

function pilihKarya(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const salah = cekBerkasKarya(file, lomba.jenisKarya, MAKS_KARYA_MB);
  if (salah) return toast(salah, 'danger');
  hapusKarya();
  karyaFile.value = file;
  if (file.type.startsWith('image/')) pratinjau.value = URL.createObjectURL(file);
}

onUnmounted(hapusKarya);

/* ---------- Berkas administrasi ---------- */
const berkas = computed(() => [
  {
    name: lomba.jenisPeserta === 'tim' ? 'Kartu Pelajar Seluruh Anggota Tim' : 'Kartu Pelajar',
    badge: 'Wajib',
  },
  { name: 'Surat Pengantar Sekolah', badge: 'Wajib' },
  { name: 'Surat Pernyataan Orisinalitas', badge: 'Bermeterai' },
]);
const berkasFile = ref<(File | null)[]>([null, null, null]);
const berkasLengkap = computed(() => berkasFile.value.every(Boolean));
const fileInput = ref<HTMLInputElement | null>(null);
const fileIndex = ref(0);
const mengirim = ref(false);

const jumlahKata = computed(() => form.sinopsis.trim().split(/\s+/).filter(Boolean).length);
const formatSize = (bytes: number) => (bytes / 1024 / 1024).toFixed(1) + ' MB';

const pilihFile = (i: number) => {
  fileIndex.value = i;
  fileInput.value?.click();
};

const gantiFile = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (file.type !== 'application/pdf') return toast('Berkas harus berformat PDF.', 'danger');
  if (file.size > 5 * 1024 * 1024) return toast('Ukuran berkas maksimal 5 MB.', 'danger');
  berkasFile.value[fileIndex.value] = file;
};

/* ---------- Validasi & kirim ---------- */
function cekForm(): string {
  if (!lomba.idBidang) return 'Data lomba belum dimuat.';
  if (!siswaTerpilih.value) return lomba.jenisPeserta === 'tim' ? 'Pilih siswa ketua tim.' : 'Pilih siswa peserta.';
  if (lomba.jenisPeserta === 'tim' && form.namaTim.trim().length < 3) return 'Nama tim wajib diisi.';
  if (lomba.jenisPeserta === 'tim') {
    const nama = form.anggota.map((x) => x.trim());
    if (nama.some((x) => x.length < 3)) return 'Isi nama lengkap setiap anggota tim (hapus baris yang tidak dipakai).';
    const jumlah = 1 + nama.length;
    if (jumlah < minTim.value || jumlah > maksTim.value) return `Jumlah anggota tim harus ${teksAnggota(lomba.minAnggota, lomba.maksAnggota) || `${minTim.value}–${maksTim.value} orang`}, termasuk ketua.`;
    const kecil = [siswaTerpilih.value.nama, ...nama].map((x) => x.toLowerCase());
    if (new Set(kecil).size !== kecil.length) return 'Ada nama anggota tim yang sama.';
  }
  if (form.judulKarya.trim().length < 5) return 'Judul karya minimal 5 karakter.';
  if (perluBerkas.value && !karyaFile.value) return 'Pilih berkas karya terlebih dahulu.';
  if (perluVideo.value && !POLA_VIDEO.test(form.videoUrl.trim())) return 'Tautan video harus dari YouTube atau Google Drive (https://).';
  if (jumlahKata.value < 20) return 'Deskripsi karya minimal 20 kata.';
  if (jumlahKata.value > maxKata) return `Deskripsi karya maksimal ${maxKata} kata.`;
  const kurang = berkas.value.find((_, i) => !berkasFile.value[i]);
  if (kurang) return `Pilih berkas "${kurang.name}" terlebih dahulu.`;
  return '';
}

function simpanDraf() {
  try {
    localStorage.setItem(KUNCI_DRAF, JSON.stringify({ idBidang: lomba.idBidang, form: { ...form } }));
    toast('Draf isian tersimpan di perangkat ini (berkas perlu dipilih ulang).', 'success');
  } catch {
    toast('Draf tidak dapat disimpan di perangkat ini.', 'warning');
  }
}

const adaIsian = () =>
  !!(form.judulKarya.trim() || form.sinopsis.trim() || form.namaTim.trim() || form.videoUrl.trim()
    || karyaFile.value || berkasFile.value.some(Boolean));

async function kirim() {
  if (mengirim.value) return;
  const err = cekForm();
  if (err) return toast(err, 'danger');
  const ok = await konfirmasi(
    'Kirim karya ke penjurian?',
    `"${form.judulKarya.trim()}" atas nama ${siswaTerpilih.value!.nama} untuk ${lomba.title}. Setelah dikirim, karya tidak dapat diubah.`,
    'Kirim',
  );
  if (!ok) return;
  mengirim.value = true;
  try {
    const r = await jalankan(
      'Mengunggah karya...',
      () =>
        kirimKaryaLengkap({
          idSiswa: form.idSiswa,
          idBidang: lomba.idBidang,
          namaTim: lomba.jenisPeserta === 'tim' ? form.namaTim.trim() : '',
          anggota: lomba.jenisPeserta === 'tim' ? form.anggota.map((x) => x.trim()) : [],
          tautan: perluVideo.value ? form.videoUrl.trim() : '',
          deskripsi: form.sinopsis.trim(),
          judul: form.judulKarya.trim(),
          berkasUtama: perluBerkas.value ? karyaFile.value : null,
          berkas: berkas.value.map((b, i) => ({ nama: b.name, file: berkasFile.value[i] as File })),
        }),
      'Karya berhasil dikirim dan menunggu verifikasi.',
    );
    if (!r) return;
    try {
      localStorage.removeItem(KUNCI_DRAF);
    } catch {
      /* abaikan */
    }
    hapusKarya();
    berkasFile.value = [null, null, null];
    Object.assign(form, { idSiswa: 0, namaTim: '', anggota: [], videoUrl: '', sinopsis: '', judulKarya: '' });
    buka(`${GURU_ROUTES.karya}?status=menunggu`, 'Halaman Karya Siswa');
  } finally {
    mengirim.value = false;
  }
}

/** Tombol kembali: ingatkan bila ada isian yang belum dikirim. */
async function tutup() {
  if (adaIsian() && !mengirim.value) {
    const ok = await konfirmasi(
      'Tinggalkan halaman?',
      'Isian yang belum dikirim akan hilang. Tekan "Simpan Draf Isian" dulu jika ingin menyimpannya.',
      'Tinggalkan',
      true,
    );
    if (!ok) return;
  }
  kembali(GURU_ROUTES.karya);
}
</script>

<style scoped>
.unggah-content {
  --background: #f7f9fb;
}

.unggah {
  min-height: 100%;
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + 24px);
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

.unggah ion-icon {
  flex-shrink: 0;
}

:where(.unggah) button {
  font-family: inherit;
  border: 0;
  background: none;
  padding: 0;
  color: inherit;
  cursor: pointer;
}

:where(.unggah) h1, :where(.unggah) h2, :where(.unggah) h3, :where(.unggah) p {
  margin: 0;
}

.hidden {
  display: none;
}

/* Top bar */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(env(safe-area-inset-top, 0px) + 10px) 16px 10px;
  background: #fff;
  border-bottom: 1px solid #e0e3e5;
}

.topbar__brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.topbar__title {
  font-size: 17px;
  line-height: 22px;
  font-weight: 800;
  color: #003178;
  letter-spacing: -0.3px;
}

.topbar__subtitle {
  font-size: 11px;
  line-height: 14px;
  color: #434652;
}

.topbar__btn {
  position: relative;
  display: flex;
  font-size: 26px;
  color: #003178;
}

.topbar__btn--notif {
  color: #92400e;
}

.topbar__badge {
  position: absolute;
  top: 0;
  right: 0;
  width: 9px;
  height: 9px;
  border: 2px solid #fff;
  border-radius: 50%;
  background: #ba1a1a;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 16px;
}

/* Tahapan */
.steps {
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.steps__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.steps__eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #003178;
}

.steps__count {
  padding: 3px 10px;
  border-radius: 999px;
  background: #d9e2ff;
  font-size: 11px;
  font-weight: 600;
  color: #003178;
}

.steps__title {
  margin-top: 8px !important;
  font-size: 19px;
  font-weight: 800;
}

.steps__bar {
  overflow: hidden;
  height: 6px;
  margin-top: 14px;
  border-radius: 3px;
  background: #e6e8ea;
}

.steps__fill {
  display: block;
  height: 100%;
  border-radius: 3px;
  background: #003178;
  transition: width 0.3s ease;
}

.steps__labels {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
}

.steps__label {
  font-size: 11px;
  color: #737783;
}

.steps__label--done {
  color: #003178;
}

.steps__label--active {
  font-weight: 700;
  color: #003178;
}

/* Banner */
.banner {
  padding: 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, #0d47a1 0%, #003178 100%);
  color: #fff;
}

.banner__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  color: #d9e2ff;
}

.banner__eyebrow ion-icon {
  padding: 2px;
  border-radius: 50%;
  background: #ffba38;
  font-size: 12px;
  color: #003178;
}

.banner__title {
  margin-top: 8px !important;
  font-size: 17px;
  line-height: 23px;
  font-weight: 800;
}

.banner__text {
  margin-top: 6px !important;
  font-size: 12px;
  line-height: 17px;
  color: #d9e2ff;
}

/* Panel */
.panel {
  padding: 16px;
  border: 1px solid #e0e3e5;
  border-radius: 16px;
  background: #fff;
}

.panel__head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid #eceef0;
}

.panel__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 10px;
  background: #d9e2ff;
  font-size: 20px;
  color: #003178;
}

.panel__text {
  flex: 1;
  min-width: 0;
}

.panel__title {
  font-size: 15px;
  line-height: 20px;
  font-weight: 800;
}

.panel__desc {
  margin-top: 2px !important;
  font-size: 11px;
  line-height: 15px;
  color: #737783;
}

.panel__count {
  flex: none;
  padding: 3px 10px;
  border-radius: 999px;
  background: #d9e2ff;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  color: #003178;
}

/* Form */
.form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 16px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field__label {
  font-size: 12px;
  font-weight: 700;
  color: #191c1e;
}

.field__box {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 46px;
  padding: 0 14px;
  border: 1px solid #c4c6d0;
  border-radius: 12px;
  background: #f7f9fb;
}

.field__box:focus-within {
  border-color: #003178;
  background: #fff;
}

.field__box--readonly {
  background: #f2f4f6;
}

.field__input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  font-family: inherit;
  font-size: 14px;
  color: #191c1e;
}

.anggota__hitung { margin-left: 6px; font-size: 11px; font-weight: 600; color: #64748b; }
.anggota__no {
  display: grid; flex: none; place-items: center; width: 22px; height: 22px; border-radius: 50%;
  background: #e8eefc; font-size: 11px; font-weight: 800; color: #003178;
}
.anggota__hapus {
  display: grid; flex: none; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%;
  background: #fee2e2; color: #b91c1c; font-size: 16px; cursor: pointer;
}
.anggota__tambah {
  display: flex; align-items: center; justify-content: center; gap: 6px; height: 42px; border: 1.5px dashed #9fb3d9;
  border-radius: 12px; background: #f5f8ff; font: inherit; font-size: 13px; font-weight: 700; color: #003178; cursor: pointer;
}

.field__icon {
  font-size: 20px;
  color: #737783;
}

.field__icon--left {
  color: #003178;
}

.field__hint {
  font-size: 11px;
  line-height: 15px;
  color: #737783;
}

.field__counter {
  font-size: 11px;
  font-weight: 600;
  color: #737783;
}

.field__counter--over {
  color: #ba1a1a;
}

.field__textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #c4c6d0;
  border-radius: 12px;
  outline: none;
  resize: vertical;
  background: #f7f9fb;
  font-family: inherit;
  font-size: 13px;
  line-height: 20px;
  color: #191c1e;
}

.field__textarea:focus {
  border-color: #003178;
  background: #fff;
}

/* Berkas */
.files {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
}

.file {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid #e0e3e5;
  border-radius: 12px;
  background: #f7f9fb;
}

.file__icon {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 42px;
  flex: none;
  border-radius: 8px;
  background: #fff1ef;
  font-size: 18px;
  color: #ba1a1a;
}

.file__icon small {
  font-size: 8px;
  font-weight: 800;
}

.file__text {
  flex: 1;
  min-width: 0;
}

.file__top {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 6px;
}

.file__name {
  font-size: 13px;
  line-height: 18px;
}

.file__badge {
  padding: 2px 8px;
  border-radius: 6px;
  background: #effaf4;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  white-space: nowrap;
  color: #047857;
}

.file__meta {
  margin-top: 4px !important;
  font-size: 11px;
  line-height: 15px;
  color: #737783;
}

.file__change {
  flex: none;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  text-decoration: underline;
  color: #003178 !important;
}

.notice {
  display: flex;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 12px;
  border: 1px solid #e0e3e5;
  border-radius: 10px;
  background: #f2f4f6;
}

.notice ion-icon {
  margin-top: 1px;
  font-size: 16px;
  color: #003178;
}

.notice p {
  font-size: 11px;
  line-height: 16px;
  color: #003178;
}

/* Thumbnail */
.thumb {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 16 / 9;
  border-radius: 14px;
  background: linear-gradient(135deg, #0d47a1 0%, #003178 100%) center / cover no-repeat;
}

.thumb__placeholder {
  font-size: 48px;
  color: rgba(255, 255, 255, 0.3);
}

.thumb__overlay {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 36px 56px 12px 14px;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.75), transparent);
}

.thumb__res {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.55);
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  color: #ffba38;
}

.thumb__title {
  font-size: 14px;
  line-height: 19px;
  color: #fff;
}

.thumb__btn {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.2) !important;
  font-size: 18px;
  color: #fff !important;
}

.thumb__note {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 11px;
  color: #434652;
}

.thumb__note ion-icon {
  font-size: 14px;
  color: #047857;
}

.thumb__link {
  font-size: 11px;
  font-weight: 700;
  color: #003178 !important;
}

/* Aksi */
.actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.actions__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 50px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
}

.actions__btn ion-icon {
  font-size: 18px;
}

.actions__btn--primary {
  background: #003178 !important;
  box-shadow: 0 6px 16px rgba(0, 49, 120, 0.25);
  color: #fff !important;
}

.actions__btn--primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.actions__btn--outline {
  border: 1px solid #c4c6d0 !important;
  background: #fff !important;
  color: #003178 !important;
}

.thumb__title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

/* ---------- Ketentuan karya & berkas karya utama ---------- */
.ketentuan {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.ketentuan__chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  font-size: 11.5px;
  font-weight: 700;
}

.banner__ganti {
  margin-top: 12px;
  padding: 6px 12px !important;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.16) !important;
  font-size: 12px;
  font-weight: 700;
  color: #fff !important;
}

.wajib {
  font-style: normal;
  color: #ba1a1a;
}

.field__select {
  appearance: none;
  cursor: pointer;
}

/* Guru pembimbing (bisa dicari) */
.guru__pilih { width: 100%; font: inherit; text-align: left; cursor: pointer; }
.guru__pilih:disabled { cursor: not-allowed; opacity: 0.7; }
.guru__pilih--buka { border-color: #003178; background: #fff; }
.guru__nama { flex: 1; min-width: 0; overflow: hidden; font-size: 14px; color: #191c1e; white-space: nowrap; text-overflow: ellipsis; }
.guru__nama--kosong { color: #737783; }
.guru__panel { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid #d5dbe5; border-radius: 12px; background: #fff; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.08); }
.guru__cari { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 10px; border: 1px solid #c4c6d0; border-radius: 10px; background: #f7f9fb; }
.guru__cari:focus-within { border-color: #003178; background: #fff; }
.guru__cari ion-icon { flex: none; font-size: 17px; color: #737783; }
.guru__cari input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: inherit; font-size: 13.5px; color: #191c1e; }
.guru__hapus { display: grid; place-items: center; padding: 2px; border: 0; background: none; cursor: pointer; }
.guru__daftar { display: flex; flex-direction: column; gap: 4px; max-height: 240px; overflow-y: auto; }
.guru__opsi { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px; border: 1px solid transparent; border-radius: 10px; background: #fff; font: inherit; text-align: left; cursor: pointer; }
.guru__opsi:active { background: #f2f4f6; }
.guru__opsi--on { border-color: #b9c9ea; background: #eef3ff; }
.guru__avatar { display: grid; flex: none; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #e8eefc; font-size: 12px; font-weight: 800; color: #003178; }
.guru__teks { display: flex; flex: 1; flex-direction: column; min-width: 0; }
.guru__teks b { overflow: hidden; font-size: 13.5px; color: #191c1e; white-space: nowrap; text-overflow: ellipsis; }
.guru__teks small { font-size: 11.5px; color: #737783; }
.guru__cek { flex: none; font-size: 20px; color: #003178; }
.guru__kosong { margin: 0; padding: 12px; font-size: 12.5px; text-align: center; color: #737783; }

.karya {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1.5px dashed #9fb3d9;
  border-radius: 14px;
  background: #f4f7fd;
  cursor: pointer;
  transition: border-color 0.18s ease, background-color 0.18s ease;
}

.karya--ada {
  border-style: solid;
  border-color: #003178;
  background: #fff;
}

.karya__ikon,
.karya__gambar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: 12px;
  background: #e1e9f7 center / cover no-repeat;
  font-size: 28px;
  color: #003178;
}

.karya__teks {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.karya__teks b {
  overflow: hidden;
  font-size: 13.5px;
  color: #191c1e;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.karya__teks small {
  font-size: 11.5px;
  color: #5b6474;
}
/* Tidak ada periode unggah */
.tutup { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 28px 20px; border: 1px dashed #c3c6d4; border-radius: 16px; background: #fff; text-align: center; }
.tutup > ion-icon { font-size: 40px; color: #003178; }
.tutup h2 { margin: 0; font-size: 17px; font-weight: 800; color: #003178; }
.tutup p { margin: 0; font-size: 13px; line-height: 20px; color: #434652; }
.tutup__btn { margin-top: 6px; padding: 12px 18px; border: 0; border-radius: 12px; background: #003178; font: inherit; font-size: 13px; font-weight: 700; color: #fff; cursor: pointer; }
</style>
