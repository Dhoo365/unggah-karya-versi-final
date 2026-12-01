<template>
  <ion-page>
    <ion-content :fullscreen="true" class="akun-content">
      <div class="akun">
        <div class="nav">
          <button class="nav__btn" type="button" aria-label="Kembali" @click="goBack">
            <ion-icon :icon="arrowBackOutline" />
          </button>
          <span class="nav__badge"><i></i> Daftar Akun • Tahap 1 dari 2</span>
          <span class="nav__spasi"></span>
        </div>

        <header class="head">
          <div class="head__logo">
            <LogoSikarya />
          </div>
          <h1 class="head__title">Pilih Jenis Akun</h1>
          <p class="intro">Pilih peran Anda untuk memulai pendaftaran akun resmi SIKARYA Dikda Sulut.</p>
        </header>

        <!-- Kartu pendaftaran: hanya Siswa & Guru -->
        <article
          v-for="r in roles"
          :key="r.key"
          class="role"
          :class="{ 'role--muted': r.muted, 'role--selected': selected === r.key }"
          role="button"
          tabindex="0"
          :aria-label="`Daftar sebagai ${r.short}`"
          @click="choose(r)"
          @keydown.enter.prevent="choose(r)"
          @keydown.space.prevent="choose(r)"
        >
          <div class="role__head">
            <div class="role__icon" :class="'role__icon--' + r.tone"><ion-icon :icon="r.icon" /></div>
            <div class="role__title">
              <h2 class="role__name">{{ r.name }}</h2>
              <span class="role__tag" :class="'role__tag--' + r.tone">{{ r.tag }}</span>
            </div>
          </div>

          <p class="role__desc">{{ r.desc }}</p>

          <div class="req">
            <ion-icon class="req__icon" :icon="r.reqIcon" />
            <p class="req__text"><b>Syarat Cepat:</b> {{ r.req }}</p>
          </div>

          <div class="role__foot">
            <b class="role__link" :class="'role__link--' + r.tone">Daftar sebagai {{ r.short }}</b>
            <span class="role__go" :class="'role__go--' + r.tone"><ion-icon :icon="arrowForwardOutline" /></span>
          </div>
        </article>

        <!-- Akun staf tidak mendaftar sendiri -->
        <section class="staf">
          <span class="staf__ikon"><ion-icon :icon="shieldCheckmarkOutline" /></span>
          <div class="staf__teks">
            <strong>Dewan Juri, Admin, atau Pimpinan?</strong>
            <p>Akun Anda dibuat langsung oleh Admin Dikda Sulut, tidak perlu mendaftar. Silakan masuk melalui portal.</p>
            <button class="staf__btn" type="button" @click="toLogin">
              Masuk Portal <ion-icon :icon="arrowForwardOutline" />
            </button>
          </div>
        </section>
      </div>
    </ion-content>

    <ion-footer class="ion-no-border">
      <div class="dock">
        <div class="dock__info">
          <ion-icon :icon="informationCircleOutline" />
          <p>Akun baru akan diverifikasi terlebih dahulu: siswa oleh guru pembimbing, guru oleh admin Dikda Sulut.</p>
        </div>
        <p class="dock__login">
          Sudah punya akun? <a :href="ROUTES.login" @click.prevent="toLogin">Masuk Portal</a>
        </p>
        <p v-if="adaHelpdesk" class="dock__help">
          <ion-icon :icon="helpCircleOutline" /> Butuh bantuan pendaftaran?
          <a href="#" @click.prevent="openHelpdesk">Helpdesk Dikda Sulut</a>
        </p>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { IonPage, IonContent, IonFooter, IonIcon, alertController } from '@ionic/vue';
import { useNav, ROUTES, ROLE_ROUTES } from '../composables/useOnboarding';
import {
  arrowBackOutline,
  arrowForwardOutline,
  schoolOutline,
  peopleOutline,
  shieldCheckmarkOutline,
  clipboardOutline,
  informationCircleOutline,
  helpCircleOutline,
} from 'ionicons/icons';
import LogoSikarya from '../components/LogoSikarya.vue';
import { opsiHelpdesk } from '../lib/kontak';

const { go, back, ionRouter } = useNav();

// Kontak helpdesk diatur terpusat di src/lib/kontak.ts
const opsiBantuan = opsiHelpdesk('Halo Helpdesk SIKARYA, saya butuh bantuan pendaftaran.');
const adaHelpdesk = opsiBantuan.length > 0;

type Role = {
  key: string; name: string; short: string; tone: string; icon: string;
  tag: string; desc: string; reqIcon: string; req: string; muted?: boolean;
};


