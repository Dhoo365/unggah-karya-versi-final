/**
 * Lapisan data untuk halaman Admin (Supabase).
 *
 * Akses dibatasi oleh RLS: hanya pengguna dengan Profil_Pengguna.peran = 'admin' yang bisa
 * membaca/mengubah data di sini. Akun juri dibuat lewat Edge Function `kelola-juri`
 * (butuh service role untuk membuat akun Auth + email undangan).
 *
 */
import {
  supabase, PesanError, pastikan, panggilFungsi, pasangSesi, urlBerkas, namaBerkas, unggahBerkas,
} from '../lib/supabase';
import { urlDokumenResmi } from '../lib/dokumenResmi';
import { keKaryaPrestasi, type KaryaPrestasi } from '../lib/karyaPrestasi';
import { keJenisKarya, keJenisPeserta, keAnggota, type JenisKarya, type JenisPeserta } from '../lib/jenisKarya';
import { jadwalDariBaris, KOLOM_JADWAL, type JadwalLomba } from '../lib/tahapanLomba';

const BUCKET_DOKUMEN_LOMBA = 'dokumen-lomba';

async function idProfilSaya(): Promise<number> {
  const { data, error } = await supabase.rpc('profil_saya_id');
  if (error || !data) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  return data as number;
}

/* ---------- Autentikasi ---------- */

/** Pilihan "Unit Kerja Otoritas" di halaman login (hanya informasi, semua admin akses penuh). */
export const UNIT_KERJA: Record<string, string> = {
  'disdikbud-manado-pembinaan': 'Dikda Sulut - Seksi Pembinaan',
  'disdikbud-manado-dapodik': 'Dikda Sulut - Verifikator Data Peserta',
  'cabdin-sulut-manado': 'Cabang Dinas Pendidikan Sulut - Wilayah Manado',
  'tim-lomba-sikarya': 'Tim Pengelola Lomba SIKARYA Sulut',
};

export interface AkunAdmin {
  nama: string;
  email: string;
  nomor: string;
  unit: string;
}

export async function ambilAkunAdmin(): Promise<AkunAdmin> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  const p = pastikan(
    await supabase
      .from('Profil_Pengguna')
      .select('nama_lengkap, email, nomor_induk, unit_kerja, peran')
      .eq('id_auth', u.user.id)
      .maybeSingle(),
    'Gagal memuat akun admin.',
  );
  if (!p || p.peran !== 'admin') throw new PesanError('Akun ini bukan akun administrator.');
  return { nama: p.nama_lengkap, email: p.email ?? '', nomor: p.nomor_induk ?? '', unit: p.unit_kerja ?? '' };
}

/** Login dengan NIP / ID Petugas (dicari ke email di Edge Function `auth-nisn`). */
export async function loginAdmin(nip: string, password: string, unit: string) {
  // Jangan menulis kata sandi ke console atau log.
  const sesi = await panggilFungsi<{ access_token: string; refresh_token: string }>('auth-nisn', {
    aksi: 'login', jenis: 'petugas', peran: 'admin', nomor: nip, password,
  });
  await pasangSesi(sesi);
  try {
    const akun = await ambilAkunAdmin();
    const label = UNIT_KERJA[unit];
    if (label && label !== akun.unit) {
      await supabase.from('Profil_Pengguna').update({ unit_kerja: label }).eq('nomor_induk', akun.nomor);
      akun.unit = label;
    }
    return { ok: true, nama: akun.nama, unit: akun.unit };
  } catch (e) {
    await supabase.auth.signOut();
    throw e;
  }
}

/** Kirim tautan atur ulang sandi ke email admin yang terdaftar dengan NIP ini. */
export async function kirimResetSandiAdmin(nip: string) {
  await panggilFungsi('auth-nisn', {
    aksi: 'lupa-sandi', jenis: 'petugas', peran: 'admin', nomor: nip,
    redirectTo: `${window.location.origin}/adminlogin`,
  });
  return { ok: true };
}

/** Simpan unit kerja admin yang sedang login. */
export async function ubahUnitAdmin(unit: string) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  pastikan(
    await supabase.from('Profil_Pengguna').update({ unit_kerja: unit, diperbarui_pada: new Date().toISOString() }).eq('id_auth', u.user.id),
    'Gagal menyimpan unit kerja.',
  );
  return { ok: true };
}

/** Ganti sandi saat membuka tautan atur ulang dari email (mode pemulihan). */
export async function aturSandiBaru(sandiBaru: string) {
  const { error } = await supabase.auth.updateUser({ password: sandiBaru });
  if (error) throw new PesanError('Gagal menyimpan kata sandi. Gunakan sandi lain yang lebih kuat.');
  return { ok: true };
}

/** SSO ASN Digital Sulut belum tersedia. */
export async function ambilUrlSso(): Promise<string> {
  throw new PesanError('Login SSO ASN Digital Sulut belum tersedia. Gunakan NIP dan kata sandi.');
}

export async function keluarAdmin() {
  await supabase.auth.signOut();
  return { ok: true };
}

/* ---------- Statistik ---------- */

export interface StatistikAdmin {
  lombaAktif: number;
  siswaTerdaftar: number;
  juriAktif: number;
  sertifikatValid: number;
  guruMenunggu: number;
  siswaMenunggu: number;
  karyaMenunggu: number;
  sekolah: number;
}

export async function ambilStatistikAdmin(): Promise<StatistikAdmin> {
  const data = pastikan(await supabase.rpc('statistik_admin').maybeSingle(), 'Gagal memuat statistik.');
  const s = (data ?? {}) as Record<string, number>;
  return {
    lombaAktif: Number(s.lomba_aktif ?? 0),
    siswaTerdaftar: Number(s.siswa_terdaftar ?? 0),
    juriAktif: Number(s.juri_aktif ?? 0),
    sertifikatValid: Number(s.sertifikat_valid ?? 0),
    guruMenunggu: Number(s.guru_menunggu ?? 0),
    siswaMenunggu: Number(s.siswa_menunggu ?? 0),
    karyaMenunggu: Number(s.karya_menunggu ?? 0),
    sekolah: Number(s.sekolah ?? 0),
  };
}

/* ---------- Lomba ---------- */

/** Jenjang yang dikelola Dikda Sulut (kode disimpan di Lomba.jenjang). */
export const JENJANG_LOMBA = [
  { kode: 'SMA', label: 'SMA / MA' },
  { kode: 'SMK', label: 'SMK Vokasi' },
  { kode: 'SLB', label: 'SLB / Khusus' },
];

export type StatusLomba = 'draf' | 'dibuka' | 'ditutup' | 'selesai';

export interface BidangAdmin {
  id: number;
  nama: string;
  deskripsi: string;
  peserta: number;
  jenisKarya: JenisKarya[];
  jenisPeserta: JenisPeserta;
  /** Jumlah orang per kelompok termasuk ketua (hanya bidang tim; null = bebas). */
  minAnggota: number | null;
  maksAnggota: number | null;
}

export interface LombaAdmin {
  id: number;
  judul: string;
  deskripsi: string;
  kategori: string;
  jenjang: string[];
  status: StatusLomba;
  /** Maksimal peserta per sekolah untuk setiap bidang (null = bebas). */
  kuota: number | null;
  /** Maksimal peserta keseluruhan lomba (null = bebas). */
  kuotaTotal: number | null;
  terisi: number;
  batas: string | null; // ISO, batas unggah karya
  mulai: string | null; // YYYY-MM-DD, pendaftaran dibuka
  pengumuman: string | null; // ISO
  jadwal: JadwalLomba;
  juknis: string | null; // path di bucket dokumen-lomba
  poster: string | null; // path di bucket dokumen-lomba
  syarat: string[];
  bidang: BidangAdmin[];
}

interface BarisLombaAdmin {
  id: number; nama_lomba: string; deskripsi: string | null; kategori: string | null; jenjang: string[] | null;
  status: string | null; kuota_maks: number | null; kuota_total: number | null; batas_pengumpulan: string | null;
  lokasi_juknis: string | null; lokasi_poster: string | null; syarat: string | null;
  tanggal_mulai: string | null; tanggal_pengumuman: string | null; batas_pendaftaran: string | null; mulai_unggah: string | null;
  mulai_verifikasi: string | null; selesai_verifikasi: string | null; mulai_penjurian: string | null; selesai_penjurian: string | null;
  Bidang_Lomba: {
    id: number; nama_bidang: string | null; deskripsi: string | null; jenis_karya: string[] | null; jenis_peserta: string | null;
    min_anggota: number | null; maks_anggota: number | null;
    Keikutsertaan: { count: number }[];
  }[];
}

const KOLOM_LOMBA_ADMIN =
  'id, nama_lomba, deskripsi, kategori, jenjang, status, kuota_maks, kuota_total, lokasi_juknis, lokasi_poster, syarat, ' +
  KOLOM_JADWAL +
  ', Bidang_Lomba(id, nama_bidang, deskripsi, jenis_karya, jenis_peserta, min_anggota, maks_anggota, Keikutsertaan(count))';

/** Pecah teks persyaratan (satu baris = satu syarat). */
export const pecahSyarat = (teks: string | null | undefined) =>
  (teks ?? '').split(/\r?\n/).map((s) => s.replace(/^\s*[-•*\d.)]+\s*/, '').trim()).filter(Boolean);

