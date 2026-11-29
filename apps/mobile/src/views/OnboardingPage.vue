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
          <button class="skip" type="button" @click="skip">Lewati</button>
        </header>

        <!-- Hero -->
        <section class="hero rise" style="--i: 1">
          <img class="hero__img" :src="slide.image" :alt="slide.imageAlt" />
          <div class="hero__shade"></div>

          <span class="hero__pill">
            <ion-icon :icon="schoolOutline" />
            {{ slide.level }}
          </span>

          <div class="hero__meta">
            <span class="hero__loc">
              <ion-icon :icon="locationOutline" />
              {{ slide.location }}
            </span>
            <span class="hero__season">{{ slide.season }}</span>
          </div>
        </section>

        <!-- Cabang lomba -->
        <ul class="chips">
          <li
            v-for="(c, i) in slide.competitions"
            :key="c.label"
            class="chip rise"
            :style="{ '--i': 2 + i }"
          >
            <span class="chip__icon"><ion-icon :icon="c.icon" /></span>
            <span class="chip__label">{{ c.label }}</span>
          </li>
        </ul>

        <!-- Teks -->
        <section class="copy rise" style="--i: 4">
          <span class="step">
            <ion-icon :icon="flagOutline" />
            Langkah {{ current }} dari {{ total }} • {{ slide.step }}
          </span>
          <h1 class="copy__title">
            {{ slide.title }}
            <span>{{ slide.titleAccent }}</span>
          </h1>
          <p class="copy__desc">{{ slide.description }}</p>
        </section>

        <!-- Fitur -->
        <div class="features">
          <div
            v-for="(f, i) in slide.features"
            :key="f.title"
            class="feature rise"
            :style="{ '--i': 5 + i }"
          >
            <span class="feature__icon" :class="f.iconClass"><ion-icon :icon="f.icon" /></span>
            <div class="feature__text">
              <strong>{{ f.title }}</strong>
              <span>{{ f.subtitle }}</span>
            </div>
          </div>
        </div>

        <p class="org rise" style="--i: 7">
          <ion-icon :icon="businessOutline" />
          Dinas Pendidikan Daerah Provinsi Sulawesi Utara
        </p>
      </div>
    </ion-content>

    <!-- Dock bawah -->
    <ion-footer class="ion-no-border">
      <div class="dock stage" :class="{ 'is-in': entered }">
        <div class="dock__inner">
          <div class="dots rise" style="--i: 6" role="tablist" aria-label="Halaman pengenalan">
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

          <button class="cta rise" style="--i: 7" type="button" @click="next">
            Lanjut ({{ current }}/{{ total }})
            <ion-icon class="cta__arrow" :icon="arrowForwardOutline" />
          </button>
        </div>
      </div>
    </ion-footer>
  </ion-page>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { IonPage, IonContent, IonFooter, IonIcon, onIonViewWillEnter } from '@ionic/vue';
import { useOnboarding } from '../composables/useOnboarding';
import {
  schoolOutline,
  locationOutline,
  flagOutline,
  arrowForwardOutline,
  businessOutline,
  checkmarkCircle,
  documentTextOutline,
  musicalNotesOutline,
  footballOutline,
} from 'ionicons/icons';

const { total, current, next, skip, goTo, onTouchStart, onTouchEnd } = useOnboarding(1);

// Animasi masuk diputar ulang setiap kali halaman ditampilkan (termasuk saat kembali).
const entered = ref(false);
const play = () => {
  entered.value = false;
  requestAnimationFrame(() => requestAnimationFrame(() => (entered.value = true)));
};
onMounted(play);
onIonViewWillEnter(play);

const slides = [
  {
    image: '/assets/onboarding/slide-1.jpg',
    imageAlt: 'Siswa di puncak gunung Sulawesi Utara',
    level: 'Jenjang SMA • SMK',
    location: '15 Kab/Kota Sulawesi Utara',
    season: '2026/2027',
    competitions: [
      { label: 'FLS3N', icon: musicalNotesOutline },
      { label: 'O2SN', icon: footballOutline },
    ],
    step: 'Temukan Kompetisi',
    title: 'Panggung Talenta Pelajar',
    titleAccent: 'Sulawesi Utara',
    description:
      'Jelajahi puluhan cabang lomba seni, teknologi, sains, dan vokasi tingkat daerah hingga nasional secara resmi dan terpadu.',
    features: [
      { title: 'Sinkron Dapodik', subtitle: 'Validasi NISN instan', icon: checkmarkCircle, iconClass: 'is-blue' },
      { title: 'Juknis Resmi', subtitle: 'Panduan terbuka', icon: documentTextOutline, iconClass: 'is-slate' },
    ],
  },
];

