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
  supabase, pastikan, PesanError, unggahBerkas, BUCKET_SISWA, panggilFungsi, pasangSesi, gantiSandiAkun, keDaftar, urlBerkas,
} from '../lib/supabase';
import { urlDokumenResmi } from '../lib/dokumenResmi';
import { keKaryaPrestasi, type KaryaPrestasi } from '../lib/karyaPrestasi';
export { keKaryaPrestasi, type KaryaPrestasi };
import { keJenisKarya, keJenisPeserta, keAnggota, type JenisKarya, type JenisPeserta } from '../lib/jenisKarya';
import { jadwalDariBaris, KOLOM_JADWAL, type JadwalLomba } from '../lib/tahapanLomba';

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
  /** Maksimal peserta keseluruhan lomba (null = tidak dibatasi). */
  kuotaTotal: number | null;
  /** Tanggal setiap tahapan (YYYY-MM-DD). */
  jadwal: JadwalLomba;
  /** URL publik poster lomba ('' bila belum ada). */
  poster: string;
  /** Persyaratan dari admin (satu baris satu syarat). */
  syarat: string[];
  bidang: {
    id: number; nama: string; deskripsi: string; jenisKarya: JenisKarya[]; jenisPeserta: JenisPeserta;
    /** Jumlah orang per kelompok termasuk ketua (null = bebas). */
    minAnggota: number | null; maksAnggota: number | null;
  }[];
}

type BarisLomba = {
  id: number; nama_lomba: string; deskripsi: string | null; kategori: string | null; jenjang: string[] | null;
  kuota: string | null; kuota_maks: number | null; batas_pengumpulan: string | null; lokasi_juknis: string | null;
  tanggal_mulai: string | null; tanggal_pengumuman: string | null;
  kuota_total: number | null; lokasi_poster: string | null; syarat: string | null;
  batas_pendaftaran: string | null; mulai_unggah: string | null; mulai_verifikasi: string | null; selesai_verifikasi: string | null;
  mulai_penjurian: string | null; selesai_penjurian: string | null;
  Bidang_Lomba: {
    id: number; nama_bidang: string | null; deskripsi: string | null; jenis_karya: string[] | null; jenis_peserta: string | null;
    min_anggota: number | null; maks_anggota: number | null;
  }[];
};

const KOLOM_LOMBA =
  'id, nama_lomba, deskripsi, kategori, jenjang, kuota, kuota_maks, kuota_total, lokasi_juknis, lokasi_poster, syarat, ' +
  KOLOM_JADWAL + ', ' +
  'Bidang_Lomba(id, nama_bidang, deskripsi, jenis_karya, jenis_peserta, min_anggota, maks_anggota)';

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
    kuotaTotal: l.kuota_total,
    jadwal: jadwalDariBaris(l),
    poster: l.lokasi_poster ? supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(l.lokasi_poster).data.publicUrl : '',
    syarat: (l.syarat ?? '').split(/\r?\n/).map((x) => x.replace(/^\s*[-•*\d.)]+\s*/, '').trim()).filter(Boolean),
    bidang: (l.Bidang_Lomba ?? [])
      .map((b) => ({
        id: b.id, nama: b.nama_bidang ?? '', deskripsi: b.deskripsi ?? '',
        jenisKarya: keJenisKarya(b.jenis_karya), jenisPeserta: keJenisPeserta(b.jenis_peserta),
        minAnggota: keAnggota(b.min_anggota), maksAnggota: keAnggota(b.maks_anggota),
      }))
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
  /** Nama anggota tim selain ketua (siswa pengirim). */
  anggota: string[];
  idGuru: number;
  videoUrl: string;
  sinopsis: string;
  judulKarya: string;
  /** Berkas karya utama (PDF / gambar) sesuai jenis karya bidang; null bila lomba berbasis video. */
  karya: File | null;
  /** Berkas administrasi (PDF). */
  berkas: { nama: string; file: File }[];
}

/** Guru pembimbing aktif di sekolah siswa (dipilih di formulir karya). */
export async function ambilGuruPembimbing(): Promise<{ id: number; nama: string; mapel: string }[]> {
  const { data, error } = await supabase.rpc('guru_pembimbing_saya');
  if (error) throw new PesanError('Gagal memuat daftar guru pembimbing.');
  return ((data ?? []) as { id: number; nama: string; mapel: string }[]).map((x) => ({ id: Number(x.id), nama: x.nama, mapel: x.mapel }));
}