function keLombaAdmin(l: BarisLombaAdmin): LombaAdmin {
  const bidang = (l.Bidang_Lomba ?? [])
    .map((b) => ({
      id: b.id, nama: b.nama_bidang ?? '-', deskripsi: b.deskripsi ?? '', peserta: b.Keikutsertaan?.[0]?.count ?? 0,
      jenisKarya: keJenisKarya(b.jenis_karya), jenisPeserta: keJenisPeserta(b.jenis_peserta),
      minAnggota: keAnggota(b.min_anggota), maksAnggota: keAnggota(b.maks_anggota),
    }))
    .sort((a, b) => a.id - b.id);
  return {
    id: l.id,
    judul: l.nama_lomba,
    deskripsi: l.deskripsi ?? '',
    kategori: l.kategori ?? '',
    jenjang: l.jenjang ?? [],
    status: (l.status ?? 'draf') as StatusLomba,
    kuota: l.kuota_maks,
    kuotaTotal: l.kuota_total,
    terisi: bidang.reduce((n, b) => n + b.peserta, 0),
    batas: l.batas_pengumpulan,
    mulai: l.tanggal_mulai,
    pengumuman: l.tanggal_pengumuman,
    jadwal: jadwalDariBaris(l),
    juknis: l.lokasi_juknis,
    poster: l.lokasi_poster,
    syarat: pecahSyarat(l.syarat),
    bidang,
  };
}

export async function ambilDaftarLombaAdmin(): Promise<LombaAdmin[]> {
  const data = pastikan(
    await supabase.from('Lomba').select(KOLOM_LOMBA_ADMIN).order('dibuat_pada', { ascending: false }),
    'Gagal memuat daftar lomba.',
  );
  return (data as unknown as BarisLombaAdmin[]).map(keLombaAdmin);
}

export async function ambilLombaAdmin(id: number): Promise<LombaAdmin | null> {
  const data = pastikan(
    await supabase.from('Lomba').select(KOLOM_LOMBA_ADMIN).eq('id', id).maybeSingle(),
    'Gagal memuat data lomba.',
  );
  return data ? keLombaAdmin(data as unknown as BarisLombaAdmin) : null;
}

/** Galat dari aturan database (raise exception) diteruskan apa adanya ke admin. */
function pastikanAturan<T>(hasil: { data: T; error: { message: string; code?: string } | null }, pesan: string): T {
  if (hasil.error) {
    console.error(hasil.error);
    throw new PesanError(hasil.error.code === 'P0001' ? `${hasil.error.message}.` : pesan);
  }
  return hasil.data;
}

export interface DataBidang {
  id?: number;
  nama: string;
  deskripsi: string;
  jenisKarya: JenisKarya[];
  jenisPeserta: JenisPeserta;
  minAnggota: number | null;
  maksAnggota: number | null;
}

export interface DataLomba {
  judul: string;
  jenjang: string[];          // kode: SMA / SMK / SLB
  kategori: string;
  deskripsi: string;
  kuota: number | null;       // per sekolah tiap bidang
  kuotaTotal: number | null;  // keseluruhan lomba
  jadwal: JadwalLomba;
  syarat: string;             // satu baris = satu syarat
}

const batasWita = (tgl: string, jam: string) => `${tgl}T${/^\d{2}:\d{2}$/.test(jam) ? jam : '23:59'}:00+08:00`;
const pagiWita = (tgl: string) => `${tgl}T08:00:00+08:00`;

function kolomLomba(d: DataLomba): Record<string, unknown> {
  const j = d.jadwal;
  return {
    nama_lomba: d.judul,
    jenjang: d.jenjang,
    kategori: d.kategori || null,
    deskripsi: d.deskripsi || null,
    kuota_maks: d.kuota,
    kuota_total: d.kuotaTotal,
    syarat: d.syarat.trim() || null,
    tanggal_mulai: j.mulaiDaftar || null,
    batas_pendaftaran: j.batasDaftar || null,
    mulai_unggah: j.mulaiUnggah || null,
    batas_pengumpulan: j.batasUnggah ? batasWita(j.batasUnggah, j.jamBatasUnggah) : null,
    tanggal_selesai: j.batasUnggah || null,
    mulai_verifikasi: j.mulaiVerifikasi || null,
    selesai_verifikasi: j.selesaiVerifikasi || null,
    mulai_penjurian: j.mulaiPenjurian || null,
    selesai_penjurian: j.selesaiPenjurian || null,
    tanggal_pengumuman: j.pengumuman ? pagiWita(j.pengumuman) : null,
  };
}

/** Lomba baru selalu disimpan sebagai draf; publikasikan lewat `aturStatusLomba`. */
export async function buatLomba(data: DataLomba) {
  const dibuatOleh = await idProfilSaya();
  const lomba = pastikanAturan(
    await supabase
      .from('Lomba')
      .insert({ ...kolomLomba(data), status: 'draf', dibuat_oleh: dibuatOleh })
      .select('id')
      .single(),
    'Gagal membuat lomba.',
  )!;
  return { ok: true, id: lomba.id as number };
}

export async function ubahLomba(id: number, data: DataLomba) {
  pastikanAturan(
    await supabase.from('Lomba').update({ ...kolomLomba(data), diperbarui_pada: new Date().toISOString() }).eq('id', id),
    'Gagal menyimpan perubahan lomba.',
  );
  kirimEmailDiam(); // perubahan jadwal → email sekolah
  return { ok: true, id };
}

export async function aturStatusLomba(id: number, status: StatusLomba) {
  pastikanAturan(
    await supabase.from('Lomba').update({ status, diperbarui_pada: new Date().toISOString() }).eq('id', id),
    'Gagal mengubah status lomba.',
  );
  kirimEmailDiam(); // lomba dibuka → email sekolah
  return { ok: true, id };
}

/** Tambah / perbarui bidang lomba. */
export async function simpanBidang(idLomba: number, b: DataBidang) {
  if (!b.jenisKarya.length) throw new PesanError(`Pilih minimal satu bentuk karya untuk bidang ${b.nama}.`);
  const tim = b.jenisPeserta === 'tim';
  const isi = {
    nama_bidang: b.nama.trim(),
    deskripsi: b.deskripsi.trim() || null,
    jenis_karya: b.jenisKarya,
    jenis_peserta: b.jenisPeserta,
    min_anggota: tim ? b.minAnggota : null,
    maks_anggota: tim ? b.maksAnggota : null,
  };
  if (b.id) {
    pastikanAturan(
      await supabase.from('Bidang_Lomba').update({ ...isi, diperbarui_pada: new Date().toISOString() }).eq('id', b.id),
      `Gagal menyimpan bidang ${b.nama}.`,
    );
    return { ok: true, id: b.id };
  }
  const r = pastikanAturan(
    await supabase.from('Bidang_Lomba').insert({ ...isi, id_lomba: idLomba }).select('id').single(),
    `Gagal menambah bidang ${b.nama}.`,
  )!;
  return { ok: true, id: r.id as number };
}

export async function hapusBidangLomba(idBidang: number) {
  const { count } = await supabase
    .from('Keikutsertaan')
    .select('id', { count: 'exact', head: true })
    .eq('id_bidang_lomba', idBidang);
  if (count) throw new PesanError('Bidang ini sudah memiliki peserta, tidak bisa dihapus.');
  await supabase.from('Kriteria_Penilaian').delete().eq('id_bidang_lomba', idBidang);
  await supabase.from('Penugasan_Juri').delete().eq('id_bidang_lomba', idBidang);
  pastikanAturan(await supabase.from('Bidang_Lomba').delete().eq('id', idBidang), 'Gagal menghapus bidang lomba.');
  return { ok: true };
}

export async function hapusLomba(id: number) {
  const { error } = await supabase.rpc('hapus_lomba', { p_id: id });
  if (error) {
    console.error(error);
    throw new PesanError(
      /peserta/i.test(error.message)
        ? 'Lomba sudah memiliki peserta. Ubah statusnya menjadi "Ditutup" atau "Selesai" saja.'
        : 'Gagal menghapus lomba.',
    );
  }
  return { ok: true, id };
}

/** Unggah juknis (PDF) ke bucket publik dokumen-lomba. */
export async function unggahJuknis(idLomba: number, file: File) {
  if (file.type !== 'application/pdf') throw new PesanError('Juknis harus berformat PDF.');
  if (file.size > 10 * 1024 * 1024) throw new PesanError('Ukuran juknis maksimal 10 MB.');
  const path = await unggahBerkas(`juknis/${idLomba}`, file, BUCKET_DOKUMEN_LOMBA);
  pastikanAturan(
    await supabase.from('Lomba').update({ lokasi_juknis: path, diperbarui_pada: new Date().toISOString() }).eq('id', idLomba),
    'Gagal menyimpan juknis.',
  );
  return { ok: true, path, nama: namaBerkas(path) };
}

