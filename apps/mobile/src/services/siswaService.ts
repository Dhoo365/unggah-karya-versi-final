/**
 * Lapisan data untuk halaman Siswa.
 *
 * Semua tombol di halaman siswa memanggil fungsi di file ini, BUKAN langsung ke database.
 * Saat ini isinya masih data contoh (mock) + jeda waktu palsu.
 * Saat menyambungkan ke backend, cukup ganti isi tiap fungsi (lihat komentar TODO).
 *
 * Contoh pakai axios:
 *   import axios from 'axios';
 *   const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
 */

import {
  supabase, pastikan, PesanError, unggahBerkas, BUCKET_SISWA, panggilFungsi, pasangSesi, gantiSandiAkun,
} from '../lib/supabase';

const jeda = (ms = 600) => new Promise((r) => setTimeout(r, ms));

/** Status akun siswa setelah mendaftar. */
export type StatusAkunSiswa = 'aktif' | 'menunggu' | 'perbaikan' | 'ditolak';

/* ---------- Autentikasi & registrasi ---------- */

/** Panggil Edge Function `auth-nisn` (login / lupa sandi dengan NISN). */
const panggilAuthNisn = <T>(body: Record<string, string>) => panggilFungsi<T>('auth-nisn', { ...body, jenis: 'siswa' });

/** Profil & status akun siswa yang sedang login. */
export interface AkunSiswa {
  nama: string;
  status: StatusAkunSiswa;
  nisn: string;
  catatan: string | null;      // catatan verifikator (alasan perbaikan / ditolak)
  sekolah: string;
  jenjang: string;
  kelas: string;
  cabdin: string;
  tanggalLahir: string | null; // YYYY-MM-DD
  jenisKelamin: string;
  email: string;
  wa: string;
  kartuPelajar: string;        // nama berkas kartu pelajar terakhir ('' jika belum ada)
  tiket: string;               // nomor registrasi untuk ditampilkan
  verifikator: string | null;  // nama guru/admin yang memverifikasi
  diverifikasiPada: string | null;
  batasPerbaikan: string | null;
}

