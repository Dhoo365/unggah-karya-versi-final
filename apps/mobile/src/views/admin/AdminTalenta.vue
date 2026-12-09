<template>
  <ion-page>
    <ion-content :fullscreen="true" class="talenta-content">
      <div class="talenta">
        <AppTopbar peran="admin" judul="Kurasi Talenta" subjudul="Admin SIKARYA • Kota Manado">
          <template #akhir><AvatarAkun peran="admin" /></template>
        </AppTopbar>

        <div class="body">
          <section class="hero">
            <ion-icon class="hero__mark" :icon="trophy" />
            <span class="hero__pill"><ion-icon :icon="medalOutline" /> Siswa Berprestasi</span>
            <h2 class="hero__title">Talenta Pelajar Kota Manado</h2>
            <p class="hero__text">Daftar siswa berprestasi per bidang, berdasarkan sertifikat prestasi yang sudah divalidasi admin.</p>
            <a class="hero__link" href="#" @click.prevent="ekspor"><ion-icon :icon="downloadOutline" /> Unduh data (Excel)</a>
          </section>

          <section class="stats">
            <div v-for="s in stats" :key="s.label" class="stat">
              <span class="stat__icon" :class="'stat__icon--' + s.tone"><ion-icon :icon="s.icon" /></span>
              <b class="stat__value">{{ s.value }}</b>
              <small class="stat__label">{{ s.label }}</small>
            </div>
          </section>

          <div class="search">
            <ion-icon class="search__icon" :icon="searchOutline" />
            <input v-model="query" class="search__input" type="search" placeholder="Cari nama, sekolah, NISN, atau prestasi..." />
            <button v-if="query" class="search__hapus" type="button" aria-label="Hapus pencarian" @click="query = ''">
              <ion-icon :icon="closeCircle" />
            </button>
          </div>

          <div class="filters">
            <button
              v-for="f in filters"
              :key="f.key"
              class="filters__item"
              :class="{ 'filters__item--active': active === f.key }"
              type="button"
              @click="active = f.key"
            >
              <ion-icon :icon="f.icon" />
              {{ f.label }} ({{ f.count }})
            </button>
          </div>

          <div class="section-head">
            <h2 class="section-head__title">
              {{ active === 'semua' ? 'Semua siswa berprestasi' : infoBidang(active).label }}
              <small>{{ tampil.length }} siswa</small>
            </h2>
            <a class="section-head__sort" href="#" @click.prevent="pilihUrutan"><ion-icon :icon="swapVerticalOutline" /> {{ labelUrut }}</a>
          </div>

          <article v-for="s in tampil" :key="s.idSiswa" class="siswa" @click="detail = s">
            <div class="siswa__top">
              <span class="siswa__avatar">{{ inisial(s.nama) }}</span>
              <div class="siswa__who">
                <h3>{{ s.nama }}</h3>
                <p>{{ s.sekolah }}</p>
                <small v-if="s.nisn">NISN {{ s.nisn }}</small>
              </div>
              <span class="siswa__jumlah"><b>{{ s.prestasiTampil.length }}</b> prestasi</span>
            </div>

            <ul class="siswa__pres">
              <li v-for="x in s.prestasiTampil.slice(0, 2)" :key="x.id">
                <ion-icon :icon="medalOutline" />
                <span><b>{{ x.peringkat || 'Prestasi' }}</b> · {{ x.lomba }}<template v-if="x.tingkat"> ({{ x.tingkat }})</template></span>
              </li>
              <li v-if="s.prestasiTampil.length > 2" class="siswa__lagi">+{{ s.prestasiTampil.length - 2 }} prestasi lainnya</li>
            </ul>

            <div class="siswa__foot">
              <div class="siswa__tags">
                <span v-for="k in s.bidang" :key="k" class="tag" :class="{ 'tag--on': active === k }">
                  <ion-icon :icon="infoBidang(k).icon" /> {{ infoBidang(k).label }}
                </span>
              </div>
              <span class="siswa__lihat">Lihat <ion-icon :icon="chevronForwardOutline" /></span>
            </div>
          </article>

          <p v-if="memuat && !prestasi.length" class="empty">Memuat data prestasi...</p>
          <p v-else-if="!prestasi.length" class="empty">
            Belum ada sertifikat prestasi yang divalidasi. Validasi sertifikat siswa di Verifikasi › Sertifikat, lalu siswanya akan muncul di sini.
          </p>
          <p v-else-if="!tampil.length" class="empty">Tidak ada siswa yang cocok dengan pencarian / bidang ini.</p>
        </div>
      </div>
    </ion-content>

    <!-- Detail prestasi siswa -->
    <Transition name="dt-latar">
      <div v-if="detail" class="dt-latar" @click="detail = null"></div>
    </Transition>
    <Transition name="dt-panel">
      <section v-if="detail" class="dt" role="dialog" aria-modal="true" :aria-label="'Prestasi ' + detail.nama">
        <i class="dt__pegangan" aria-hidden="true"></i>

        <div class="dt__kepala">
          <span class="dt__avatar">{{ inisial(detail.nama) }}</span>
          <div class="dt__siapa">
            <b>{{ detail.nama }}</b>
            <small>{{ detail.sekolah }}</small>
            <small v-if="detail.nisn">NISN {{ detail.nisn }}</small>
          </div>
        </div>

        <div class="dt__angka">
          <div><b>{{ detail.prestasi.length }}</b><small>Prestasi valid</small></div>
          <div><b>{{ detail.juara1 }}</b><small>Juara 1</small></div>
          <div><b>{{ detail.tingkatTertinggi || '-' }}</b><small>Tingkat tertinggi</small></div>
        </div>

        <div class="dt__tags">
          <span v-for="k in detail.bidang" :key="k" class="tag"><ion-icon :icon="infoBidang(k).icon" /> {{ infoBidang(k).label }}</span>
        </div>

        <div class="dt__daftar">
          <div v-for="x in detail.prestasi" :key="x.id" class="dt__pres">
            <span class="dt__pres-ikon"><ion-icon :icon="infoBidang(bidangDari(x)[0]).icon" /></span>
            <div class="dt__pres-teks">
              <b>{{ x.lomba }}</b>
              <small>
                <span v-if="x.peringkat" class="dt__juara">{{ x.peringkat }}</span>
                <template v-if="x.tingkat"> • {{ x.tingkat }}</template>
                <template v-if="x.penyelenggara"> • {{ x.penyelenggara }}</template>
              </small>
              <small v-if="x.judul && x.judul !== x.lomba" class="dt__ket">{{ x.judul }}</small>
              <small class="dt__ket">
                {{ bidangDari(x).map((k) => infoBidang(k).label).join(', ') }}<template v-if="x.tanggal"> • {{ fmtTgl(x.tanggal) }}</template>
              </small>
            </div>
            <button v-if="x.path" type="button" class="dt__lihat" @click="lihatSertifikat(x.path)">Lihat</button>
          </div>
        </div>

        <button class="dt__tutup" type="button" @click="detail = null">Tutup</button>
      </section>
    </Transition>

    <AdminTabBar />
  </ion-page>