/** Unggah poster lomba (JPG/PNG, maks. 5 MB) ke bucket publik dokumen-lomba. */
export async function unggahPoster(idLomba: number, file: File) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new PesanError('Poster harus berupa gambar JPG atau PNG.');
  if (file.size > 5 * 1024 * 1024) throw new PesanError('Ukuran poster maksimal 5 MB.');
  const path = await unggahBerkas(`poster/${idLomba}`, file, BUCKET_DOKUMEN_LOMBA);
  pastikanAturan(
    await supabase.from('Lomba').update({ lokasi_poster: path, diperbarui_pada: new Date().toISOString() }).eq('id', idLomba),
    'Gagal menyimpan poster.',
  );
  return { ok: true, path };
}

export function urlJuknis(path: string): string {
  return supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(path).data.publicUrl;
}

/** URL publik berkas di bucket dokumen-lomba (poster, juknis). */
export const urlDokumenLomba = urlJuknis;

/** Kriteria penilaian dari bidang lomba terbaru yang sudah memiliki rubrik (ringkasan dashboard). */
export async function ambilRingkasanKriteria() {
  const data = pastikan(
    await supabase
      .from('Kriteria_Penilaian')
      .select('id_bidang_lomba, nama_kriteria, deskripsi, bobot, nilai_maksimum, Bidang_Lomba(nama_bidang, Lomba(nama_lomba))')
      .order('id_bidang_lomba', { ascending: false })
      .order('id', { ascending: true })
      .limit(20),
    'Gagal memuat kriteria penilaian.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const baris = (data ?? []) as any[];
  if (!baris.length) return { untuk: '', kriteria: [] };
  const idBidang = baris[0].id_bidang_lomba;
  const milik = baris.filter((k) => k.id_bidang_lomba === idBidang);
  const b = milik[0].Bidang_Lomba;
  return {
    untuk: `${b?.Lomba?.nama_lomba ?? 'Lomba'} — ${b?.nama_bidang ?? '-'}`,
    kriteria: milik.map((k) => ({
      judul: k.nama_kriteria ?? '-',
      bobot: Number(k.bobot ?? 0),
      maks: Number(k.nilai_maksimum ?? 100),
      deskripsi: k.deskripsi ?? '',
    })),
  };
}

/** Progres penilaian juri per lomba. */
export async function ambilProgresPenilaian(idLomba: number) {
  const data = pastikan(await supabase.rpc('progres_penilaian_lomba'), 'Gagal memuat progres penilaian.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = ((data ?? []) as any[]).find((x) => x.id_lomba === idLomba);
  return {
    karyaValid: Number(r?.karya_valid ?? 0),
    karyaSelesai: Number(r?.karya_selesai ?? 0),
    hasilDraf: Number(r?.hasil_draf ?? 0),
    hasilDiumumkan: Number(r?.hasil_diumumkan ?? 0),
  };
}

/** Umumkan hasil lomba ke siswa & guru; status lomba menjadi selesai. */
export async function umumkanHasil(idLomba: number) {
  const { data, error } = await supabase.rpc('umumkan_hasil', { p_id_lomba: idLomba });
  if (error) {
    console.error(error);
    throw new PesanError(error.code === 'P0001' ? `${error.message}.` : 'Gagal mengumumkan hasil.');
  }
  kirimEmailDiam(); // hasil → email sekolah peserta
  return { ok: true, jumlah: Number(data ?? 0) };
}

/** Daftar semua bidang lomba yang belum selesai (untuk penugasan juri). */
export async function ambilBidangUntukPenugasan() {
  const data = pastikan(
    await supabase
      .from('Bidang_Lomba')
      .select('id, nama_bidang, Lomba!inner(id, nama_lomba, status)')
      .neq('Lomba.status', 'selesai')
      .order('id'),
    'Gagal memuat bidang lomba.',
  );
  return (data as unknown as { id: number; nama_bidang: string | null; Lomba: { nama_lomba: string } }[]).map((b) => ({
    id: b.id,
    label: `${b.Lomba.nama_lomba} — ${b.nama_bidang ?? '-'}`,
  }));
}

/* ---------- Dewan juri ---------- */

export type KategoriJuri = 'tari' | 'musik' | 'kriya' | 'kir' | 'lainnya';

export interface JuriAdmin {
  id: number;
  idProfil: number;
  nama: string;
  nomor: string;
  email: string;
  instansi: string;
  kategori: KategoriJuri;
  peran: string;
  bidangKeahlian: string;
  nomorSk: string;
  status: 'aktif' | 'nonaktif';
  paktaDisetujui: string | null;
  tugas: { id: number; idBidang: number; label: string; status: StatusPenugasan; alasan: string }[];
}

/** Kesediaan juri atas permintaan menilai: menunggu jawaban / bersedia / menolak. */
export type StatusPenugasan = 'menunggu' | 'diterima' | 'ditolak';
export const LABEL_PENUGASAN: Record<StatusPenugasan, string> = {
  menunggu: 'Menunggu jawaban',
  diterima: 'Bersedia',
  ditolak: 'Menolak',
};

export async function ambilDaftarJuri(): Promise<JuriAdmin[]> {
  const data = pastikan(
    await supabase
      .from('Juri')
      .select(
        'id, id_profil, instansi, kategori, peran_juri, bidang_keahlian, nomor_sk, status, pakta_disetujui_pada, dibuat_pada, ' +
          'Profil_Pengguna!inner(nama_lengkap, email, nomor_induk), ' +
          'Penugasan_Juri(id, id_bidang_lomba, status, alasan_tolak, Bidang_Lomba(nama_bidang, Lomba(nama_lomba)))',
      )
      .order('dibuat_pada', { ascending: false }),
    'Gagal memuat daftar juri.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((j) => ({
    id: j.id,
    idProfil: j.id_profil,
    nama: j.Profil_Pengguna.nama_lengkap,
    nomor: j.Profil_Pengguna.nomor_induk ?? '',
    email: j.Profil_Pengguna.email ?? '',
    instansi: j.instansi ?? '',
    kategori: (j.kategori ?? 'lainnya') as KategoriJuri,
    peran: j.peran_juri ?? '',
    bidangKeahlian: j.bidang_keahlian ?? '',
    nomorSk: j.nomor_sk ?? '',
    status: j.status === 'nonaktif' ? 'nonaktif' : 'aktif',
    paktaDisetujui: j.pakta_disetujui_pada,
    tugas: (j.Penugasan_Juri ?? []).map((t: { id: number; id_bidang_lomba: number; status: string | null; alasan_tolak: string | null; Bidang_Lomba: { nama_bidang: string | null; Lomba: { nama_lomba: string } | null } | null }) => ({
      id: t.id,
      idBidang: t.id_bidang_lomba,
      status: (t.status === 'diterima' || t.status === 'ditolak' ? t.status : 'menunggu') as StatusPenugasan,
      alasan: t.alasan_tolak ?? '',
      label: `${t.Bidang_Lomba?.Lomba?.nama_lomba ?? 'Lomba'} — ${t.Bidang_Lomba?.nama_bidang ?? '-'}`,
    })),
  }));
}

export interface DataJuri {
  nama: string;
  email: string;
  nip: string;        // boleh kosong -> ID otomatis JUR-MDO-NN
  instansi: string;
  bidang: string;     // bidang keahlian
  kategori: KategoriJuri;
  peran?: string;
}

/** Buat akun juri + kirim email undangan untuk mengatur kata sandi. */
export async function tambahJuri(data: DataJuri) {
  const r = await panggilFungsi<{ ok: boolean; idJuri: number; nomor: string }>('kelola-juri', {
    aksi: 'tambah',
    nama: data.nama,
    email: data.email,
    nomor: data.nip,
    instansi: data.instansi,
    kategori: data.kategori,
    peranJuri: data.peran ?? '',
    bidang: data.bidang,
    redirectTo: `${window.location.origin}/loginjuri`,
  });
  return { ok: true, id: r.idJuri, nomor: r.nomor };
}

export async function ubahJuri(
  j: Pick<JuriAdmin, 'id' | 'idProfil'>,
  data: Partial<{ nama: string; instansi: string; peran: string; bidang: string; nomorSk: string; kategori: KategoriJuri }>,
) {
  const sekarang = new Date().toISOString();
  if (data.nama !== undefined) {
    pastikan(
      await supabase.from('Profil_Pengguna').update({ nama_lengkap: data.nama, diperbarui_pada: sekarang }).eq('id', j.idProfil),
      'Gagal menyimpan nama juri.',
    );
  }
  const isi: Record<string, unknown> = { diperbarui_pada: sekarang };
  if (data.instansi !== undefined) isi.instansi = data.instansi || null;
  if (data.peran !== undefined) isi.peran_juri = data.peran || null;
  if (data.bidang !== undefined) isi.bidang_keahlian = data.bidang || null;
  if (data.nomorSk !== undefined) isi.nomor_sk = data.nomorSk || null;
  if (data.kategori !== undefined) isi.kategori = data.kategori;
  pastikan(await supabase.from('Juri').update(isi).eq('id', j.id), 'Gagal menyimpan data juri.');
  return { ok: true };
}