const PESAN_KIRIM: Record<string, string> = {
  'Akun siswa belum aktif': 'Akun Anda belum diverifikasi. Karya belum dapat dikirim.',
  'Status siswa tidak aktif': 'Status Anda sebagai siswa tidak aktif.',
  'Lomba tidak sedang dibuka': 'Pendaftaran lomba ini sudah ditutup.',
  'Pendaftaran belum dibuka': 'Pendaftaran lomba ini belum dibuka. Cek jadwal di detail lomba.',
  'Batas pengumpulan sudah lewat': 'Batas pengumpulan karya sudah lewat.',
  'Pendaftaran sudah ditutup': 'Periode pendaftaran lomba ini sudah ditutup.',
  'Unggah karya belum dibuka': 'Periode unggah karya belum dibuka. Cek jadwal di detail lomba.',
  'Kuota total lomba sudah penuh': 'Kuota total peserta lomba ini sudah penuh.',
  'Karya untuk lomba ini sudah dikirim': 'Anda sudah mengirim karya untuk bidang ini.',
  'Jenjang tidak sesuai': 'Lomba ini tidak dibuka untuk jenjang sekolah Anda.',
  'Kuota lomba sudah penuh': 'Kuota peserta lomba ini sudah penuh.',
  'Berkas karya wajib diunggah': 'Berkas karya wajib diunggah.',
  'Format berkas tidak sesuai': 'Format berkas karya tidak sesuai dengan ketentuan lomba.',
  'Tautan video wajib diisi': 'Tautan video karya wajib diisi (https://).',
  'Nama tim wajib diisi': 'Nama tim wajib diisi untuk lomba beregu.',
  'Jumlah anggota tim kurang': 'Jumlah anggota tim kurang dari ketentuan lomba.',
  'Jumlah anggota tim melebihi batas': 'Jumlah anggota tim melebihi ketentuan lomba.',
  'Guru pembimbing tidak valid': 'Pilih guru pembimbing dari sekolah Anda.',
};

/** Unggah berkas ke Storage lalu catat karya lewat RPC `kirim_karya_siswa` (syarat diperiksa di database). */
export async function kirimKarya(data: DataKaryaSiswa) {
  const folder = `karya/${data.idBidang}`;
  const berkas = [];
  for (const b of data.berkas) {
    berkas.push({ nama: b.nama, path: await unggahBerkas(folder, b.file), ukuran: b.file.size });
  }
  const lokasiKarya = data.karya ? await unggahBerkas(folder, data.karya) : null;

  const { data: id, error } = await supabase.rpc('kirim_karya_siswa', {
    p_id_bidang: data.idBidang,
    p_judul: data.judulKarya,
    p_sinopsis: data.sinopsis,
    p_nama_tim: data.namaTim,
    p_id_guru: data.idGuru,
    p_tautan_video: data.videoUrl,
    p_lokasi_berkas: lokasiKarya,
    p_jenis_berkas: data.karya?.type ?? null,
    p_ukuran: data.karya?.size ?? null,
    p_berkas: berkas,
    p_anggota: data.anggota,
  });
  if (error) {
    console.error(error);
    throw new PesanError(PESAN_KIRIM[error.message] ?? 'Gagal mengirim karya. Silakan coba lagi.');
  }
  return { ok: true, nomor: `KRY-${String(id).padStart(5, '0')}`, judul: data.judulKarya };
}

/** Draf disimpan di perangkat (localStorage) oleh halaman unggah; tidak dikirim ke server. */
export async function simpanDrafKarya(_data: Record<string, unknown>) {
  return { ok: true };
}

export type StatusKaryaSiswa = 'penjurian' | 'diumumkan';

/** Tahap karya dari sudut pandang siswa. */
export type TahapKarya = 'verifikasi' | 'revisi' | 'ditolak' | 'penjurian' | 'menunggu_pengumuman' | 'diumumkan';

export interface KaryaSaya {
  idKaryaLomba: number;
  idLomba: number;
  idBidang: number;
  /** Tahap rinci: verifikasi berkas → penjurian → menunggu pengumuman → diumumkan. */
  tahap: TahapKarya;
  catatanValidasi: string;
  batasRevisi: string | null;
  diunggah: string;
  jadwal: JadwalLomba;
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
  /** Rincian yang dikirim siswa. */
  deskripsi: string;
  tautan: string;
  namaTim: string;
  anggotaTim: string[];
  jenisPeserta: JenisPeserta;
  minAnggota: number | null;
  maksAnggota: number | null;
  berkasUtama: string | null;
  berkasPendukung: { nama: string; path: string }[];
  statusBerkas: string;
  /** Pengajuan perubahan data, terbaru di depan. */
  pengajuan: PengajuanEdit[];
}