</template>

<script setup lang="ts">
/**
 * Kurasi talenta: siswa berprestasi per bidang, dari sertifikat prestasi yang sudah divalidasi admin.
 * Bidang dikenali dari kata kunci pada nama lomba & judul sertifikat.
 */
import AppTopbar from '../../components/AppTopbar.vue';
import AvatarAkun from '../../components/AvatarAkun.vue';
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  trophy, trophyOutline, medalOutline, downloadOutline, searchOutline, closeCircle, peopleOutline, ribbonOutline,
  flagOutline, swapVerticalOutline, chevronForwardOutline, gridOutline, bodyOutline, musicalNotesOutline,
  colorPaletteOutline, bookOutline, flaskOutline, footballOutline, ellipsisHorizontalCircleOutline,
} from 'ionicons/icons';

import AdminTabBar from './AdminTabBar.vue';
import { useAdminAksi } from '../../composables/useAdminAksi';
import { ambilPrestasiValid, ambilUrlBerkasAdmin, type PrestasiValid } from '../../services/adminService';
import { PesanError } from '../../lib/supabase';

const { pilihMenu, jalankan, unduhUrl, bukaUrl, toast } = useAdminAksi();

type Bidang = 'tari' | 'musik' | 'rupa' | 'sastra' | 'sains' | 'olahraga' | 'lainnya';