/** Nonaktifkan / aktifkan kembali juri (login juri ikut diblokir lewat status_aktif). */
export async function aturStatusJuri(j: Pick<JuriAdmin, 'id' | 'idProfil'>, aktif: boolean) {
  const sekarang = new Date().toISOString();
  pastikan(
    await supabase.from('Juri').update({ status: aktif ? 'aktif' : 'nonaktif', diperbarui_pada: sekarang }).eq('id', j.id),
    'Gagal mengubah status juri.',
  );
  pastikan(
    await supabase.from('Profil_Pengguna').update({ status_aktif: aktif, diperbarui_pada: sekarang }).eq('id', j.idProfil),
    'Gagal mengubah status akun juri.',
  );
  return { ok: true };
}

export const nonaktifkanJuri = (j: Pick<JuriAdmin, 'id' | 'idProfil'>) => aturStatusJuri(j, false);

/** Kirim ulang email undangan (atau tautan atur sandi jika akun sudah aktif). */
export async function kirimUlangPakta(idJuri: number) {
  return panggilFungsi<{ ok: boolean; jenis: 'undangan' | 'atur-ulang' }>('kelola-juri', {
    aksi: 'kirim-ulang', idJuri: String(idJuri), redirectTo: `${window.location.origin}/loginjuri`,
  });
}

/**
 * Kirim permintaan menilai ke juri (status 'menunggu'). Juri menerima notifikasi dan
 * menyatakan bersedia / tidak di berandanya. Permintaan yang pernah ditolak bisa dikirim ulang.
 */
export async function tugaskanJuri(idJuri: number, idBidang: number) {
  const kirim = () => supabase.from('Penugasan_Juri').insert({ id_juri: idJuri, id_bidang_lomba: idBidang, status: 'menunggu' });
  let { error } = await kirim();
  if (error?.code === '23505') {
    const { data: lama } = await supabase
      .from('Penugasan_Juri').select('id, status').eq('id_juri', idJuri).eq('id_bidang_lomba', idBidang).maybeSingle();
    if (!lama || lama.status !== 'ditolak') {
      throw new PesanError(lama?.status === 'diterima' ? 'Juri sudah bersedia menilai bidang ini.' : 'Permintaan ke juri ini masih menunggu jawaban.');
    }
    pastikan(await supabase.from('Penugasan_Juri').delete().eq('id', lama.id), 'Gagal mengirim ulang permintaan.');
    ({ error } = await kirim());
  }
  if (error) {
    console.error(error);
    throw new PesanError('Gagal mengirim permintaan ke juri.');
  }
  return { ok: true };
}

/* ---------- Pemantauan penilaian & hasil ---------- */

export interface JuriBidangMonitor {
  idPenugasan: number;
  idJuri: number;
  nama: string;
  keahlian: string;
  status: StatusPenugasan;
  alasan: string;
  aktif: boolean;
  final: number; // karya yang nilainya sudah dikunci juri ini
  draf: number;
}

export interface MonitorBidang {
  idBidang: number;
  bidang: string;
  rubrikTerkunci: boolean;
  karyaValid: number;
  karyaMenungguValidasi: number;
  karyaDinilai: number; // sudah punya nilai akhir (semua juri bersedia sudah mengunci)
  hasilDiumumkan: number;
  juri: JuriBidangMonitor[];
}

export async function ambilMonitorPenilaian(idLomba: number): Promise<MonitorBidang[]> {
  const data = pastikan(await supabase.rpc('monitor_penilaian', { p_id_lomba: idLomba }), 'Gagal memuat progres penilaian.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((b) => ({
    idBidang: b.id_bidang,
    bidang: b.bidang ?? '-',
    rubrikTerkunci: b.rubrik_terkunci === true,
    karyaValid: Number(b.karya_valid ?? 0),
    karyaMenungguValidasi: Number(b.karya_menunggu_validasi ?? 0),
    karyaDinilai: Number(b.karya_dinilai ?? 0),
    hasilDiumumkan: Number(b.hasil_diumumkan ?? 0),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    juri: ((b.juri ?? []) as any[]).map((j) => ({
      idPenugasan: j.id_penugasan,
      idJuri: j.id_juri,
      nama: j.nama ?? '-',
      keahlian: j.keahlian ?? '',
      status: (j.status === 'diterima' || j.status === 'ditolak' ? j.status : 'menunggu') as StatusPenugasan,
      alasan: j.alasan ?? '',
      aktif: j.aktif !== false,
      final: Number(j.final ?? 0),
      draf: Number(j.draf ?? 0),
    })),
  }));
}

export interface HasilBidangAdmin {
  idKarya: number;
  judul: string;
  siswa: string;
  tim: string;
  sekolah: string;
  nilai: number | null;
  peringkat: number | null;
  status: string; // belum | draf | diumumkan
  juriFinal: number;
}

export async function ambilHasilBidang(idBidang: number): Promise<HasilBidangAdmin[]> {
  const data = pastikan(await supabase.rpc('hasil_bidang', { p_id_bidang: idBidang }), 'Gagal memuat hasil bidang.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((r) => ({
    idKarya: r.id_karya,
    judul: r.judul ?? '(tanpa judul)',
    siswa: r.nama_siswa ?? '-',
    tim: r.nama_tim ?? '',
    sekolah: r.sekolah ?? '-',
    nilai: r.nilai_akhir === null ? null : Number(r.nilai_akhir),
    peringkat: r.peringkat === null ? null : Number(r.peringkat),
    status: r.status_pengumuman ?? 'belum',
    juriFinal: Number(r.juri_final ?? 0),
  }));
}

export async function hapusPenugasan(idPenugasan: number) {
  pastikan(await supabase.from('Penugasan_Juri').delete().eq('id', idPenugasan), 'Gagal mencabut penugasan.');
  return { ok: true };
}

/* ---------- Pengumuman ---------- */

export type PenerimaPengumuman = 'siswa' | 'guru' | 'juri' | 'pimpinan';
export const PENERIMA_PENGUMUMAN: { key: PenerimaPengumuman; label: string }[] = [
  { key: 'siswa', label: 'Siswa' },
  { key: 'guru', label: 'Guru' },
  { key: 'juri', label: 'Juri' },
  { key: 'pimpinan', label: 'Pimpinan' },
];
/** Label ringkas, mis. "Siswa · Guru" atau "Semua peran". */
export const labelPenerima = (p: PenerimaPengumuman[]) =>
  p.length >= PENERIMA_PENGUMUMAN.length
    ? 'Semua peran'
    : PENERIMA_PENGUMUMAN.filter((x) => p.includes(x.key)).map((x) => x.label).join(' · ');
const normalPenerima = (p: unknown): PenerimaPengumuman[] => {
  const arr = Array.isArray(p) ? p : ['siswa', 'guru'];
  return PENERIMA_PENGUMUMAN.map((x) => x.key).filter((k) => arr.includes(k));
};
const pesanPenerima = (m: string) =>
  /penerima/i.test(m) && /tidak bisa diubah/i.test(m)
    ? 'Penerima pengumuman yang sudah terbit tidak bisa diubah. Tarik ke draf terlebih dahulu.'
    : /penerima/i.test(m)
      ? 'Jalankan migrasi 20261211000028 terlebih dahulu, dan pilih minimal satu penerima.'
      : null;

