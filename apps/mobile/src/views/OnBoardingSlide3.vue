<template>
  <ion-page class="page">
    <ion-content :fullscreen="true" class="content">
      <div
        class="onb stage"
        :class="{ 'is-in': entered }"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
      >
        <!-- Header -->
        <header class="bar rise" style="--i: 0">
          <div class="brand">
            <svg class="brand__logo" viewBox="0 0 40 40" aria-hidden="true">
              <path d="M6 36 L20 8 L26 20 L18 36 Z" fill="#1d4f9c" />
              <path d="M18 36 L26 20 L34 36 Z" fill="#2f7be0" />
              <path d="M22 6 L32 4 L28 14 Z" fill="#f5b800" />
              <circle cx="30" cy="22" r="3" fill="#f5b800" />
            </svg>
            <div class="brand__text">
              <strong>SIKARYA</strong>
              <span>Dikda Sulut</span>
            </div>
          </div>
          <span class="last">Langkah Terakhir</span>
        </header>

        <!-- Pratinjau piagam -->
        <section class="preview rise" style="--i: 1">
          <div class="preview__top">
            <span class="preview__cert"><ion-icon :icon="shieldCheckmark" /> BSrE • BSSN Tersertifikasi</span>
            <span class="preview__sk">SK No. 420/Dikda/IX/24</span>
          </div>

          <div class="award">
            <div class="award__head">
              <div class="award__medal"><ion-icon :icon="ribbonOutline" /></div>
              <div class="award__text">
                <span class="award__eyebrow">Piagam Penghargaan Resmi</span>
                <b class="award__title">Juara 1 FLS2N Tingkat Provinsi</b>
              </div>
              <span class="award__seal"><ion-icon :icon="qrCodeOutline" /></span>
            </div>

            <div class="score">
              <div class="score__icon"><ion-icon :icon="clipboardOutline" /></div>
              <div class="score__text">
                <b class="score__value">Skor Juri: {{ scoreText }} <span>/100</span></b>
                <small class="score__note">3 Kurator Independen Disahkan</small>
              </div>
              <span class="score__badge">Lolos Validasi</span>
            </div>
          </div>
        </section>

        <!-- Teks -->
        <section class="copy rise" style="--i: 2">
          <span class="step"><i class="step__dot"></i> Langkah {{ current }} dari {{ total }} • Prestasi &amp; Pengakuan</span>
          <h1 class="copy__title">
            Penilaian Adil &amp;
            <span>Sertifikat Resmi Ber-Barcode</span>
          </h1>
          <p class="copy__desc">
            Dapatkan evaluasi langsung dari dewan juri kurator kredibel serta e-sertifikat bertanda tangan elektronik sah
            untuk portofolio dan seleksi prestasi.
          </p>
        </section>

        <!-- Fitur -->
        <div class="features">
          <div v-for="(f, i) in features" :key="f.title" class="feature rise" :style="{ '--i': 3 + i }">
            <div class="feature__icon" :class="'feature__icon--' + f.tone"><ion-icon :icon="f.icon" /></div>
            <b class="feature__title">{{ f.title }}</b>
            <p class="feature__desc">{{ f.desc }}</p>
          </div>
        </div>
      </div>
    </ion-content>

    <!-- Dock bawah -->
    <ion-footer class="ion-no-border">
      <div class="dock stage" :class="{ 'is-in': entered }">
        <div class="dock__inner">
          <div class="dots rise" style="--i: 4" role="tablist" aria-label="Halaman pengenalan">
            <button
              v-for="n in total"
              :key="n"
              type="button"
              role="tab"
              class="dots__item"
              :class="{ 'dots__item--active': n === current }"
              :aria-selected="n === current"
              :aria-label="`Ke slide ${n}`"
              @click="goTo(n)"
            />
          </div>

          <button class="cta cta--primary rise" style="--i: 5" type="button" @click="register">
            Mulai Sekarang / Daftar Akun
            <ion-icon class="cta__arrow" :icon="arrowForwardOutline" />
          </button>

          <button class="cta cta--outline rise" style="--i: 6" type="button" @click="login">
            <ion-icon :icon="logInOutline" />
            Sudah Punya Akun? Masuk Portal
          </button>

          <button class="guest rise" style="--i: 7" type="button" @click="guest">
            Masuk sebagai Tamu / Cek Juknis Lomba
          </button>
        </div>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { IonPage, IonContent, IonFooter, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { useOnboarding, ROUTES } from '../composables/useOnboarding';
import {
  shieldCheckmark,
  ribbonOutline,
  clipboardOutline,
  arrowForwardOutline,
  logInOutline,
  listOutline,
  qrCodeOutline,
} from 'ionicons/icons';

const { total, current, goTo, finish, onTouchStart, onTouchEnd } = useOnboarding(3);

const features = [
  { title: 'Rubrik Skor Terbuka', desc: 'Ulasan poin juri obyektif & dapat diaudit.', icon: listOutline, tone: 'blue' },
  { title: 'Sah TTE Kedinasan', desc: 'Barcode QR resmi pengakuan Dikda Sulut.', icon: qrCodeOutline, tone: 'amber' },
];

// Daftar & Tamu tetap menyimpan riwayat, jadi tombol kembali bisa balik ke slide ini.
// Masuk Portal membersihkan riwayat (login jadi halaman root).
const register = () => finish(ROUTES.register, true);
const login = () => finish(ROUTES.login);
const guest = () => finish(ROUTES.guest, true);

/* ---------- Animasi ---------- */
const SCORE = 94.5;
const score = ref(SCORE);
const scoreText = computed(() => score.value.toFixed(1));
let raf = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function countUp() {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  if (reduceMotion()) {
    score.value = SCORE;
    return;
  }
  score.value = 0;
  timer = setTimeout(() => {
    const start = performance.now();
    const dur = 1100;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      score.value = SCORE * (1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }, 350);
}

const entered = ref(false);
const play = () => {
  entered.value = false;
  requestAnimationFrame(() => requestAnimationFrame(() => (entered.value = true)));
  countUp();
};
onMounted(play);
onIonViewWillEnter(play);
onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
});
</script>

