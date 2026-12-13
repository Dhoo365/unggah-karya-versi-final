/**
 * Lapisan data untuk halaman Guru.
 *
 * Semua tombol di halaman guru memanggil fungsi di file ini, BUKAN langsung ke database.
 * Data diambil dari Supabase; akses dibatasi RLS ke sekolah guru yang login (akun guru aktif).
 * Fungsi yang masih memakai data contoh ditandai TODO.
 */

import {
  supabase, pastikan, PesanError, panggilFungsi, pasangSesi, gantiSandiAkun, unggahBerkas, urlBerkas, namaBerkas, keDaftar,
} from '../lib/supabase';
import { urlDokumenResmi } from '../lib/dokumenResmi';
import { keJenisKarya, keJenisPeserta, keAnggota, type JenisKarya, type JenisPeserta } from '../lib/jenisKarya';
import { jadwalDariBaris, KOLOM_JADWAL, hariIniWita, type JadwalLomba } from '../lib/tahapanLomba';


/* ---------- Tipe data ---------- */

export type StatusSiswa = 'aktif' | 'lulus' | 'nonaktif' | 'ditangguhkan';

export interface SiswaRingkas {
  id: number;
  nisn: string;
  nama: string;
  kelas: string;
  /** Jenjang sekolah siswa (untuk mencocokkan jenjang lomba). */
  jenjang?: string;
}

export interface DataUploadKarya {
  judul: string;
  nisn: string;
  idBidang: number;
  kategori: string; // nama lomba • bidang (untuk tampilan)
  file: File;
}

export interface KontakGuru {
  email: string;
  telepon: string;
  alamat?: string;
}

const BUCKET_DOKUMEN_LOMBA = 'dokumen-lomba';

const formatTanggal = (iso: string | null | undefined, jam = false) => {
  if (!iso) return '';
  const d = new Date(iso);
  const tgl = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' });
  if (!jam) return tgl;
  return `${tgl} • ${d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' })} WITA`;
};

/** Pesan error RPC (raise exception) → pesan yang ramah pengguna. */
function pesanRpc(error: { message: string } | null, peta: Record<string, string>, bawaan: string): never {
  console.error(error);
  throw new PesanError((error && peta[error.message]) ?? bawaan);
}

const PESAN_UMUM: Record<string, string> = {
  'Jenjang tidak sesuai': 'Lomba ini tidak dibuka untuk jenjang sekolah siswa.',
  'Kuota lomba sudah penuh': 'Kuota peserta lomba ini sudah penuh.',
  'Berkas karya wajib diunggah': 'Berkas karya wajib diunggah untuk lomba ini.',
  'Format berkas tidak sesuai': 'Format berkas karya tidak sesuai dengan ketentuan lomba.',
  'Tautan video wajib diisi': 'Tautan video karya wajib diisi (https://).',
  'Akun guru belum aktif': 'Akun guru Anda belum disetujui admin.',
  'Siswa tidak ditemukan': 'Siswa tidak ditemukan di sekolah Anda.',
  'Siswa tidak aktif': 'Siswa belum aktif (akun belum diverifikasi atau status bukan Aktif).',
  'Lomba tidak sedang dibuka': 'Pendaftaran lomba ini tidak sedang dibuka.',
  'Pendaftaran belum dibuka': 'Pendaftaran lomba ini belum dibuka sesuai jadwal.',
  'Batas pengumpulan sudah lewat': 'Batas pengumpulan karya sudah lewat.',
  'Pendaftaran sudah ditutup': 'Periode pendaftaran lomba ini sudah ditutup.',
  'Unggah karya belum dibuka': 'Periode unggah karya belum dibuka.',
  'Kuota total lomba sudah penuh': 'Kuota total peserta lomba ini sudah penuh.',
  'Karya untuk lomba ini sudah dikirim': 'Siswa ini sudah memiliki karya pada lomba tersebut.',
  'Siswa sudah terdaftar': 'Siswa sudah terdaftar pada lomba ini.',
  'Catatan wajib diisi': 'Catatan wajib diisi (minimal 5 karakter) untuk audit.',
  'Status sama': 'Pilih status yang berbeda dari status sekarang.',
  'Nama tim wajib diisi': 'Nama tim wajib diisi untuk lomba beregu.',
  'Jumlah anggota tim kurang': 'Jumlah anggota tim kurang dari ketentuan lomba.',
  'Jumlah anggota tim melebihi batas': 'Jumlah anggota tim melebihi ketentuan lomba.',
};

/** id Siswa dari NISN (dibatasi RLS ke sekolah guru). */
async function idSiswaDariNisn(nisn: string): Promise<number> {
  const r = pastikan(await supabase.from('Siswa').select('id').eq('nisn', nisn).maybeSingle(), 'Gagal memuat data siswa.');
  if (!r) throw new PesanError('Siswa tidak ditemukan di sekolah Anda.');
  return r.id;
}

/** Nama pengubah untuk audit trail (dengan cache sederhana). */
const cacheNama = new Map<number, string>();
async function namaProfil(id: number | null): Promise<string> {
  if (!id) return 'Sistem';
  if (cacheNama.has(id)) return cacheNama.get(id)!;
  const { data } = await supabase.rpc('nama_profil', { p_id: id });
  const nama = (data as string | null) ?? 'Pengguna';
  cacheNama.set(id, nama);
  return nama;
}

/* ---------- Siswa ---------- */

/** Daftar siswa aktif (akun terverifikasi & status Aktif) untuk pilihan unggah karya / daftar lomba. */
export async function ambilSiswaAktif(): Promise<SiswaRingkas[]> {
  const data = pastikan(
    await supabase
      .from('Siswa')
      .select('id, nisn, kelas, jenjang, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap)')
      .eq('status_akun', 'aktif')
      .eq('status_siswa', 'aktif'),
    'Gagal memuat data siswa.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const daftar = (data as any[]).map((s) => ({
    id: s.id, nisn: s.nisn ?? '', nama: s.Profil_Pengguna.nama_lengkap, kelas: s.kelas ?? '-', jenjang: s.jenjang ?? '',
  }));
  if (!daftar.length) throw new PesanError('Belum ada siswa aktif di sekolah Anda.');
  return daftar.sort((a, b) => a.nama.localeCompare(b.nama));
}

