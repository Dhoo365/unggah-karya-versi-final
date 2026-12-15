/** Lampiran karya juara pada sertifikat prestasi (migrasi 35). Dipakai siswa & admin. */

/** Karya juara yang dilampirkan pada sertifikat prestasi (opsional). */
export interface KaryaPrestasi {
  jenis: 'berkas' | 'tautan';
  /** path di bucket berkas-siswa (jenis 'berkas') */
  path: string | null;
  tautan: string | null;
  namaFile: string;
  keterangan: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const keKaryaPrestasi = (s: any): KaryaPrestasi | null =>
  s?.jenis_karya === 'berkas' || s?.jenis_karya === 'tautan'
    ? {
        jenis: s.jenis_karya,
        path: s.lokasi_karya ?? null,
        tautan: s.tautan_karya ?? null,
        namaFile: s.lokasi_karya ? String(s.lokasi_karya).split('/').pop()!.replace(/^\d+-/, '') : '',
        keterangan: s.keterangan_karya ?? '',
      }
    : null;

