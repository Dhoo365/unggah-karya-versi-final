/**
 * Login tunggal untuk semua peran: cukup nomor induk + kata sandi.
 *   Siswa → NISN (10 digit) • Guru → NUPTK (16 digit) • Admin/Juri/Pimpinan → NIP / ID petugas.
 * Server (`auth-nisn`, jenis 'otomatis') mendeteksi peran dan mengembalikannya bersama sesi.
 * Bila fungsi server versi lama masih aktif, aplikasi mencoba tiap peran sesuai format nomor.
 */
import { panggilFungsi, pasangSesi, PesanError, supabase } from '../lib/supabase';
import { ambilAkunSiswa, loginSiswa, kirimResetSandi as resetSiswa } from './siswaService';
import { ambilAkunGuru, loginGuru, kirimResetSandiGuru } from './guruService';
import { ambilAkunAdmin, loginAdmin, kirimResetSandiAdmin } from './adminService';
import { namaJuriSaya, loginJuri, kirimResetSandi as resetJuri } from './juriService';
import { ambilAkunPimpinan, loginPimpinan, kirimResetSandiPimpinan } from './pimpinanService';
import { TUJUAN_STATUS } from '../composables/useSiswaAksi';
import { GURU_ROUTES } from '../composables/useGuruAksi';

export type Peran = 'siswa' | 'guru' | 'admin' | 'juri' | 'pimpinan';

export const LABEL_PERAN: Record<Peran, string> = {
  siswa: 'Siswa', guru: 'Guru Pembimbing', admin: 'Admin Dikda', juri: 'Dewan Juri', pimpinan: 'Pimpinan',
};

const TUJUAN_GURU = {
  disetujui: GURU_ROUTES.beranda,
  menunggu: GURU_ROUTES.statusMenunggu,
  perbaikan: GURU_ROUTES.statusPerbaikan,
  ditolak: GURU_ROUTES.statusDitolak,
} as const;

export const rapikanNomor = (v: string) => v.trim().replace(/\s+/g, '').toUpperCase();

/** Tujuan halaman setelah sesi terpasang (sekaligus memastikan akun sesuai perannya). */
async function tujuanPeran(peran: Peran): Promise<{ tujuan: string; nama: string; aktif: boolean }> {
  try {
    switch (peran) {
      case 'siswa': {
        const a = await ambilAkunSiswa();
        return { tujuan: TUJUAN_STATUS[a.status], nama: a.nama, aktif: a.status === 'aktif' };
      }
      case 'guru': {
        const a = await ambilAkunGuru();
        return { tujuan: TUJUAN_GURU[a.status], nama: a.nama, aktif: a.status === 'disetujui' };
      }
      case 'admin':
        return { tujuan: '/beranda', nama: (await ambilAkunAdmin()).nama, aktif: true };
      case 'juri':
        return { tujuan: '/berandajuri', nama: await namaJuriSaya(), aktif: true };
      default:
        return { tujuan: '/eksekutif', nama: (await ambilAkunPimpinan()).nama, aktif: true };
    }
  } catch (e) {
    await supabase.auth.signOut();
    throw e;
  }
}

/** Cadangan bila Edge Function belum mendukung mode otomatis: coba peran sesuai format nomor. */
async function masukCadangan(nomor: string, sandi: string): Promise<Peran> {
  if (/^\d{10}$/.test(nomor)) { await loginSiswa(nomor, sandi); return 'siswa'; }
  if (/^\d{16}$/.test(nomor)) {
    try { await loginGuru(nomor, sandi); return 'guru'; } catch (e) { if (!/salah/i.test(String((e as Error).message))) throw e; }
  }
  const coba: [Peran, () => Promise<unknown>][] = [
    ['admin', () => loginAdmin(nomor, sandi, '')],
    ['juri', () => loginJuri(nomor, sandi)],
    ['pimpinan', () => loginPimpinan(nomor, sandi)],
  ];
  for (const [peran, fn] of coba) {
    try { await fn(); return peran; } catch (e) {
      // "salah" / "bukan akun ..." → coba peran berikutnya; galat lain (mis. dinonaktifkan) dihentikan.
      if (!/salah|bukan akun|tidak valid/i.test(String((e as Error).message))) throw e;
    }
  }
  throw new PesanError('Nomor induk atau kata sandi salah.');
}

export async function masuk(nomorMentah: string, sandi: string) {
  const nomor = rapikanNomor(nomorMentah);
  let peran: Peran;
  try {
    const r = await panggilFungsi<{ access_token: string; refresh_token: string; peran?: Peran }>('auth-nisn', {
      aksi: 'login', jenis: 'otomatis', nomor, password: sandi,
    });
    await pasangSesi(r);
    // Server lama memperlakukan permintaan sebagai login siswa (tanpa field peran).
    peran = r.peran ?? 'siswa';
  } catch (e) {
    const pesan = String((e as Error).message ?? '');
    if (!/NISN harus/i.test(pesan)) throw e; // server baru: pesan galat apa adanya
    peran = await masukCadangan(nomor, sandi);
  }
  return { peran, ...(await tujuanPeran(peran)) };
}

/** Lupa sandi: tautan dikirim ke email akun yang memakai nomor ini (peran apa pun). */
export async function lupaSandi(nomorMentah: string) {
  const nomor = rapikanNomor(nomorMentah);
  try {
    await panggilFungsi('auth-nisn', { aksi: 'lupa-sandi', jenis: 'otomatis', nomor, asal: window.location.origin });
  } catch (e) {
    if (!/NISN harus/i.test(String((e as Error).message ?? ''))) throw e;
    if (/^\d{10}$/.test(nomor)) await resetSiswa(nomor);
    else if (/^\d{16}$/.test(nomor)) await kirimResetSandiGuru(nomor);
    else await Promise.allSettled([kirimResetSandiAdmin(nomor), resetJuri(nomor), kirimResetSandiPimpinan(nomor)]);
  }
  return { ok: true };
}
