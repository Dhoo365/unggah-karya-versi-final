/**
 * Lapisan data untuk halaman Juri (Supabase).
 * Juri hanya melihat karya valid di bidang yang ditugaskan admin (RPC antrean_juri);
 * nilai disimpan per kriteria lewat RPC simpan_penilaian.
 */

import { supabase, PesanError, pastikan, panggilFungsi, pasangSesi, urlBerkas, namaBerkas } from '../lib/supabase';
import { urlDokumenResmi } from '../lib/dokumenResmi';

/* ---------- Autentikasi (Supabase) ---------- */

/** Login dengan NIP / NIDN / ID Juri (dicari ke email di Edge Function `auth-nisn`). */
export async function loginJuri(idJuri: string, password: string) {
  // Jangan menulis kata sandi ke console atau log.
  const sesi = await panggilFungsi<{ access_token: string; refresh_token: string }>('auth-nisn', {
    aksi: 'login', jenis: 'petugas', peran: 'juri', nomor: idJuri, password,
  });
  await pasangSesi(sesi);
  try {
    return { ok: true, nama: await namaJuriSaya() };
  } catch (e) {
    await supabase.auth.signOut();
    throw e;
  }
}

/** Nama juri yang sedang login (sekaligus memastikan akunnya memang juri). */
export async function namaJuriSaya(): Promise<string> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new PesanError('Sesi berakhir. Silakan masuk kembali.');
  const p = pastikan(
    await supabase.from('Profil_Pengguna').select('nama_lengkap, peran').eq('id_auth', u.user.id).maybeSingle(),
    'Gagal memuat akun juri.',
  );
  if (!p || p.peran !== 'juri') throw new PesanError('Akun ini bukan akun juri.');
  return p.nama_lengkap;
}

/** Minta tautan atur ulang kata sandi dikirim ke email juri yang terdaftar. */
export async function kirimResetSandi(idJuri: string) {
  await panggilFungsi('auth-nisn', {
    aksi: 'lupa-sandi', jenis: 'petugas', peran: 'juri', nomor: idJuri,
    redirectTo: `${window.location.origin}/jurilupasandi`,
  });
  return { ok: true, tujuan: 'email terdaftar' };
}

/** Simpan kata sandi baru (dari tautan undangan / lupa sandi di email). */
export async function aturSandiJuri(sandiBaru: string) {
  const { error } = await supabase.auth.updateUser({ password: sandiBaru });
  if (error) throw new PesanError('Gagal menyimpan kata sandi. Gunakan sandi lain yang lebih kuat.');
  return { ok: true };
}

export async function keluarJuri() {
  await supabase.auth.signOut();
  return { ok: true };
}

/* ---------- Akun juri & pakta ---------- */

export interface AkunJuri {
  id: number;
  nama: string;
  nomor: string;
  email: string;
  instansi: string;
  peran: string;
  kategori: string;
  bidangKeahlian: string;
  nomorSk: string;
  aktif: boolean;
  paktaDisetujui: string | null;
}