<style scoped>
/* ---------- Token ---------- */
.page {
  --primary: #0b4a8f;
  --primary-2: #1565c0;
  --primary-soft: #dce8f8;
  --gold: #b8860b;
  --ink: #0f172a;
  --muted: #64748b;
  --line: #e2e8f0;
  --bg: #f4f7fc;
  --ease: cubic-bezier(0.22, 0.8, 0.24, 1);
  font-family: 'Plus Jakarta Sans', 'Inter', system-ui, sans-serif;
}

.content {
  --background: linear-gradient(180deg, #eaf2fc 0%, var(--bg) 60%);
}

.onb {
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 520px;
  min-height: 100%;
  margin: 0 auto;
  padding: calc(env(safe-area-inset-top, 0px) + 12px) 20px 20px;
  color: var(--ink);
}

/* ---------- Header ---------- */
.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}
.brand__logo {
  width: 36px;
  height: 36px;
}
.brand__text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}
.brand__text strong {
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.4px;
  color: var(--primary);
}
.brand__text span {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  color: var(--muted);
}
.last {
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--primary-soft);
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
}

/* ---------- Pratinjau ---------- */
.preview {
  position: relative;
  padding: 16px;
  overflow: hidden;
  border: 1px solid #d6e0ee;
  border-radius: 24px;
  background: linear-gradient(180deg, #dbeafe 0%, #eef4fd 70%, #f6f9fe 100%);
  box-shadow: 0 16px 32px -22px rgba(11, 74, 143, 0.55);
}
.preview__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid #c7d6ea;
}
.preview__cert {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 800;
  color: var(--primary);
}
.preview__cert ion-icon {
  font-size: 17px;
}
.preview__sk {
  font-size: 11px;
  color: var(--muted);
  white-space: nowrap;
}