const slide = slides[0];
</script>

<style scoped>
/* ---------- Token ---------- */
.page {
  --primary: #0b4a8f;
  --primary-2: #1565c0;
  --primary-soft: #dce8f8;
  --ink: #0f172a;
  --ink-2: #334155;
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
  gap: 16px;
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
  transition: background 0.2s ease;
}
.skip:active {
  background: rgba(11, 74, 143, 0.16);
}

/* ---------- Hero ---------- */
.hero {
  position: relative;
  height: clamp(200px, 56vw, 270px);
  overflow: hidden;
  border-radius: 22px;
  background: linear-gradient(135deg, #6f93bd, #2f5f99);
  box-shadow: 0 16px 32px -18px rgba(11, 74, 143, 0.6);
}
.hero__img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.hero__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(0, 0, 0, 0.28) 0%, transparent 32%, transparent 58%, rgba(0, 0, 0, 0.6) 100%);
}
.hero__pill {
  position: absolute;
  top: 12px;
  left: 12px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  font-size: 11px;
  font-weight: 700;
  color: #fff;
}
.hero__meta {
  position: absolute;
  right: 14px;
  bottom: 12px;
  left: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #fff;
}
.hero__loc {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.hero__season {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

/* ---------- Chip lomba ---------- */
.chips {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.chip {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
}
.chip__icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  flex: none;
  border-radius: 12px;
  background: var(--primary-soft);
  font-size: 20px;
  color: var(--primary);
}
.chip__label {
  font-size: 15px;
  font-weight: 800;
  color: var(--ink);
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
  color: var(--ink);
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
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: #fff;
}
.feature__icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  flex: none;
  border-radius: 10px;
  font-size: 18px;
}
.feature__icon.is-blue {
  background: var(--primary-soft);
  color: var(--primary);
}
.feature__icon.is-slate {
  background: #eef1f5;
  color: #475569;
}
.feature__text strong {
  display: block;
  font-size: 12.5px;
  font-weight: 800;
  line-height: 1.25;
}
.feature__text span {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: var(--muted);
}

.org {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin: auto 0 0;
  padding-top: 4px;
  font-size: 11px;
  text-align: center;
  color: var(--muted);
}

/* ---------- Dock ---------- */
.dock {
  padding: 12px 20px calc(env(safe-area-inset-bottom, 0px) + 14px);
  border-top: 1px solid var(--line);
  background: rgba(244, 247, 252, 0.92);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
.dock__inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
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
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.cta:active {
  transform: scale(0.98);
  box-shadow: 0 6px 14px -8px rgba(11, 74, 143, 0.7);
}
.cta__arrow {
  font-size: 18px;
}

.cta,
.skip {
  cursor: pointer;
}
.cta:focus-visible,
.skip:focus-visible,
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
.is-in .hero__img {
  animation: zoom 7s ease-out both;
}
.is-in .chip__icon {
  animation: pop 0.5s var(--ease) both;
  animation-delay: 0.3s;
}
.cta__arrow {
  animation: nudge 2.6s ease-in-out 1.2s infinite;
}

@keyframes rise {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: none; }
}
@keyframes zoom {
  from { transform: scale(1.08); }
  to { transform: scale(1); }
}
@keyframes pop {
  from { transform: scale(0.6); }
  to { transform: scale(1); }
}
@keyframes nudge {
  0%, 60%, 100% { transform: translateX(0); }
  75% { transform: translateX(4px); }
}

@media (prefers-reduced-motion: reduce) {
  .stage:not(.is-in) .rise { opacity: 1; }
  .is-in .rise,
  .is-in .hero__img,
  .is-in .chip__icon,
  .cta__arrow { animation: none !important; }
}
</style>