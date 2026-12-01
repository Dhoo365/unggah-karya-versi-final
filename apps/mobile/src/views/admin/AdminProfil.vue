<template>
  <ion-page>
    <ion-content :fullscreen="true" class="profil-content">
      <div class="profil">
        <AppTopbar judul="Profil Admin" subjudul="Admin SIKARYA • Kota Manado" kembali @kembali="kembali()" />

        <!-- Kartu identitas -->
        <section class="identitas">
          <i class="identitas__cahaya"></i>
          <div class="identitas__avatar">{{ inisial }}</div>
          <h2>{{ akun?.nama || 'Administrator' }}</h2>
          <span class="identitas__peran"><ion-icon :icon="shieldCheckmarkOutline" /> Administrator SIKARYA</span>
          <dl class="identitas__data">
            <div>
              <dt>NIP / ID Petugas</dt>
              <dd>{{ akun?.nomor || '-' }}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{{ akun?.email || '-' }}</dd>
            </div>
            <div>
              <dt>Unit Kerja</dt>
              <dd>{{ akun?.unit || 'Belum diatur' }}</dd>
            </div>
          </dl>
        </section>

        <!-- Keamanan -->
        <h3 class="judul-bagian">Keamanan Akun</h3>
        <section class="menu">
          <button class="menu__item" type="button" @click="ubahSandi">
            <span class="menu__ikon menu__ikon--biru"><ion-icon :icon="keyOutline" /></span>
            <span class="menu__teks"><b>Ubah Kata Sandi</b><small>Ganti kata sandi dengan memasukkan sandi lama</small></span>
            <ion-icon class="menu__go" :icon="chevronForwardOutline" />
          </button>
          <button class="menu__item" type="button" @click="lupaSandi">
            <span class="menu__ikon menu__ikon--kuning"><ion-icon :icon="mailOutline" /></span>
            <span class="menu__teks"><b>Lupa Kata Sandi?</b><small>Kirim tautan atur ulang ke email akun ini</small></span>
            <ion-icon class="menu__go" :icon="chevronForwardOutline" />
          </button>
        </section>

        <!-- Pengaturan -->
        <h3 class="judul-bagian">Pengaturan</h3>
        <section class="menu">
          <button class="menu__item" type="button" @click="ubahUnit">
            <span class="menu__ikon menu__ikon--hijau"><ion-icon :icon="businessOutline" /></span>
            <span class="menu__teks"><b>Unit Kerja</b><small>{{ akun?.unit || 'Pilih unit kerja Anda' }}</small></span>
            <ion-icon class="menu__go" :icon="chevronForwardOutline" />
          </button>
          <button class="menu__item" type="button" @click="bukaBantuan">
            <span class="menu__ikon menu__ikon--ungu"><ion-icon :icon="helpBuoyOutline" /></span>
            <span class="menu__teks"><b>Pusat Bantuan</b><small>Hubungi tim teknis SIKARYA</small></span>
            <ion-icon class="menu__go" :icon="chevronForwardOutline" />
          </button>
        </section>

        <!-- Dokumen resmi untuk semua role -->
        <h3 class="judul-bagian">Dokumen Resmi (PDF)</h3>
        <p class="keterangan-bagian">Dokumen ini dibuka dari tombol "Unduh / Lihat" di portal guru, siswa, juri, dan pimpinan.</p>
        <section class="menu">
          <button v-for="d in DOKUMEN_RESMI" :key="d.kode" class="menu__item" type="button" @click="kelolaDokumen(d.kode)">
            <span class="menu__ikon" :class="statusDok[d.kode]?.ada ? 'menu__ikon--hijau' : 'menu__ikon--kuning'">
              <ion-icon :icon="statusDok[d.kode]?.ada ? documentTextOutline : cloudUploadOutline" />
            </span>
            <span class="menu__teks">
              <b>{{ d.judul }}</b>
              <small>
                {{ d.untuk }} •
                {{ statusDok[d.kode]?.ada ? `Diperbarui ${fmtTanggal(statusDok[d.kode]!.diperbarui, true)}` : 'Belum diunggah' }}
              </small>
            </span>
            <ion-icon class="menu__go" :icon="chevronForwardOutline" />
          </button>
        </section>

        <button class="keluar" type="button" @click="keluar">
          <ion-icon :icon="logOutOutline" /> Keluar dari Portal Admin
        </button>

        <p class="catatan">
          <ion-icon :icon="informationCircleOutline" />
          Lupa sandi saat belum masuk? Gunakan tautan <b>“Lupa Kredensial?”</b> di halaman login admin.
        </p>
      </div>
    </ion-content>
    <AdminTabBar />
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { IonPage, IonContent, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  arrowBackOutline,
  shieldCheckmarkOutline,
  keyOutline,
  mailOutline,
  businessOutline,
  helpBuoyOutline,
  chevronForwardOutline,
  logOutOutline,
  informationCircleOutline,
  documentTextOutline,
  cloudUploadOutline,
} from 'ionicons/icons';