export type StatusPengajuan = 'menunggu' | 'disetujui' | 'ditolak';
export interface DataEditKarya {
  judul?: string;
  deskripsi?: string;
  tautan_video?: string;
  nama_tim?: string;
  anggota_tim?: string[];
  nama_guru?: string;
  nip_guru?: string;
}
export interface PengajuanEdit {
  id: number;
  status: StatusPengajuan;
  alasan: string;
  catatanAdmin: string;
  dataLama: DataEditKarya;
  dataBaru: DataEditKarya;
  dibuat: string;
  diputuskan: string | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const kePengajuan = (x: any): PengajuanEdit => ({
  id: x.id,
  status: x.status,
  alasan: x.alasan ?? '',
  catatanAdmin: x.catatan_admin ?? '',
  dataLama: x.data_lama ?? {},
  dataBaru: x.data_baru ?? {},
  dibuat: x.dibuat_pada,
  diputuskan: x.diputuskan_pada ?? null,
});

/**
 * id Siswa milik akun yang login. Semua data "milik saya" difilter eksplisit dengan id ini,
 * karena akun yang juga punya peran lain (mis. guru/admin uji) bisa membaca data siswa lain lewat RLS perannya.
 */
async function idSiswaSaya(): Promise<number> {
  const { data, error } = await supabase.rpc('siswa_saya_id');
  if (error || !data) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  return Number(data);
}

/** Karya yang sudah dikirim siswa beserta hasilnya (hasil hanya terlihat setelah diumumkan). */
export async function ambilKaryaSaya(): Promise<KaryaSaya[]> {
  const idSiswa = await idSiswaSaya();
  const data = pastikan(
    await supabase
      .from('Keikutsertaan')
      .select(`
        id,
        id_bidang_lomba,
        Bidang_Lomba(nama_bidang, jenis_peserta, min_anggota, maks_anggota, Lomba(id, nama_lomba, kategori, status, lokasi_sk_pemenang, ${KOLOM_JADWAL})),
        Karya_Lomba!inner(id, judul, deskripsi, tautan_video, nama_tim, anggota_tim, lokasi_berkas, berkas_pendukung, diunggah_pada,
          nama_guru_pembimbing, nip_pembimbing, status_validasi_berkass, catatan_validasi, batas_revisi,
          Pengajuan_Edit_Karya(id, status, alasan, catatan_admin, data_lama, data_baru, dibuat_pada, diputuskan_pada)),
        Hasil_Lomba(nilai_akhir, peringkat, catatan_juri, status_pengumuman, Sertifikat_Pemenang(id))
      `)
      .eq('id_siswa', idSiswa)
      .order('tanggal_pendaftaran', { ascending: false }),
    'Gagal memuat karya Anda.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((k) => {
    const lomba = k.Bidang_Lomba?.Lomba ?? {};
    const karya = keDaftar(k.Karya_Lomba)[0];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const hasil = keDaftar<any>(k.Hasil_Lomba).find((h) => h.status_pengumuman === 'diumumkan');
    const jadwal = jadwalDariBaris(lomba);
    const v = karya.status_validasi_berkass ?? 'menunggu';
    const tahap: TahapKarya = hasil
      ? 'diumumkan'
      : v === 'ditolak'
        ? 'ditolak'
        : v === 'revisi'
          ? 'revisi'
          : v !== 'valid'
            ? 'verifikasi'
            : jadwal.selesaiPenjurian && jadwal.selesaiPenjurian < new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Makassar' })
              ? 'menunggu_pengumuman'
              : 'penjurian';
    return {
      idKaryaLomba: karya.id,
      idLomba: lomba.id,
      idBidang: k.id_bidang_lomba,
      tahap,
      catatanValidasi: karya.catatan_validasi ?? '',
      batasRevisi: karya.batas_revisi ?? null,
      diunggah: karya.diunggah_pada ?? '',
      jadwal,
      judulKarya: karya.judul ?? '',
      lomba: lomba.nama_lomba ?? '',
      bidang: k.Bidang_Lomba?.nama_bidang ?? '',
      kategori: lomba.kategori ?? '',
      tahun: (karya.diunggah_pada ?? lomba.tanggal_mulai ?? '').slice(0, 4),
      status: hasil ? 'diumumkan' : 'penjurian',
      tanggalPengumuman: lomba.tanggal_pengumuman ?? null,
      nilai: hasil?.nilai_akhir ?? null,
      peringkat: hasil?.peringkat ?? null,
      catatanJuri: hasil?.catatan_juri ?? null,
      idSertifikat: keDaftar<{ id: number }>(hasil?.Sertifikat_Pemenang)[0]?.id ?? null,
      adaSk: !!(hasil && lomba.lokasi_sk_pemenang),
      namaGuru: karya.nama_guru_pembimbing ?? '',
      nipGuru: karya.nip_pembimbing ?? '',
      deskripsi: karya.deskripsi ?? '',
      tautan: karya.tautan_video ?? '',
      namaTim: karya.nama_tim ?? '',
      anggotaTim: karya.anggota_tim ?? [],
      jenisPeserta: keJenisPeserta(k.Bidang_Lomba?.jenis_peserta),
      minAnggota: keAnggota(k.Bidang_Lomba?.min_anggota),
      maksAnggota: keAnggota(k.Bidang_Lomba?.maks_anggota),
      berkasUtama: karya.lokasi_berkas ?? null,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      berkasPendukung: ((karya.berkas_pendukung ?? []) as any[]).filter((b) => b?.path).map((b) => ({ nama: b.nama ?? 'Berkas', path: b.path })),
      statusBerkas: v,
      pengajuan: keDaftar(karya.Pengajuan_Edit_Karya).map(kePengajuan).sort((a, b) => b.dibuat.localeCompare(a.dibuat)),
    } satisfies KaryaSaya;
  });
}