const selected = ref<string | null>(null);
let busy = false;

const roles: Role[] = [
  {
    key: 'siswa', name: 'Siswa / Peserta Lomba', short: 'Siswa', tone: 'blue', icon: schoolOutline,
    tag: 'Peserta Mandiri / Tim',
    desc: 'Daftar menggunakan NISN dan asal sekolah untuk mengikuti lomba tingkat Kota Manado, mengunggah karya, dan melihat hasil penilaian.',
    reqIcon: shieldCheckmarkOutline, req: 'NISN, asal sekolah, email & nomor WhatsApp aktif',
  },
  {
    key: 'guru', name: 'Guru Pembimbing', short: 'Guru', tone: 'amber', icon: peopleOutline,
    tag: 'Verifikator Sekolah',
    desc: 'Daftar menggunakan NUPTK untuk memverifikasi akun siswa sekolah Anda, mendaftarkan mereka ke lomba, dan memantau karya.',
    reqIcon: clipboardOutline, req: 'NUPTK, NIK, dan SK Penugasan dari Kepala Sekolah',
  },
];


/** Opsi tambahan jika peran tertentu diberi flag muted */
async function confirmMuted(r: Role): Promise<boolean> {
  const alert = await alertController.create({
    header: `Daftar sebagai ${r.short}?`,
    message: `Akun ${r.name} hanya untuk panelis yang sudah ditetapkan. ${r.req}.`,
    buttons: [
      { text: 'Batal', role: 'cancel' },
      { text: 'Lanjutkan', role: 'confirm' },
    ],
  });
  await alert.present();
  const { role } = await alert.onDidDismiss();
  return role === 'confirm';
}

async function choose(r: Role) {
  if (busy) return;
  busy = true;
  selected.value = r.key;
  try {
    if (r.muted && !(await confirmMuted(r))) return;
    await new Promise((res) => setTimeout(res, 120));
    ionRouter.navigate(ROLE_ROUTES[r.key] ?? ROUTES.login, 'forward', 'push');
  } finally {
    selected.value = null;
    busy = false;
  }
}

const goBack = () => back(ROUTES.slides[2]);
const toLogin = () => go(ROUTES.login, 'root', 'replace');
const openHelpdesk = () => window.open(opsiBantuan[0]!.value, '_blank', 'noopener');
</script>

<style scoped>
.akun-content {
  --background: #f7f9fb;
}

.akun {
  min-height: 100%;
  padding: calc(env(safe-area-inset-top, 0px) + 14px) 20px 24px;
  background: #f7f9fb;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  color: #0f172a;
}

:where(.akun) h1, :where(.akun) h2, :where(.akun) p {
  margin: 0;
}

/* Navigasi atas (sama dengan halaman Masuk ke Portal) */
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.nav__btn {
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

.nav__spasi {
  width: 38px;
}

.nav__badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: #64748b;
}

.nav__badge i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f5b400;
}

/* Kepala */
.head {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 22px;
  text-align: center;
}

.head__logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 84px;
  height: 84px;
  border-radius: 24px;
  background: #fff;
  box-shadow: 0 0 40px rgba(47, 123, 224, 0.18), 0 4px 14px rgba(15, 23, 42, 0.08);
}

.head__logo svg {
  width: 52px;
  height: 52px;
}

.head__title {
  margin-top: 18px !important;
  font-size: 28px;
  line-height: 34px;
  font-weight: 800;
  letter-spacing: -0.5px;
  color: #003178;
}

.intro {
  margin-top: 8px !important;
  font-size: 14px;
  line-height: 22px;
  color: #475569;
}

/* Kartu peran utama */
.role {
  padding: 18px;
  margin-top: 14px;
  border: 1px solid #e2e6ee;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.role:active,
.portal-card:active {
  transform: scale(0.99);
}

.role--selected,
.role:focus-visible,
.portal-card:focus-visible {
  border-color: #0b4a8f;
  box-shadow: 0 0 0 3px rgba(11, 74, 143, 0.18);
  outline: none;
}

.nav__btn:focus-visible,
.dock a:focus-visible {
  outline: 2px solid #2f7be0;
  outline-offset: 2px;
}

.role--muted {
  background: #f9fafc;
}

.role--muted .role__head,
.role--muted .role__desc,
.role--muted .req,
.role--muted .role__foot {
  opacity: 0.62;
}

.role__head {
  display: flex;
  align-items: center;
  gap: 16px;
}

.role__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 60px;
  height: 60px;
  flex: none;
  border-radius: 16px;
  font-size: 30px;
}

.role__icon--blue {
  background: #cfe3fb;
  color: #0b3d91;
}