const query = ref('');
const active = ref<'semua' | Bidang>('semua');
const urut = ref<'prestasi' | 'tingkat' | 'nama'>('prestasi');

const prestasi = ref<PrestasiValid[]>([]);
const memuat = ref(true);

async function muat() {
  memuat.value = true;
  try {
    prestasi.value = await ambilPrestasiValid();
  } catch (e) {
    console.error(e);
    toast(e instanceof PesanError ? e.message : 'Gagal memuat data prestasi.', 'danger');
  } finally {
    memuat.value = false;
  }
}

onIonViewWillEnter(muat);

/* ---------- Bidang prestasi ---------- */
const BIDANG: { key: Bidang; label: string; icon: string; re: RegExp }[] = [
  { key: 'tari', label: 'Seni Tari', icon: bodyOutline, re: /\btari|menari|dance|koreografi/i },
  { key: 'musik', label: 'Musik & Vokal', icon: musicalNotesOutline, re: /musik|vokal|nyanyi|lagu|paduan suara|\bband\b|gitar|piano|biola|kolintang|drum|qasidah|solo song/i },
  { key: 'rupa', label: 'Seni Rupa & Kriya', icon: colorPaletteOutline, re: /lukis|gambar|poster|desain|kriya|seni rupa|anyam|ukir|kaligrafi|komik|fotografi|film|batik|patung|mewarnai/i },
  { key: 'sastra', label: 'Sastra & Bahasa', icon: bookOutline, re: /puisi|pidato|cerpen|sastra|bahasa|debat|story ?telling|mendongeng|menulis|esai|essay|teater|drama|baca|monolog|\bmc\b/i },
  { key: 'sains', label: 'Sains & KIR', icon: flaskOutline, re: /riset|inovasi|ilmiah|sains|teknologi|\bkir\b|robot|olimpiade|\bosn\b|matematika|fisika|kimia|biologi|informatika|astronomi|geografi|ekonomi/i },
  { key: 'olahraga', label: 'Olahraga', icon: footballOutline, re: /olahraga|o2sn|atletik|\blari\b|renang|sepak ?bola|futsal|basket|voli|bulu ?tangkis|badminton|catur|silat|karate|taekwondo|judo|tenis|panahan/i },
];
const LAINNYA = { key: 'lainnya' as Bidang, label: 'Lainnya', icon: ellipsisHorizontalCircleOutline };
const infoBidang = (k: Bidang) => BIDANG.find((b) => b.key === k) ?? LAINNYA;
const bidangDari = (x: PrestasiValid): Bidang[] => {
  const teks = `${x.lomba} ${x.judul}`;
  const hasil = BIDANG.filter((b) => b.re.test(teks)).map((b) => b.key);
  return hasil.length ? hasil : ['lainnya'];
};

