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

export interface LombaAdmin {
  id: number;
  judul: string;
  deskripsi: string;
  kategori: string;
  jenjang: string[];
  status: StatusLomba;
  kuota: number | null;
  terisi: number;
  batas: string | null; // ISO
  mulai: string | null; // YYYY-MM-DD, pendaftaran dibuka
  pengumuman: string | null; // ISO
  juknis: string | null; // path di bucket dokumen-lomba
  bidang: { id: number; nama: string; peserta: number }[];
}

interface BarisLombaAdmin {
  id: number; nama_lomba: string; deskripsi: string | null; kategori: string | null; jenjang: string[] | null;
  status: string | null; kuota_maks: number | null; batas_pengumpulan: string | null; lokasi_juknis: string | null;
  tanggal_mulai: string | null; tanggal_pengumuman: string | null;
  Bidang_Lomba: { id: number; nama_bidang: string | null; Keikutsertaan: { count: number }[] }[];
}

export async function ambilDaftarLombaAdmin(): Promise<LombaAdmin[]> {
  const data = pastikan(
    await supabase
      .from('Lomba')
      .select(
        'id, nama_lomba, deskripsi, kategori, jenjang, status, kuota_maks, batas_pengumpulan, lokasi_juknis, tanggal_mulai, tanggal_pengumuman, ' +
          'Bidang_Lomba(id, nama_bidang, Keikutsertaan(count))',
      )
      .order('dibuat_pada', { ascending: false }),
    'Gagal memuat daftar lomba.',
  );
  return (data as unknown as BarisLombaAdmin[]).map((l) => {
    const bidang = (l.Bidang_Lomba ?? [])
      .map((b) => ({ id: b.id, nama: b.nama_bidang ?? '-', peserta: b.Keikutsertaan?.[0]?.count ?? 0 }))
      .sort((a, b) => a.id - b.id);
    return {
      id: l.id,
      judul: l.nama_lomba,
      deskripsi: l.deskripsi ?? '',
      kategori: l.kategori ?? '',
      jenjang: l.jenjang ?? [],
      status: (l.status ?? 'draf') as StatusLomba,
      kuota: l.kuota_maks,
      terisi: bidang.reduce((n, b) => n + b.peserta, 0),
      batas: l.batas_pengumpulan,
      mulai: l.tanggal_mulai,
      pengumuman: l.tanggal_pengumuman,
      juknis: l.lokasi_juknis,
      bidang,
    };
  });
}

export interface DataLomba {
  judul: string;
  jenjang: string[];      // kode: SMA / SMK / SLB
  kuota: number | null;
  batas: string;          // YYYY-MM-DD (batas pendaftaran & pengumpulan, pukul 23.59 WITA)
  mulai?: string;         // YYYY-MM-DD (pendaftaran dibuka)
  pengumuman?: string | null; // YYYY-MM-DD (pengumuman hasil), null = belum ditentukan
  bidang: string[];       // nama bidang / mata lomba
  kategori?: string;
  deskripsi?: string;
  status?: StatusLomba;
}

const akhirHariWita = (tgl: string) => `${tgl}T23:59:00+08:00`;
const pagiWita = (tgl: string) => `${tgl}T08:00:00+08:00`;

export async function buatLomba(data: DataLomba) {
  const dibuatOleh = await idProfilSaya();
  const lomba = pastikan(
    await supabase
      .from('Lomba')
      .insert({
        nama_lomba: data.judul,
        jenjang: data.jenjang,
        kuota_maks: data.kuota,
        batas_pengumpulan: akhirHariWita(data.batas),
        tanggal_mulai: data.mulai || null,
        tanggal_selesai: data.batas,
        tanggal_pengumuman: data.pengumuman ? pagiWita(data.pengumuman) : null,
        kategori: data.kategori || null,
        deskripsi: data.deskripsi || null,
        status: data.status ?? 'dibuka',
        dibuat_oleh: dibuatOleh,
      })
      .select('id')
      .single(),
    'Gagal membuat lomba.',
  )!;
  const bidang = data.bidang.map((b) => b.trim()).filter(Boolean);
  if (bidang.length) {
    const r = await supabase
      .from('Bidang_Lomba')
      .insert(bidang.map((nama) => ({ id_lomba: lomba.id, nama_bidang: nama })));
    if (r.error) {
      console.error(r.error);
      throw new PesanError('Lomba dibuat, tetapi bidang lomba gagal disimpan. Tambahkan bidang lewat menu Ubah.');
    }
  }
  return { ok: true, id: lomba.id as number };
}