export async function ambilAkunJuri(): Promise<AkunJuri> {
  const data = pastikan(await supabase.rpc('akun_juri_saya').maybeSingle(), 'Gagal memuat profil juri.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const j = data as any;
  if (!j) throw new PesanError('Akun ini bukan akun juri.');
  return {
    id: j.id,
    nama: j.nama ?? '',
    nomor: j.nomor ?? '',
    email: j.email ?? '',
    instansi: j.instansi ?? '',
    peran: j.peran ?? '',
    kategori: j.kategori ?? '',
    bidangKeahlian: j.bidang_keahlian ?? '',
    nomorSk: j.nomor_sk ?? '',
    aktif: j.status === 'aktif',
    paktaDisetujui: j.pakta_disetujui_pada,
  };
}

export async function setujuiPakta(): Promise<string> {
  const { data, error } = await supabase.rpc('setujui_pakta');
  if (error) {
    console.error(error);
    throw new PesanError('Gagal menyimpan persetujuan pakta integritas.');
  }
  return String(data);
}

export const inisialJuri = (nama: string) =>
  nama.replace(/^(Dr|Dra|Drs|Ir|Prof)\.?\s+/i, '').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

export type KesediaanJuri = 'menunggu' | 'diterima' | 'ditolak';

/**
 * Semua permintaan/penugasan menilai untuk juri ini (termasuk yang menunggu jawaban & ditolak).
 * Hanya `kesediaan === 'diterima'` yang membuka antrean karya.
 */
export async function ambilTugasJuri() {
  const data = pastikan(
    await supabase
      .from('Penugasan_Juri')
      .select(
        'id, id_bidang_lomba, status, alasan_tolak, ditugaskan_pada, ' +
          'Bidang_Lomba(id, nama_bidang, deskripsi, rubrik_terkunci, Lomba(id, nama_lomba, jenjang, status, kategori, tanggal_pengumuman, mulai_penjurian, selesai_penjurian))',
      )
      .order('ditugaskan_pada', { ascending: false }),
    'Gagal memuat penugasan juri.',
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[])
    .filter((p) => p.Bidang_Lomba?.Lomba)
    .map((p) => ({
      idPenugasan: p.id as number,
      kesediaan: (p.status === 'diterima' || p.status === 'ditolak' ? p.status : 'menunggu') as KesediaanJuri,
      alasan: (p.alasan_tolak ?? '') as string,
      diminta: (p.ditugaskan_pada ?? null) as string | null,
      deskripsiBidang: (p.Bidang_Lomba.deskripsi ?? '') as string,
      mulaiPenjurian: (p.Bidang_Lomba.Lomba.mulai_penjurian ?? null) as string | null,
      selesaiPenjurian: (p.Bidang_Lomba.Lomba.selesai_penjurian ?? null) as string | null,
      idBidang: p.Bidang_Lomba.id as number,
      bidang: (p.Bidang_Lomba.nama_bidang ?? '-') as string,
      rubrikTerkunci: p.Bidang_Lomba.rubrik_terkunci === true,
      idLomba: p.Bidang_Lomba.Lomba.id as number,
      lomba: p.Bidang_Lomba.Lomba.nama_lomba as string,
      jenjang: (p.Bidang_Lomba.Lomba.jenjang ?? []) as string[],
      status: (p.Bidang_Lomba.Lomba.status ?? '') as string,
      kategori: (p.Bidang_Lomba.Lomba.kategori ?? '') as string,
      pengumuman: (p.Bidang_Lomba.Lomba.tanggal_pengumuman ?? null) as string | null,
    }));
}

/** Juri menyatakan bersedia / tidak bersedia menilai sebuah bidang. */
export async function tanggapiPenugasan(idPenugasan: number, bersedia: boolean, alasan = '') {
  const { error } = await supabase.rpc('tanggapi_penugasan', { p_id: idPenugasan, p_bersedia: bersedia, p_alasan: alasan });
  if (error) {
    console.error(error);
    throw new PesanError(error.code === 'P0001' ? `${error.message}.` : 'Gagal menyimpan jawaban Anda.');
  }
  return { ok: true };
}

/* ---------- Antrean karya ---------- */

export interface KaryaJuri {
  id: number;
  idBidang: number;
  idLomba: number;
  lomba: string;
  bidang: string;
  kategori: string;
  judul: string;
  deskripsi: string;
  berkas: { label: string; path: string }[];
  video: string;
  diunggah: string;
  batas: string | null;
  rubrikTerkunci: boolean;
  nilai: Record<string, number | null>; // kunci = id kriteria
  catatan: string;
  final: boolean;
  diserahkan: string | null;
  /** Nomor urut tetap per bidang (urutan unggah). */
  nomor: number;
  mulaiPenjurian: string | null; // YYYY-MM-DD
  selesaiPenjurian: string | null;
}

export async function ambilAntrean(): Promise<KaryaJuri[]> {
  const data = pastikan(await supabase.rpc('antrean_juri'), 'Gagal memuat antrean karya.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((k) => {
    const berkas: { label: string; path: string }[] = [];
    if (k.lokasi_berkas) {
      const nama = namaBerkas(k.lokasi_berkas);
      const jenis = /\.(png|jpe?g)$/i.test(k.lokasi_berkas) ? 'Gambar karya' : /\.pdf$/i.test(k.lokasi_berkas) ? 'Naskah karya' : 'Berkas karya';
      berkas.push({ label: nama ? `${jenis}: ${nama}` : jenis, path: k.lokasi_berkas });
    }
    if (k.lokasi_poster) berkas.push({ label: `Gambar: ${namaBerkas(k.lokasi_poster)}`, path: k.lokasi_poster });
    for (const b of (Array.isArray(k.berkas_pendukung) ? k.berkas_pendukung : []) as { nama?: string; path?: string }[]) {
      if (b?.path) berkas.push({ label: b.nama || namaBerkas(b.path), path: b.path });
    }
    return {
      id: k.id_karya,
      idBidang: k.id_bidang,
      idLomba: k.id_lomba,
      lomba: k.lomba ?? '',
      bidang: k.bidang ?? '',
      kategori: k.kategori ?? '',
      judul: k.judul ?? '(tanpa judul)',
      deskripsi: k.deskripsi ?? '',
      berkas,
      video: k.tautan_video ?? '',
      diunggah: k.diunggah_pada,
      batas: k.batas_penilaian,
      rubrikTerkunci: k.rubrik_terkunci === true,
      nilai: (k.nilai ?? {}) as Record<string, number | null>,
      catatan: k.catatan ?? '',
      final: k.final === true,
      diserahkan: k.diserahkan_pada,
      nomor: Number(k.nomor_urut ?? 0),
      mulaiPenjurian: k.mulai_penjurian ?? null,
      selesaiPenjurian: k.selesai_penjurian ?? null,
    };
  });
}

