import { ref } from 'vue';
import { onIonViewWillEnter } from '@ionic/vue';
import { ambilAkunGuru, type AkunGuru } from '../services/guruService';
import { supabase } from '../lib/supabase';

/** Akun guru yang login, dibagi ke semua halaman guru (dimuat sekali, lalu di-cache). */
const akun = ref<AkunGuru | null>(null);
let memuat: Promise<AkunGuru | null> | null = null;

// Kosongkan cache saat keluar / berganti akun.
supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT' || event === 'SIGNED_IN') {
    akun.value = null;
    memuat = null;
  }
});

export async function muatAkunGuru(paksa = false): Promise<AkunGuru | null> {
  if (akun.value && !paksa) return akun.value;
  if (!memuat || paksa) {
    memuat = ambilAkunGuru()
      .then((a) => (akun.value = a))
      .catch((e) => {
        console.error(e);
        memuat = null;
        return null;
      });
  }
  return memuat;
}

/** Tahun ajaran berjalan (Juli–Juni), mis. "2026/2027". */
export function tahunAjaran(d = new Date()) {
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
}

/** Pakai di halaman guru: `const { akun } = useAkunGuru();` lalu `{{ akun?.sekolah }}`. */
export function useAkunGuru() {
  onIonViewWillEnter(() => {
    muatAkunGuru();
  });
  return { akun, muatAkunGuru, tahunAjaran: tahunAjaran() };
}