export interface PengumumanAdmin {
  id: number;
  judul: string;
  ringkasan: string;
  status: 'draf' | 'terbit';
  /** Waktu terbit (atau dibuat, untuk draf). */
  waktu: string;
  dibuat: string;
  diterbitkan: string | null;
  /** Diisi bila isi diubah setelah dibuat (migrasi 27). */
  diperbarui: string | null;
  /** YYYY-MM-DD; setelah tanggal ini pengumuman masuk arsip. '' = tanpa batas. */
  tampilSampai: string;
  tautanRapat: string;
  lampiranPath: string | null;
  lampiranUrl: string | null;
  namaLampiran: string;
  /** Peran yang dituju (migrasi 28). */
  penerima: PenerimaPengumuman[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const kePengumumanAdmin = (p: any): PengumumanAdmin => ({
  id: p.id,
  judul: p.judul,
  ringkasan: (p.ringkasan || p.isi || '').trim(),
  status: p.status === 'draf' ? 'draf' : 'terbit',
  waktu: p.diterbitkan_pada ?? p.dibuat_pada,
  dibuat: p.dibuat_pada,
  diterbitkan: p.diterbitkan_pada ?? null,
  diperbarui: p.diperbarui_pada ?? null,
  tampilSampai: p.tampil_sampai ?? '',
  tautanRapat: p.tautan_rapat ?? '',
  lampiranPath: p.lokasi_lampiran ?? null,
  lampiranUrl: p.lokasi_lampiran ? supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(p.lokasi_lampiran).data.publicUrl : null,
  namaLampiran: namaBerkas(p.lokasi_lampiran),
  penerima: normalPenerima(p.penerima),
});

/** Pengumuman terbaru (beranda: `batas` kecil; halaman kelola: semua). */
export async function ambilPengumumanAdmin(batas = 5): Promise<PengumumanAdmin[]> {
  const data = pastikan(
    await supabase
      .from('Pengumuman')
      .select('*') // '*' agar tetap jalan sebelum kolom tampil_sampai / diperbarui_pada ada
      .order('dibuat_pada', { ascending: false })
      .limit(batas),
    'Gagal memuat pengumuman.',
  );
  return (data ?? []).map(kePengumumanAdmin);
}

export async function ambilPengumumanSatu(id: number): Promise<PengumumanAdmin | null> {
  const data = pastikan(await supabase.from('Pengumuman').select('*').eq('id', id).maybeSingle(), 'Gagal memuat pengumuman.');
  return data ? kePengumumanAdmin(data) : null;
}

export async function hitungPengumumanAdmin(): Promise<number> {
  const { count } = await supabase.from('Pengumuman').select('id', { count: 'exact', head: true });
  return count ?? 0;
}

/**
 * Ubah isi pengumuman. Tidak mengirim notifikasi/email ulang (trigger hanya berjalan saat status
 * berubah menjadi terbit). `lampiran`: File baru = ganti, null = hapus, undefined = tetap.
 */
export async function ubahPengumuman(
  id: number,
  data: {
    judul: string; ringkasan: string; tautanRapat?: string; tampilSampai?: string; lampiran?: File | null;
    /** Hanya untuk draf; penerima pengumuman terbit dikunci. */
    penerima?: PenerimaPengumuman[];
  },
) {
  const tautan = (data.tautanRapat ?? '').trim();
  if (tautan && !/^https?:\/\/\S+$/i.test(tautan)) throw new PesanError('Tautan rapat harus diawali http:// atau https://');
  const isi: Record<string, unknown> = {
    judul: data.judul,
    ringkasan: data.ringkasan || null,
    tautan_rapat: tautan || null,
    tampil_sampai: data.tampilSampai || null,
    diperbarui_pada: new Date().toISOString(),
  };
  if (data.penerima) {
    if (!data.penerima.length) throw new PesanError('Pilih minimal satu penerima pengumuman.');
    isi.penerima = data.penerima;
  }
  let lamaDihapus: string | null = null;
  if (data.lampiran !== undefined) {
    const lama = pastikan(await supabase.from('Pengumuman').select('lokasi_lampiran').eq('id', id).maybeSingle(), 'Gagal menyimpan pengumuman.');
    lamaDihapus = lama?.lokasi_lampiran ?? null;
    if (data.lampiran) {
      if (data.lampiran.type !== 'application/pdf') throw new PesanError('Lampiran harus berformat PDF.');
      isi.lokasi_lampiran = await unggahBerkas('pengumuman', data.lampiran, BUCKET_DOKUMEN_LOMBA);
    } else {
      isi.lokasi_lampiran = null;
    }
  }
  const { error } = await supabase.from('Pengumuman').update(isi).eq('id', id);
  if (error) {
    console.error(error);
    throw new PesanError(pesanPenerima(error.message) ?? (/diperbarui_pada/i.test(error.message)
      ? 'Jalankan migrasi 20261210000027 terlebih dahulu.'
      : 'Gagal menyimpan perubahan pengumuman.'));
  }
  if (lamaDihapus) await supabase.storage.from(BUCKET_DOKUMEN_LOMBA).remove([lamaDihapus]);
  return { ok: true };
}

/** Kembalikan pengumuman terbit menjadi draf (tidak tampil lagi di portal). */
export async function tarikPengumuman(id: number) {
  pastikan(await supabase.from('Pengumuman').update({ status: 'draf' }).eq('id', id), 'Gagal menarik pengumuman.');
  return { ok: true };
}

export async function hapusPengumuman(id: number) {
  const lama = pastikan(await supabase.from('Pengumuman').select('lokasi_lampiran').eq('id', id).maybeSingle(), 'Gagal menghapus pengumuman.');
  pastikan(await supabase.from('Pengumuman').delete().eq('id', id), 'Gagal menghapus pengumuman.');
  if (lama?.lokasi_lampiran) await supabase.storage.from(BUCKET_DOKUMEN_LOMBA).remove([lama.lokasi_lampiran]);
  return { ok: true };
}

export async function rilisPengumuman(data: {
  judul: string; ringkasan: string; draf?: boolean; tautanRapat?: string; lampiran?: File | null; tampilSampai?: string;
  penerima: PenerimaPengumuman[];
}) {
  if (!data.penerima.length) throw new PesanError('Pilih minimal satu penerima pengumuman.');
  const dibuatOleh = await idProfilSaya();
  const tautan = (data.tautanRapat ?? '').trim();
  if (tautan && !/^https?:\/\/\S+$/i.test(tautan)) throw new PesanError('Tautan rapat harus diawali http:// atau https://');
  let lokasiLampiran: string | null = null;
  if (data.lampiran) {
    if (data.lampiran.type !== 'application/pdf') throw new PesanError('Lampiran harus berformat PDF.');
    lokasiLampiran = await unggahBerkas('pengumuman', data.lampiran, BUCKET_DOKUMEN_LOMBA);
  }
  const { data: r, error } = await supabase
      .from('Pengumuman')
      .insert({
        judul: data.judul,
        ringkasan: data.ringkasan || null,
        tautan_rapat: tautan || null,
        lokasi_lampiran: lokasiLampiran,
        status: data.draf ? 'draf' : 'terbit',
        diterbitkan_pada: data.draf ? null : new Date().toISOString(),
        ...(data.tampilSampai ? { tampil_sampai: data.tampilSampai } : {}),
        dibuat_oleh: dibuatOleh,
        penerima: data.penerima,
      })
      .select('id')
      .single();
  if (error || !r) {
    console.error(error);
    if (lokasiLampiran) await supabase.storage.from(BUCKET_DOKUMEN_LOMBA).remove([lokasiLampiran]);
    throw new PesanError((error && pesanPenerima(error.message)) ?? 'Gagal menyimpan pengumuman.');
  }
  if (!data.draf) kirimEmailDiam();
  return { ok: true, id: r.id as number };
}

export async function terbitkanPengumuman(id: number) {
  pastikan(
    await supabase.from('Pengumuman').update({ status: 'terbit', diterbitkan_pada: new Date().toISOString() }).eq('id', id),
    'Gagal menerbitkan pengumuman.',
  );
  kirimEmailDiam();
  return { ok: true };
}

/* ---------- Verifikasi: akun guru ---------- */

export interface GuruMenunggu {
  id: number;
  nama: string;
  email: string;
  wa: string;
  nuptk: string;
  nik: string;
  mapel: string;
  sekolah: string;
  jenjang: string;
  cabdin: string;
  nomorSk: string;
  lokasiSk: string | null;
  catatanGuru: string;
  diajukan: string;
}

export async function ambilGuruMenunggu(): Promise<GuruMenunggu[]> {
  const data = pastikan(
    await supabase
      .from('Guru')
      .select(
        'id, nuptk, nik, mapel, cabdin, nomor_sk, lokasi_sk, catatan_guru, dibuat_pada, diperbarui_pada, ' +
          'Profil_Pengguna!Guru_id_profil_fkey!inner(nama_lengkap, email, no_wa), Sekolah(nama_sekolah, jenjang)',
      )
      .eq('status_akun', 'menunggu')
      .order('dibuat_pada', { ascending: true }),
    'Gagal memuat pengajuan akun guru.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((g) => ({
    id: g.id,
    nama: g.Profil_Pengguna.nama_lengkap,
    email: g.Profil_Pengguna.email ?? '',
    wa: g.Profil_Pengguna.no_wa ?? '',
    nuptk: g.nuptk ?? '',
    nik: g.nik ?? '',
    mapel: g.mapel ?? '',
    sekolah: g.Sekolah?.nama_sekolah ?? '-',
    jenjang: g.Sekolah?.jenjang ?? '',
    cabdin: g.cabdin ?? '',
    nomorSk: g.nomor_sk ?? '',
    lokasiSk: g.lokasi_sk,
    catatanGuru: g.catatan_guru ?? '',
    diajukan: g.diperbarui_pada ?? g.dibuat_pada,
  }));
}

export type KeputusanGuru = 'aktif' | 'perbaikan' | 'ditolak';

export async function verifikasiAkunGuru(idGuru: number, keputusan: KeputusanGuru, catatan = '', batasHari = 3) {
  const { error } = await supabase.rpc('verifikasi_akun_guru', {
    p_id_guru: idGuru, p_keputusan: keputusan, p_catatan: catatan, p_batas_hari: batasHari,
  });
  if (error) {
    console.error(error);
    throw new PesanError(
      /menunggu/i.test(error.message) ? 'Pengajuan ini sudah diproses admin lain.' : 'Gagal menyimpan keputusan verifikasi.',
    );
  }
  return { ok: true };
}

/* ---------- Verifikasi: berkas karya ---------- */

export interface KaryaMenunggu {
  id: number;
  judul: string;
  deskripsi: string;
  siswa: string;
  nisn: string;
  sekolah: string;
  lomba: string;
  bidang: string;
  idLomba: number | null;
  idBidang: number | null;
  namaTim: string;
  /** Nama anggota tim selain ketua. */
  anggotaTim: string[];
  pembimbing: string;
  pengunggah: string;
  tautanVideo: string;
  berkas: { nama: string; path: string }[];
  diunggah: string;
}

