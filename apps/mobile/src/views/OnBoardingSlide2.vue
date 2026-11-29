<template>
  <ion-page class="page">
    <ion-content :fullscreen="true" class="content">
      <div
        class="onb stage"
        :class="{ 'is-in': entered }"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
      >
        <!-- Header (logo sama dengan slide 1) -->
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
          <button class="skip" type="button" @click="skip">Lewati</button>
        </header>

        <!-- Kartu pratinjau -->
        <section class="preview rise" style="--i: 1">
          <div class="chips">
            <span
              v-for="(c, i) in fileChips"
              :key="c.ext"
              class="chip"
              :class="'chip--' + c.tone"
              :style="{ '--d': i }"
            >
              <b>{{ c.ext }}</b>
              <small>{{ c.label }}</small>
            </span>
            <span class="chip chip--ssl" style="--d: 3">
              <ion-icon :icon="lockClosedOutline" />
              <small>Enkripsi<br />SSL</small>
            </span>
          </div>

          <div class="upload">
            <div class="upload__row">
              <span><ion-icon :icon="cloudUploadOutline" /> Mengunggah berkas</span>
              <b>100%</b>
            </div>
            <div class="upload__track"><i class="upload__bar"></i></div>
          </div>

          <div class="teacher">
            <div class="teacher__avatar"><ion-icon :icon="bookOutline" /></div>
            <div class="teacher__info">
              <strong>Drs. Mott Versteppen, S.T</strong>
              <span>Guru Pembimbing • SMAIN 7</span>
            </div>
            <span class="teacher__badge"><i></i>NUPTK Sah</span>
          </div>
        </section>

        <!-- Teks -->
        <section class="copy rise" style="--i: 2">
          <span class="step">
            <ion-icon :icon="checkmarkCircle" />
            Langkah {{ current }} dari {{ total }} • Kurasi &amp; Validasi
          </span>
          <h1 class="copy__title">
            Unggah Karya Praktis
            <span>Bersama Pembimbing</span>
          </h1>
          <p class="copy__desc">
            Kirim video sinopsis, naskah inovasi, dan portofolio dengan supervisi guru Anda. Berkas otomatis
            terverifikasi sebelum masuk ke meja dewan juri Dikda Sulut.
          </p>
        </section>

        <!-- Fitur -->
        <div class="features">
          <div class="feature rise" style="--i: 3">
            <span class="feature__icon"><ion-icon :icon="shieldCheckmarkOutline" /></span>
            <div class="feature__text">
              <strong>Validasi Otomatis Pra-Submit</strong>
              <span>Mencegah kesalahan format berkas, kuota file, atau legalitas yang tidak lengkap.</span>
            </div>
          </div>

          <div class="feature rise" style="--i: 4">
            <span class="feature__icon"><ion-icon :icon="notificationsOutline" /></span>
            <div class="feature__text">
              <strong>Status &amp; Catatan Revisi Real-Time</strong>
              <span>Dapatkan arahan perbaikan langsung dari pembimbing via notifikasi sistem.</span>
            </div>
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

          <button class="cta rise" style="--i: 5" type="button" @click="next">
            Lanjut ({{ current }}/{{ total }})
            <ion-icon class="cta__arrow" :icon="arrowForwardOutline" />
          </button>

          <button class="back rise" style="--i: 6" type="button" @click="prev">
            <ion-icon :icon="arrowBackOutline" />
            Kembali ke Slide 1
          </button>
        </div>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { IonPage, IonContent, IonFooter, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import {
  checkmarkCircle,
  cloudUploadOutline,
  lockClosedOutline,
  bookOutline,
  shieldCheckmarkOutline,
  notificationsOutline,
  arrowForwardOutline,
  arrowBackOutline,
} from 'ionicons/icons';
import { useOnboarding } from '../composables/useOnboarding';

const { total, current, next, prev, skip, goTo, onTouchStart, onTouchEnd } = useOnboarding(2);

const fileChips = [
  { ext: 'MP4', label: 'Video', tone: 'blue' },
  { ext: 'PDF', label: 'Naskah', tone: 'blue' },
  { ext: 'ZIP', label: 'Data', tone: 'grey' },
];

const entered = ref(false);
const play = () => {
  entered.value = false;
  requestAnimationFrame(() => requestAnimationFrame(() => (entered.value = true)));
};
onMounted(play);
onIonViewWillEnter(play);
</script>

<style scoped>
/* ---------- Token ---------- */
.page {
  --primary: #0b4a8f;
  --primary-2: #1565c0;
  --primary-soft: #dce8f8;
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
.skip {
  height: 34px;
  padding: 0 14px;
  border: 0;
  border-radius: 999px;
  background: rgba(11, 74, 143, 0.08);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  color: var(--primary);
}
.skip:active {
  background: rgba(11, 74, 143, 0.16);
}

/* ---------- Kartu pratinjau ---------- */
.preview {
  padding: 16px;
  border: 1px solid #d6e0ee;
  border-radius: 22px;
  background: linear-gradient(180deg, #ffffff 0%, #f2f7fe 100%);
  box-shadow: 0 16px 32px -22px rgba(11, 74, 143, 0.55);
}
.chips {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.chip {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  height: 52px;
  border-radius: 12px;
  text-align: center;
  line-height: 1.15;
}
.chip b {
  font-size: 13px;
  font-weight: 800;
}
.chip small {
  font-size: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  opacity: 0.85;
}
.chip--blue {
  background: linear-gradient(160deg, #1e6fc0, #0f539b);
  color: #fff;
}
.chip--grey {
  background: #eceff3;
  color: #334155;
}
.chip--ssl {
  border: 1px dashed #b9cbe3;
  background: #fff;
  color: var(--primary);
}
.chip--ssl ion-icon {
  font-size: 16px;
}
.chip--ssl small {
  color: #334155;
  text-transform: none;
  letter-spacing: 0;
}

/* Bar unggah */
.upload {
  margin-top: 14px;
}
.upload__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11.5px;
  font-weight: 600;
  color: #475569;
}
.upload__row span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.upload__row ion-icon {
  font-size: 15px;
  color: var(--primary);
}
.upload__row b {
  font-weight: 800;
  color: var(--primary);
}
.upload__track {
  height: 6px;
  margin-top: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: #dde6f2;
}
.upload__bar {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #2f7be0, var(--primary));
  transform-origin: left;
}

/* Guru pembimbing */
.teacher {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #fff;
}
.teacher__avatar {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex: none;
  border-radius: 50%;
  background: linear-gradient(140deg, #c8dbf5, #9fbfe9);
  font-size: 21px;
  color: #12356a;
}
.teacher__info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding-right: 80px;
}
.teacher__info strong {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.25;
}
.teacher__info span {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}
.teacher__badge {
  position: absolute;
  top: 50%;
  right: 12px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid #b5e3c6;
  border-radius: 999px;
  background: #e5f7ec;
  font-size: 10.5px;
  font-weight: 700;
  color: #1b8a45;
  transform: translateY(-50%);
}
.teacher__badge i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #22a559;
}

/* ---------- Teks ---------- */
.step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 999px;
  background: var(--primary-soft);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--primary);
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
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.feature {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #fff;
}
.feature__icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 12px;
  background: var(--primary-soft);
  font-size: 19px;
  color: var(--primary);
}
.feature__text strong {
  display: block;
  font-size: 13.5px;
  font-weight: 800;
  line-height: 1.3;
}
.feature__text span {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.5;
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
  gap: 12px;
  max-width: 520px;
  margin: 0 auto;
}
.dots {
  display: flex;
  justify-content: center;
  gap: 6px;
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
  border: 0;
  border-radius: 16px;
  background: linear-gradient(135deg, #0f5cad, var(--primary));
  box-shadow: 0 10px 20px -10px rgba(11, 74, 143, 0.7);
  font-family: inherit;
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  transition: transform 0.15s ease;
}
.cta:active {
  transform: scale(0.98);
}
.cta__arrow {
  font-size: 18px;
}
.back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border: 0;
  border-radius: 10px;
  background: none;
  font-family: inherit;
  font-size: 12.5px;
  font-weight: 600;
  color: #475569;
  transition: background 0.2s ease;
}
.back:active {
  background: rgba(15, 23, 42, 0.06);
}

.skip,
.cta,
.back {
  cursor: pointer;
}
.skip:focus-visible,
.cta:focus-visible,
.back:focus-visible,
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
/* chip muncul berurutan */
.is-in .chip {
  animation: pop 0.45s var(--ease) both;
  animation-delay: calc(0.2s + var(--d, 0) * 80ms);
}
/* bar unggah terisi */
.is-in .upload__bar {
  animation: fill 1.2s var(--ease) 0.45s both;
}
/* titik status NUPTK berdenyut */
.teacher__badge i {
  animation: pulse 2s ease-out infinite;
}
.cta__arrow {
  animation: nudge 2.6s ease-in-out 1.2s infinite;
}

@keyframes rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
}
@keyframes pop {
  from { opacity: 0; transform: scale(0.85); }
  to { opacity: 1; transform: none; }
}
@keyframes fill {
  from { transform: scaleX(0); }
  to { transform: scaleX(1); }
}
@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(34, 165, 89, 0.5); }
  70%, 100% { box-shadow: 0 0 0 6px rgba(34, 165, 89, 0); }
}
@keyframes nudge {
  0%, 60%, 100% { transform: translateX(0); }
  75% { transform: translateX(4px); }
}

@media (prefers-reduced-motion: reduce) {
  .stage:not(.is-in) .rise { opacity: 1; }
  .is-in .rise,
  .is-in .chip,
  .is-in .upload__bar,
  .teacher__badge i,
  .cta__arrow { animation: none !important; }
}
</style>