export interface RiwayatStatus {
  id: number;
  jenis: 'status_siswa' | 'verifikasi_akun' | 'ubah_data';
  statusLama: string | null;
  statusBaru: string;
  catatan: string | null;
  oleh: string;
  waktu: string; // ISO
}

export interface SiswaSekolah {
  id: number;
  nama: string;
  nisn: string;
  kelas: string;
  jenjang: string;
  status: StatusSiswa;
  jumlahKarya: number;
  sekolah: string;
}

const KOLOM_SISWA =
  'id, nisn, kelas, jenjang, status_siswa, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap), Sekolah(nama_sekolah), Keikutsertaan(Karya_Lomba(id))';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function keSiswaSekolah(s: any): SiswaSekolah {
  return {
    id: s.id,
    nama: s.Profil_Pengguna.nama_lengkap,
    nisn: s.nisn ?? '',
    kelas: s.kelas ?? '-',
    jenjang: s.jenjang ?? '',
    status: s.status_siswa as StatusSiswa,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jumlahKarya: (s.Keikutsertaan ?? []).reduce((n: number, k: any) => n + (k.Karya_Lomba?.length ?? 0), 0),
    sekolah: s.Sekolah?.nama_sekolah ?? '',
  };
}

/** Semua siswa terverifikasi di sekolah guru (untuk Data Siswa). */
export async function ambilDataSiswa(): Promise<SiswaSekolah[]> {
  const data = pastikan(
    await supabase.from('Siswa').select(KOLOM_SISWA).eq('status_akun', 'aktif'),
    'Gagal memuat data siswa.',
  );
  return (data as unknown[]).map(keSiswaSekolah).sort((a, b) => a.nama.localeCompare(b.nama));
}

export async function ambilSiswaByNisn(nisn: string): Promise<SiswaSekolah> {
  const data = pastikan(await supabase.from('Siswa').select(KOLOM_SISWA).eq('nisn', nisn).maybeSingle(), 'Gagal memuat data siswa.');
  if (!data) throw new PesanError('Siswa tidak ditemukan di sekolah Anda.');
  return keSiswaSekolah(data);
}

/** Audit trail status & verifikasi akun siswa, terbaru dulu. */
export async function ambilRiwayatStatus(idSiswa: number): Promise<RiwayatStatus[]> {
  const data = pastikan(
    await supabase
      .from('Riwayat_Status_Siswa')
      .select('id, jenis, status_lama, status_baru, catatan, diubah_oleh, dibuat_pada')
      .eq('id_siswa', idSiswa)
      .order('dibuat_pada', { ascending: false }),
    'Gagal memuat riwayat status.',
  );
  return Promise.all(
    (data ?? []).map(async (r) => ({
      id: r.id,
      jenis: r.jenis as RiwayatStatus['jenis'],
      statusLama: r.status_lama,
      statusBaru: r.status_baru,
      catatan: r.catatan,
      oleh: await namaProfil(r.diubah_oleh),
      waktu: r.dibuat_pada,
    })),
  );
}

/** Ubah status siswa + catatan audit (RPC `ubah_status_siswa`). */
export async function ubahStatusSiswa(nisn: string, status: StatusSiswa, catatan: string) {
  const id = await idSiswaDariNisn(nisn);
  const { error } = await supabase.rpc('ubah_status_siswa', { p_id_siswa: id, p_status: status, p_catatan: catatan });
  if (error) pesanRpc(error, PESAN_UMUM, 'Gagal menyimpan status siswa.');
  return { ok: true, nisn, status, catatan, waktu: new Date() };
}

export interface DataRevisiSiswa {
  nama: string;
  nisn: string;
  kelas: string;
  jenjang: string;
  /** Alasan revisi (wajib, untuk audit). */
  catatan: string;
}

const PESAN_REVISI: Record<string, string> = {
  ...PESAN_UMUM,
  'Nama tidak valid': 'Nama lengkap minimal 3 karakter.',
  'NISN tidak valid': 'NISN harus 10 digit angka.',
  'Kelas wajib diisi': 'Kelas wajib diisi.',
  'Jenjang tidak valid': 'Pilih jenjang yang tersedia.',
  'NISN sudah dipakai': 'NISN tersebut sudah dipakai siswa lain.',
  'Tidak ada perubahan': 'Belum ada data yang diubah.',
};

/** Guru merevisi data siswa binaan (RPC `revisi_data_siswa`, migrasi 30); tercatat di audit trail. */
export async function revisiDataSiswa(idSiswa: number, data: DataRevisiSiswa) {
  const { error } = await supabase.rpc('revisi_data_siswa', {
    p_id_siswa: idSiswa, p_nama: data.nama, p_nisn: data.nisn, p_kelas: data.kelas,
    p_jenjang: data.jenjang, p_catatan: data.catatan,
  });
  if (error) {
    if (/revisi_data_siswa/i.test(error.message)) {
      console.error(error);
      throw new PesanError('Jalankan migrasi 20261213000030 terlebih dahulu.');
    }
    pesanRpc(error, PESAN_REVISI, 'Gagal menyimpan revisi data siswa.');
  }
  return { ok: true };
}

/* ---------- Lomba (untuk pilihan guru) ---------- */

export interface BidangDibuka {
  idBidang: number;
  idLomba: number;
  lomba: string;
  bidang: string;
  batas: string | null;
  jenisKarya: JenisKarya[];
  jenisPeserta: JenisPeserta;
  minAnggota: number | null;
  maksAnggota: number | null;
  jenjang: string[];
}