export async function ambilKaryaMenunggu(): Promise<KaryaMenunggu[]> {
  const data = pastikan(
    await supabase
      .from('Karya_Lomba')
      .select(
        'id, judul, deskripsi, nama_tim, anggota_tim, nama_guru_pembimbing, jenis_pengunggah, tautan_video, lokasi_berkas, lokasi_poster, berkas_pendukung, diunggah_pada, diperbarui_pada, ' +
          'Keikutsertaan!inner(Siswa!inner(nisn, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap), Sekolah(nama_sekolah)), Bidang_Lomba(id, nama_bidang, Lomba(id, nama_lomba)))',
      )
      .eq('status_validasi_berkass', 'menunggu')
      .order('diunggah_pada', { ascending: true }),
    'Gagal memuat berkas karya.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((k) => {
    const kk = k.Keikutsertaan;
    const berkas: { nama: string; path: string }[] = [];
    if (k.lokasi_berkas) berkas.push({ nama: namaBerkas(k.lokasi_berkas), path: k.lokasi_berkas });
    if (k.lokasi_poster) berkas.push({ nama: `Poster: ${namaBerkas(k.lokasi_poster)}`, path: k.lokasi_poster });
    for (const b of (Array.isArray(k.berkas_pendukung) ? k.berkas_pendukung : []) as { nama?: string; path?: string }[]) {
      if (b?.path) berkas.push({ nama: b.nama || namaBerkas(b.path), path: b.path });
    }
    return {
      id: k.id,
      judul: k.judul ?? '(tanpa judul)',
      deskripsi: k.deskripsi ?? '',
      siswa: kk?.Siswa?.Profil_Pengguna?.nama_lengkap ?? '-',
      nisn: kk?.Siswa?.nisn ?? '',
      sekolah: kk?.Siswa?.Sekolah?.nama_sekolah ?? '-',
      lomba: kk?.Bidang_Lomba?.Lomba?.nama_lomba ?? '-',
      bidang: kk?.Bidang_Lomba?.nama_bidang ?? '-',
      idLomba: (kk?.Bidang_Lomba?.Lomba?.id ?? null) as number | null,
      idBidang: (kk?.Bidang_Lomba?.id ?? null) as number | null,
      namaTim: k.nama_tim ?? '',
      anggotaTim: Array.isArray(k.anggota_tim) ? k.anggota_tim : [],
      pembimbing: k.nama_guru_pembimbing ?? '',
      pengunggah: k.jenis_pengunggah === 'guru' ? 'Guru' : 'Siswa',
      tautanVideo: k.tautan_video ?? '',
      berkas,
      diunggah: k.diperbarui_pada ?? k.diunggah_pada,
    };
  });
}

export type KeputusanKarya = 'valid' | 'revisi' | 'ditolak';

export async function validasiKarya(idKarya: number, keputusan: KeputusanKarya, catatan = '', batasHari = 3) {
  const { error } = await supabase.rpc('validasi_karya', {
    p_id_karya: idKarya, p_keputusan: keputusan, p_catatan: catatan, p_batas_hari: batasHari,
  });
  if (error) {
    console.error(error);
    throw new PesanError(
      /menunggu/i.test(error.message) ? 'Karya ini sudah divalidasi admin lain.' : 'Gagal menyimpan hasil validasi.',
    );
  }
  return { ok: true };
}

/** URL sementara untuk membuka berkas siswa / guru (kartu pelajar, SK, karya). */
export const ambilUrlBerkasAdmin = (path: string) => urlBerkas(path);

/* ---------- Verifikasi: sekolah ---------- */

export interface SekolahAdmin {
  id: number;
  nama: string;
  jenjang: string;
  alamat: string;
  cabdin: string;
  /** Email resmi sekolah untuk informasi otomatis ('' = belum diisi). */
  email: string;
}

export async function ambilSekolahAdmin(): Promise<SekolahAdmin[]> {
  const [data, kontak] = await Promise.all([
    supabase.from('Sekolah').select('id, nama_sekolah, jenjang, alamat, cabdin').order('nama_sekolah'),
    supabase.from('Kontak_Sekolah').select('id_sekolah, email, aktif'),
  ]);
  const baris = pastikan(data, 'Gagal memuat daftar sekolah.');
  // Tabel Kontak_Sekolah ada setelah migrasi 21; sebelum itu email dianggap kosong.
  const email = new Map((kontak.data ?? []).filter((k) => k.aktif).map((k) => [k.id_sekolah as number, k.email as string]));
  return (baris ?? []).map((s) => ({
    id: s.id, nama: s.nama_sekolah, jenjang: s.jenjang ?? '', alamat: s.alamat ?? '', cabdin: s.cabdin ?? '',
    email: email.get(s.id) ?? '',
  }));
}

export const POLA_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function simpanSekolah(data: { id?: number; nama: string; jenjang: string; alamat: string; email?: string }) {
  const isi = { nama_sekolah: data.nama, jenjang: data.jenjang, alamat: data.alamat || null };
  const r = data.id
    ? await supabase.from('Sekolah').update({ ...isi, diperbarui_pada: new Date().toISOString() }).eq('id', data.id).select('id').single()
    : await supabase.from('Sekolah').insert(isi).select('id').single();
  if (r.error) {
    console.error(r.error);
    throw new PesanError(r.error.code === '23505' ? 'Nama sekolah sudah terdaftar.' : 'Gagal menyimpan data sekolah.');
  }
  if (data.email !== undefined) await simpanEmailSekolah(r.data.id as number, data.email);
  return { ok: true, id: r.data.id as number };
}

/** Simpan / hapus email resmi sekolah ('' = hapus). */
export async function simpanEmailSekolah(idSekolah: number, email: string) {
  const e = email.trim().toLowerCase();
  if (e && !POLA_EMAIL.test(e)) throw new PesanError('Format email sekolah tidak valid.');
  const r = e
    ? await supabase.from('Kontak_Sekolah').upsert({ id_sekolah: idSekolah, email: e, aktif: true, diperbarui_pada: new Date().toISOString() })
    : await supabase.from('Kontak_Sekolah').delete().eq('id_sekolah', idSekolah);
  if (r.error) {
    console.error(r.error);
    throw new PesanError(r.error.code === '42P01' ? 'Jalankan migrasi email sekolah (20261206000021) terlebih dahulu.' : 'Gagal menyimpan email sekolah.');
  }
  return { ok: true };
}

/* ---------- Email otomatis ke sekolah ---------- */

export interface EmailTerkirim {
  id: number;
  ke: string;
  subjek: string;
  status: 'menunggu' | 'proses' | 'terkirim' | 'gagal';
  galat: string;
  waktu: string;
}

export interface StatusEmail {
  menunggu: number;
  terkirim: number;
  gagal: number;
  terbaru: EmailTerkirim[];
  /** false bila tabel antrean belum ada (migrasi 21 belum dijalankan). */
  siap: boolean;
}

export async function ambilStatusEmail(): Promise<StatusEmail> {
  const hitung = (status: string) =>
    supabase.from('Antrean_Email').select('id', { count: 'exact', head: true }).eq('status', status);
  const [m, t, g, daftar] = await Promise.all([
    hitung('menunggu'), hitung('terkirim'), hitung('gagal'),
    supabase.from('Antrean_Email').select('id, ke, subjek, status, galat, dibuat_pada, terkirim_pada').order('id', { ascending: false }).limit(15),
  ]);
  if (daftar.error) return { menunggu: 0, terkirim: 0, gagal: 0, terbaru: [], siap: false };
  return {
    menunggu: m.count ?? 0,
    terkirim: t.count ?? 0,
    gagal: g.count ?? 0,
    siap: true,
    terbaru: (daftar.data ?? []).map((e) => ({
      id: e.id, ke: e.ke, subjek: e.subjek, status: e.status, galat: e.galat ?? '', waktu: e.terkirim_pada ?? e.dibuat_pada,
    })),
  };
}

/** Jalankan pengiriman antrean sekarang (Edge Function `kirim-email`). */
export async function kirimEmailSekarang() {
  try {
    return await panggilFungsi<{ terkirim: number; gagal: number; sisa: number }>('kirim-email', {});
  } catch (e) {
    if (e instanceof PesanError && e.message.startsWith('Layanan ini belum diaktifkan')) {
      throw new PesanError(
        'Pengiriman email belum diaktifkan di server. Email tetap tersimpan di antrean dan akan terkirim setelah layanan email dipasang.',
      );
    }
    throw e;
  }
}

/** Dipanggil setelah aksi yang memicu email; kegagalan diabaikan (antrean tetap tersimpan). */
export function kirimEmailDiam() {
  kirimEmailSekarang().catch(() => { /* dicoba lagi saat admin menekan "Kirim sekarang" / cron */ });
}

/** Kirim ulang email yang gagal (dikembalikan ke antrean). */
export async function ulangiEmailGagal() {
  pastikan(
    await supabase.from('Antrean_Email').update({ status: 'menunggu', percobaan: 0, galat: null }).eq('status', 'gagal'),
    'Gagal mengulang email.',
  );
  return kirimEmailSekarang();
}

export async function ujiEmailSekolah(idSekolah: number) {
  const { error } = await supabase.rpc('uji_email_sekolah', { p_id_sekolah: idSekolah });
  if (error) {
    console.error(error);
    throw new PesanError(error.code === 'P0001' ? `${error.message}.` : 'Gagal menyiapkan email uji.');
  }
  return kirimEmailSekarang();
}