/** URL sementara (10 menit) untuk membuka berkas karya. */
export const ambilUrlBerkasKarya = (path: string) => urlBerkas(path);

/* ---------- Penilaian ---------- */

export interface Kriteria {
  id: number;
  nama: string;
  singkat: string;
  bobot: number; // persen
  min: number;
  deskripsi: string;
}

const cacheKriteria = new Map<number, Kriteria[]>();

/** Kriteria & bobot penilaian satu bidang lomba (rubrik dari admin). */
export async function ambilKriteria(idBidang: number, paksa = false): Promise<Kriteria[]> {
  if (!paksa && cacheKriteria.has(idBidang)) return cacheKriteria.get(idBidang)!;
  const data = pastikan(
    await supabase
      .from('Kriteria_Penilaian')
      .select('id, nama_kriteria, nama_singkat, bobot, nilai_minimum, deskripsi, urutan')
      .eq('id_bidang_lomba', idBidang)
      .order('urutan')
      .order('id'),
    'Gagal memuat rubrik penilaian.',
  );
  const hasil = (data ?? []).map((k) => ({
    id: k.id,
    nama: k.nama_kriteria ?? '-',
    singkat: k.nama_singkat || k.nama_kriteria || '-',
    bobot: Number(k.bobot ?? 0),
    min: Number(k.nilai_minimum ?? 0),
    deskripsi: k.deskripsi ?? '',
  }));
  cacheKriteria.set(idBidang, hasil);
  return hasil;
}

/**
 * Simpan nilai satu karya. `final = true` mengunci nilai (tidak bisa diubah lagi).
 * `nilai` berisi skor 0–100 per id kriteria; kriteria yang belum diisi bernilai null.
 */
export async function simpanNilai(idKarya: number, nilai: Record<string, number | null>, catatan: string, final: boolean) {
  const { data, error } = await supabase.rpc('simpan_penilaian', {
    p_id_karya: idKarya, p_nilai: nilai, p_catatan: catatan, p_final: final,
  });
  if (error) {
    console.error(error);
    const m = error.message;
    const pesan =
      /penjurian belum dimulai/i.test(m) ? `${m.replace(/\s*\(mulai/i, '. Penilaian dibuka mulai').replace(/\)\s*$/, '')}.`
      : /pakta/i.test(m) ? 'Setujui pakta integritas terlebih dahulu (menu Profil).'
      : /rubrik belum dikunci/i.test(m) ? 'Rubrik bidang ini belum dikunci admin. Penilaian belum bisa dimulai.'
      : /rubrik belum tersedia/i.test(m) ? 'Rubrik bidang ini belum disusun admin.'
      : /sudah dikunci/i.test(m) ? 'Nilai karya ini sudah dikunci.'
      : /semua kriteria/i.test(m) ? 'Semua kriteria wajib diisi sebelum dikunci.'
      : /selesai/i.test(m) ? 'Lomba sudah selesai, penilaian ditutup.'
      : /antrean/i.test(m) ? 'Karya ini tidak ada di antrean Anda.'
      : 'Gagal menyimpan penilaian.';
    throw new PesanError(pesan);
  }
  return { ok: true, skor: Number(data ?? 0), final, waktu: new Date() };
}

/* ---------- Riwayat & rekap ---------- */

export interface RiwayatJuri {
  idKarya: number;
  lomba: string;
  bidang: string;
  kategori: string;
  judul: string;
  skor: number;
  catatan: string;
  waktu: string;
  rincian: { nama: string; bobot: number; nilai: number }[];
}

export async function ambilRiwayat(): Promise<RiwayatJuri[]> {
  const data = pastikan(await supabase.rpc('riwayat_juri'), 'Gagal memuat riwayat penilaian.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return ((data ?? []) as any[]).map((r) => ({
    idKarya: r.id_karya,
    lomba: r.lomba ?? '',
    bidang: r.bidang ?? '',
    kategori: r.kategori ?? '',
    judul: r.judul ?? '',
    skor: Number(r.skor ?? 0),
    catatan: r.catatan ?? '',
    waktu: r.diserahkan_pada,
    rincian: ((r.rincian ?? []) as { nama: string; bobot: number; nilai: number }[]).map((x) => ({
      nama: x.nama, bobot: Number(x.bobot), nilai: Number(x.nilai),
    })),
  }));
}