/* ---------- Urutan prestasi: tingkat tertinggi, lalu juara terbaik ---------- */
const TINGKAT = ['internasional', 'nasional', 'provinsi', 'kabupaten', 'kota', 'kecamatan', 'sekolah'];
const nilaiTingkat = (t: string) => {
  const i = TINGKAT.findIndex((x) => t.toLowerCase().includes(x));
  return i < 0 ? TINGKAT.length : i;
};
const nilaiJuara = (p: string) => {
  const m = /(\d+)/.exec(p);
  if (m) return Number(m[1]) + (/harapan/i.test(p) ? 3 : 0);
  return /favorit|terbaik/i.test(p) ? 5 : 9;
};
const urutPrestasi = (a: PrestasiValid, b: PrestasiValid) =>
  nilaiTingkat(a.tingkat) - nilaiTingkat(b.tingkat) || nilaiJuara(a.peringkat) - nilaiJuara(b.peringkat);
const juara1 = (p: string) => /\b1\b|pertama/i.test(p) && !/harapan/i.test(p);

/* ---------- Kelompokkan per siswa ---------- */
const siswa = computed(() => {
  const m = new Map<number, PrestasiValid[]>();
  for (const x of prestasi.value) m.set(x.idSiswa, [...(m.get(x.idSiswa) ?? []), x]);
  return [...m.entries()].map(([idSiswa, daftar]) => {
    const urutan = [...daftar].sort(urutPrestasi);
    const bidang = [...new Set(urutan.flatMap(bidangDari))];
    const teratas = urutan[0];
    return {
      idSiswa,
      nama: teratas.nama,
      nisn: teratas.nisn,
      sekolah: teratas.sekolah,
      prestasi: urutan,
      bidang: bidang.length > 1 ? bidang.filter((k) => k !== 'lainnya') : bidang,
      juara1: urutan.filter((x) => juara1(x.peringkat)).length,
      tingkatTertinggi: teratas.tingkat,
      cari: [teratas.nama, teratas.nisn, teratas.sekolah, ...urutan.map((x) => `${x.lomba} ${x.judul} ${x.penyelenggara} ${x.tingkat} ${x.peringkat}`)]
        .join(' ')
        .toLowerCase(),
    };
  });
});
type SiswaPrestasi = (typeof siswa.value)[number];

const stats = computed(() => [
  { label: 'Siswa berprestasi', value: siswa.value.length, icon: peopleOutline, tone: 'blue' },
  { label: 'Sertifikat valid', value: prestasi.value.length, icon: ribbonOutline, tone: 'sky' },
  { label: 'Juara 1', value: prestasi.value.filter((x) => juara1(x.peringkat)).length, icon: trophyOutline, tone: 'amber' },
  { label: 'Provinsi ke atas', value: prestasi.value.filter((x) => nilaiTingkat(x.tingkat) <= 2).length, icon: flagOutline, tone: 'green' },
]);

const filters = computed(() => [
  { key: 'semua' as const, label: 'Semua', icon: gridOutline, count: siswa.value.length },
  ...[...BIDANG, LAINNYA]
    .map((b) => ({ key: b.key, label: b.label, icon: b.icon, count: siswa.value.filter((s) => s.bidang.includes(b.key)).length }))
    .filter((f) => f.count > 0),
]);

const LABEL_URUT = { prestasi: 'Prestasi terbanyak', tingkat: 'Tingkat tertinggi', nama: 'Nama A–Z' } as const;
const labelUrut = computed(() => LABEL_URUT[urut.value]);

/** Daftar yang tampil; bila bidang dipilih, prestasi di kartu hanya yang sesuai bidang itu. */
const tampil = computed(() => {
  const q = query.value.trim().toLowerCase();
  const k = active.value;
  const list = siswa.value
    .filter((s) => (k === 'semua' || s.bidang.includes(k)) && (!q || s.cari.includes(q)))
    .map((s) => ({ ...s, prestasiTampil: k === 'semua' ? s.prestasi : s.prestasi.filter((x) => bidangDari(x).includes(k)) }));
  if (urut.value === 'nama') return list.sort((a, b) => a.nama.localeCompare(b.nama));
  if (urut.value === 'tingkat') return list.sort((a, b) => urutPrestasi(a.prestasiTampil[0], b.prestasiTampil[0]) || b.prestasiTampil.length - a.prestasiTampil.length);
  return list.sort((a, b) => b.prestasiTampil.length - a.prestasiTampil.length || urutPrestasi(a.prestasiTampil[0], b.prestasiTampil[0]));
});