/** Semua bidang lomba yang sedang dibuka, untuk dipilih saat mengunggah karya. */
export async function ambilBidangDibuka(): Promise<BidangDibuka[]> {
  const data = pastikan(
    await supabase
      .from('Lomba')
      .select('id, nama_lomba, jenjang, batas_pengumpulan, Bidang_Lomba(id, nama_bidang, jenis_karya, jenis_peserta, min_anggota, maks_anggota)')
      .eq('status', 'dibuka')
      .order('batas_pengumpulan', { ascending: true }),
    'Gagal memuat daftar lomba.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).flatMap((l) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (l.Bidang_Lomba ?? []).map((b: any) => ({
      idBidang: b.id, idLomba: l.id, lomba: l.nama_lomba, bidang: b.nama_bidang ?? '', batas: l.batas_pengumpulan,
      jenisKarya: keJenisKarya(b.jenis_karya), jenisPeserta: keJenisPeserta(b.jenis_peserta), jenjang: l.jenjang ?? [],
      minAnggota: keAnggota(b.min_anggota), maksAnggota: keAnggota(b.maks_anggota),
    })),
  );
}

/* ---------- Karya ---------- */

export type StatusKaryaGuru = 'menunggu' | 'revisi' | 'dinilai';

export interface KaryaSekolah {
  id: number;
  status: StatusKaryaGuru;
  judul: string;
  siswa: string;
  nisn: string;
  kelas: string;
  kategori: string;
  tanggal: string;
  batas?: string;
  file?: string;
  ukuran?: string;
  adaBerkas: boolean;
  alasan?: string;
  skor?: number;
  juriSelesai: number;
  juriTotal: number;
}

const formatUkuran = (byte: number | null | undefined) =>
  byte ? (byte >= 1024 * 1024 ? `${(byte / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(byte / 1024)} KB`) : '';

/** Karya semua siswa di sekolah guru, beserta progres penilaian juri. */
export async function ambilKaryaSekolah(): Promise<KaryaSekolah[]> {
  const [hasil, progres] = await Promise.all([
    supabase
      .from('Karya_Lomba')
      .select(
        'id, judul, status_validasi_berkass, catatan_validasi, batas_revisi, diunggah_pada, lokasi_berkas, ukuran_berkas_byte, lokasi_poster, berkas_pendukung, ' +
          'Keikutsertaan!inner(Siswa!inner(nisn, kelas, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap)), Bidang_Lomba(nama_bidang, Lomba(nama_lomba)))',
      )
      .order('diunggah_pada', { ascending: false }),
    supabase.rpc('progres_penilaian_sekolah'),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = pastikan(hasil, 'Gagal memuat karya siswa.') as any[];
  const peta = new Map<number, { juri_selesai: number; juri_total: number; skor_rata: number | null }>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ((progres.data as any[]) ?? []).map((p) => [p.id_karya, p]),
  );
  return data.map((k) => {
    const s = k.Keikutsertaan.Siswa;
    const bl = k.Keikutsertaan.Bidang_Lomba;
    const p = peta.get(k.id);
    const st = k.status_validasi_berkass;
    const status: StatusKaryaGuru = st === 'revisi' ? 'revisi' : st === 'valid' ? 'dinilai' : 'menunggu';
    const pendukung = (k.berkas_pendukung ?? []) as { nama: string; path: string; ukuran?: number }[];
    const utama = k.lokasi_berkas ?? pendukung[0]?.path ?? k.lokasi_poster ?? null;
    return {
      id: k.id,
      status,
      judul: k.judul ?? '(Tanpa judul)',
      siswa: s.Profil_Pengguna.nama_lengkap,
      nisn: s.nisn ?? '',
      kelas: s.kelas ?? '-',
      kategori: [bl?.Lomba?.nama_lomba, bl?.nama_bidang].filter(Boolean).join(' • '),
      tanggal: formatTanggal(k.diunggah_pada),
      batas: k.batas_revisi ? formatTanggal(k.batas_revisi) : undefined,
      file: namaBerkas(utama) || undefined,
      ukuran: formatUkuran(k.lokasi_berkas ? k.ukuran_berkas_byte : pendukung[0]?.ukuran) || undefined,
      adaBerkas: !!utama,
      alasan: k.catatan_validasi ?? undefined,
      skor: p?.skor_rata != null ? Number(p.skor_rata) : undefined,
      juriSelesai: Number(p?.juri_selesai ?? 0),
      juriTotal: Number(p?.juri_total ?? 0),
    };
  });
}

/** Unggah cepat dari dialog (satu berkas). */
export async function unggahKarya(data: DataUploadKarya) {
  const idSiswa = await idSiswaDariNisn(data.nisn);
  const lokasi = await unggahBerkas(`karya/${data.idBidang}`, data.file);
  const { data: id, error } = await supabase.rpc('kirim_karya_guru', {
    p_id_siswa: idSiswa, p_id_bidang: data.idBidang, p_judul: data.judul, p_deskripsi: '', p_tautan: '',
    p_lokasi_berkas: lokasi, p_jenis_berkas: data.file.type, p_ukuran: data.file.size, p_berkas: [],
  });
  if (error) pesanRpc(error, PESAN_UMUM, 'Gagal mengajukan karya.');
  return { ok: true, id: Number(id) };
}

export async function unggahUlangBerkas(karyaId: number, file: File) {
  const lokasi = await unggahBerkas(`karya/revisi-${karyaId}`, file);
  const { error } = await supabase.rpc('unggah_ulang_karya', {
    p_id: karyaId, p_lokasi: lokasi, p_jenis: file.type, p_ukuran: file.size,
  });
  if (error) pesanRpc(error, { 'Karya tidak dalam status revisi': 'Karya ini tidak sedang menunggu revisi.' }, 'Gagal mengunggah ulang berkas.');
  return { ok: true, karyaId, namaFile: file.name };
}

export async function tarikKarya(karyaId: number) {
  const { error } = await supabase.rpc('tarik_karya', { p_id: karyaId });
  if (error)
    pesanRpc(error, { 'Karya tidak dapat ditarik': 'Karya hanya bisa ditarik selama masih menunggu verifikasi dan belum dinilai.' }, 'Gagal menarik karya.');
  return { ok: true, karyaId };
}

/** URL untuk melihat berkas utama karya (berkas utama → berkas pendukung pertama → poster). */
export async function ambilUrlBerkas(karyaId: number): Promise<string> {
  const k = pastikan(
    await supabase.from('Karya_Lomba').select('lokasi_berkas, berkas_pendukung, lokasi_poster').eq('id', karyaId).maybeSingle(),
    'Gagal memuat berkas.',
  );
  const pendukung = (k?.berkas_pendukung ?? []) as { path: string }[];
  const path = k?.lokasi_berkas ?? pendukung[0]?.path ?? k?.lokasi_poster;
  if (!path) throw new PesanError('Karya ini tidak memiliki berkas.');
  return urlBerkas(path);
}

/* ---------- Lomba ---------- */

/** Daftarkan siswa ke bidang lomba (tanpa karya). */
export async function daftarkanSiswaLomba(idBidang: number, nisn: string) {
  const idSiswa = await idSiswaDariNisn(nisn);
  const { error } = await supabase.rpc('daftarkan_siswa_lomba', { p_id_siswa: idSiswa, p_id_bidang: idBidang });
  if (error) pesanRpc(error, PESAN_UMUM, 'Gagal mendaftarkan siswa.');
  return { ok: true, idBidang, nisn };
}

export async function ambilUrlJuknis(lombaId: number): Promise<string> {
  const l = pastikan(await supabase.from('Lomba').select('lokasi_juknis').eq('id', lombaId).maybeSingle(), 'Gagal memuat juknis.');
  if (!l?.lokasi_juknis) throw new PesanError('Juknis lomba ini belum tersedia.');
  return supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(l.lokasi_juknis).data.publicUrl;
}

/** Pengingat lomba disimpan di perangkat (belum ada tabel notifikasi). */
const KUNCI_PENGINGAT = 'sikarya_pengingat_lomba';
export function ambilPengingatLomba(): number[] {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_PENGINGAT) ?? '[]');
  } catch {
    return [];
  }
}
export async function aturPengingatLomba(lombaId: number, aktif: boolean) {
  const set = new Set(ambilPengingatLomba());
  if (aktif) set.add(lombaId);
  else set.delete(lombaId);
  try {
    localStorage.setItem(KUNCI_PENGINGAT, JSON.stringify([...set]));
  } catch {
    throw new PesanError('Pengingat tidak dapat disimpan di perangkat ini.');
  }
  return { ok: true, lombaId, aktif };
}