/* Kartu piagam */
.award {
  position: relative;
  margin-top: 14px;
  padding: 14px;
  overflow: hidden;
  border: 1px solid #f1dfa8;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 6px 16px -8px rgba(122, 79, 0, 0.25);
}
/* kilau emas yang lewat sekali */
.award::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 35%, rgba(255, 222, 172, 0.55) 50%, transparent 65%);
  transform: translateX(-110%);
  pointer-events: none;
}
.award__head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.award__medal {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: none;
  border: 1px solid #f3d98a;
  border-radius: 12px;
  background: linear-gradient(140deg, #fff6df, #f6e6c2);
  font-size: 22px;
  color: var(--gold);
}
.award__text {
  flex: 1;
  min-width: 0;
}
.award__eyebrow {
  display: block;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  color: #7a4f00;
}
.award__title {
  display: block;
  font-size: 15px;
  line-height: 1.3;
  font-weight: 800;
}
.award__seal {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 50%;
  background: radial-gradient(circle at 35% 30%, #ffe8bf, #f7c873);
  font-size: 17px;
  color: #7a4f00;
}

.score {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #f5f8fc;
}
.score__icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 10px;
  background: var(--primary);
  font-size: 19px;
  color: #fff;
}
.score__text {
  flex: 1;
  min-width: 0;
}
.score__value {
  display: block;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
}
.score__value span {
  font-weight: 500;
  color: var(--muted);
}
.score__note {
  display: block;
  font-size: 11.5px;
  line-height: 1.4;
  color: #475569;
}
.score__badge {
  flex: none;
  max-width: 92px;
  padding: 7px 11px;
  border-radius: 999px;
  background: #e5f7ec;
  font-size: 10.5px;
  font-weight: 800;
  line-height: 1.25;
  text-align: center;
  text-transform: uppercase;
  color: #1b8a45;
}

/* ---------- Teks ---------- */
.step {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 11px;
  border-radius: 999px;
  background: var(--primary-soft);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--primary);
}
.step__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--primary);
}
.copy__title {
  margin: 12px 0 0;
  font-size: 26px;
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: -0.3px;
}
.copy__title span {
  display: block;
  background: linear-gradient(90deg, var(--primary), var(--primary-2));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.copy__desc {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.6;
  color: #475569;
}

/* ---------- Fitur ---------- */
.features {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.feature {
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: #fff;
}
.feature__icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  margin-bottom: 10px;
  border-radius: 12px;
  font-size: 20px;
}
.feature__icon--blue {
  background: var(--primary-soft);
  color: var(--primary);
}
.feature__icon--amber {
  background: #ffe8c2;
  color: #7a4f00;
}
.feature__title {
  display: block;
  font-size: 13.5px;
  line-height: 1.3;
}
.feature__desc {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
}

/* ---------- Dock ---------- */
.dock {
  padding: 12px 20px calc(env(safe-area-inset-bottom, 0px) + 10px);
  border-top: 1px solid var(--line);
  background: rgba(244, 247, 252, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
.dock__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  max-width: 520px;
  margin: 0 auto;
}
.dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-bottom: 2px;
}
.dots__item {
  width: 8px;
  height: 8px;
  padding: 0;
  border: 0;
  border-radius: 999px;
  background: #c7d2e0;
  cursor: pointer;
  transition: width 0.35s var(--ease), background 0.35s ease;
}
.dots__item--active {
  width: 28px;
  background: var(--primary);
}
.cta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 52px;
  border-radius: 16px;
  font-family: inherit;
  font-size: 15px;
  font-weight: 700;
  transition: transform 0.15s ease, background 0.2s ease;
}
.cta:active {
  transform: scale(0.98);
}
.cta ion-icon {
  font-size: 18px;
}
.cta--primary {
  border: 0;
  background: linear-gradient(135deg, #0f5cad, var(--primary));
  box-shadow: 0 10px 20px -10px rgba(11, 74, 143, 0.7);
  color: #fff;
}
.cta--outline {
  border: 1.5px solid var(--primary);
  background: #fff;
  color: var(--primary);
}
.cta--outline:active {
  background: #eef4fc;
}
.guest {
  padding: 6px 10px;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  color: #334155;
}

.cta,
.guest {
  cursor: pointer;
}
.cta:focus-visible,
.guest:focus-visible,
.dots__item:focus-visible {
  outline: 2px solid #2f7be0;
  outline-offset: 2px;
}

/* ---------- Animasi ringan ---------- */
.stage:not(.is-in) .rise {
  opacity: 0;
}
.is-in .rise {
  animation: rise 0.55s var(--ease) backwards;
  animation-delay: calc(var(--i, 0) * 70ms);
}
/* piagam melayang pelan */
.is-in .award {
  animation: float 5s ease-in-out 0.8s infinite;
}
.is-in .award::after {
  animation: shine 1.4s ease-out 0.7s both;
}
.is-in .award__seal {
  animation: pop 0.5s var(--ease) 0.45s both;
}
.is-in .score__badge {
  animation: pop 0.5s var(--ease) 1.4s both;
}
.cta__arrow {
  animation: nudge 2.6s ease-in-out 1.2s infinite;
}

@keyframes rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
}
@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}
@keyframes shine {
  from { transform: translateX(-110%); }
  to { transform: translateX(110%); }
}
@keyframes pop {
  0% { opacity: 0; transform: scale(0.6); }
  70% { transform: scale(1.06); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes nudge {
  0%, 60%, 100% { transform: translateX(0); }
  75% { transform: translateX(4px); }
}

@media (prefers-reduced-motion: reduce) {
  .stage:not(.is-in) .rise { opacity: 1; }
  .is-in .rise,
  .is-in .award,
  .is-in .award::after,
  .is-in .award__seal,
  .is-in .score__badge,
  .cta__arrow { animation: none !important; }
}
</style>