export async function ambilAkunSiswa(): Promise<AkunSiswa> {
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  const [hasil, verifikator] = await Promise.all([
    supabase
      .from('Siswa')
      .select(
        'nisn, jenjang, kelas, cabdin, tanggal_lahir, jenis_kelamin, status_akun, catatan_verifikasi, lokasi_kartu_pelajar, ' +
          'diverifikasi_pada, batas_perbaikan, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap, email, no_wa), Sekolah(nama_sekolah)',
      )
      .maybeSingle(),
    supabase.rpc('nama_verifikator_saya'),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = pastikan(hasil, 'Gagal memuat data akun.') as any;
  if (!r) throw new PesanError('Akun ini bukan akun siswa.');
  const kartu: string = r.lokasi_kartu_pelajar ?? '';
  return {
    nama: r.Profil_Pengguna.nama_lengkap,
    status: r.status_akun as StatusAkunSiswa,
    nisn: r.nisn ?? '',
    catatan: r.catatan_verifikasi,
    sekolah: r.Sekolah?.nama_sekolah ?? '',
    jenjang: r.jenjang ?? '',
    kelas: r.kelas ?? '',
    cabdin: r.cabdin ?? '',
    tanggalLahir: r.tanggal_lahir,
    jenisKelamin: r.jenis_kelamin ?? '',
    email: r.Profil_Pengguna.email ?? '',
    wa: r.Profil_Pengguna.no_wa ?? '',
    // path: <uid>/kartu-pelajar/<timestamp>-<nama>; tampilkan nama aslinya saja
    kartuPelajar: kartu ? kartu.split('/').pop()!.replace(/^\d+-/, '') : '',
    tiket: '#REG-' + s.session.user.id.slice(0, 8).toUpperCase(),
    verifikator: (verifikator.data as string | null) ?? null,
    diverifikasiPada: r.diverifikasi_pada,
    batasPerbaikan: r.batas_perbaikan,
  };
}

/** Inisial nama untuk avatar, mis. "Kevin Pangkey" → "KP". */
export function inisialNama(nama: string) {
  return nama.split(/\s+/).filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase() || '?';
}

export async function loginSiswa(nisn: string, password: string): Promise<{ nama: string; status: StatusAkunSiswa }> {
  // Jangan menulis kata sandi ke console atau log.
  const sesi = await panggilAuthNisn<{ access_token: string; refresh_token: string }>({ aksi: 'login', nisn, password });
  await pasangSesi(sesi);
  const akun = await ambilAkunSiswa();
  return { nama: akun.nama, status: akun.status };
}

/** URL halaman login Google (OAuth). Provider Google harus diaktifkan di Supabase Dashboard. */
export async function ambilUrlLoginGoogle(): Promise<string> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}/berandasiswa`, skipBrowserRedirect: true },
  });
  if (error || !data.url) throw new PesanError('Login Google belum tersedia.');
  return data.url;
}

export async function kirimResetSandi(nisn: string) {
  await panggilAuthNisn({ aksi: 'lupa-sandi', nisn, redirectTo: `${window.location.origin}/siswaubahsandi` });
  return { ok: true };
}

export async function keluarSiswa() {
  await supabase.auth.signOut();
  return { ok: true };
}

/** Cek NISN ke Dapodik. Mengembalikan data siswa jika ditemukan. */
export async function cekNisnDapodik(nisn: string) {
  // TODO: return (await api.get(`/dapodik/siswa/${nisn}`)).data;
  // Belum terhubung ke Dapodik: anggap NISN valid, field dikosongkan agar isian pengguna tidak tertimpa.
  await jeda(500);
  return { nama: '', sekolah: '', jenjang: '', kelas: '' };
}

export interface DataDaftarSiswa {
  nisn: string;
  nama: string;
  jenjang: string;
  cabdin: string;
  sekolah: string;
  idSekolah: number; // id dari tabel Sekolah (daftar baku)
  kelas: string;
  email: string;
  wa: string;
  password: string;
}

/**
 * Daftar akun baru. Profil_Pengguna & Siswa dibuat otomatis oleh trigger database
 * `tangani_pengguna_baru` dari metadata di bawah. Supabase mengirim kode OTP ke email.
 */
type ErrorAuth = { status?: number; code?: string; message: string };

/** Pesan ramah untuk kegagalan kirim email verifikasi; null jika bukan masalah email. */
function pesanErrorEmail(e: ErrorAuth): string | null {
  // Batas kirim email per jam terlampaui.
  if (e.status === 429 || e.code === 'over_email_send_rate_limit' || /rate limit/i.test(e.message))
    return 'Server sedang membatasi pengiriman email verifikasi. Data Anda belum tersimpan; silakan coba lagi sekitar 1 jam lagi.';
  // Server email (SMTP) gagal mengirim, mis. pengaturan SMTP salah.
  if (/sending .*email|smtp/i.test(e.message))
    return 'Email verifikasi tidak dapat dikirim karena server email sedang bermasalah. Data Anda belum tersimpan; silakan coba lagi nanti atau hubungi operator.';
  return null;
}

export async function daftarSiswa(data: DataDaftarSiswa) {
  const { data: hasil, error } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        peran: 'siswa', nisn: data.nisn, nama: data.nama, jenjang: data.jenjang,
        cabdin: data.cabdin, id_sekolah: String(data.idSekolah), kelas: data.kelas, wa: data.wa,
      },
    },
  });
  if (error) {
    console.error(error);
    const pesanEmail = pesanErrorEmail(error);
    if (pesanEmail) throw new PesanError(pesanEmail);
    if (/already registered|already exists/i.test(error.message)) throw new PesanError('Email sudah terdaftar. Silakan masuk.');
    if (/database error/i.test(error.message))
      throw new PesanError('NISN sudah terdaftar atau sekolah tidak valid. Silakan masuk atau hubungi operator.');
    throw new PesanError('Pendaftaran gagal. Silakan coba lagi.');
  }
  // Supabase tidak memberi error untuk email yang sudah ada (anti-enumerasi): identities kosong.
  if (hasil.user && hasil.user.identities?.length === 0) throw new PesanError('Email sudah terdaftar. Silakan masuk.');
  // Format sama dengan AkunSiswa.tiket
  const tiket = '#REG-' + (hasil.user?.id ?? '').slice(0, 8).toUpperCase();
  return { ok: true, tiket, email: data.email, wa: data.wa };
}

/** Email pendaftar terakhir (disimpan halaman daftar di sessionStorage). */
function emailPendaftar(): string {
  try {
    const d = JSON.parse(sessionStorage.getItem('sikarya_daftar') ?? 'null');
    if (d?.email) return d.email;
  } catch {
    /* abaikan */
  }
  throw new PesanError('Data pendaftaran tidak ditemukan. Silakan daftar ulang atau masuk.');
}

export async function verifikasiOtp(kode: string) {
  const { error } = await supabase.auth.verifyOtp({ email: emailPendaftar(), token: kode, type: 'signup' });
  if (error) throw new PesanError('Kode OTP salah atau sudah kedaluwarsa.');
  return { ok: true };
}

/** Kirim ulang OTP. Saat ini hanya lewat email (WhatsApp belum didukung). */
export async function kirimUlangOtp(lewat: 'whatsapp' | 'email') {
  const { error } = await supabase.auth.resend({ type: 'signup', email: emailPendaftar() });
  if (error) throw new PesanError(pesanErrorEmail(error) ?? 'Gagal mengirim ulang kode. Tunggu sebentar lalu coba lagi.');
  return { ok: true, lewat: 'email' as const };
}

/** Cek status verifikasi akun oleh guru pembimbing / admin. */
export async function cekStatusAkunSiswa(): Promise<StatusAkunSiswa> {
  return (await ambilAkunSiswa()).status;
}

export async function kirimPerbaikanAkun(data: { rombel: string; berkas: File | null; catatan: string }) {
  const lokasi = data.berkas ? await unggahBerkas('kartu-pelajar', data.berkas) : '';
  pastikan(
    await supabase.rpc('kirim_perbaikan_akun', { p_kelas: data.rombel, p_lokasi_kartu: lokasi, p_catatan: data.catatan }),
    'Gagal mengirim perbaikan. Pastikan akun Anda sedang dalam status perbaikan.',
  );
  return { ok: true };
}

/* ---------- Lomba & karya ---------- */

/** Bucket publik untuk juknis & SK pemenang (diunggah admin). */
const BUCKET_DOKUMEN_LOMBA = 'dokumen-lomba';
const BUCKET_SERTIFIKAT = 'sertifikat';

export interface LombaSiswa {
  id: number;
  nama: string;
  deskripsi: string;
  kategori: string;
  jenjang: string[];
  kuota: string;
  /** Maksimal peserta per sekolah (null = tidak dibatasi). */
  kuotaMaks: number | null;
  batas: string | null; // ISO timestamp batas pengumpulan
  mulai: string | null; // YYYY-MM-DD pendaftaran dibuka
  pengumuman: string | null; // ISO tanggal pengumuman hasil
  adaJuknis: boolean;
  bidang: { id: number; nama: string; deskripsi: string }[];
}

type BarisLomba = {
  id: number; nama_lomba: string; deskripsi: string | null; kategori: string | null; jenjang: string[] | null;
  kuota: string | null; kuota_maks: number | null; batas_pengumpulan: string | null; lokasi_juknis: string | null;
  tanggal_mulai: string | null; tanggal_pengumuman: string | null;
  Bidang_Lomba: { id: number; nama_bidang: string | null; deskripsi: string | null }[];
};

const KOLOM_LOMBA =
  'id, nama_lomba, deskripsi, kategori, jenjang, kuota, kuota_maks, batas_pengumpulan, tanggal_mulai, tanggal_pengumuman, lokasi_juknis, ' +
  'Bidang_Lomba(id, nama_bidang, deskripsi)';

function keLombaSiswa(l: BarisLomba): LombaSiswa {
  return {
    id: l.id,
    nama: l.nama_lomba,
    deskripsi: l.deskripsi ?? '',
    kategori: l.kategori ?? '',
    jenjang: l.jenjang ?? [],
    kuota: l.kuota ?? 'Terbuka',
    kuotaMaks: l.kuota_maks,
    batas: l.batas_pengumpulan,
    mulai: l.tanggal_mulai,
    pengumuman: l.tanggal_pengumuman,
    adaJuknis: !!l.lokasi_juknis,
    bidang: (l.Bidang_Lomba ?? [])
      .map((b) => ({ id: b.id, nama: b.nama_bidang ?? '', deskripsi: b.deskripsi ?? '' }))
      .sort((a, b) => a.id - b.id),
  };
}

/** Lomba yang sedang dibuka (status 'dibuka'), urut tenggat terdekat. */
export async function ambilDaftarLomba(): Promise<LombaSiswa[]> {
  const data = pastikan(
    await supabase
      .from('Lomba')
      .select(KOLOM_LOMBA)
      .eq('status', 'dibuka')
      .order('batas_pengumpulan', { ascending: true, nullsFirst: false }),
    'Gagal memuat daftar lomba.',
  );
  return (data as unknown as BarisLomba[]).map(keLombaSiswa);
}

export async function ambilLomba(id: number): Promise<LombaSiswa | null> {
  const data = pastikan(
    await supabase.from('Lomba').select(KOLOM_LOMBA).eq('id', id).maybeSingle(),
    'Gagal memuat data lomba.',
  );
  return data ? keLombaSiswa(data as unknown as BarisLomba) : null;
}

/** Angka ringkasan di beranda siswa. */
export async function ambilStatistikBeranda() {
  const data = pastikan(await supabase.rpc('statistik_beranda').single(), 'Gagal memuat statistik.');
  const s = data as { lomba_aktif: number; sekolah_terdaftar: number; total_karya: number };
  return { lombaAktif: s.lomba_aktif, sekolah: s.sekolah_terdaftar, totalKarya: s.total_karya };
}

export interface RingkasanBeranda {
  lombaAktif: number;
  sekolah: number;
  peserta: number;
  daftarSekolah: { nama: string; jenjang: string; peserta: number }[];
  /** id bidang -> jumlah peserta (siswa unik). */
  pesertaBidang: Record<string, number>;
}

/** Ringkasan beranda (RPC `ringkasan_beranda`); jatuh ke `statistik_beranda` bila migrasi 11 belum dijalankan. */
export async function ambilRingkasanBeranda(): Promise<RingkasanBeranda> {
  const { data, error } = await supabase.rpc('ringkasan_beranda');
  if (!error && data) {
    const d = data as {
      lomba_aktif: number; sekolah_terdaftar: number; total_peserta: number;
      sekolah: { nama: string; jenjang: string | null; peserta: number }[]; peserta_bidang: Record<string, number>;
    };
    return {
      lombaAktif: d.lomba_aktif,
      sekolah: d.sekolah_terdaftar,
      peserta: d.total_peserta,
      daftarSekolah: d.sekolah.map((s) => ({ nama: s.nama, jenjang: s.jenjang ?? '', peserta: s.peserta })),
      pesertaBidang: d.peserta_bidang ?? {},
    };
  }
  const s = await ambilStatistikBeranda();
  return { lombaAktif: s.lombaAktif, sekolah: s.sekolah, peserta: s.totalKarya, daftarSekolah: [], pesertaBidang: {} };
}

/**
 * URL juknis. Tanpa `idLomba`: juknis lomba dibuka dengan tenggat terdekat.
 */
export async function ambilUrlJuknis(idLomba?: number): Promise<string> {
  let q = supabase.from('Lomba').select('lokasi_juknis').not('lokasi_juknis', 'is', null);
  q = idLomba ? q.eq('id', idLomba) : q.eq('status', 'dibuka').order('batas_pengumpulan', { ascending: true });
  const data = pastikan(await q.limit(1).maybeSingle(), 'Gagal memuat juknis.');
  if (!data?.lokasi_juknis) throw new PesanError('Juknis lomba ini belum tersedia.');
  return supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(data.lokasi_juknis).data.publicUrl;
}

export interface DataKaryaSiswa {
  idBidang: number;
  namaTim: string;
  guru: string;
  nip: string;
  videoUrl: string;
  sinopsis: string;
  judulKarya: string;
  berkas: { nama: string; file: File }[];
  poster: File | null;
}

/** Unggah berkas ke Storage lalu catat karya lewat RPC `kirim_karya` (validasi di database). */
export async function kirimKarya(data: DataKaryaSiswa) {
  const folder = `karya/${data.idBidang}`;
  const berkas = [];
  for (const b of data.berkas) {
    berkas.push({ nama: b.nama, path: await unggahBerkas(folder, b.file), ukuran: b.file.size });
  }
  const poster = data.poster ? await unggahBerkas(folder, data.poster) : null;

  const { data: id, error } = await supabase.rpc('kirim_karya', {
    p_id_bidang: data.idBidang,
    p_judul: data.judulKarya,
    p_sinopsis: data.sinopsis,
    p_nama_tim: data.namaTim,
    p_nama_guru: data.guru,
    p_nip: data.nip,
    p_tautan_video: data.videoUrl,
    p_lokasi_poster: poster,
    p_berkas: berkas,
  });
  if (error) {
    console.error(error);
    const pesan: Record<string, string> = {
      'Akun siswa belum aktif': 'Akun Anda belum diverifikasi. Karya belum dapat dikirim.',
      'Lomba tidak sedang dibuka': 'Pendaftaran lomba ini sudah ditutup.',
      'Pendaftaran belum dibuka': 'Pendaftaran lomba ini belum dibuka. Cek jadwal di detail lomba.',
      'Batas pengumpulan sudah lewat': 'Batas pengumpulan karya sudah lewat.',
      'Karya untuk lomba ini sudah dikirim': 'Anda sudah mengirim karya untuk lomba ini.',
    };
    throw new PesanError(pesan[error.message] ?? 'Gagal mengirim karya. Silakan coba lagi.');
  }
  return { ok: true, nomor: `KRY-${String(id).padStart(5, '0')}`, judul: data.judulKarya };
}

/** Draf disimpan di perangkat (localStorage) oleh halaman unggah; tidak dikirim ke server. */
export async function simpanDrafKarya(_data: Record<string, unknown>) {
  return { ok: true };
}

export type StatusKaryaSiswa = 'penjurian' | 'diumumkan';

export interface KaryaSaya {
  idKaryaLomba: number;
  idLomba: number;
  judulKarya: string;
  lomba: string;
  bidang: string;
  kategori: string;
  tahun: string;
  status: StatusKaryaSiswa;
  tanggalPengumuman: string | null;
  nilai: number | null;
  peringkat: number | null;
  catatanJuri: string | null;
  idSertifikat: number | null;
  adaSk: boolean;
  namaGuru: string;
  nipGuru: string;
}

/** Karya yang sudah dikirim siswa beserta hasilnya (hasil hanya terlihat setelah diumumkan). */
export async function ambilKaryaSaya(): Promise<KaryaSaya[]> {
  const data = pastikan(
    await supabase
      .from('Keikutsertaan')
      .select(`
        id,
        Bidang_Lomba(nama_bidang, Lomba(id, nama_lomba, kategori, tanggal_mulai, tanggal_pengumuman, lokasi_sk_pemenang)),
        Karya_Lomba!inner(id, judul, diunggah_pada, nama_guru_pembimbing, nip_pembimbing),
        Hasil_Lomba(nilai_akhir, peringkat, catatan_juri, status_pengumuman, Sertifikat_Pemenang(id))
      `)
      .order('tanggal_pendaftaran', { ascending: false }),
    'Gagal memuat karya Anda.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((k) => {
    const lomba = k.Bidang_Lomba?.Lomba ?? {};
    const karya = k.Karya_Lomba[0];
    const hasil = (k.Hasil_Lomba ?? []).find((h: { status_pengumuman: string }) => h.status_pengumuman === 'diumumkan');
    return {
      idKaryaLomba: karya.id,
      idLomba: lomba.id,
      judulKarya: karya.judul ?? '',
      lomba: lomba.nama_lomba ?? '',
      bidang: k.Bidang_Lomba?.nama_bidang ?? '',
      kategori: lomba.kategori ?? '',
      tahun: (lomba.tanggal_mulai ?? karya.diunggah_pada ?? '').slice(0, 4),
      status: hasil ? 'diumumkan' : 'penjurian',
      tanggalPengumuman: lomba.tanggal_pengumuman ?? null,
      nilai: hasil?.nilai_akhir ?? null,
      peringkat: hasil?.peringkat ?? null,
      catatanJuri: hasil?.catatan_juri ?? null,
      idSertifikat: hasil?.Sertifikat_Pemenang?.[0]?.id ?? null,
      adaSk: !!(hasil && lomba.lokasi_sk_pemenang),
      namaGuru: karya.nama_guru_pembimbing ?? '',
      nipGuru: karya.nip_pembimbing ?? '',
    } satisfies KaryaSaya;
  });
}

/* ---------- Hasil, sertifikat & portofolio ---------- */

export type JenisDokumenSiswa =
  | 'sk-pemenang' | 'e-sertifikat' | 'sertifikat-partisipasi' | 'sertifikat-prestasi' | 'portofolio' | 'panduan';

/**
 * URL dokumen siswa.
 * - 'e-sertifikat' / 'sertifikat-partisipasi': id = id Sertifikat_Pemenang (URL bertanda tangan, 10 menit)
 * - 'sk-pemenang': id = id Lomba
 * - 'portofolio' / 'panduan': belum tersedia
 */
export async function ambilUrlDokumenSiswa(jenis: JenisDokumenSiswa, id: string = ''): Promise<string> {
  if (jenis === 'e-sertifikat' || jenis === 'sertifikat-partisipasi') {
    const s = pastikan(
      await supabase.from('Sertifikat_Pemenang').select('lokasi_berkas').eq('id', Number(id)).maybeSingle(),
      'Gagal memuat sertifikat.',
    );
    if (!s?.lokasi_berkas) throw new PesanError('Sertifikat belum diterbitkan.');
    const { data, error } = await supabase.storage.from(BUCKET_SERTIFIKAT).createSignedUrl(s.lokasi_berkas, 600);
    if (error || !data) throw new PesanError('Gagal membuka sertifikat.');
    return data.signedUrl;
  }
  if (jenis === 'sertifikat-prestasi') {
    const s = pastikan(
      await supabase.from('Sertifikat_Prestasi').select('lokasi_berkas').eq('id', Number(id)).maybeSingle(),
      'Gagal memuat sertifikat.',
    );
    if (!s?.lokasi_berkas) throw new PesanError('Berkas sertifikat tidak ditemukan.');
    const { data, error } = await supabase.storage.from(BUCKET_SISWA).createSignedUrl(s.lokasi_berkas, 600);
    if (error || !data) throw new PesanError('Gagal membuka sertifikat.');
    return data.signedUrl;
  }
  if (jenis === 'sk-pemenang') {
    const l = pastikan(
      await supabase.from('Lomba').select('lokasi_sk_pemenang').eq('id', Number(id)).maybeSingle(),
      'Gagal memuat SK.',
    );
    if (!l?.lokasi_sk_pemenang) throw new PesanError('SK pemenang belum diterbitkan.');
    return supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(l.lokasi_sk_pemenang).data.publicUrl;
  }
  throw new PesanError('Dokumen ini belum tersedia.');
}

export type StatusSertifikatPrestasi = 'menunggu' | 'valid' | 'perbaikan' | 'ditolak';

export interface SertifikatPrestasi {
  id: string;
  judul: string;
  tingkat: string;
  penyelenggara: string;
  tahun: string;
  status: StatusSertifikatPrestasi;
  diunggahPada: string | null;
  namaFile: string;
  catatan: string | null; // catatan pemeriksaan terakhir
}

const namaBerkasDariPath = (path: string | null) => (path ? path.split('/').pop()!.replace(/^\d+-/, '') : '');

/** Riwayat pengajuan sertifikat prestasi milik siswa, terbaru dulu. */
export async function ambilSertifikatPrestasi(): Promise<SertifikatPrestasi[]> {
  const data = pastikan(
    await supabase
      .from('Sertifikat_Prestasi')
      .select('id, judul, tingkat_prestasi, penyelenggara, tanggal_prestasi, status_validasi, diunggah_pada, lokasi_berkas, Pemeriksaan_Sertifikat(catatan, diperiksa_pada)')
      .order('diunggah_pada', { ascending: false }),
    'Gagal memuat riwayat sertifikat.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((s) => {
    const periksa = [...(s.Pemeriksaan_Sertifikat ?? [])].sort((a, b) =>
      String(b.diperiksa_pada ?? '').localeCompare(String(a.diperiksa_pada ?? '')),
    );
    return {
      id: String(s.id),
      judul: s.judul ?? '',
      tingkat: s.tingkat_prestasi ?? '',
      penyelenggara: s.penyelenggara ?? '',
      tahun: (s.tanggal_prestasi ?? '').slice(0, 4),
      status: (s.status_validasi ?? 'menunggu') as StatusSertifikatPrestasi,
      diunggahPada: s.diunggah_pada,
      namaFile: namaBerkasDariPath(s.lokasi_berkas),
      catatan: periksa[0]?.catatan ?? null,
    };
  });
}

export async function kirimSertifikat(data: { namaPrestasi: string; tingkat: string; tahun: string; penyelenggara: string; berkas: File }) {
  const { data: idSiswa } = await supabase.rpc('siswa_saya_id');
  if (!idSiswa) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  const lokasi = await unggahBerkas('sertifikat-prestasi', data.berkas);
  const r = pastikan(
    await supabase
      .from('Sertifikat_Prestasi')
      .insert({
        id_siswa: idSiswa,
        judul: data.namaPrestasi,
        nama_lomba: data.namaPrestasi,
        tingkat_prestasi: data.tingkat,
        penyelenggara: data.penyelenggara,
        tanggal_prestasi: `${data.tahun}-01-01`,
        lokasi_berkas: lokasi,
        status_validasi: 'menunggu',
      })
      .select('id')
      .single(),
    'Gagal mengirim sertifikat. Silakan coba lagi.',
  );
  if (!r) throw new PesanError('Gagal mengirim sertifikat. Silakan coba lagi.');
  return { ok: true, id: String(r.id) };
}

export async function unggahUlangSkSertifikat(id: string, berkas: File) {
  const lokasi = await unggahBerkas('sertifikat-prestasi', berkas);
  pastikan(
    await supabase.rpc('unggah_ulang_sertifikat', { p_id: Number(id), p_lokasi: lokasi }),
    'Gagal mengunggah ulang. Pastikan sertifikat sedang dalam status perbaikan.',
  );
  return { ok: true, id, namaFile: berkas.name };
}

/* ---------- Akun ---------- */

/** Dari tautan lupa sandi (mode pemulihan) sandi lama tidak diminta. */
export const ubahSandiSiswa = gantiSandiAkun;

export async function ambilNotifikasiSiswa() {
  // TODO: return (await api.get('/siswa/notifikasi')).data;
  await jeda(400);
  return [
    { id: 1, judul: 'Karya FLS2N Anda sedang dinilai juri', tujuan: '/siswahasil' },
    { id: 2, judul: 'Sertifikat Robotik perlu perbaikan berkas', tujuan: '/siswavalidasi' },
    { id: 3, judul: 'Lomba baru dibuka: OSD Sulut 2025', tujuan: '/berandasiswa' },
  ];
}

/** Kontak guru pembimbing & operator sekolah. GANTI dengan data dari server. */
export const KONTAK_SEKOLAH = {
  guruWa: 'https://wa.me/62XXXXXXXXXX?text=Halo%20Bapak%2FIbu%20Guru%20Pembimbing',
  operatorWa: 'https://wa.me/62XXXXXXXXXX?text=Halo%20Operator%20Dapodik',
  operatorTelp: 'tel:0431000000',
};
