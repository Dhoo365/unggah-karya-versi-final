import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const kunci = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !kunci) {
  throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi di apps/mobile/.env');
}

// Tautan undangan akun (juri) membawa `#...type=invite`; dibaca sebelum klien menghapus hash URL.
const dariUndangan = typeof window !== 'undefined' && /(^|[#&])type=invite(&|$)/.test(window.location.hash);

export const supabase = createClient(url, kunci, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

/*
 * Mode pemulihan sandi: aktif saat pengguna membuka tautan "lupa kata sandi" atau
 * tautan undangan akun dari email.
 * Pada mode ini kata sandi lama tidak diminta.
 */
const KUNCI_PEMULIHAN = 'sikarya_pemulihan_sandi';
if (dariUndangan) {
  try {
    sessionStorage.setItem(KUNCI_PEMULIHAN, '1');
  } catch {
    /* storage tidak tersedia */
  }
}
supabase.auth.onAuthStateChange((event) => {
  try {
    if (event === 'PASSWORD_RECOVERY') sessionStorage.setItem(KUNCI_PEMULIHAN, '1');
    if (event === 'SIGNED_OUT') sessionStorage.removeItem(KUNCI_PEMULIHAN);
  } catch {
    /* storage tidak tersedia */
  }
});

export function sedangPemulihanSandi(): boolean {
  try {
    return sessionStorage.getItem(KUNCI_PEMULIHAN) === '1';
  } catch {
    return false;
  }
}

/** True jika pengguna datang dari tautan email (lupa sandi / undangan) dan sudah punya sesi. */
export async function perluAturSandi(): Promise<boolean> {
  if (!sedangPemulihanSandi()) return false;
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

export function selesaiPemulihanSandi() {
  try {
    sessionStorage.removeItem(KUNCI_PEMULIHAN);
  } catch {
    /* abaikan */
  }
}

/** Nama bucket Storage untuk berkas siswa (kartu pelajar, karya, sertifikat). */
export const BUCKET_SISWA = 'berkas-siswa';

/** Error yang pesannya aman & layak ditampilkan langsung ke pengguna. */
export class PesanError extends Error {}

/**
 * Relasi hasil embed PostgREST bisa berupa daftar ATAU satu objek (jika ada constraint unik,
 * mis. Hasil_Lomba.id_keikutsertaan). Selalu jadikan daftar agar aman dipakai .find/.map.
 */
export function keDaftar<T>(nilai: T | T[] | null | undefined): T[] {
  if (Array.isArray(nilai)) return nilai;
  return nilai == null ? [] : [nilai];
}

/** Lempar error berbahasa Indonesia jika query Supabase gagal. */
export function pastikan<T>(hasil: { data: T; error: { message: string } | null }, pesan: string): T {
  if (hasil.error) {
    console.error(hasil.error);
    throw new PesanError(pesan);
  }
  return hasil.data;
}

/** Panggil Edge Function; pesan error dari server (field `error`) diteruskan ke pengguna. */
export async function panggilFungsi<T>(nama: string, body: Record<string, string> | FormData): Promise<T> {
  const { data, error } = await supabase.functions.invoke(nama, { body });
  if (error) {
    let pesan = 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.';
    try {
      const respons = (error as { context?: Response }).context;
      const isi = await respons?.json();
      if (isi?.error) pesan = isi.error;
      // Server terjangkau, tetapi Edge Function belum di-deploy: jangan salahkan koneksi pengguna.
      else if (respons?.status === 404 && isi?.code === 'NOT_FOUND') pesan = 'Layanan ini belum diaktifkan di server. Hubungi pengelola sistem SIKARYA.';
    } catch {
      /* abaikan */
    }
    throw new PesanError(pesan);
  }
  return data as T;
}

/** Simpan sesi dari Edge Function login (access & refresh token). */
export async function pasangSesi(sesi: { access_token: string; refresh_token: string }) {
  const { error } = await supabase.auth.setSession(sesi);
  if (error) throw new PesanError('Gagal menyimpan sesi login.');
}

/** URL sementara (10 menit) untuk membuka berkas privat. */
export async function urlBerkas(path: string, bucket = BUCKET_SISWA): Promise<string> {
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 600);
  if (error || !data) throw new PesanError('Gagal membuka berkas.');
  return data.signedUrl;
}

/** Nama asli berkas dari path Storage `<uid>/<folder>/<timestamp>-<nama>`. */
export const namaBerkas = (path: string | null | undefined) =>
  path ? path.split('/').pop()!.replace(/^\d+-/, '') : '';

/** Ganti kata sandi pengguna yang login (sandi lama diperiksa kecuali mode pemulihan). */
export async function gantiSandiAkun(sandiLama: string, sandiBaru: string) {
  // Jangan menulis kata sandi ke console atau log.
  const pemulihan = sedangPemulihanSandi();
  if ((!pemulihan && !sandiLama) || !sandiBaru) throw new PesanError('Data tidak lengkap.');
  const { data: u } = await supabase.auth.getUser();
  const email = u.user?.email;
  if (!email) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  if (!pemulihan) {
    const cek = await supabase.auth.signInWithPassword({ email, password: sandiLama });
    if (cek.error) throw new PesanError('Kata sandi lama salah.');
  }
  const { error } = await supabase.auth.updateUser({ password: sandiBaru });
  if (error) throw new PesanError('Gagal mengganti kata sandi. Gunakan sandi lain yang lebih kuat.');
  selesaiPemulihanSandi();
  return { ok: true };
}

/** Terjemahkan galat Supabase Storage menjadi pesan yang menjelaskan penyebabnya. */
function pesanGagalUnggah(m: string, bucket: string): string {
  const t = m.toLowerCase();
  if (t.includes('bucket not found'))
    return `Gagal mengunggah: bucket penyimpanan "${bucket}" belum dibuat di Supabase. Jalankan migrasi storage terlebih dahulu.`;
  if (t.includes('row-level security') || t.includes('unauthorized') || t.includes('permission'))
    return `Gagal mengunggah: akun ini tidak diizinkan menyimpan berkas ke "${bucket}" (periksa policy Storage di Supabase).`;
  if (t.includes('maximum allowed size') || t.includes('too large'))
    return 'Gagal mengunggah: ukuran berkas melebihi batas bucket penyimpanan.';
  if (t.includes('mime type') || t.includes('not supported'))
    return 'Gagal mengunggah: jenis berkas ini tidak diizinkan oleh bucket penyimpanan.';
  if (t.includes('jwt') || t.includes('expired'))
    return 'Sesi berakhir. Silakan masuk kembali, lalu ulangi unggahan.';
  return `Gagal mengunggah berkas${m ? ` (${m})` : ''}.`;
}

/** Unggah berkas ke folder milik pengguna yang login. Mengembalikan path di bucket. */
export async function unggahBerkas(folder: string, berkas: File, bucket = BUCKET_SISWA): Promise<string> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  const aman = berkas.name.replace(/[^a-zA-Z0-9._-]+/g, '_');
  const path = `${u.user.id}/${folder}/${Date.now()}-${aman}`;
  const { error } = await supabase.storage.from(bucket).upload(path, berkas, { contentType: berkas.type });
  if (error) {
    console.error(`[unggahBerkas] bucket "${bucket}":`, error);
    throw new PesanError(pesanGagalUnggah(error.message ?? '', bucket));
  }
  return path;
}