export async function ubahLomba(
  id: number,
  data: Partial<Pick<DataLomba, 'judul' | 'kuota' | 'batas' | 'mulai' | 'pengumuman' | 'status' | 'jenjang' | 'kategori' | 'deskripsi'>>,
) {
  const isi: Record<string, unknown> = { diperbarui_pada: new Date().toISOString() };
  if (data.judul !== undefined) isi.nama_lomba = data.judul;
  if (data.kuota !== undefined) isi.kuota_maks = data.kuota;
  if (data.batas !== undefined) {
    isi.batas_pengumpulan = akhirHariWita(data.batas);
    isi.tanggal_selesai = data.batas;
  }
  if (data.mulai !== undefined) isi.tanggal_mulai = data.mulai || null;
  if (data.pengumuman !== undefined) isi.tanggal_pengumuman = data.pengumuman ? pagiWita(data.pengumuman) : null;
  if (data.status !== undefined) isi.status = data.status;
  if (data.jenjang !== undefined) isi.jenjang = data.jenjang;
  if (data.kategori !== undefined) isi.kategori = data.kategori || null;
  if (data.deskripsi !== undefined) isi.deskripsi = data.deskripsi || null;
  pastikan(await supabase.from('Lomba').update(isi).eq('id', id), 'Gagal menyimpan perubahan lomba.');
  return { ok: true, id };
}

export async function tambahBidangLomba(idLomba: number, nama: string) {
  const r = pastikan(
    await supabase.from('Bidang_Lomba').insert({ id_lomba: idLomba, nama_bidang: nama.trim() }).select('id').single(),
    'Gagal menambah bidang lomba.',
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
  pastikan(await supabase.from('Bidang_Lomba').delete().eq('id', idBidang), 'Gagal menghapus bidang lomba.');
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
  const path = await unggahBerkas(`juknis/${idLomba}`, file, BUCKET_DOKUMEN_LOMBA);
  pastikan(
    await supabase.from('Lomba').update({ lokasi_juknis: path, diperbarui_pada: new Date().toISOString() }).eq('id', idLomba),
    'Gagal menyimpan juknis.',
  );
  return { ok: true, path, nama: namaBerkas(path) };
}

export function urlJuknis(path: string): string {
  return supabase.storage.from(BUCKET_DOKUMEN_LOMBA).getPublicUrl(path).data.publicUrl;
}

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
    throw new PesanError(/belum ada/i.test(error.message) ? 'Belum ada hasil penilaian final untuk diumumkan.' : 'Gagal mengumumkan hasil.');
  }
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
  tugas: { id: number; idBidang: number; label: string }[];
}