/* ---------- Aksi ---------- */
const detail = ref<SiswaPrestasi | null>(null);

const inisial = (nama: string) => nama.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();
const fmtTgl = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

async function pilihUrutan() {
  const p = await pilihMenu('Urutkan Siswa', (Object.keys(LABEL_URUT) as (keyof typeof LABEL_URUT)[]).map((k) => ({ text: LABEL_URUT[k], value: k })));
  if (p) urut.value = p as typeof urut.value;
}

async function lihatSertifikat(path: string) {
  const url = await jalankan('Membuka sertifikat...', () => ambilUrlBerkasAdmin(path));
  if (url) bukaUrl(url);
}

function ekspor() {
  const baris = tampil.value.flatMap((s) => s.prestasiTampil.map((x) => ({ s, x })));
  if (!baris.length) return toast('Belum ada data prestasi untuk diunduh.', 'warning');
  const sel = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const isi = [
    ['No', 'Nama', 'NISN', 'Sekolah', 'Bidang', 'Nama Lomba', 'Judul Prestasi', 'Peringkat', 'Tingkat', 'Penyelenggara', 'Tanggal'],
    ...baris.map(({ s, x }, i) => [
      i + 1, s.nama, `'${s.nisn}`, s.sekolah, bidangDari(x).map((k) => infoBidang(k).label).join(', '),
      x.lomba, x.judul, x.peringkat, x.tingkat, x.penyelenggara, x.tanggal ? fmtTgl(x.tanggal) : '',
    ]),
  ];
  const csv = '﻿' + isi.map((r) => r.map(sel).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const akhiran = active.value === 'semua' ? '' : `-${infoBidang(active.value).label.replace(/\W+/g, '-')}`;
  unduhUrl(url, `Talenta-Siswa${akhiran}.csv`);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
</script>

<style scoped>
.talenta-content { --background: #f7f9fb; }
.talenta {
  min-height: 100%;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
  color-scheme: light;
}
.talenta ion-icon { flex-shrink: 0; }
:where(.talenta, .dt) button { font-family: inherit; border: 0; cursor: pointer; }
.body { display: flex; flex-direction: column; gap: 14px; padding: 14px 16px 110px; }

/* Hero */
.hero {
  position: relative; overflow: hidden; display: flex; flex-direction: column; gap: 8px; padding: 18px;
  border-radius: 18px; background: linear-gradient(135deg, #003178, #0d47a1); color: #fff;
}
.hero__mark { position: absolute; right: -14px; bottom: -14px; font-size: 110px; color: rgba(255, 255, 255, 0.08); }
.hero__pill {
  display: inline-flex; align-self: flex-start; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
  background: rgba(255, 255, 255, 0.16); font-size: 11px; font-weight: 700;
}
.hero__title { margin: 0; font-size: 20px; font-weight: 800; line-height: 1.25; }
.hero__text { margin: 0; font-size: 12.5px; line-height: 1.5; color: rgba(255, 255, 255, 0.85); }
.hero__link {
  position: relative; display: inline-flex; align-self: flex-start; align-items: center; gap: 6px; margin-top: 4px;
  padding: 8px 12px; border-radius: 10px; background: #fff; font-size: 12px; font-weight: 700; color: #003178; text-decoration: none;
}

/* Statistik */
.stats { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.stat { display: flex; flex-direction: column; gap: 4px; padding: 12px; border: 1px solid #e3e7ee; border-radius: 14px; background: #fff; }
.stat__icon { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; font-size: 17px; }
.stat__icon--blue { background: #e8eefc; color: #003178; }
.stat__icon--sky { background: #e0f2fe; color: #0369a1; }
.stat__icon--amber { background: #fef3c7; color: #b45309; }
.stat__icon--green { background: #dcfce7; color: #047857; }
.stat__value { font-size: 22px; font-weight: 800; line-height: 1.1; color: #0f172a; }
.stat__label { font-size: 11.5px; font-weight: 600; color: #64748b; }

/* Pencarian & filter */
.search { display: flex; align-items: center; gap: 8px; padding: 0 12px; border: 1px solid #d5dbe5; border-radius: 14px; background: #fff; }
.search:focus-within { border-color: #0d47a1; box-shadow: 0 0 0 3px rgba(13, 71, 161, 0.12); }
.search__icon { font-size: 18px; color: #64748b; }
.search__input { flex: 1; min-width: 0; height: 46px; border: 0; outline: 0; background: transparent; font: inherit; font-size: 13.5px; color: #0f172a; }
.search__hapus { display: grid; place-items: center; padding: 4px; background: none !important; font-size: 18px; color: #94a3b8 !important; }
.filters { display: flex; gap: 8px; overflow-x: auto; margin: 0 -16px; padding: 0 16px 2px; scrollbar-width: none; }
.filters::-webkit-scrollbar { display: none; }
.filters__item {
  display: inline-flex; flex: none; align-items: center; gap: 6px; padding: 8px 12px; border: 1px solid #c3c6d4 !important;
  border-radius: 999px; background: #fff !important; font-size: 12px; font-weight: 700; color: #434652 !important; white-space: nowrap;
}
.filters__item--active { border-color: #0d47a1 !important; background: #0d47a1 !important; color: #fff !important; }

.section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 8px; }
.section-head__title { display: flex; flex-direction: column; margin: 0; font-size: 15px; font-weight: 800; }
.section-head__title small { font-size: 11.5px; font-weight: 600; color: #64748b; }
.section-head__sort { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700; color: #0d47a1; text-decoration: none; }

/* Kartu siswa */
.siswa {
  display: flex; flex-direction: column; gap: 10px; padding: 14px; border: 1px solid #e3e7ee; border-radius: 16px;
  background: #fff; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04); cursor: pointer;
}
.siswa:active { transform: scale(0.99); }
.siswa__top { display: flex; align-items: flex-start; gap: 12px; }
.siswa__avatar {
  display: grid; flex: none; place-items: center; width: 44px; height: 44px; border-radius: 50%;
  background: #e8eefc; font-size: 14px; font-weight: 800; color: #003178;
}
.siswa__who { display: flex; flex: 1; flex-direction: column; gap: 1px; min-width: 0; }
.siswa__who h3 { margin: 0; font-size: 14.5px; font-weight: 800; }
.siswa__who p { margin: 0; font-size: 12px; color: #475569; }
.siswa__who small { font-size: 11px; color: #94a3b8; }
.siswa__jumlah {
  display: flex; flex: none; flex-direction: column; align-items: center; padding: 6px 10px; border-radius: 12px;
  background: #fff7e6; font-size: 10.5px; font-weight: 700; color: #92400e;
}
.siswa__jumlah b { font-size: 18px; line-height: 1.1; }
.siswa__pres { display: flex; flex-direction: column; gap: 5px; margin: 0; padding: 10px 12px; border-radius: 12px; background: #f2f4f6; list-style: none; }
.siswa__pres li { display: flex; align-items: flex-start; gap: 6px; font-size: 12px; line-height: 16px; color: #334155; }
.siswa__pres li ion-icon { margin-top: 1px; font-size: 14px; color: #b45309; }
.siswa__pres li b { color: #0f172a; }
.siswa__pres .siswa__lagi { padding-left: 20px; font-size: 11px; color: #64748b; }
.siswa__foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.siswa__tags, .dt__tags { display: flex; flex-wrap: wrap; gap: 6px; }
.siswa__lihat { display: inline-flex; flex: none; align-items: center; gap: 2px; font-size: 12px; font-weight: 700; color: #0d47a1; }
.tag {
  display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border: 1px solid #d5dbe5; border-radius: 999px;
  background: #fff; font-size: 10.5px; font-weight: 700; color: #475569;
}
.tag ion-icon { font-size: 12px; }
.tag--on { border-color: #0d47a1; background: #e8eefc; color: #0d47a1; }
.empty { margin: 0; padding: 18px 8px; font-size: 12.5px; line-height: 1.5; text-align: center; color: #737783; }

/* Panel detail */
.dt-latar { position: fixed; inset: 0; z-index: 900; background: rgba(15, 23, 42, 0.45); }
.dt {
  position: fixed; right: 0; bottom: 0; left: 0; z-index: 901; display: flex; flex-direction: column; gap: 12px;
  max-width: 560px; max-height: 88vh; margin: 0 auto; box-sizing: border-box; padding: 10px 18px calc(env(safe-area-inset-bottom, 0px) + 16px);
  border-radius: 22px 22px 0 0; background: #fff; box-shadow: 0 -10px 30px rgba(15, 23, 42, 0.18);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif; color: #191c1e;
}
.dt__pegangan { align-self: center; width: 40px; height: 4px; border-radius: 999px; background: #d5d9e0; }
.dt__kepala { display: flex; align-items: center; gap: 12px; }
.dt__avatar {
  display: grid; flex: none; place-items: center; width: 52px; height: 52px; border-radius: 50%;
  background: #e8eefc; font-size: 17px; font-weight: 800; color: #003178;
}
.dt__siapa { display: flex; flex-direction: column; min-width: 0; }
.dt__siapa b { font-size: 16px; }
.dt__siapa small { font-size: 12px; color: #64748b; }
.dt__angka { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.dt__angka div { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 6px; border-radius: 12px; background: #f2f4f6; text-align: center; }
.dt__angka b { font-size: 16px; color: #003178; }
.dt__angka small { font-size: 10.5px; font-weight: 600; color: #64748b; }
.dt__daftar { display: flex; flex-direction: column; min-height: 0; overflow-y: auto; border: 1px solid #e3e7ee; border-radius: 14px; padding: 0 12px; }
.dt__pres { display: flex; align-items: flex-start; gap: 10px; padding: 12px 0; border-top: 1px solid #eef0f3; }
.dt__pres:first-child { border-top: 0; }
.dt__pres-ikon { display: grid; flex: none; place-items: center; width: 34px; height: 34px; border-radius: 10px; background: #fff4dc; font-size: 17px; color: #b45309; }
.dt__pres-teks { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
.dt__pres-teks b { font-size: 13px; }
.dt__pres-teks small { font-size: 11.5px; color: #475569; }
.dt__juara { font-weight: 800; color: #b45309; }
.dt__ket { color: #64748b !important; }
.dt__lihat {
  flex: none; padding: 6px 12px; border: 1px solid #0d47a1 !important; border-radius: 8px; background: #fff !important;
  font-size: 11.5px; font-weight: 700; color: #0d47a1 !important;
}
.dt__tutup { min-height: 46px; border-radius: 12px; background: #0d47a1 !important; font-size: 14px; font-weight: 700; color: #fff !important; }
.dt-latar-enter-active, .dt-latar-leave-active { transition: opacity 0.22s ease; }
.dt-latar-enter-from, .dt-latar-leave-to { opacity: 0; }
.dt-panel-enter-active, .dt-panel-leave-active { transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1); }
.dt-panel-enter-from, .dt-panel-leave-to { transform: translateY(100%); }
@media (prefers-reduced-motion: reduce) {
  .dt-panel-enter-active, .dt-panel-leave-active, .dt-latar-enter-active, .dt-latar-leave-active { transition: none; }
}
</style>