/** Tautan sementara untuk membuka berkas karya milik siswa. */
export const ambilUrlBerkasKarya = (path: string) => urlBerkas(path);

const PESAN_EDIT: Record<string, string> = {
  'Alasan pengajuan wajib diisi': 'Tuliskan alasan perubahan (minimal 5 karakter).',
  'Hasil lomba sudah diumumkan': 'Hasil lomba sudah diumumkan; data karya tidak dapat diubah lagi.',
  'Masih ada pengajuan yang menunggu': 'Masih ada pengajuan perubahan yang menunggu keputusan admin.',
  'Tidak ada perubahan': 'Belum ada data yang diubah.',
  'Tautan tidak valid': 'Tautan harus diawali http:// atau https://.',
  'Jumlah anggota tim kurang': 'Jumlah anggota tim kurang dari ketentuan lomba.',
  'Jumlah anggota tim melebihi batas': 'Jumlah anggota tim melebihi ketentuan lomba.',
  'Guru pembimbing tidak valid': 'Pilih guru pembimbing dari sekolah Anda.',
  'Karya tidak ditemukan': 'Karya tidak ditemukan.',
};

/** Ajukan perubahan data karya; kolom yang tidak diisi (undefined) tidak diubah. */
export async function ajukanEditKarya(
  idKarya: number,
  alasan: string,
  d: { judul?: string; deskripsi?: string; tautan?: string; namaTim?: string; anggota?: string[]; idGuru?: number },
) {
  const { error } = await supabase.rpc('ajukan_edit_karya', {
    p_id_karya: idKarya,
    p_alasan: alasan,
    p_judul: d.judul ?? null,
    p_deskripsi: d.deskripsi ?? null,
    p_tautan: d.tautan ?? null,
    p_nama_tim: d.namaTim ?? null,
    p_anggota: d.anggota ?? null,
    p_id_guru: d.idGuru ?? null,
  });
  if (error) {
    console.error(error);
    throw new PesanError(PESAN_EDIT[error.message] ?? 'Gagal mengirim pengajuan perubahan.');
  }
  return { ok: true };
}

/* ---------- Hasil, sertifikat & portofolio ---------- */

export type JenisDokumenSiswa =
  | 'sk-pemenang' | 'e-sertifikat' | 'sertifikat-partisipasi' | 'sertifikat-prestasi' | 'portofolio' | 'panduan';

/**
 * URL dokumen siswa.
 * - 'e-sertifikat' / 'sertifikat-partisipasi': id = id Sertifikat_Pemenang (URL bertanda tangan, 10 menit)
 * - 'sk-pemenang': id = id Lomba
 * - 'panduan': dokumen resmi yang diunggah admin
 * - 'portofolio': belum tersedia
 */
