import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import {
  keluarJuri,
  ambilNotifikasi,
  ambilJadwal,
  ambilKriteria,
  simpanNilai,
  ambilUrlDokumenJuri,
} from '../services/juriService';
import type { JenisDokumenJuri } from '../services/juriService';

/**
 * Alamat halaman juri. SESUAIKAN dengan path di src/router/index.js.
 */
export const JURI_ROUTES = {
  login: '/loginjuri',
  portal: '/pilihakun',
  beranda: '/berandajuri',
  antrean: '/antreanjuri',
  riwayat: '/riwayatjuri',
  profil: '/profiljuri',
};

/** Hasil penilaian dari alur `nilaiKarya`. */
export interface HasilNilai {
  nilai: Record<string, number | null>;
  terisi: number;
  total: number;
  skor: number; // skor tertimbang 0–100 dari kriteria yang sudah diisi
  final: boolean;
}

/**
 * Aksi bersama untuk halaman juri.
 * Memakai ulang fungsi bantu dari useGuruAksi (toast, konfirmasi, formAlert, jalankan, dll.).
 */
export function useJuriAksi() {
  const g = useGuruAksi();
  const ionRouter = useIonRouter();

  function kembali(fallback = JURI_ROUTES.beranda) {
    g.kembali(fallback);
  }

  /** Daftar notifikasi; menekan salah satunya membuka halaman terkait. */
  async function bukaNotifikasi() {
    const daftar = await g.jalankan('Memuat notifikasi...', ambilNotifikasi);
    if (!daftar) return;
    if (!daftar.length) return g.toast('Belum ada notifikasi baru.');
    const p = await g.pilihMenu(
      'Notifikasi',
      daftar.map((n) => ({ text: n.judul, value: n.tujuan ?? '' })),
    );
    if (p) g.buka(p);
  }

  async function bukaJadwal() {
    const jadwal = await g.jalankan('Memuat jadwal...', ambilJadwal);
    if (!jadwal) return;
    await g.pilihMenu(
      'Jadwal Penjurian',
      jadwal.map((j) => ({ text: `${j.tanggal} — ${j.kegiatan}`, value: '' })),
    );
  }

  async function bukaDokumen(jenis: JenisDokumenJuri) {
    const url = await g.jalankan('Membuka dokumen...', () => ambilUrlDokumenJuri(jenis));
    if (url) g.bukaUrl(url);
  }

  async function keluar() {
    const ok = await g.konfirmasi(
      'Keluar dari Portal Juri?',
      'Draf penilaian tetap tersimpan. Anda perlu masuk kembali untuk melanjutkan.',
      'Keluar',
      true,
    );
    if (!ok) return;
    const r = await g.jalankan('Keluar...', keluarJuri);
    if (r) ionRouter.navigate(JURI_ROUTES.login, 'root', 'replace');
  }

  /**
   * Alur menilai satu karya:
   * isi skor 0–100 per kriteria → pilih "Simpan Draf" atau "Kunci Nilai Final" → simpan.
   * `awal` berisi nilai draf sebelumnya (jika ada). Mengembalikan null jika dibatalkan.
   */
  async function nilaiKarya(
    noAntrean: string,
    judul: string,
    kategori: string,
    awal: Record<string, number | null> = {},
  ): Promise<HasilNilai | null> {
    const kriteria = await g.jalankan('Membuka lembar penilaian...', () => ambilKriteria(kategori));
    if (!kriteria) return null;

    const isian = await g.formAlert(
      `Antrean #${noAntrean}`,
      kriteria.map((k) => ({
        name: k.nama,
        type: 'number',
        min: 0,
        max: 100,
        label: k.nama,
        placeholder: `${k.nama} (bobot ${k.bobot}%) — 0 s.d. 100`,
        value: awal[k.nama] ?? '',
      })),
      'Lanjut',
      (d) => {
        for (const k of kriteria) {
          const v = (d[k.nama] ?? '').toString().trim();
          if (v === '') continue;
          const n = Number(v);
          if (Number.isNaN(n) || n < 0 || n > 100) return `Skor ${k.nama} harus 0 sampai 100.`;
        }
        return '';
      },
      `${judul}. Isi berurutan: ${kriteria.map((k) => `${k.nama} (${k.bobot}%)`).join(', ')}. Boleh dikosongkan untuk disimpan sebagai draf.`,
    );
    if (!isian) return null;

    const nilai: Record<string, number | null> = {};
    let terisi = 0;
    let skor = 0;
    let bobotTerisi = 0;
    for (const k of kriteria) {
      const v = (isian[k.nama] ?? '').toString().trim();
      nilai[k.nama] = v === '' ? null : Number(v);
      if (v !== '') {
        terisi++;
        skor += (Number(v) * k.bobot) / 100;
        bobotTerisi += k.bobot;
      }
    }
    if (!terisi) {
      g.toast('Isi minimal satu kriteria.', 'warning');
      return null;
    }
    const lengkap = terisi === kriteria.length;
    const skorAkhir = Math.round((bobotTerisi ? (skor * 100) / bobotTerisi : 0) * 100) / 100;

    const opsi = [{ text: `Simpan sebagai Draf (skor sementara ${skorAkhir.toFixed(2)})`, value: 'draf' }];
    if (lengkap) opsi.push({ text: `Kunci Nilai Final (${skorAkhir.toFixed(2)})`, value: 'final' });
    const pilihan = await g.pilihMenu(
      lengkap ? 'Semua kriteria terisi' : `${terisi} dari ${kriteria.length} kriteria terisi`,
      opsi,
    );
    if (!pilihan) return null;

    const final = pilihan === 'final';
    if (final) {
      const ok = await g.konfirmasi(
        'Kunci nilai final?',
        `Skor ${skorAkhir.toFixed(2)} akan dikunci dan tidak dapat diubah lagi.`,
        'Kunci Nilai',
      );
      if (!ok) return null;
    }

    const r = await g.jalankan(
      final ? 'Mengunci nilai...' : 'Menyimpan draf...',
      () => simpanNilai(noAntrean, nilai, final),
      final ? 'Nilai final terkunci.' : 'Draf penilaian tersimpan.',
    );
    if (!r) return null;
    return { nilai, terisi, total: kriteria.length, skor: skorAkhir, final };
  }

  return { ...g, kembali, bukaNotifikasi, bukaJadwal, bukaDokumen, keluar, nilaiKarya };
}