import AdminTabBar from './AdminTabBar.vue';
import AppTopbar from '../../components/AppTopbar.vue';
import { useAdminAksi } from '../../composables/useAdminAksi';
import { ambilAkunAdmin, kirimResetSandiAdmin, ubahUnitAdmin, UNIT_KERJA, type AkunAdmin } from '../../services/adminService';
import { gantiSandiAkun, PesanError } from '../../lib/supabase';
import { DOKUMEN_RESMI, statusDokumenResmi, unggahDokumenResmi, urlDokumenResmi, judulDokumen, type KodeDokumenResmi } from '../../lib/dokumenResmi';
import { fmtTanggal } from '../../lib/tanggal';

const { kembali, keluar, bukaBantuan, formAlert, pilihRadio, pilihMenu, pilihBerkas, bukaUrl, konfirmasi, jalankan, toast } = useAdminAksi();

const akun = ref<AkunAdmin | null>(null);

const statusDok = ref<Record<string, { ada: boolean; diperbarui: string | null }>>({});

async function muatStatusDokumen() {
  try {
    statusDok.value = await statusDokumenResmi();
  } catch {
    /* daftar tetap tampil sebagai "Belum diunggah" */
  }
}

onIonViewWillEnter(async () => {
  muatStatusDokumen();
  try {
    akun.value = await ambilAkunAdmin();
  } catch (e) {
    toast(e instanceof PesanError ? e.message : 'Gagal memuat profil admin.', 'danger');
  }
});

async function kelolaDokumen(kode: KodeDokumenResmi) {
  const ada = statusDok.value[kode]?.ada;
  const p = await pilihMenu(judulDokumen(kode), [
    ...(ada ? [{ text: 'Lihat dokumen', value: 'lihat' }] : []),
    { text: ada ? 'Ganti dengan PDF baru' : 'Unggah PDF (maks. 10 MB)', value: 'unggah' },
  ]);
  if (p === 'lihat') {
    const url = await jalankan('Membuka dokumen...', () => urlDokumenResmi(kode));
    if (url) bukaUrl(url);
  } else if (p === 'unggah') {
    const file = await pilihBerkas('application/pdf', 10);
    if (!file) return;
    const r = await jalankan('Mengunggah dokumen...', () => unggahDokumenResmi(kode, file), 'Dokumen berhasil diunggah.');
    if (r) await muatStatusDokumen();
  }
}

const inisial = computed(() =>
  (akun.value?.nama ?? 'A')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0]!.toUpperCase())
    .join(''),
);

async function ubahSandi() {
  const d = await formAlert(
    'Ubah Kata Sandi',
    [
      { name: 'lama', type: 'password', placeholder: 'Kata sandi saat ini' },
      { name: 'baru', type: 'password', placeholder: 'Kata sandi baru (min. 8 karakter)' },
      { name: 'ulang', type: 'password', placeholder: 'Ulangi kata sandi baru' },
    ],
    'Simpan',
    (v) => {
      if (!v.lama) return 'Isi kata sandi saat ini.';
      if ((v.baru ?? '').length < 8) return 'Kata sandi baru minimal 8 karakter.';
      if (v.baru === v.lama) return 'Kata sandi baru harus berbeda dari yang lama.';
      if (v.baru !== v.ulang) return 'Konfirmasi kata sandi tidak sama.';
      return '';
    },
  );
  if (!d) return;
  // Jangan menulis kata sandi ke console atau log.
  await jalankan('Menyimpan kata sandi...', () => gantiSandiAkun(d.lama, d.baru), 'Kata sandi berhasil diperbarui.');
}

async function lupaSandi() {
  if (!akun.value?.nomor) return toast('Data akun belum dimuat.', 'warning');
  const ok = await konfirmasi(
    'Kirim tautan atur ulang?',
    `Tautan untuk membuat kata sandi baru akan dikirim ke ${akun.value.email || 'email akun ini'}.`,
    'Kirim',
  );
  if (!ok) return;
  await jalankan(
    'Mengirim tautan...',
    () => kirimResetSandiAdmin(akun.value!.nomor),
    'Tautan atur ulang sudah dikirim. Periksa kotak masuk email Anda.',
  );
}