export async function ambilUrlDokumenSiswa(jenis: JenisDokumenSiswa, id: string = ''): Promise<string> {
  if (jenis === 'e-sertifikat' || jenis === 'sertifikat-partisipasi') {
    await pastikanSertifikatSaya(id);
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
      await supabase.from('Sertifikat_Prestasi').select('lokasi_berkas').eq('id', Number(id)).eq('id_siswa', await idSiswaSaya()).maybeSingle(),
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
  if (jenis === 'panduan') return urlDokumenResmi('panduan-siswa');
  throw new PesanError('Dokumen ini belum tersedia.');
}

/** Tolak bila e-sertifikat (Sertifikat_Pemenang) bukan milik siswa yang login. */
export async function pastikanSertifikatSaya(idSertifikat: string | number) {
  const idSiswa = await idSiswaSaya();
  const { data, error } = await supabase
    .from('Sertifikat_Pemenang')
    .select('id, Hasil_Lomba!inner(status_pengumuman, Keikutsertaan!inner(id_siswa))')
    .eq('id', Number(idSertifikat))
    .eq('Hasil_Lomba.Keikutsertaan.id_siswa', idSiswa)
    .eq('Hasil_Lomba.status_pengumuman', 'diumumkan')
    .maybeSingle();
  if (error) {
    console.error(error);
    throw new PesanError('Gagal memeriksa sertifikat.');
  }
  if (!data) throw new PesanError('Sertifikat ini bukan milik Anda.');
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
  /** Karya yang dijuarai (opsional, migrasi 35). null = tidak dilampirkan. */
  karya: KaryaPrestasi | null;
}

/** Data karya dari form siswa. */
export interface InputKaryaPrestasi {
  jenis: 'berkas' | 'tautan';
  berkas?: File | null;
  tautan?: string;
  keterangan?: string;
}

/** Kolom karya belum ada di database (migrasi 35 belum dijalankan)? */
const kolomKaryaBelumAda = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === '42703' || e.code === 'PGRST204' || (/karya/i.test(e.message ?? '') && /does not exist|schema cache/i.test(e.message ?? '')));
const PESAN_MIGRASI_KARYA = 'Fitur lampiran karya belum aktif. Jalankan migrasi 20261218000035_karya_prestasi.sql di Supabase.';

const FORMAT_KARYA = /^(application\/pdf|image\/(jpeg|png|webp))$/;
const MAKS_KARYA_MB = 20;

/** Periksa & unggah lampiran karya. Mengembalikan kolom yang disimpan. */
async function siapkanKarya(k: InputKaryaPrestasi) {
  if (k.jenis === 'tautan') {
    const t = (k.tautan ?? '').trim();
    if (!/^https?:\/\/\S+\.\S+/i.test(t)) throw new PesanError('Tautan karya harus diawali http:// atau https://');
    return { jenis_karya: 'tautan', lokasi_karya: null, tautan_karya: t, keterangan_karya: (k.keterangan ?? '').trim() || null };
  }
  const f = k.berkas;
  if (!f) throw new PesanError('Pilih berkas karya (PDF atau foto), atau kosongkan lampiran karya.');
  if (!FORMAT_KARYA.test(f.type)) throw new PesanError('Berkas karya harus PDF, JPG, PNG, atau WEBP.');
  if (f.size > MAKS_KARYA_MB * 1024 * 1024) throw new PesanError(`Ukuran berkas karya maksimal ${MAKS_KARYA_MB} MB.`);
  const lokasi = await unggahBerkas('karya-prestasi', f);
  return { jenis_karya: 'berkas', lokasi_karya: lokasi, tautan_karya: null, keterangan_karya: (k.keterangan ?? '').trim() || null };
}

const namaBerkasDariPath = (path: string | null) => (path ? path.split('/').pop()!.replace(/^\d+-/, '') : '');

