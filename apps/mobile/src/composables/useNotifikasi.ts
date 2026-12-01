/**
 * State notifikasi bersama untuk semua peran.
 *
 * - `belumDibaca` dipakai untuk titik merah di tombol lonceng (lewat kelas `sk-ada-notif` di <html>,
 *   sehingga semua halaman ikut tanpa perlu diubah satu per satu).
 * - Notifikasi baru datang secara realtime; muncul toast singkat di bagian atas.
 */
import { computed, ref } from 'vue';
import { toastController } from '@ionic/vue';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import router from '../router';
import { dengarkanNotifikasi, hitungBelumDibaca, type Notifikasi } from '../services/notifikasiService';

const belumDibaca = ref(0);
/** Notifikasi baru yang datang lewat realtime (halaman Notifikasi menggabungkannya). */
const masukBaru = ref<Notifikasi[]>([]);

let kanal: RealtimeChannel | null = null;
let terpasang = false;

function sinkronKelas() {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('sk-ada-notif', belumDibaca.value > 0);
  document.documentElement.style.setProperty('--sk-jumlah-notif', `"${belumDibaca.value > 99 ? '99+' : belumDibaca.value}"`);
}

async function segarkanJumlah() {
  belumDibaca.value = await hitungBelumDibaca();
  sinkronKelas();
}

async function tampilkanToast(n: Notifikasi) {
  try {
    const t = await toastController.create({
      message: n.judul,
      duration: 3200,
      position: 'top',
      cssClass: ['sk-toast', 'sk-toast--primary'],
      icon: undefined,
      buttons: [{ text: 'Lihat', role: 'info', handler: () => { void router.push('/notifikasi'); } }],
    });
    await t.present();
  } catch {
    /* toast gagal: abaikan */
  }
}

function mulaiDengar() {
  if (kanal) return;
  kanal = dengarkanNotifikasi(
    (n) => {
      masukBaru.value = [n, ...masukBaru.value].slice(0, 20);
      belumDibaca.value += 1;
      sinkronKelas();
      navigator.vibrate?.(12);
      void tampilkanToast(n);
    },
    () => void segarkanJumlah(),
  );
}

async function berhentiDengar() {
  if (kanal) await supabase.removeChannel(kanal);
  kanal = null;
  masukBaru.value = [];
  belumDibaca.value = 0;
  sinkronKelas();
}

/** Pasang sekali di main.js: ikuti status login. */
export function pasangNotifikasi() {
  if (terpasang) return;
  terpasang = true;
  supabase.auth.onAuthStateChange((event, sesi) => {
    if (!sesi) {
      void berhentiDengar();
      return;
    }
    if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
      // Ditunda sedikit agar tidak bersaing dengan pemuatan halaman pertama.
      setTimeout(() => {
        void segarkanJumlah();
        mulaiDengar();
      }, 400);
    }
  });
  // Saat aplikasi kembali dibuka, segarkan jumlahnya.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && kanal) void segarkanJumlah();
  });
}

export function useNotifikasi() {
  return {
    belumDibaca: computed(() => belumDibaca.value),
    masukBaru,
    segarkanJumlah,
    /** Dipanggil halaman setelah menandai dibaca agar titik merah langsung hilang. */
    setBelumDibaca(n: number) {
      belumDibaca.value = Math.max(0, n);
      sinkronKelas();
    },
  };
}
