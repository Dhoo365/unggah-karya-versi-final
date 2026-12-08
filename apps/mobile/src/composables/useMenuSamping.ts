/**
 * Menu samping (dibuka dari avatar di pojok kanan atas) — satu pola untuk semua peran.
 *
 * - `AvatarAkun` menampilkan inisial akun dan membuka menu.
 * - `MenuSamping` (dipasang sekali di App.vue) berisi kartu profil + navigasi lengkap per peran.
 * - Profil ringkas tiap peran dimuat sekali lalu disimpan; dibersihkan saat keluar.
 */
import { nextTick, reactive } from 'vue';
import { supabase } from '../lib/supabase';
import { ambilAkunAdmin } from '../services/adminService';
import { ambilAkunSiswa } from '../services/siswaService';
import { ambilAkunGuru } from '../services/guruService';
import { ambilAkunJuri } from '../services/juriService';
import { ambilAkunPimpinan } from '../services/pimpinanService';

export type PeranMenu = 'admin' | 'siswa' | 'guru' | 'juri' | 'pimpinan';

export interface ProfilMenu {
  nama: string;
  sub: string;
  data: { label: string; nilai: string }[];
}

export const menuSamping = reactive({
  peran: null as PeranMenu | null,
  terbuka: false,
  /** Avatar ditekan: MenuSamping langsung membuka halaman profil (tanpa membuka laci). */
  keProfil: false,
});

const profil = reactive<Record<PeranMenu, ProfilMenu | null>>({
  admin: null, siswa: null, guru: null, juri: null, pimpinan: null,
});
const sedangMuat = new Set<PeranMenu>();

const bersih = (d: { label: string; nilai: string | null | undefined }[]) =>
  d.filter((x): x is { label: string; nilai: string } => !!x.nilai);

const PEMUAT: Record<PeranMenu, () => Promise<ProfilMenu>> = {
  async admin() {
    const a = await ambilAkunAdmin();
    return { nama: a.nama, sub: a.unit || 'Admin SIKARYA • Dikda Sulut', data: bersih([{ label: 'NIP / ID', nilai: a.nomor }, { label: 'Email', nilai: a.email }]) };
  },
  async siswa() {
    const a = await ambilAkunSiswa();
    return {
      nama: a.nama,
      sub: a.sekolah || 'Siswa • Kota Manado',
      data: bersih([{ label: 'NISN', nilai: a.nisn }, { label: 'Kelas', nilai: [a.jenjang, a.kelas].filter(Boolean).join(' ') }]),
    };
  },
  async guru() {
    const a = await ambilAkunGuru();
    return {
      nama: a.nama,
      sub: a.sekolah || 'Guru Pembimbing',
      data: bersih([{ label: 'NUPTK', nilai: a.nuptk }, { label: 'Mapel', nilai: a.mapel }]),
    };
  },
  async juri() {
    const a = await ambilAkunJuri();
    return {
      nama: a.nama,
      sub: a.instansi || 'Dewan Juri',
      data: bersih([{ label: 'ID Juri', nilai: a.nomor }, { label: 'Keahlian', nilai: a.bidangKeahlian }]),
    };
  },
  async pimpinan() {
    const a = await ambilAkunPimpinan();
    return {
      nama: a.nama,
      sub: a.jabatan || a.unit || 'Pimpinan Dikda Sulut',
      data: bersih([{ label: 'NIP', nilai: a.nomor }, { label: 'Unit', nilai: a.unit }]),
    };
  },
};

export function muatProfilMenu(peran: PeranMenu, paksa = false) {
  if ((profil[peran] && !paksa) || sedangMuat.has(peran)) return;
  sedangMuat.add(peran);
  PEMUAT[peran]()
    .then((p) => (profil[peran] = p))
    .catch(() => {
      /* belum masuk / bukan peran ini: biarkan kosong */
    })
    .finally(() => sedangMuat.delete(peran));
}

export const profilMenu = (peran: PeranMenu) => profil[peran];

export const inisialNama = (nama: string) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof|Hj?)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

export function bukaMenuSamping(peran: PeranMenu) {
  muatProfilMenu(peran, true);
  if (menuSamping.peran !== peran) {
    menuSamping.terbuka = false;
    menuSamping.peran = peran;
  }
  void nextTick(() => (menuSamping.terbuka = true));
}

/** Avatar pojok kanan: langsung ke halaman profil peran ini. */
export function bukaProfilAkun(peran: PeranMenu) {
  menuSamping.terbuka = false;
  menuSamping.peran = peran;
  menuSamping.keProfil = true;
}

export function tutupMenuSamping() {
  menuSamping.terbuka = false;
}

// Keluar: tutup menu dan lupakan profil yang tersimpan.
supabase.auth.onAuthStateChange((event) => {
  if (event !== 'SIGNED_OUT') return;
  menuSamping.terbuka = false;
  (Object.keys(profil) as PeranMenu[]).forEach((k) => (profil[k] = null));
});