/** Riwayat pengajuan sertifikat prestasi milik siswa, terbaru dulu. */
export async function ambilSertifikatPrestasi(): Promise<SertifikatPrestasi[]> {
  const kolom = 'id, judul, tingkat_prestasi, penyelenggara, tanggal_prestasi, status_validasi, diunggah_pada, lokasi_berkas, Pemeriksaan_Sertifikat(catatan, diperiksa_pada)';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const idSiswa = await idSiswaSaya();
  let r: any = await supabase
    .from('Sertifikat_Prestasi')
    .select(kolom + ', jenis_karya, lokasi_karya, tautan_karya, keterangan_karya')
    .eq('id_siswa', idSiswa)
    .order('diunggah_pada', { ascending: false });
  // Migrasi 35 belum dijalankan → muat tanpa kolom karya.
  if (kolomKaryaBelumAda(r.error)) r = await supabase.from('Sertifikat_Prestasi').select(kolom).eq('id_siswa', idSiswa).order('diunggah_pada', { ascending: false });
  const data = pastikan(r, 'Gagal memuat riwayat sertifikat.');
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
      karya: keKaryaPrestasi(s),
    };
  });
}

export async function kirimSertifikat(data: {
  namaPrestasi: string; tingkat: string; tahun: string; penyelenggara: string; berkas: File;
  /** Karya yang dijuarai — opsional. */
  karya?: InputKaryaPrestasi | null;
}) {
  const { data: idSiswa } = await supabase.rpc('siswa_saya_id');
  if (!idSiswa) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  // Karya diperiksa & diunggah lebih dulu supaya galat format tidak meninggalkan sertifikat setengah jadi.
  const karya = data.karya ? await siapkanKarya(data.karya) : {};
  const lokasi = await unggahBerkas('sertifikat-prestasi', data.berkas);
  const hasil = await supabase
      .from('Sertifikat_Prestasi')
      .insert({
        ...karya,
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
      .single();
  if (data.karya && kolomKaryaBelumAda(hasil.error)) throw new PesanError(PESAN_MIGRASI_KARYA);
  const r = pastikan(hasil, 'Gagal mengirim sertifikat. Silakan coba lagi.');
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

/** Lampirkan, ganti, atau hapus (karya = null) karya juara pada sertifikat prestasi milik sendiri. */
export async function lampirkanKaryaPrestasi(id: string, karya: InputKaryaPrestasi | null) {
  const k = karya ? await siapkanKarya(karya) : null;
  const { error } = await supabase.rpc('lampirkan_karya_prestasi', {
    p_id: Number(id),
    p_jenis: k?.jenis_karya ?? null,
    p_lokasi: k?.lokasi_karya ?? null,
    p_tautan: k?.tautan_karya ?? null,
    p_keterangan: k?.keterangan_karya ?? null,
  });
  if (error) {
    console.error(error);
    if (error.code === 'PGRST202' || /lampirkan_karya_prestasi/i.test(error.message)) throw new PesanError(PESAN_MIGRASI_KARYA);
    throw new PesanError(/ditolak/i.test(error.message) ? 'Sertifikat yang sudah ditolak tidak bisa diubah.' : 'Gagal menyimpan karya.');
  }
  return { ok: true };
}

/** URL untuk membuka lampiran karya (berkas privat → URL bertanda tangan 10 menit; tautan → apa adanya). */
export async function urlKaryaPrestasi(k: KaryaPrestasi): Promise<string> {
  if (k.jenis === 'tautan') return k.tautan ?? '';
  if (!k.path) throw new PesanError('Berkas karya tidak ditemukan.');
  return urlBerkas(k.path);
}

/* ---------- Akun ---------- */

/** Dari tautan lupa sandi (mode pemulihan) sandi lama tidak diminta. */
export const ubahSandiSiswa = gantiSandiAkun;

/** Guru pembimbing aktif di sekolah siswa (nama + WhatsApp), lewat RPC aman. */
export async function ambilKontakGuru(): Promise<{ nama: string; wa: string; mapel: string }[]> {
  const { data, error } = await supabase.rpc('kontak_guru_sekolah_saya');
  if (error) throw new PesanError('Gagal memuat kontak guru pembimbing.');
  return ((data ?? []) as { nama: string; no_wa: string; mapel: string | null }[]).map((g) => ({
    nama: g.nama, wa: g.no_wa, mapel: g.mapel ?? '',
  }));
}

/** E-sertifikat bisa langsung diunduh; laporan ini hanya untuk kesalahan data (nama, bidang, dll.). */
export async function laporKesalahanSertifikat(idSertifikat: number, pesan: string) {
  const { error } = await supabase.rpc('lapor_kesalahan_sertifikat', { p_id_sertifikat: idSertifikat, p_pesan: pesan });
  if (error) {
    console.error(error);
    throw new PesanError(error.code === 'P0001' ? `${error.message}.` : 'Gagal mengirim laporan.');
  }
  return { ok: true };
}