export async function ambilDaftarJuri(): Promise<JuriAdmin[]> {
  const data = pastikan(
    await supabase
      .from('Juri')
      .select(
        'id, id_profil, instansi, kategori, peran_juri, bidang_keahlian, nomor_sk, status, pakta_disetujui_pada, dibuat_pada, ' +
          'Profil_Pengguna!inner(nama_lengkap, email, nomor_induk), ' +
          'Penugasan_Juri(id, id_bidang_lomba, Bidang_Lomba(nama_bidang, Lomba(nama_lomba)))',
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
    tugas: (j.Penugasan_Juri ?? []).map((t: { id: number; id_bidang_lomba: number; Bidang_Lomba: { nama_bidang: string | null; Lomba: { nama_lomba: string } | null } | null }) => ({
      id: t.id,
      idBidang: t.id_bidang_lomba,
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

export async function tugaskanJuri(idJuri: number, idBidang: number) {
  const { error } = await supabase.from('Penugasan_Juri').insert({ id_juri: idJuri, id_bidang_lomba: idBidang });
  if (error) {
    console.error(error);
    throw new PesanError(error.code === '23505' ? 'Juri sudah ditugaskan di bidang ini.' : 'Gagal menyimpan penugasan.');
  }
  return { ok: true };
}

export async function hapusPenugasan(idPenugasan: number) {
  pastikan(await supabase.from('Penugasan_Juri').delete().eq('id', idPenugasan), 'Gagal mencabut penugasan.');
  return { ok: true };
}

/* ---------- Pengumuman ---------- */

export interface PengumumanAdmin {
  id: number;
  judul: string;
  ringkasan: string;
  status: 'draf' | 'terbit';
  waktu: string;
}

export async function ambilPengumumanAdmin(batas = 5): Promise<PengumumanAdmin[]> {
  const data = pastikan(
    await supabase
      .from('Pengumuman')
      .select('id, judul, ringkasan, status, dibuat_pada, diterbitkan_pada')
      .order('dibuat_pada', { ascending: false })
      .limit(batas),
    'Gagal memuat pengumuman.',
  );
  return (data ?? []).map((p) => ({
    id: p.id,
    judul: p.judul,
    ringkasan: p.ringkasan ?? '',
    status: p.status === 'draf' ? 'draf' : 'terbit',
    waktu: p.diterbitkan_pada ?? p.dibuat_pada,
  }));
}

export async function rilisPengumuman(data: {
  judul: string; ringkasan: string; draf?: boolean; tautanRapat?: string; lampiran?: File | null;
}) {
  const dibuatOleh = await idProfilSaya();
  const tautan = (data.tautanRapat ?? '').trim();
  if (tautan && !/^https?:\/\/\S+$/i.test(tautan)) throw new PesanError('Tautan rapat harus diawali http:// atau https://');
  let lokasiLampiran: string | null = null;
  if (data.lampiran) {
    if (data.lampiran.type !== 'application/pdf') throw new PesanError('Lampiran harus berformat PDF.');
    lokasiLampiran = await unggahBerkas('pengumuman', data.lampiran, BUCKET_DOKUMEN_LOMBA);
  }
  const r = pastikan(
    await supabase
      .from('Pengumuman')
      .insert({
        judul: data.judul,
        ringkasan: data.ringkasan || null,
        tautan_rapat: tautan || null,
        lokasi_lampiran: lokasiLampiran,
        status: data.draf ? 'draf' : 'terbit',
        diterbitkan_pada: data.draf ? null : new Date().toISOString(),
        dibuat_oleh: dibuatOleh,
      })
      .select('id')
      .single(),
    'Gagal menyimpan pengumuman.',
  )!;
  return { ok: true, id: r.id as number };
}

export async function terbitkanPengumuman(id: number) {
  pastikan(
    await supabase.from('Pengumuman').update({ status: 'terbit', diterbitkan_pada: new Date().toISOString() }).eq('id', id),
    'Gagal menerbitkan pengumuman.',
  );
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
  namaTim: string;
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
        'id, judul, deskripsi, nama_tim, nama_guru_pembimbing, jenis_pengunggah, tautan_video, lokasi_berkas, lokasi_poster, berkas_pendukung, diunggah_pada, diperbarui_pada, ' +
          'Keikutsertaan!inner(Siswa!inner(nisn, Profil_Pengguna!Siswa_id_profil_fkey!inner(nama_lengkap), Sekolah(nama_sekolah)), Bidang_Lomba(nama_bidang, Lomba(nama_lomba)))',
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
      namaTim: k.nama_tim ?? '',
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
}

export async function ambilSekolahAdmin(): Promise<SekolahAdmin[]> {
  const data = pastikan(
    await supabase.from('Sekolah').select('id, nama_sekolah, jenjang, alamat, cabdin').order('nama_sekolah'),
    'Gagal memuat daftar sekolah.',
  );
  return (data ?? []).map((s) => ({
    id: s.id, nama: s.nama_sekolah, jenjang: s.jenjang ?? '', alamat: s.alamat ?? '', cabdin: s.cabdin ?? '',
  }));
}

export async function simpanSekolah(data: { id?: number; nama: string; jenjang: string; alamat: string }) {
  const isi = { nama_sekolah: data.nama, jenjang: data.jenjang, alamat: data.alamat || null };
  const r = data.id
    ? await supabase.from('Sekolah').update({ ...isi, diperbarui_pada: new Date().toISOString() }).eq('id', data.id)
    : await supabase.from('Sekolah').insert(isi);
  if (r.error) {
    console.error(r.error);
    throw new PesanError(r.error.code === '23505' ? 'Nama sekolah sudah terdaftar.' : 'Gagal menyimpan data sekolah.');
  }
  return { ok: true };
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

export async function ambilSertifikatAdmin() {
  const [menunggu, valid, jml] = await Promise.all([
    supabase.from('Sertifikat_Prestasi').select(KOLOM_SERTIFIKAT).eq('status_validasi', 'menunggu').order('diunggah_pada', { ascending: false }),
    supabase.from('Sertifikat_Prestasi').select(KOLOM_SERTIFIKAT).eq('status_validasi', 'valid').order('diperbarui_pada', { ascending: false }).limit(20),
    Promise.all([
      supabase.from('Sertifikat_Prestasi').select('id', { count: 'exact', head: true }).eq('status_validasi', 'valid'),
      supabase.from('Sertifikat_Pemenang').select('id', { count: 'exact', head: true }),
    ]),
  ]);
  if (menunggu.error || valid.error) {
    console.error(menunggu.error ?? valid.error);
    throw new PesanError('Gagal memuat sertifikat prestasi.');
  }
  return {
    menunggu: (menunggu.data ?? []).map(keSertifikat),
    valid: (valid.data ?? []).map(keSertifikat),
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
