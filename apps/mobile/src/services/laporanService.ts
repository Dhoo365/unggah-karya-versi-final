/**
 * Laporan prestasi otomatis (admin & pimpinan) — RPC `laporan_prestasi` (migrasi 21).
 * Berisi sekolah berprestasi, daftar juara (bisa dicari per sekolah / kategori),
 * dan tren jumlah peserta per tahun untuk tiap kategori & bidang lomba.
 */
import { supabase, PesanError } from '../lib/supabase';

export interface SekolahLaporan {
  id: number;
  nama: string;
  jenjang: string;
  peserta: number;
  emas: number;
  perak: number;
  perunggu: number;
  juara: number;
  kategoriJuara: string[];
}

export interface JuaraLaporan {
  idSekolah: number | null;
  sekolah: string;
  siswa: string;
  lomba: string;
  bidang: string;
  kategori: string;
  peringkat: number;
  nilai: number | null;
  tahun: number;
}

export interface TitikTren {
  tahun: number;
  nama: string;
  peserta: number;
  sekolah: number;
}

export interface Laporan {
  pilihanTahun: number[];
  pilihanKategori: string[];
  ringkasan: { peserta: number; siswa: number; sekolah: number; lomba: number; juara: number };
  sekolah: SekolahLaporan[];
  juara: JuaraLaporan[];
  trenKategori: TitikTren[];
  trenBidang: TitikTren[];
}

const n = (v: unknown) => Number(v ?? 0);

export async function ambilLaporan(tahun: number | null, kategori: string | null): Promise<Laporan> {
  const { data, error } = await supabase.rpc('laporan_prestasi', { p_tahun: tahun, p_kategori: kategori });
  if (error) {
    console.error(error);
    throw new PesanError(
      error.code === 'PGRST202' ? 'Laporan belum aktif. Jalankan migrasi 20261206000021 di Supabase.' : 'Gagal memuat laporan.',
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = data as any;
  if (!d) throw new PesanError('Akun ini tidak memiliki akses laporan.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const tren = (x: any[]): TitikTren[] => (x ?? []).map((t) => ({ tahun: n(t.tahun), nama: t.nama ?? '-', peserta: n(t.peserta), sekolah: n(t.sekolah) }));
  return {
    pilihanTahun: (d.pilihan_tahun ?? []).map(Number),
    pilihanKategori: d.pilihan_kategori ?? [],
    ringkasan: {
      peserta: n(d.ringkasan?.peserta), siswa: n(d.ringkasan?.siswa), sekolah: n(d.ringkasan?.sekolah),
      lomba: n(d.ringkasan?.lomba), juara: n(d.ringkasan?.juara),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sekolah: (d.sekolah ?? []).map((s: any) => ({
      id: s.id, nama: s.nama ?? '-', jenjang: s.jenjang ?? '', peserta: n(s.peserta),
      emas: n(s.emas), perak: n(s.perak), perunggu: n(s.perunggu), juara: n(s.juara), kategoriJuara: s.kategori_juara ?? [],
    })),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    juara: (d.juara ?? []).map((j: any) => ({
      idSekolah: j.id_sekolah ?? null, sekolah: j.sekolah ?? '-', siswa: j.siswa ?? '-', lomba: j.lomba ?? '-',
      bidang: j.bidang ?? '-', kategori: j.kategori ?? '-', peringkat: n(j.peringkat),
      nilai: j.nilai === null || j.nilai === undefined ? null : Number(j.nilai), tahun: n(j.tahun),
    })),
    trenKategori: tren(d.tren_kategori),
    trenBidang: tren(d.tren_bidang),
  };
}

/** Jumlahkan tren per tahun (untuk "Semua") atau ambil satu nama. */
export function deretTren(titik: TitikTren[], nama: string | null): { tahun: number; peserta: number }[] {
  const per = new Map<number, number>();
  for (const t of titik) if (!nama || t.nama === nama) per.set(t.tahun, (per.get(t.tahun) ?? 0) + t.peserta);
  return [...per.entries()].sort((a, b) => a[0] - b[0]).map(([tahun, peserta]) => ({ tahun, peserta }));
}

/** Perubahan dua tahun terakhir per nama (kategori / bidang), untuk tabel naik-turun. */
export function perubahanTren(titik: TitikTren[]) {
  const nama = [...new Set(titik.map((t) => t.nama))];
  return nama
    .map((x) => {
      const d = deretTren(titik, x);
      const akhir = d[d.length - 1];
      const sebelum = d.length > 1 ? d[d.length - 2] : null;
      const selisih = sebelum ? akhir.peserta - sebelum.peserta : null;
      const persen = sebelum && sebelum.peserta ? Math.round(((akhir.peserta - sebelum.peserta) / sebelum.peserta) * 100) : null;
      return { nama: x, tahun: akhir.tahun, peserta: akhir.peserta, tahunSebelum: sebelum?.tahun ?? null, pesertaSebelum: sebelum?.peserta ?? null, selisih, persen };
    })
    .sort((a, b) => (a.selisih ?? 0) - (b.selisih ?? 0) || a.nama.localeCompare(b.nama));
}