export async function hapusSekolah(id: number) {
  const { error } = await supabase.from('Sekolah').delete().eq('id', id);
  if (error) {
    console.error(error);
    throw new PesanError(
      error.code === '23503'
        ? 'Sekolah ini sudah dipakai oleh akun siswa/guru, tidak bisa dihapus.'
        : 'Gagal menghapus sekolah.',
    );
  }
  return { ok: true };
}

/* ---------- Kriteria & rubrik ---------- */

export interface BidangRubrik {
  id: number;
  nama: string;          // "Nama Lomba — Nama Bidang"
  jenjang: string;
  juri: number;
  peserta: number;
  terkunci: boolean;
  jumlahKriteria: number;
}

export async function ambilBidangRubrik(): Promise<BidangRubrik[]> {
  const data = pastikan(
    await supabase
      .from('Bidang_Lomba')
      .select(
        'id, nama_bidang, rubrik_terkunci, Lomba!inner(nama_lomba, jenjang, status, dibuat_pada), ' +
          'Penugasan_Juri(count), Keikutsertaan(count), Kriteria_Penilaian(count)',
      )
      .neq('Lomba.status', 'selesai')
      .order('id', { ascending: false }),
    'Gagal memuat daftar bidang lomba.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((b) => ({
    id: b.id,
    nama: `${b.Lomba.nama_lomba} — ${b.nama_bidang ?? '-'}`,
    jenjang: (b.Lomba.jenjang ?? []).length ? `Jenjang ${(b.Lomba.jenjang as string[]).join(' / ')}` : 'Semua jenjang',
    juri: b.Penugasan_Juri?.[0]?.count ?? 0,
    peserta: b.Keikutsertaan?.[0]?.count ?? 0,
    terkunci: b.rubrik_terkunci === true,
    jumlahKriteria: b.Kriteria_Penilaian?.[0]?.count ?? 0,
  }));
}

export interface DataKriteria {
  id?: number | null;
  judul: string;
  singkat: string;
  bobot: number;
  min: number;
  indikator: string;
}

export async function ambilRubrik(idBidang: number): Promise<DataKriteria[]> {
  const data = pastikan(
    await supabase
      .from('Kriteria_Penilaian')
      .select('id, nama_kriteria, nama_singkat, deskripsi, bobot, nilai_minimum, urutan')
      .eq('id_bidang_lomba', idBidang)
      .order('urutan')
      .order('id'),
    'Gagal memuat rubrik.',
  );
  return (data ?? []).map((k) => ({
    id: k.id,
    judul: k.nama_kriteria ?? '',
    singkat: k.nama_singkat ?? '',
    bobot: Number(k.bobot ?? 0),
    min: Number(k.nilai_minimum ?? 0),
    indikator: k.deskripsi ?? '',
  }));
}

/** Simpan seluruh rubrik bidang (total bobot 100) lalu kunci. */
export async function simpanKriteria(idBidang: number, kriteria: DataKriteria[]) {
  const { error } = await supabase.rpc('simpan_rubrik', {
    p_id_bidang: idBidang,
    p_kriteria: kriteria.map((k) => ({
      id: k.id ?? null, nama: k.judul, singkat: k.singkat, deskripsi: k.indikator, bobot: k.bobot, minimum: k.min,
    })),
  });
  if (error) {
    console.error(error);
    if (/dinilai/i.test(error.message)) throw new PesanError('Kriteria yang sudah dinilai juri tidak bisa dihapus.');
    if (/100/.test(error.message)) throw new PesanError('Total bobot harus tepat 100%.');
    throw new PesanError('Gagal menyimpan rubrik.');
  }
  return { ok: true, jumlah: kriteria.length };
}

export async function bukaKunciRubrik(idBidang: number) {
  const { error } = await supabase.rpc('buka_kunci_rubrik', { p_id_bidang: idBidang });
  if (error) {
    console.error(error);
    throw new PesanError('Gagal membuka kunci rubrik.');
  }
  return { ok: true };
}

export async function salinRubrik(dari: number, ke: number) {
  const { data, error } = await supabase.rpc('salin_rubrik', { p_dari: dari, p_ke: ke });
  if (error) {
    console.error(error);
    throw new PesanError(
      /dipakai|dinilai/i.test(error.message)
        ? 'Rubrik tujuan sudah dipakai juri menilai, tidak bisa ditimpa.'
        : /kosong/i.test(error.message)
          ? 'Simpan rubrik ini terlebih dahulu sebelum menyalin.'
          : 'Gagal menyalin rubrik.',
    );
  }
  return { ok: true, jumlah: Number(data ?? 0) };
}

/* ---------- Peserta & validasi sertifikat prestasi ---------- */

export interface SertifikatAdmin {
  id: number;
  nama: string;
  nisn: string;
  sekolah: string;
  judul: string;
  lomba: string;
  tingkat: string;
  peringkat: string;
  penyelenggara: string;
  tanggal: string | null;
  path: string | null;
  status: 'menunggu' | 'valid' | 'perbaikan' | 'ditolak';
  diunggah: string;
}

const KOLOM_SERTIFIKAT =
  'id, judul, nama_lomba, tingkat_prestasi, peringkat, penyelenggara, tanggal_prestasi, lokasi_berkas, status_validasi, diunggah_pada, ' +
  'Siswa!inner(nisn, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap), Sekolah(nama_sekolah))';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const keSertifikat = (s: any): SertifikatAdmin => ({
  id: s.id,
  nama: s.Siswa?.Profil_Pengguna?.nama_lengkap ?? '-',
  nisn: s.Siswa?.nisn ?? '',
  sekolah: s.Siswa?.Sekolah?.nama_sekolah ?? '-',
  judul: s.judul ?? '',
  lomba: s.nama_lomba ?? s.judul ?? '-',
  tingkat: s.tingkat_prestasi ?? '',
  peringkat: s.peringkat ?? '',
  penyelenggara: s.penyelenggara ?? '',
  tanggal: s.tanggal_prestasi,
  path: s.lokasi_berkas,
  status: s.status_validasi ?? 'menunggu',
  diunggah: s.diunggah_pada,
});

const KOLOM_KARYA_PRESTASI = 'jenis_karya, lokasi_karya, tautan_karya, keterangan_karya, ';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const kolomKaryaHilang = (e: any) => !!e && (e.code === '42703' || /karya.*does not exist/i.test(e.message ?? ''));