.role__icon--amber {
  background: #f9dcae;
  color: #5b3a00;
}

.role__icon--sky {
  background: #cfe3fb;
  color: #00639a;
}

.role__name {
  font-size: 22px;
  line-height: 28px;
  font-weight: 800;
}

.role__tag {
  display: inline-block;
  margin-top: 4px;
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}

.role__tag--blue,
.role__tag--sky {
  background: #d9e8fb;
  color: #00639a;
}

.role__tag--amber {
  background: #fde6bd;
  color: #7a4f00;
}

.role__desc {
  margin-top: 14px !important;
  font-size: 14px;
  line-height: 24px;
  color: #334155;
}

/* Syarat cepat */
.req {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  margin-top: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f1f4f8;
}

.req__icon {
  flex: none;
  margin-top: 2px;
  font-size: 20px;
  color: #0b4a8f;
}

.req__text {
  font-size: 13px;
  line-height: 19px;
  color: #475569;
}

.req__text b {
  color: #0f172a;
}

/* Footer kartu */
.role__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 16px;
  margin-top: 16px;
  border-top: 1px solid #e2e8f0;
}

.role__link {
  font-size: 17px;
  font-weight: 800;
}

.role__link--blue {
  color: #0b3d91;
}

.role__link--amber,
.role__link--sky {
  color: #00639a;
}

.role__go {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 22px;
}

.role__go--blue,
.role__go--amber,
.role__go--sky {
  background: #d7e4fb;
  color: #0b4a8f;
}

/* Kartu Portal Khusus (Admin Dikda & Eksekutif Pimpinan) */
.portal-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  margin-top: 16px;
  border: 1.5px solid #cbd5e1;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.portal-card__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  flex: none;
  border-radius: 15px;
  font-size: 26px;
}

.portal-card__icon--blue {
  background: #d9e8fb;
  color: #0b3d91;
}

.portal-card__icon--amber {
  background: #fde6bd;
  color: #6b4200;
}

.portal-card__body {
  flex: 1;
  min-width: 0;
}

.portal-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.portal-card__name {
  font-size: 16px;
  line-height: 21px;
  font-weight: 800;
  color: #0f172a;
}

.portal-card__tag {
  flex: none;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  line-height: 14px;
  font-weight: 700;
  text-align: center;
}

.portal-card__tag--blue {
  background: #dce7fd;
  color: #163e8c;
}

.portal-card__tag--amber {
  background: #fde6bd;
  color: #6b4200;
}

.portal-card__desc {
  margin-top: 5px !important;
  font-size: 12.5px;
  line-height: 18px;
  color: #475569;
}

.portal-card__go {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 50%;
  background: #e2ecfc;
  color: #0b4a8f;
  font-size: 18px;
}

/* Dock bawah */
.dock {
  padding: 14px 20px calc(env(safe-area-inset-bottom, 0px) + 14px);
  border-top: 1px solid #e2e8f0;
  background: #fff;
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
  text-align: center;
}

:where(.dock) p {
  margin: 0;
}

.dock__info {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f1f4f8;
  text-align: left;
}

.dock__info ion-icon {
  flex: none;
  font-size: 22px;
  color: #0b4a8f;
}

.dock__info p {
  font-size: 13px;
  line-height: 18px;
  color: #334155;
}

.dock__login {
  margin-top: 18px !important;
  font-size: 15px;
  color: #1f2937;
}

.dock__login a {
  font-weight: 800;
  color: #0b3d91;
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
}

.dock__help {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 14px !important;
  font-size: 12px;
  color: #64748b;
}

.dock__help ion-icon {
  font-size: 16px;
  color: #94a3b8;
}

.dock__help a {
  font-weight: 700;
  color: #00639a;
  text-decoration: none;
}

/* Catatan akun staf (juri, admin, pimpinan) */
.staf {
  display: flex;
  gap: 12px;
  margin-top: 14px;
  padding: 14px;
  border: 1px dashed #c3cde0;
  border-radius: 16px;
  background: #fff;
}

.staf__ikon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: #e8eef8;
  font-size: 20px;
  color: #003178;
}

.staf__teks strong {
  display: block;
  font-size: 14px;
  font-weight: 800;
  color: #0f172a;
}

.staf__teks p {
  margin: 4px 0 10px;
  font-size: 12.5px;
  line-height: 1.5;
  color: #5b6474;
}

.staf__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 14px;
  border: 0;
  border-radius: 10px;
  background: #003178;
  font: inherit;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  cursor: pointer;
}

.staf__btn:active {
  transform: scale(0.97);
}
</style>