/** Rekap nilai final dalam berkas CSV (dibuka di Excel). Mengembalikan object URL. */
export function buatRekapCsv(daftar: RiwayatJuri[]): string {
  const sel = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const baris = [
    ['No', 'Lomba', 'Bidang', 'Kode Karya', 'Judul Karya', 'Skor', 'Rincian', 'Catatan', 'Dikunci'],
    ...daftar.map((r, i) => [
      i + 1, r.lomba, r.bidang, `KRY-${String(r.idKarya).padStart(5, '0')}`, r.judul, r.skor.toFixed(2),
      r.rincian.map((x) => `${x.nama} ${x.nilai} (${x.bobot}%)`).join('; '), r.catatan,
      new Date(r.waktu).toLocaleString('id-ID', { timeZone: 'Asia/Makassar' }),
    ]),
  ];
  const csv = '﻿' + baris.map((b) => b.map(sel).join(';')).join('\r\n');
  return URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
}

export async function kirimRekapPleno(catatan: string): Promise<{ ok: boolean; waktu: Date }> {
  // TODO: pengiriman rekap pleno ke sekretariat belum tersedia (nilai final sudah langsung terbaca admin).
  console.info('rekap pleno belum tersedia', catatan.length);
  throw new PesanError('Nilai final Anda sudah otomatis terkirim ke admin. Fitur rekap pleno belum tersedia.');
}

/* ---------- Notifikasi & jadwal ---------- */

export interface NotifikasiJuri {
  id: number;
  judul: string;
  tujuan?: string; // path halaman yang dibuka saat notifikasi ditekan
}

export async function ambilNotifikasi(): Promise<NotifikasiJuri[]> {
  const [akun, antrean] = await Promise.all([ambilAkunJuri(), ambilAntrean()]);
  const hasil: NotifikasiJuri[] = [];
  if (!akun.paktaDisetujui) hasil.push({ id: 1, judul: 'Setujui pakta integritas sebelum mulai menilai', tujuan: '/profiljuri' });
  const belum = antrean.filter((k) => !k.final && !Object.keys(k.nilai).length).length;
  const draf = antrean.filter((k) => !k.final && Object.keys(k.nilai).length).length;
  if (belum) hasil.push({ id: 2, judul: `${belum} karya menunggu dinilai`, tujuan: '/antreanjuri' });
  if (draf) hasil.push({ id: 3, judul: `${draf} draf penilaian belum dikunci`, tujuan: '/antreanjuri?lomba=draft' });
  return hasil;
}

export async function ambilJadwal() {
  const data = pastikan(
    await supabase
      .from('Penugasan_Juri')
      .select('Bidang_Lomba(nama_bidang, Lomba(nama_lomba, batas_pengumpulan, tanggal_pengumuman, status))'),
    'Gagal memuat jadwal.',
  );
  const tgl = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' });
  const jadwal: { waktu: number; tanggal: string; kegiatan: string }[] = [];
  const sudah = new Set<string>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const p of (data ?? []) as any[]) {
    const l = p.Bidang_Lomba?.Lomba;
    if (!l || l.status === 'selesai' || sudah.has(l.nama_lomba)) continue;
    sudah.add(l.nama_lomba);
    if (l.batas_pengumpulan) jadwal.push({ waktu: Date.parse(l.batas_pengumpulan), tanggal: tgl(l.batas_pengumpulan), kegiatan: `Batas pengumpulan karya — ${l.nama_lomba}` });
    if (l.tanggal_pengumuman) jadwal.push({ waktu: Date.parse(l.tanggal_pengumuman), tanggal: tgl(l.tanggal_pengumuman), kegiatan: `Pengumuman hasil — ${l.nama_lomba}` });
  }
  return jadwal.sort((a, b) => a.waktu - b.waktu).map(({ tanggal, kegiatan }) => ({ tanggal, kegiatan }));
}

/* ---------- Dokumen ---------- */

export type JenisDokumenJuri = 'sk' | 'sertifikat' | 'pakta' | 'panduan-rubrik' | 'sk-disdikbud' | 'audit-log';

export async function ambilUrlDokumenJuri(jenis: JenisDokumenJuri): Promise<string> {
  if (jenis === 'sk' || jenis === 'sk-disdikbud') return urlDokumenResmi('sk-dewan-juri');
  if (jenis === 'pakta') return urlDokumenResmi('pakta-integritas-juri');
  if (jenis === 'panduan-rubrik') return urlDokumenResmi('panduan-rubrik');
  throw new PesanError('Dokumen ini belum tersedia di sistem.');
}

/** Foto profil juri belum disimpan di database. */
export async function unggahFotoJuri(file: File): Promise<string> {
  console.info('foto juri belum tersedia:', file.name);
  throw new PesanError('Penggantian foto profil belum tersedia.');
}
