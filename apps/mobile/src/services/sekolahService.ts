import { supabase, pastikan } from '../lib/supabase';

/**
 * Wilayah Cabang Dinas yang dilayani SIKARYA. Saat ini hanya Kota Manado.
 * Nilai ini juga menjadi default kolom Sekolah.cabdin di database — ubah keduanya bersamaan.
 */
export const CABDIN_LIST = ['Cabang Dinas Wilayah Kota Manado'] as const;
export const CABDIN_DEFAULT = CABDIN_LIST[0];

export interface SekolahBaku {
  id: number;
  nama: string;
  jenjang: string;
  cabdin: string;
}

/** Daftar sekolah baku (diisi admin). Bisa dibaca tanpa login untuk form pendaftaran. */
export async function ambilDaftarSekolah(): Promise<SekolahBaku[]> {
  const data = pastikan(
    await supabase.from('Sekolah').select('id, nama_sekolah, jenjang, cabdin').order('nama_sekolah'),
    'Gagal memuat daftar sekolah.',
  );
  return (data ?? []).map((s) => ({ id: s.id, nama: s.nama_sekolah, jenjang: s.jenjang ?? '', cabdin: s.cabdin ?? '' }));
}
