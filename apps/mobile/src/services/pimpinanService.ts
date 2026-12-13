/**
 * Lapisan data untuk halaman Pimpinan (Kepala Dinas / Kepala Balai) — Supabase.
 *
 * Pimpinan hanya MEMANTAU: semua data dibaca lewat RPC baca-saja `dasbor_pimpinan` dan
 * `daftar_talenta`; tidak ada fungsi yang mengubah data lomba.
 */
import { supabase, PesanError, pastikan, panggilFungsi, pasangSesi } from '../lib/supabase';
import { urlDokumenResmi } from '../lib/dokumenResmi';

/* ---------- Sesi ---------- */

export interface AkunPimpinan {
  nama: string;
  nomor: string;
  email: string;
  unit: string;
  jabatan: string;
  wa: string;
}

export async function ambilAkunPimpinan(): Promise<AkunPimpinan> {
  const data = pastikan(await supabase.rpc('akun_pimpinan_saya').maybeSingle(), 'Gagal memuat profil pimpinan.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = data as any;
  if (!p) throw new PesanError('Akun ini bukan akun pimpinan.');
  return {
    nama: p.nama ?? '',
    nomor: p.nomor ?? '',
    email: p.email ?? '',
    unit: p.unit_kerja ?? '',
    jabatan: p.jabatan ?? '',
    wa: p.no_wa ?? '',
  };
}

/** Login dengan NIP (dicari ke email di Edge Function `auth-nisn`). */
export async function loginPimpinan(nip: string, password: string) {
  // Jangan menulis kata sandi ke console atau log.
  const sesi = await panggilFungsi<{ access_token: string; refresh_token: string }>('auth-nisn', {
    aksi: 'login', jenis: 'petugas', peran: 'pimpinan', nomor: nip, password,
  });
  await pasangSesi(sesi);
  try {
    const akun = await ambilAkunPimpinan();
    return { ok: true, nama: akun.nama };
  } catch (e) {
    await supabase.auth.signOut();
    throw e;
  }
}

export async function kirimResetSandiPimpinan(nip: string) {
  await panggilFungsi('auth-nisn', {
    aksi: 'lupa-sandi', jenis: 'petugas', peran: 'pimpinan', nomor: nip,
    redirectTo: `${window.location.origin}/loginpimpinan`,
  });
  return { ok: true };
}

export async function aturSandiPimpinan(sandiBaru: string) {
  const { error } = await supabase.auth.updateUser({ password: sandiBaru });
  if (error) throw new PesanError('Gagal menyimpan kata sandi. Gunakan sandi lain yang lebih kuat.');
  return { ok: true };
}

export async function keluarPimpinan() {
  cache = null;
  await supabase.auth.signOut();
  return { ok: true };
}

export const inisialNama = (nama: string) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof|Hj?)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

/* ---------- Dasbor pemantauan ---------- */

export interface JuriPantau { nama: string; selesai: number; total: number }

export interface LombaPantau {
  id: number;
  nama: string;
  kategori: string;
  jenjang: string[];
  status: 'draf' | 'dibuka' | 'ditutup' | 'selesai';
  batas: string | null;
  pengumuman: string | null;
  bidang: string;
  peserta: number;
  karya: number;
  valid: number;
  menunggu: number;
  bermasalah: number;
  dinilai: number;
  diumumkan: number;
  juara: number;
  rata: number | null;
  sekolah: number;
  juri: JuriPantau[];
}

export interface SekolahPantau {
  nama: string;
  jenjang: string;
  negeri: boolean;
  karya: number;
  karyaValid: number;
  juara: number;
  emas: number;
  rata: number | null;
}

export interface Dasbor {
  lombaTotal: number;
  lombaAktif: number;
  karyaTotal: number;
  karyaValid: number;
  karyaMenunggu: number;
  karyaDinilai: number;
  talentaRekomendasi: number;
  sertifikatValid: number;
  sertifikatPemenang: number;
  sekolahTotal: number;
  medali: { emas: number; perak: number; perunggu: number; harapan: number };
  sekolah: SekolahPantau[];
  lomba: LombaPantau[];
  diambil: Date;
}