export async function ambilSertifikatAdmin() {
  const kueri = (karya: boolean) =>
    Promise.all([
      supabase.from('Sertifikat_Prestasi').select((karya ? KOLOM_KARYA_PRESTASI : '') + KOLOM_SERTIFIKAT).eq('status_validasi', 'menunggu').order('diunggah_pada', { ascending: false }),
      supabase.from('Sertifikat_Prestasi').select((karya ? KOLOM_KARYA_PRESTASI : '') + KOLOM_SERTIFIKAT).eq('status_validasi', 'valid').order('diperbarui_pada', { ascending: false }).limit(50),
    ]);
  let [menunggu, valid] = await kueri(true);
  // Migrasi 35 belum dijalankan → muat tanpa kolom karya.
  if (kolomKaryaHilang(menunggu.error) || kolomKaryaHilang(valid.error)) [menunggu, valid] = await kueri(false);
  const [jml] = await Promise.all([
    Promise.all([
      supabase.from('Sertifikat_Prestasi').select('id', { count: 'exact', head: true }).eq('status_validasi', 'valid'),
      supabase.from('Sertifikat_Pemenang').select('id', { count: 'exact', head: true }),
    ]),
  ]);
  if (menunggu.error || valid.error) {
    console.error(menunggu.error ?? valid.error);
    throw new PesanError('Gagal memuat sertifikat prestasi.');
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ke = (x: any) => ({ ...keSertifikat(x), karya: keKaryaPrestasi(x) });
  return {
    menunggu: (menunggu.data ?? []).map(ke),
    valid: (valid.data ?? []).map(ke),
    jumlahValid: jml[0].count ?? 0,
    jumlahSertifikatPemenang: jml[1].count ?? 0,
  };
}

async function periksaSertifikat(id: number, keputusan: 'valid' | 'perbaikan' | 'ditolak', catatan: string) {
  const { error } = await supabase.rpc('periksa_sertifikat_prestasi', { p_id: id, p_keputusan: keputusan, p_catatan: catatan });
  if (error) {
    console.error(error);
    throw new PesanError(
      /menunggu/i.test(error.message) ? 'Sertifikat ini sudah diperiksa admin lain.' : 'Gagal menyimpan hasil pemeriksaan.',
    );
  }
  return { ok: true };
}

export const validasiPrestasi = (id: number) => periksaSertifikat(id, 'valid', '');

/** `keputusan` perbaikan = siswa boleh unggah ulang; ditolak = final. */
export const tolakPrestasi = (id: number, alasan: string, keputusan: 'perbaikan' | 'ditolak' = 'perbaikan') =>
  periksaSertifikat(id, keputusan, alasan);

export async function validasiMassal(ids: number[]) {
  const { data, error } = await supabase.rpc('validasi_sertifikat_massal', { p_ids: ids });
  if (error) {
    console.error(error);
    throw new PesanError('Gagal memproses validasi massal.');
  }
  return { ok: true, jumlah: Number(data ?? 0) };
}

/* ---------- Pengajuan perubahan data karya (dari siswa) ---------- */

export interface PengajuanEditAdmin {
  id: number;
  alasan: string;
  dataLama: Record<string, unknown>;
  dataBaru: Record<string, unknown>;
  dibuat: string;
  judulKarya: string;
  lomba: string;
  bidang: string;
  idLomba: number | null;
  idBidang: number | null;
  nama: string;
  nisn: string;
  sekolah: string;
}

export async function ambilPengajuanEdit(): Promise<PengajuanEditAdmin[]> {
  const { data, error } = await supabase
    .from('Pengajuan_Edit_Karya')
    .select(
      'id, alasan, data_lama, data_baru, dibuat_pada, ' +
        'Karya_Lomba(judul, Keikutsertaan(Bidang_Lomba(id, nama_bidang, Lomba(id, nama_lomba)))), ' +
        'Siswa(nisn, Profil_Pengguna!Siswa_id_profil_fkey(nama_lengkap), Sekolah(nama_sekolah))',
    )
    .eq('status', 'menunggu')
    .order('dibuat_pada', { ascending: true });
  if (error) {
    // Tabel belum ada (migrasi 26 belum dijalankan) → anggap kosong.
    if (/Pengajuan_Edit_Karya|does not exist|schema cache/i.test(error.message)) return [];
    console.error(error);
    throw new PesanError('Gagal memuat pengajuan perubahan karya.');
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((x) => {
    const bl = x.Karya_Lomba?.Keikutsertaan?.Bidang_Lomba;
    return {
      id: x.id,
      alasan: x.alasan ?? '',
      dataLama: x.data_lama ?? {},
      dataBaru: x.data_baru ?? {},
      dibuat: x.dibuat_pada,
      judulKarya: x.Karya_Lomba?.judul ?? '-',
      lomba: bl?.Lomba?.nama_lomba ?? '',
      bidang: bl?.nama_bidang ?? '',
      idLomba: (bl?.Lomba?.id ?? null) as number | null,
      idBidang: (bl?.id ?? null) as number | null,
      nama: x.Siswa?.Profil_Pengguna?.nama_lengkap ?? '-',
      nisn: x.Siswa?.nisn ?? '',
      sekolah: x.Siswa?.Sekolah?.nama_sekolah ?? '-',
    };
  });
}

export async function putuskanEditKarya(id: number, setuju: boolean, catatan = '') {
  const { error } = await supabase.rpc('putuskan_edit_karya', { p_id: id, p_setuju: setuju, p_catatan: catatan });
  if (error) {
    console.error(error);
    throw new PesanError(
      /sudah diputuskan/i.test(error.message)
        ? 'Pengajuan ini sudah diputuskan admin lain.'
        : /Alasan penolakan/i.test(error.message)
          ? 'Tuliskan alasan penolakan.'
          : 'Gagal menyimpan keputusan.',
    );
  }
  return { ok: true };
}

/** Semua sertifikat prestasi yang sudah divalidasi, untuk kurasi talenta per bidang. */
export interface PrestasiValid extends SertifikatAdmin {
  idSiswa: number;
  /** Karya yang dijuarai, bila dilampirkan siswa (migrasi 35). */
  karya: KaryaPrestasi | null;
}
export async function ambilPrestasiValid(): Promise<PrestasiValid[]> {
  const kueri = (kolom: string) =>
    supabase
      .from('Sertifikat_Prestasi')
      .select('id_siswa, ' + kolom + KOLOM_SERTIFIKAT)
      .eq('status_validasi', 'valid')
      .order('tanggal_prestasi', { ascending: false, nullsFirst: false });
  let { data, error } = await kueri('jenis_karya, lokasi_karya, tautan_karya, keterangan_karya, ');
  // Migrasi 35 belum dijalankan → tetap tampilkan prestasi tanpa lampiran karya.
  if (error && (error.code === '42703' || /karya.*does not exist/i.test(error.message))) ({ data, error } = await kueri(''));
  if (error) {
    console.error(error);
    throw new PesanError('Gagal memuat prestasi tervalidasi.');
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((x) => ({ ...keSertifikat(x), idSiswa: x.id_siswa, karya: keKaryaPrestasi(x) }));
}

/** URL untuk membuka karya juara (berkas → URL bertanda tangan 10 menit; tautan apa adanya). */
export async function urlKaryaPrestasiAdmin(k: KaryaPrestasi): Promise<string> {
  if (k.jenis === 'tautan') return k.tautan ?? '';
  if (!k.path) throw new PesanError('Berkas karya tidak ditemukan.');
  return urlBerkas(k.path);
}

/* ---------- Talenta ---------- */

export type StatusKurasi = 'kandidat' | 'direkomendasikan' | 'tidak_direkomendasikan';

export interface Talenta {
  idSiswa: number;
  nama: string;
  nisn: string;
  sekolah: string;
  jenjang: string;
  skor: number | null;
  peringkat: number | null;
  lomba: string;
  bidang: string;
  kategori: string;
  jumlahJuara: number;
  sertifikatValid: number;
  status: StatusKurasi;
  catatan: string;
  final: boolean;
}

export async function ambilTalenta(): Promise<Talenta[]> {
  const data = pastikan(await supabase.rpc('daftar_talenta'), 'Gagal memuat daftar talenta.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((t) => ({
    idSiswa: t.id_siswa,
    nama: t.nama ?? '-',
    nisn: t.nisn ?? '',
    sekolah: t.sekolah ?? '-',
    jenjang: t.jenjang ?? '',
    skor: t.skor === null ? null : Number(t.skor),
    peringkat: t.peringkat === null ? null : Number(t.peringkat),
    lomba: t.lomba ?? '',
    bidang: t.bidang ?? '',
    kategori: t.kategori ?? '',
    jumlahJuara: Number(t.jumlah_juara ?? 0),
    sertifikatValid: Number(t.sertifikat_valid ?? 0),
    status: (t.status_kurasi ?? 'kandidat') as StatusKurasi,
    catatan: t.catatan ?? '',
    final: t.difinalisasi === true,
  }));
}

export async function putuskanKurasi(idSiswa: number, status: StatusKurasi, catatan = '') {
  const { error } = await supabase.rpc('putuskan_kurasi', { p_id_siswa: idSiswa, p_status: status, p_catatan: catatan });
  if (error) {
    console.error(error);
    throw new PesanError(/final/i.test(error.message) ? 'Kurasi siswa ini sudah difinalisasi.' : 'Gagal menyimpan keputusan kurasi.');
  }
  return { ok: true };
}

export async function finalisasiKurasi() {
  const { data, error } = await supabase.rpc('finalisasi_kurasi');
  if (error) {
    console.error(error);
    throw new PesanError(
      /belum ada/i.test(error.message) ? 'Belum ada siswa yang direkomendasikan untuk difinalisasi.' : 'Gagal memfinalisasi kurasi.',
    );
  }
  return { ok: true, jumlah: Number(data ?? 0) };
}

/** Ekspor daftar talenta. Excel = berkas CSV (dibuka di Excel); PDF belum tersedia. */
export async function eksporTalenta(format: 'pdf' | 'excel', daftar: Talenta[]): Promise<string> {
  if (format === 'pdf') throw new PesanError('Ekspor PDF belum tersedia. Gunakan format Excel.');
  const sel = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const LABEL: Record<StatusKurasi, string> = {
    kandidat: 'Kandidat', direkomendasikan: 'Direkomendasikan', tidak_direkomendasikan: 'Tidak direkomendasikan',
  };
  const baris = [
    ['No', 'Nama', 'NISN', 'Sekolah', 'Jenjang', 'Skor Tertinggi', 'Peringkat', 'Lomba', 'Bidang', 'Jumlah Juara', 'Sertifikat Valid', 'Status Kurasi', 'Final', 'Catatan'],
    ...daftar.map((t, i) => [
      i + 1, t.nama, `'${t.nisn}`, t.sekolah, t.jenjang, t.skor ?? '', t.peringkat ?? '', t.lomba, t.bidang,
      t.jumlahJuara, t.sertifikatValid, LABEL[t.status], t.final ? 'Ya' : 'Tidak', t.catatan,
    ]),
  ];
  const csv = '﻿' + baris.map((r) => r.map(sel).join(';')).join('\r\n');
  return URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
}

export async function terbitkanPiagam(nama: string): Promise<{ ok: boolean }> {
  // TODO: penerbitan piagam ber-TTE belum tersedia.
  console.info('piagam belum tersedia:', nama);
  throw new PesanError('Penerbitan piagam ber-TTE belum tersedia di sistem.');
}

/* ---------- Dokumen (SK, pakta, rapor, laporan) ---------- */

export async function ambilUrlDokumenAdmin(jenis: string, _id: string | number = ''): Promise<string> {
  if (jenis === 'sk-dewan-juri' || jenis === 'sk-kadis-penugasan-juri') return urlDokumenResmi('sk-dewan-juri');
  if (jenis === 'pakta-integritas-juri') return urlDokumenResmi('pakta-integritas-juri');
  if (jenis === 'sk-regulasi-penilaian') return urlDokumenResmi('sk-regulasi-penilaian');
  throw new PesanError('Dokumen ini belum tersedia di sistem.');
}