async function ubahUnit() {
  const sekarang = Object.entries(UNIT_KERJA).find(([, v]) => v === akun.value?.unit)?.[0];
  const p = await pilihRadio(
    'Unit Kerja',
    Object.entries(UNIT_KERJA)
      .sort(([a], [b]) => (a === sekarang ? -1 : b === sekarang ? 1 : 0))
      .map(([value, label]) => ({ label, value })),
    'Simpan',
  );
  if (!p || p === sekarang) return;
  const r = await jalankan('Menyimpan unit kerja...', () => ubahUnitAdmin(UNIT_KERJA[p]), 'Unit kerja diperbarui.');
  if (r && akun.value) akun.value = { ...akun.value, unit: UNIT_KERJA[p] };
}
</script>

<style scoped>
.profil-content {
  --background: #f7f9fb;
}

.profil {
  min-height: 100%;
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 18px 24px;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #191c1e;
}

/* ---------- Kepala ---------- */
.kepala {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.kepala h1 {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  color: #003178;
}

.kepala__btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 0;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  font-size: 20px;
  color: #003178;
  cursor: pointer;
}

/* ---------- Identitas ---------- */
.identitas {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  overflow: hidden;
  margin-top: 16px;
  padding: 24px 18px 18px;
  border-radius: 24px;
  background: linear-gradient(150deg, #062456 0%, #003178 55%, #0b4aa8 100%);
  box-shadow: 0 14px 30px rgba(0, 49, 120, 0.25);
  color: #fff;
  text-align: center;
}

.identitas__cahaya {
  position: absolute;
  top: -60px;
  right: -40px;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(56, 163, 241, 0.45), transparent 70%);
  pointer-events: none;
}

.identitas__avatar {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  border: 3px solid rgba(255, 255, 255, 0.85);
  border-radius: 24px;
  background: linear-gradient(135deg, #f5b400, #ffe08a);
  font-size: 26px;
  font-weight: 800;
  color: #3d2a00;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
}

.identitas h2 {
  position: relative;
  margin: 12px 0 0;
  font-size: 20px;
  font-weight: 800;
}

.identitas__peran {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  font-size: 12px;
  font-weight: 700;
}

.identitas__data {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  margin: 18px 0 0;
  padding: 12px 14px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.1);
  text-align: left;
}

.identitas__data div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.identitas__data dt {
  flex: none;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.identitas__data dd {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---------- Menu ---------- */
.judul-bagian {
  margin: 22px 4px 10px;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #64748b;
}

.menu {
  overflow: hidden;
  border: 1px solid #e2e6ee;
  border-radius: 18px;
  background: #fff;
}

.menu__item {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 14px;
  border: 0;
  background: transparent;
  font: inherit;
  text-align: left;
  color: inherit;
  cursor: pointer;
}

.menu__item + .menu__item {
  border-top: 1px solid #eef0f4;
}

.menu__ikon {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  font-size: 20px;
}

.menu__ikon--biru { background: #e6efff; color: #0b57d0; }
.menu__ikon--kuning { background: #fff4d6; color: #8a5a00; }
.menu__ikon--hijau { background: #e3f6ea; color: #1b7a3d; }
.menu__ikon--ungu { background: #efe8ff; color: #6d28d9; }

.menu__teks {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.menu__teks b {
  font-size: 14px;
}

.menu__teks small {
  overflow: hidden;
  font-size: 12px;
  color: #64748b;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu__go {
  flex: none;
  font-size: 18px;
  color: #94a3b8;
}

/* ---------- Keluar & catatan ---------- */
.keluar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  margin-top: 22px;
  padding: 14px;
  border: 1px solid #f3c4c4;
  border-radius: 16px;
  background: #fff5f5;
  font: inherit;
  font-size: 14px;
  font-weight: 800;
  color: #b3261e;
  cursor: pointer;
}

.catatan {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 16px 4px 0;
  font-size: 12px;
  line-height: 18px;
  color: #64748b;
}

.catatan ion-icon {
  flex: none;
  margin-top: 2px;
  font-size: 15px;
}

.keterangan-bagian {
  margin: -4px 4px 10px;
  font-size: 12px;
  line-height: 1.5;
  color: #5b6474;
}
</style>