const n = (v: unknown) => Number(v ?? 0);
const nn = (v: unknown) => (v === null || v === undefined ? null : Number(v));

let cache: Dasbor | null = null;

/** Data pemantauan (di-cache 30 detik; `paksa` untuk memuat ulang). */
export async function ambilDasbor(paksa = false): Promise<Dasbor> {
  if (!paksa && cache && Date.now() - cache.diambil.getTime() < 30_000) return cache;
  const data = pastikan(await supabase.rpc('dasbor_pimpinan'), 'Gagal memuat data pemantauan.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = data as any;
  if (!d) throw new PesanError('Akun ini tidak memiliki akses pemantauan.');
  cache = {
    lombaTotal: n(d.lomba_total),
    lombaAktif: n(d.lomba_aktif),
    karyaTotal: n(d.karya_total),
    karyaValid: n(d.karya_valid),
    karyaMenunggu: n(d.karya_menunggu),
    karyaDinilai: n(d.karya_dinilai),
    talentaRekomendasi: n(d.talenta_rekomendasi),
    sertifikatValid: n(d.sertifikat_valid),
    sertifikatPemenang: n(d.sertifikat_pemenang),
    sekolahTotal: n(d.sekolah_total),
    medali: {
      emas: n(d.medali?.emas), perak: n(d.medali?.perak), perunggu: n(d.medali?.perunggu), harapan: n(d.medali?.harapan),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sekolah: ((d.sekolah ?? []) as any[]).map((s) => ({
      nama: s.nama ?? '-', jenjang: s.jenjang ?? '', negeri: s.negeri === true,
      karya: n(s.karya), karyaValid: n(s.karya_valid), juara: n(s.juara), emas: n(s.emas), rata: nn(s.rata),
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    lomba: ((d.lomba ?? []) as any[]).map((l) => ({
      id: l.id, nama: l.nama ?? '-', kategori: l.kategori ?? '', jenjang: l.jenjang ?? [], status: l.status ?? 'draf',
      batas: l.batas, pengumuman: l.pengumuman, bidang: l.bidang ?? '',
      peserta: n(l.peserta), karya: n(l.karya), valid: n(l.valid), menunggu: n(l.menunggu), bermasalah: n(l.bermasalah),
      dinilai: n(l.dinilai), diumumkan: n(l.diumumkan), juara: n(l.juara), rata: nn(l.rata), sekolah: n(l.sekolah),
      juri: ((l.juri ?? []) as JuriPantau[]).map((j) => ({ nama: j.nama, selesai: n(j.selesai), total: n(j.total) })),
    })),
    diambil: new Date(),
  };
  return cache;
}

/* ---------- Ringkasan sederhana: peserta per sekolah & dewan juri ---------- */

export interface Ringkasan {
  lomba: { id: number; nama: string; status: string }[];
  peserta: { idLomba: number; idSiswa: number; idSekolah: number; sekolah: string; jenjang: string }[];
  juri: { idJuri: number; nama: string; instansi: string; keahlian: string; idLomba: number; bidang: string; diterima: boolean }[];
}

export async function ambilRingkasan(): Promise<Ringkasan> {
  const { data, error } = await supabase.rpc('ringkasan_pimpinan');
  if (error) {
    throw error.code === 'PGRST202'
      ? new PesanError('Ringkasan belum aktif. Jalankan migrasi 20261216000033 di Supabase.')
      : new PesanError('Gagal memuat ringkasan.');
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = data as any;
  if (!d) throw new PesanError('Akun ini tidak memiliki akses pemantauan.');
  return {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    lomba: ((d.lomba ?? []) as any[]).map((l) => ({ id: n(l.id), nama: l.nama ?? '-', status: l.status ?? '' })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    peserta: ((d.peserta ?? []) as any[]).map((p) => ({
      idLomba: n(p.id_lomba), idSiswa: n(p.id_siswa), idSekolah: n(p.id_sekolah), sekolah: p.sekolah ?? '-', jenjang: p.jenjang ?? '',
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    juri: ((d.juri ?? []) as any[]).map((j) => ({
      idJuri: n(j.id_juri), nama: j.nama ?? '-', instansi: j.instansi ?? '', keahlian: j.keahlian ?? '',
      idLomba: n(j.id_lomba), bidang: j.bidang ?? '', diterima: j.diterima === true,
    })),
  };
}

/** Lomba yang sedang berjalan (belum selesai & bukan draf). */
export const lombaBerjalan = (d: Dasbor) => d.lomba.filter((l) => l.status === 'dibuka' || l.status === 'ditutup');

/** Persentase karya valid yang sudah memiliki nilai akhir. */
export const progresLomba = (l: Pick<LombaPantau, 'valid' | 'dinilai'>) =>
  l.valid ? Math.round((l.dinilai / l.valid) * 100) : 0;

export const fmtTanggal = (iso: string, opsi: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  new Date(iso).toLocaleDateString('id-ID', { ...opsi, timeZone: 'Asia/Makassar' });

/* ---------- Notifikasi & agenda (diturunkan dari data) ---------- */

export async function ambilNotifikasiPimpinan() {
  const d = await ambilDasbor();
  const hasil: { id: number; judul: string; tujuan: string }[] = [];
  let id = 1;
  for (const l of lombaBerjalan(d)) {
    const sisa = l.valid - l.dinilai;
    if (sisa > 0) hasil.push({ id: id++, judul: `${l.nama}: ${sisa} karya belum selesai dinilai`, tujuan: '/pantaulomba' });
    if (l.dinilai > l.diumumkan && l.dinilai === l.valid && l.valid > 0)
      hasil.push({ id: id++, judul: `${l.nama}: penilaian tuntas, menunggu pengumuman admin`, tujuan: '/pantaulomba' });
  }
  if (d.karyaMenunggu) hasil.push({ id: id++, judul: `${d.karyaMenunggu} berkas karya menunggu validasi admin`, tujuan: '/pantaulomba' });
  return hasil;
}

export async function ambilAgendaPimpinan() {
  const d = await ambilDasbor();
  const sekarang = Date.now();
  const agenda: { t: number; waktu: string; kegiatan: string }[] = [];
  for (const l of d.lomba) {
    if (l.status === 'selesai') continue;
    if (l.batas && Date.parse(l.batas) >= sekarang)
      agenda.push({ t: Date.parse(l.batas), waktu: fmtTanggal(l.batas), kegiatan: `Batas pengumpulan — ${l.nama}` });
    if (l.pengumuman && Date.parse(l.pengumuman) >= sekarang)
      agenda.push({ t: Date.parse(l.pengumuman), waktu: fmtTanggal(l.pengumuman), kegiatan: `Pengumuman hasil — ${l.nama}` });
  }
  return agenda.sort((a, b) => a.t - b.t).map(({ waktu, kegiatan }) => ({ waktu, kegiatan }));
}

/* ---------- Bank talenta ---------- */

export interface TalentaPimpinan {
  idSiswa: number;
  nama: string;
  sekolah: string;
  skor: number | null;
  peringkat: number | null;
  lomba: string;
  bidang: string;
  kategori: string;
  jumlahJuara: number;
  sertifikatValid: number;
  status: 'kandidat' | 'direkomendasikan' | 'tidak_direkomendasikan';
  final: boolean;
  catatan: string;
}

export async function ambilTalentaPimpinan(): Promise<TalentaPimpinan[]> {
  const data = pastikan(await supabase.rpc('daftar_talenta'), 'Gagal memuat bank talenta.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((t) => ({
    idSiswa: t.id_siswa,
    nama: t.nama ?? '-',
    sekolah: t.sekolah ?? '-',
    skor: nn(t.skor),
    peringkat: nn(t.peringkat),
    lomba: t.lomba ?? '',
    bidang: t.bidang ?? '',
    kategori: t.kategori ?? '',
    jumlahJuara: n(t.jumlah_juara),
    sertifikatValid: n(t.sertifikat_valid),
    status: t.status_kurasi ?? 'kandidat',
    final: t.difinalisasi === true,
    catatan: t.catatan ?? '',
  }));
}

/* ---------- Detail prestasi satu siswa ---------- */

export interface LombaSiswa {
  lomba: string;
  bidang: string;
  kategori: string;
  statusLomba: string;
  judul: string;
  statusKarya: string;
  pembimbing: string;
  tim: string;
  nilai: number | null;
  peringkat: number | null;
  diumumkan: boolean;
  tanggalUmum: string | null;
  nomorSertifikat: string;
  jenisSertifikat: string;
}

export interface DetailTalenta {
  nama: string;
  nisn: string;
  kelas: string;
  jenjang: string;
  jenisKelamin: string;
  sekolah: string;
  lomba: LombaSiswa[];
  sertifikat: { judul: string; lomba: string; tingkat: string; peringkat: string; tanggal: string | null; penyelenggara: string; status: string }[];
  kurasi: { status: string; catatan: string; sistem: boolean; finalPada: string | null } | null;
}

export async function ambilDetailTalenta(idSiswa: number): Promise<DetailTalenta> {
  const { data, error } = await supabase.rpc('detail_talenta', { p_id_siswa: idSiswa });
  if (error) {
    throw error.code === 'PGRST202'
      ? new PesanError('Detail prestasi belum aktif. Jalankan migrasi 20261217000034 di Supabase.')
      : new PesanError('Gagal memuat detail prestasi.');
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = data as any;
  if (!d) throw new PesanError('Data siswa tidak ditemukan atau Anda tidak memiliki akses.');
  return {
    nama: d.nama ?? '-', nisn: d.nisn ?? '', kelas: d.kelas ?? '', jenjang: d.jenjang ?? '',
    jenisKelamin: d.jenis_kelamin ?? '', sekolah: d.sekolah ?? '-',
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    lomba: ((d.lomba ?? []) as any[]).map((l) => ({
      lomba: l.lomba ?? '-', bidang: l.bidang ?? '', kategori: l.kategori ?? '', statusLomba: l.status_lomba ?? '',
      judul: l.judul ?? '', statusKarya: l.status_karya ?? '', pembimbing: l.pembimbing ?? '', tim: l.tim ?? '',
      nilai: nn(l.nilai), peringkat: nn(l.peringkat), diumumkan: l.status_pengumuman === 'diumumkan',
      tanggalUmum: l.diumumkan_pada ?? null, nomorSertifikat: l.nomor_sertifikat ?? '', jenisSertifikat: l.jenis_sertifikat ?? '',
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sertifikat: ((d.sertifikat ?? []) as any[]).map((s) => ({
      judul: s.judul ?? '', lomba: s.lomba ?? '', tingkat: s.tingkat ?? '', peringkat: s.peringkat ?? '',
      tanggal: s.tanggal ?? null, penyelenggara: s.penyelenggara ?? '', status: s.status ?? '',
    })),
    kurasi: d.kurasi
      ? { status: d.kurasi.status ?? 'kandidat', catatan: d.kurasi.catatan ?? '', sistem: d.kurasi.sistem === true, finalPada: d.kurasi.final_pada ?? null }
      : null,
  };
}

/* ---------- Ekspor (CSV, dibuka di Excel) ---------- */

/** Buat berkas CSV dari baris data dan kembalikan object URL-nya. */
export function buatCsv(baris: (string | number | null)[][]): string {
  const sel = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = '﻿' + baris.map((r) => r.map(sel).join(';')).join('\r\n');
  return URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
}

export function unduhBerkas(url: string, nama: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/* ---------- Dokumen ---------- */

export type JenisDokumenPimpinan = 'log-audit-tte' | 'buku-saku-tte';

export async function ambilUrlDokumenPimpinan(jenis: JenisDokumenPimpinan): Promise<string> {
  if (jenis === 'buku-saku-tte') return urlDokumenResmi('panduan-pimpinan');
  throw new PesanError('Log audit belum tersedia di sistem.');
}

