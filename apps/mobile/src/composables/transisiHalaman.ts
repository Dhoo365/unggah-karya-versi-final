/**
 * Transisi halaman SIKARYA (dipasang global di main.ts lewat IonicVue `navAnimation`).
 *
 * Ringan: hanya transform & opacity (dikerjakan GPU), durasi pendek, dan
 * maksimal beberapa blok isi yang ikut "naik" bertahap. Mode "kurangi gerakan" dihormati.
 */
import { createAnimation } from '@ionic/vue';
import type { Animation } from '@ionic/vue';

const kurangiGerak = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const HALUS = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

/** Blok isi utama halaman yang ikut muncul bertahap (dibatasi agar tetap ringan). */
const SELEKTOR_ISI = [
  'ion-content > * > section',
  'ion-content > * > header',
  'ion-content > * > * > section',
  'ion-content > * > main > *',
  'ion-content > * > .body > *',
].join(', ');
const MAKS_BLOK = 6;

function isiBertahap(halaman: HTMLElement, jeda = 60): Animation[] {
  const blok = Array.from(halaman.querySelectorAll<HTMLElement>(SELEKTOR_ISI))
    // Hanya blok yang terlihat di layar pertama.
    .filter((el) => el.offsetParent !== null && el.getBoundingClientRect().top < window.innerHeight)
    .slice(0, MAKS_BLOK);
  return blok.map((el, i) =>
    createAnimation()
      .addElement(el)
      .delay(jeda + i * 45)
      .duration(340)
      .fill('both')
      .easing(HALUS)
      .fromTo('opacity', '0', '1')
      .fromTo('transform', 'translateY(14px)', 'translateY(0)')
      // Bersihkan gaya sisa agar tidak mengganggu CSS halaman.
      .afterClearStyles(['opacity', 'transform']),
  );
}

interface OpsiTransisi {
  enteringEl: HTMLElement;
  leavingEl?: HTMLElement;
  direction?: 'forward' | 'back' | 'root' | string;
}

/** Pindah halaman biasa (maju / kembali): geser pendek + pudar. */
export function transisiHalaman(_base: HTMLElement, opts: OpsiTransisi): Animation {
  const kembali = opts.direction === 'back';
  const induk = createAnimation().duration(kurangiGerak() ? 1 : 300).easing(HALUS);

  const masuk = createAnimation()
    .addElement(opts.enteringEl)
    .beforeRemoveClass('ion-page-invisible')
    .fromTo('opacity', '0', '1')
    .fromTo('transform', `translateX(${kembali ? -28 : 28}px)`, 'translateX(0)')
    .afterClearStyles(['transform']);
  induk.addAnimation(masuk);

  if (opts.leavingEl) {
    induk.addAnimation(
      createAnimation()
        .addElement(opts.leavingEl)
        .fromTo('opacity', '1', '0')
        .fromTo('transform', 'translateX(0)', `translateX(${kembali ? 28 : -20}px)`)
        .afterClearStyles(['opacity', 'transform']),
    );
  }

  if (!kurangiGerak() && !kembali) induk.addAnimation(isiBertahap(opts.enteringEl));
  return induk;
}

/** Pindah antar-tab: pudar silang singkat tanpa geser, isi naik bertahap. */
export function transisiTab(_base: HTMLElement, opts: OpsiTransisi): Animation {
  const induk = createAnimation().duration(kurangiGerak() ? 1 : 220).easing(HALUS);
  induk.addAnimation(
    createAnimation()
      .addElement(opts.enteringEl)
      .beforeRemoveClass('ion-page-invisible')
      .fromTo('opacity', '0', '1'),
  );
  if (opts.leavingEl) {
    induk.addAnimation(
      createAnimation().addElement(opts.leavingEl).fromTo('opacity', '1', '0').afterClearStyles(['opacity']),
    );
  }
  if (!kurangiGerak()) induk.addAnimation(isiBertahap(opts.enteringEl, 20));
  return induk;
}