export interface LombaGuru {
  id: number;
  status: 'dibuka' | 'segera';
  judul: string;
  deskripsi: string;
  kategori: string;
  jenjang: string[];
  kuota: string;
  batas: string | null;
  mulai: string | null; // YYYY-MM-DD pendaftaran dibuka
  adaJuknis: boolean;
  bidang: { id: number; nama: string }[];
  terdaftar: string[]; // NISN siswa sekolah ini yang sudah terdaftar
  jadwal: JadwalLomba;
}

/**
 * Katalog guru = lomba yang sudah dipublikasikan admin dan pendaftarannya belum ditutup.
 *   'dibuka' : pendaftaran sedang berjalan • 'segera' : sudah dipublikasikan, pendaftaran belum mulai.
 * Lomba draf tidak ditampilkan (belum final).
 */
export async function ambilLombaGuru(): Promise<LombaGuru[]> {
  const hariIni = hariIniWita();
  const [lomba, ikut] = await Promise.all([
    supabase
      .from('Lomba')
      .select(`id, nama_lomba, deskripsi, kategori, jenjang, kuota, status, lokasi_juknis, Bidang_Lomba(id, nama_bidang), ${KOLOM_JADWAL}`)
      .eq('status', 'dibuka')
      .order('batas_pengumpulan', { ascending: true }),
    supabase.from('Keikutsertaan').select('Siswa!inner(nisn), Bidang_Lomba!inner(id_lomba)'),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const daftar = pastikan(lomba, 'Gagal memuat daftar lomba.') as any[];
  const terdaftar = new Map<number, Set<string>>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const k of (ikut.data as any[]) ?? []) {
    const id = k.Bidang_Lomba.id_lomba;
    if (!terdaftar.has(id)) terdaftar.set(id, new Set());
    terdaftar.get(id)!.add(k.Siswa.nisn);
  }
  return daftar
    .map((l) => ({ l, jadwal: jadwalDariBaris(l) }))
    .filter(({ jadwal }) => !jadwal.batasDaftar || jadwal.batasDaftar >= hariIni)
    .map(({ l, jadwal }) => ({
    id: l.id,
    status: (jadwal.mulaiDaftar && jadwal.mulaiDaftar > hariIni ? 'segera' : 'dibuka') as LombaGuru['status'],
    jadwal,
    judul: l.nama_lomba,
    deskripsi: l.deskripsi ?? '',
    kategori: l.kategori ?? '',
    jenjang: l.jenjang ?? [],
    kuota: l.kuota ?? '',
    batas: jadwal.batasDaftar || null,
    mulai: jadwal.mulaiDaftar || null,
    adaJuknis: !!l.lokasi_juknis,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    bidang: (l.Bidang_Lomba ?? []).map((b: any) => ({ id: b.id, nama: b.nama_bidang ?? '' })),
    terdaftar: [...(terdaftar.get(l.id) ?? [])],
  }));
}

/* ---------- Statistik ---------- */

export interface StatistikGuru {
  totalSiswa: number;
  siswaAktif: number;
  siswaLulus: number;
  menungguVerifikasi: number;
  karyaMenunggu: number;
  karyaValid: number;
  karyaRevisi: number;
  karyaTotal: number;
  siswaJuara: number;
}

export async function ambilStatistikGuru(): Promise<StatistikGuru> {
  const r = pastikan(await supabase.rpc('statistik_guru').maybeSingle(), 'Gagal memuat statistik.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = (r ?? {}) as any;
  const n = (v: unknown) => Number(v ?? 0);
  return {
    totalSiswa: n(s.total_siswa), siswaAktif: n(s.siswa_aktif), siswaLulus: n(s.siswa_lulus),
    menungguVerifikasi: n(s.menunggu_verifikasi), karyaMenunggu: n(s.karya_menunggu), karyaValid: n(s.karya_valid),
    karyaRevisi: n(s.karya_revisi), karyaTotal: n(s.karya_total), siswaJuara: n(s.siswa_juara),
  };
}

export interface AktivitasGuru {
  id: number;
  waktu: string;
  judul: string;
  catatan: string | null;
  oleh: string;
  jenis: RiwayatStatus['jenis'];
  statusBaru: string;
}

/** Aktivitas terbaru (audit status & verifikasi) di sekolah guru. */
export async function ambilAktivitasTerbaru(batas = 5): Promise<AktivitasGuru[]> {
  const data = pastikan(
    await supabase
      .from('Riwayat_Status_Siswa')
      .select('id, jenis, status_lama, status_baru, catatan, diubah_oleh, dibuat_pada, Siswa!inner(Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap))')
      .order('dibuat_pada', { ascending: false })
      .limit(batas),
    'Gagal memuat aktivitas.',
  );
  const LABEL: Record<string, string> = {
    aktif: 'Aktif', lulus: 'Lulus', nonaktif: 'Pindah / Non-Aktif', ditangguhkan: 'Ditangguhkan',
    perbaikan: 'Perlu Perbaikan', ditolak: 'Ditolak', menunggu: 'Menunggu',
  };
  return Promise.all(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (data as any[]).map(async (r) => ({
      id: r.id,
      waktu: r.dibuat_pada,
      judul:
        r.jenis === 'verifikasi_akun'
          ? `Akun ${r.Siswa.Profil_Pengguna.nama_lengkap}: ${r.status_baru === 'aktif' ? 'Disetujui' : LABEL[r.status_baru] ?? r.status_baru}`
          : `${r.Siswa.Profil_Pengguna.nama_lengkap}: ${LABEL[r.status_lama] ?? r.status_lama} → ${LABEL[r.status_baru] ?? r.status_baru}`,
      catatan: r.catatan,
      oleh: await namaProfil(r.diubah_oleh),
      jenis: r.jenis,
      statusBaru: r.status_baru,
    })),
  );
}

/* ---------- Profil & dokumen ---------- */

export async function ambilUrlSK(): Promise<string> {
  return ambilUrlBerkasPengajuan();
}

export async function unggahSK(file: File, nomor = '') {
  const lokasi = await unggahBerkas('sk-guru', file);
  pastikan(await supabase.rpc('perbarui_sk_guru', { p_lokasi: lokasi, p_nomor: nomor }), 'Gagal memperbarui SK.');
  return { ok: true, namaFile: file.name };
}

/** Sertifikat penghargaan guru belum disimpan di database. */
export async function ambilUrlSertifikat(_judul: string): Promise<string> {
  throw new PesanError('Sertifikat penghargaan guru belum tersedia.');
}

export async function ambilUrlPanduan(): Promise<string> {
  return urlDokumenResmi('buku-saku-guru');
}

/**
 * Simpan kontak: nomor WhatsApp langsung tersimpan; email baru perlu dikonfirmasi lewat
 * tautan yang dikirim Supabase (setelah dikonfirmasi, email profil ikut berubah otomatis).
 */
export async function simpanKontak(data: KontakGuru) {
  const { error } = await supabase.rpc('perbarui_wa_saya', { p_wa: data.telepon });
  if (error) pesanRpc(error, { 'Nomor tidak valid': 'Nomor WhatsApp minimal 10 digit.' }, 'Gagal menyimpan nomor WhatsApp.');
  const { data: u } = await supabase.auth.getUser();
  let emailMenunggu = false;
  if (u.user && data.email && data.email !== u.user.email) {
    const r = await supabase.auth.updateUser({ email: data.email });
    if (r.error) throw new PesanError('Nomor tersimpan, tetapi email gagal diubah. Coba alamat email lain.');
    emailMenunggu = true;
  }
  return { ok: true, ...data, emailMenunggu };
}

/** Preferensi notifikasi disimpan di perangkat (belum ada layanan notifikasi). */
export async function aturNotifikasi(aktif: boolean) {
  try {
    localStorage.setItem('sikarya_notifikasi_guru', aktif ? '1' : '0');
  } catch {
    throw new PesanError('Pengaturan tidak dapat disimpan di perangkat ini.');
  }
  return { ok: true, aktif };
}

export function ambilPreferensiNotifikasi(): boolean {
  try {
    return localStorage.getItem('sikarya_notifikasi_guru') !== '0';
  } catch {
    return true;
  }
}

/** Ganti kata sandi (sandi lama diperiksa; dari tautan lupa sandi tidak diminta). */
export const gantiKataSandi = gantiSandiAkun;

/* ---------- Sesi & akun ---------- */

export async function keluarAkun() {
  await supabase.auth.signOut();
  return { ok: true };
}

/** Status akun di database → status yang dipakai halaman guru. */
const KE_STATUS_AKUN: Record<string, StatusAkun> = {
  aktif: 'disetujui', menunggu: 'menunggu', perbaikan: 'perbaikan', ditolak: 'ditolak',
};

export interface AkunGuru {
  nama: string;
  nuptk: string;
  nip: string;
  mapel: string;
  cabdin: string;
  sekolah: string;
  idSekolah: number | null;
  jenjangSekolah: string;      // SMA / SMK / SLB
  email: string;
  wa: string;
  status: StatusAkun;
  catatan: string | null;      // catatan verifikator
  nomorSk: string;
  namaSk: string;              // nama berkas SK yang terunggah
  tiket: string;
}

export async function ambilAkunGuru(): Promise<AkunGuru> {
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  const r = pastikan(
    await supabase
      .from('Guru')
      .select('nuptk, nip, mapel, cabdin, id_sekolah, status_akun, catatan_verifikasi, nomor_sk, lokasi_sk, Profil_Pengguna!Guru_id_profil_fkey!inner(nama_lengkap, email, no_wa), Sekolah(nama_sekolah, jenjang)')
      .maybeSingle(),
    'Gagal memuat data akun.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = r as any;
  if (!g) throw new PesanError('Akun ini bukan akun guru.');
  return {
    nama: g.Profil_Pengguna.nama_lengkap,
    nuptk: g.nuptk ?? '',
    nip: g.nip ?? '',
    mapel: g.mapel ?? '',
    cabdin: g.cabdin ?? '',
    sekolah: g.Sekolah?.nama_sekolah ?? '',
    idSekolah: g.id_sekolah,
    jenjangSekolah: g.Sekolah?.jenjang ?? '',
    email: g.Profil_Pengguna.email ?? '',
    wa: g.Profil_Pengguna.no_wa ?? '',
    status: KE_STATUS_AKUN[g.status_akun] ?? 'menunggu',
    catatan: g.catatan_verifikasi,
    nomorSk: g.nomor_sk ?? '',
    namaSk: namaBerkas(g.lokasi_sk),
    tiket: 'REG-GURU-' + s.session.user.id.slice(0, 8).toUpperCase(),
  };
}

/** Login guru dengan NUPTK (lewat Edge Function `auth-nisn`). */
export async function loginGuru(nuptk: string, password: string): Promise<{ nama: string; status: StatusAkun }> {
  // Jangan menulis kata sandi ke console atau log.
  const sesi = await panggilFungsi<{ access_token: string; refresh_token: string }>('auth-nisn', {
    aksi: 'login', jenis: 'guru', nuptk, password,
  });
  await pasangSesi(sesi);
  const akun = await ambilAkunGuru();
  return { nama: akun.nama, status: akun.status };
}

/** Kirim tautan atur ulang sandi ke email guru yang terdaftar dengan NUPTK ini. */
export async function kirimResetSandiGuru(nuptk: string) {
  await panggilFungsi('auth-nisn', {
    aksi: 'lupa-sandi', jenis: 'guru', nuptk, redirectTo: `${window.location.origin}/gurukatasandi`,
  });
  return { ok: true };
}

/* =====================================================================
 * Tambahan untuk halaman: Kontak, Panduan, Pengumuman, Riwayat Siswa,
 * Unggah Karya, Pendaftaran Guru & Status Akun
 * ===================================================================== */

export type StatusAkun = 'menunggu' | 'disetujui' | 'ditolak' | 'perbaikan';

/* ---------- Kontak ---------- */

/* ---------- Dokumen & pengumuman ---------- */

/** URL dokumen umum (buku saku, juknis, format, notulensi, dll). */
/** Dokumen resmi untuk guru (diunggah admin). `regulasi` memakai id kartu di halaman Panduan. */
export async function ambilUrlDokumen(jenis: string, id: number | string = ''): Promise<string> {
  if (jenis === 'buku-saku-guru') return urlDokumenResmi('buku-saku-guru');
  if (jenis === 'regulasi') {
    const peta = { 1: 'juknis-lomba', 2: 'format-pakta-orisinalitas', 3: 'panduan-rubrik' } as const;
    const kode = peta[Number(id) as keyof typeof peta];
    if (kode) return urlDokumenResmi(kode);
  }
  throw new PesanError('Dokumen ini belum tersedia.');
}


// GANTI dengan kanal YouTube resmi Dikda Sulut
export const URL_YOUTUBE_DIKDA = 'https://www.youtube.com/';

/* ---------- Portofolio siswa ---------- */

export interface LombaSiswaGuru {
  id: number;            // id Karya_Lomba
  tipe: 'proses' | 'juara' | 'peserta';
  kompetisi: string;
  label: string;
  judul: string;
  tanggal: string;
  skor: string;
  catatan?: string;
  idSertifikat: number | null;
}

/** Riwayat lomba & karya seorang siswa di sekolah guru. */
export async function ambilPortofolioSiswa(nisn: string): Promise<LombaSiswaGuru[]> {
  const idSiswa = await idSiswaDariNisn(nisn);
  const [hasil, progres] = await Promise.all([
    supabase
      .from('Keikutsertaan')
      .select(
        'id, Bidang_Lomba(nama_bidang, Lomba(nama_lomba, tanggal_mulai)), ' +
          'Karya_Lomba!inner(id, judul, diunggah_pada, status_validasi_berkass, catatan_validasi), ' +
          'Hasil_Lomba(nilai_akhir, peringkat, catatan_juri, status_pengumuman, Sertifikat_Pemenang(id))',
      )
      .eq('id_siswa', idSiswa)
      .order('tanggal_pendaftaran', { ascending: false }),
    supabase.rpc('progres_penilaian_sekolah'),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = pastikan(hasil, 'Gagal memuat portofolio siswa.') as any[];
  const skorSementara = new Map<number, number | null>(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ((progres.data as any[]) ?? []).map((p) => [p.id_karya, p.skor_rata]),
  );
  const LABEL_PROSES: Record<string, string> = {
    menunggu: 'Menunggu Verifikasi Berkas', revisi: 'Perlu Revisi Berkas', valid: 'Sedang Dinilai Juri', ditolak: 'Berkas Ditolak',
  };
  return data.map((k) => {
    const karya = keDaftar(k.Karya_Lomba)[0];
    const lomba = k.Bidang_Lomba?.Lomba;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const h = keDaftar<any>(k.Hasil_Lomba).find((x) => x.status_pengumuman === 'diumumkan');
    const juara = h && h.peringkat >= 1 && h.peringkat <= 3;
    const skor = h?.nilai_akhir ?? skorSementara.get(karya.id);
    return {
      id: karya.id,
      tipe: h ? (juara ? 'juara' : 'peserta') : 'proses',
      kompetisi: [lomba?.nama_lomba, k.Bidang_Lomba?.nama_bidang].filter(Boolean).join(' • '),
      label: h
        ? juara ? `Juara ${h.peringkat}` : h.peringkat ? `Peringkat ${h.peringkat}` : 'Peserta'
        : LABEL_PROSES[karya.status_validasi_berkass] ?? 'Diproses',
      judul: karya.judul ?? '(Tanpa judul)',
      tanggal: formatTanggal(karya.diunggah_pada),
      skor: skor != null ? String(skor) : '-',
      catatan: h?.catatan_juri ?? karya.catatan_validasi ?? undefined,
      idSertifikat: keDaftar<{ id: number }>(h?.Sertifikat_Pemenang)[0]?.id ?? null,
    };
  });
}


/* ---------- Unggah karya (formulir lengkap) ---------- */

/** Sama dengan formulir siswa: siswa terpilih = ketua tim, guru pengunggah = guru pembimbing. */
export interface DataKaryaLengkap {
  idSiswa: number;
  idBidang: number;
  judul: string;
  deskripsi: string;
  /** Tautan video (wajib bila lomba berbasis video). */
  tautan: string;
  berkasUtama: File | null;
  /** Berkas administrasi (PDF). */
  berkas: { nama: string; file: File }[];
  /** Lomba beregu: nama tim & anggota selain ketua. */
  namaTim: string;
  anggota: string[];
}

export async function kirimKaryaLengkap(data: DataKaryaLengkap) {
  const folder = `karya/${data.idBidang}`;
  const pendukung = [];
  for (const b of data.berkas) {
    pendukung.push({ nama: b.nama, path: await unggahBerkas(folder, b.file), ukuran: b.file.size });
  }
  const utama = data.berkasUtama ? await unggahBerkas(folder, data.berkasUtama) : null;
  const { data: id, error } = await supabase.rpc('kirim_karya_guru', {
    p_id_siswa: data.idSiswa, p_id_bidang: data.idBidang, p_judul: data.judul, p_deskripsi: data.deskripsi,
    p_tautan: data.tautan, p_lokasi_berkas: utama, p_jenis_berkas: data.berkasUtama?.type ?? null,
    p_ukuran: data.berkasUtama?.size ?? null, p_berkas: pendukung,
    p_nama_tim: data.namaTim || null, p_anggota: data.anggota,
  });
  if (error) {
    if (/p_nama_tim|p_anggota|kirim_karya_guru/i.test(error.message)) {
      console.error(error);
      throw new PesanError('Jalankan migrasi 20261212000029 terlebih dahulu.');
    }
    pesanRpc(error, PESAN_UMUM, 'Gagal mengirim karya.');
  }
  return { ok: true, id: Number(id) };
}

/* ---------- Pendaftaran & status akun guru ---------- */

export interface DataDaftarGuru {
  nuptk: string;
  nik: string;
  nama: string;
  cabang: string;
  idSekolah: number; // id dari tabel Sekolah (daftar baku)
  mapel: string;
  wa: string;
  email: string;
  sandi: string;
  berkas: File;
}

/**
 * Daftar akun guru lewat Edge Function `daftar-guru` (sekaligus mengunggah SK).
 * Supabase mengirim email konfirmasi; setelah dikonfirmasi guru bisa masuk dengan NUPTK.
 */
export async function daftarAkunGuru(data: DataDaftarGuru) {
  // Jangan menulis kata sandi ke console atau log.
  const fd = new FormData();
  fd.append('nuptk', data.nuptk);
  fd.append('nik', data.nik);
  fd.append('nama', data.nama);
  fd.append('cabdin', data.cabang);
  fd.append('id_sekolah', String(data.idSekolah));
  fd.append('mapel', data.mapel);
  fd.append('wa', data.wa);
  fd.append('email', data.email);
  fd.append('sandi', data.sandi);
  fd.append('redirectTo', `${window.location.origin}${'/loginguru'}`);
  fd.append('berkas', data.berkas);
  return panggilFungsi<{ ok: true; noReg: string; berkasTersimpan: boolean }>('daftar-guru', fd);
}

/** Status akun guru yang login + posisi antrean verifikasi. */
export async function cekStatusAkun(): Promise<{
  status: StatusAkun; antrean: number; tahap: string; catatan: string | null; verifikator: string | null;
  diverifikasiPada: string | null; batasPerbaikan: string | null;
}> {
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) throw new PesanError('Silakan konfirmasi email Anda lalu masuk dengan NUPTK untuk melihat status.');
  const r = pastikan(await supabase.rpc('status_akun_guru_saya').maybeSingle(), 'Gagal memeriksa status akun.');
  if (!r) throw new PesanError('Akun ini bukan akun guru.');
  const x = r as {
    status: string; antrean: number; catatan: string | null; verifikator: string | null;
    diverifikasi_pada: string | null; batas_perbaikan: string | null;
  };
  return {
    status: KE_STATUS_AKUN[x.status] ?? 'menunggu',
    antrean: Number(x.antrean ?? 0),
    tahap: 'Verifikator Admin SIKARYA',
    catatan: x.catatan,
    verifikator: x.verifikator,
    diverifikasiPada: x.diverifikasi_pada,
    batasPerbaikan: x.batas_perbaikan,
  };
}

export async function kirimKoreksiBerkas(data: { nomorSk: string; catatan: string; file: File }) {
  const lokasi = await unggahBerkas('sk-guru', data.file);
  pastikan(
    await supabase.rpc('kirim_koreksi_guru', { p_nomor_sk: data.nomorSk, p_lokasi_sk: lokasi, p_catatan: data.catatan }),
    'Gagal mengirim koreksi. Pastikan akun Anda sedang dalam status perbaikan.',
  );
  return { ok: true };
}

/** URL berkas SK yang diunggah saat pendaftaran / koreksi. */
export async function ambilUrlBerkasPengajuan(): Promise<string> {
  const g = pastikan(await supabase.from('Guru').select('lokasi_sk').maybeSingle(), 'Gagal memuat berkas.');
  if (!g?.lokasi_sk) throw new PesanError('Berkas SK belum terunggah.');
  return urlBerkas(g.lokasi_sk);
}

/* =====================================================================
 * Verifikasi akun siswa oleh guru (halaman GuruVerifikasiSiswa)
 * ===================================================================== */

export type KeputusanVerifikasi = 'aktif' | 'perbaikan' | 'ditolak';

export interface PendaftarSiswa {
  id: number;
  nama: string;
  nisn: string;
  jenjang: string;
  kelas: string;
  email: string;
  wa: string;
  didaftarPada: string | null;
  diperbaruiPada: string | null;
  kartuPelajar: string | null;  // path Storage
  namaKartuPelajar: string;
  catatanSiswa: string | null;  // tanggapan siswa setelah perbaikan
  pernahDiperbaiki: boolean;
}

/** Siswa di sekolah guru yang menunggu verifikasi akun (RLS membatasi ke sekolah guru). */
export async function ambilSiswaMenunggu(): Promise<PendaftarSiswa[]> {
  const data = pastikan(
    await supabase
      .from('Siswa')
      .select('id, nisn, jenjang, kelas, dibuat_pada, diperbarui_data, lokasi_kartu_pelajar, catatan_siswa, diverifikasi_pada, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap, email, no_wa)')
      .eq('status_akun', 'menunggu')
      .order('dibuat_pada', { ascending: true }),
    'Gagal memuat daftar pendaftar.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((s) => ({
    id: s.id,
    nama: s.Profil_Pengguna.nama_lengkap,
    nisn: s.nisn ?? '',
    jenjang: s.jenjang ?? '',
    kelas: s.kelas ?? '',
    email: s.Profil_Pengguna.email ?? '',
    wa: s.Profil_Pengguna.no_wa ?? '',
    didaftarPada: s.dibuat_pada,
    diperbaruiPada: s.diperbarui_data,
    kartuPelajar: s.lokasi_kartu_pelajar,
    namaKartuPelajar: namaBerkas(s.lokasi_kartu_pelajar),
    catatanSiswa: s.catatan_siswa,
    pernahDiperbaiki: !!s.diverifikasi_pada,
  }));
}

export async function verifikasiAkunSiswa(idSiswa: number, keputusan: KeputusanVerifikasi, catatan: string, batasHari = 3) {
  const { error } = await supabase.rpc('verifikasi_akun_siswa', {
    p_id_siswa: idSiswa, p_keputusan: keputusan, p_catatan: catatan, p_batas_hari: batasHari,
  });
  if (error) {
    console.error(error);
    const pesan: Record<string, string> = {
      'Akun guru belum aktif': 'Akun guru Anda belum disetujui, sehingga belum bisa memverifikasi siswa.',
      'Catatan wajib diisi': 'Catatan wajib diisi (minimal 5 karakter) untuk perbaikan atau penolakan.',
    };
    throw new PesanError(pesan[error.message] ?? 'Gagal menyimpan keputusan. Data siswa mungkin sudah diverifikasi guru lain.');
  }
  return { ok: true };
}

export const ambilUrlKartuPelajar = (path: string) => urlBerkas(path);
/* ---------- Pengumuman resmi (diterbitkan admin) ---------- */

export interface PengumumanGuru {
  id: number;
  judul: string;
  isi: string;
  /** Ringkasan singkat dari admin (bisa sama dengan isi). */
  ringkasan: string;
  waktu: string;
  lampiran: string | null; // URL publik PDF lampiran
  namaLampiran: string;
  tautanRapat: string | null;
  /** YYYY-MM-DD; lewat dari tanggal ini → arsip. '' = tanpa batas. */
  tampilSampai: string;
  /** Waktu isi diubah admin setelah terbit (null = belum pernah). */
  diperbarui: string | null;
}

/** Pengumuman berstatus terbit, terbaru dulu (RLS: hanya yang terbit yang terbaca). */
export async function ambilPengumumanGuru(): Promise<PengumumanGuru[]> {
  const data = pastikan(
    await supabase
      .from('Pengumuman')
      .select('*') // termasuk tampil_sampai (migrasi 21) bila sudah ada
      .eq('status', 'terbit')
      .order('diterbitkan_pada', { ascending: false, nullsFirst: false })
      .limit(200),
    'Gagal memuat pengumuman.',
  );
  return (data ?? []).map((p) => ({
    id: p.id,
    judul: p.judul,
    isi: (p.isi || p.ringkasan || '').trim(),
    ringkasan: (p.ringkasan || '').trim(),
    waktu: p.diterbitkan_pada ?? p.dibuat_pada,
    lampiran: p.lokasi_lampiran
      ? supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(p.lokasi_lampiran).data.publicUrl
      : null,
    namaLampiran: namaBerkas(p.lokasi_lampiran),
    tautanRapat: p.tautan_rapat,
    tampilSampai: p.tampil_sampai ?? '',
    diperbarui: p.diperbarui_pada ?? null,
  }));
}
