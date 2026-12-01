import { useIonRouter } from '@ionic/vue';
import { useGuruAksi } from './useGuruAksi';
import {
  keluarJuri,
  ambilNotifikasi,
  ambilJadwal,
  ambilKriteria,
  simpanNilai,
  ambilUrlDokumenJuri,
  ambilAkunJuri,
  setujuiPakta,
} from '../services/juriService';
import type { JenisDokumenJuri } from '../services/juriService';

/**
 * Alamat halaman juri. SESUAIKAN dengan path di src/router/index.js.
 */
export const JURI_ROUTES = {
  login: '/loginjuri',
  lupaSandi: '/jurilupasandi',
  portal: '/pilihakun',
  beranda: '/berandajuri',
  antrean: '/antreanjuri',
  riwayat: '/riwayatjuri',
  profil: '/profiljuri',
};

/** Hasil penilaian dari alur `nilaiKarya`. */
export interface HasilNilai {
  nilai: Record<string, number | null>; // kunci = id kriteria
  catatan: string;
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

  /** Teks pakta integritas yang disetujui juri sebelum menilai. */
  const TEKS_PAKTA =
    'Saya menyatakan akan menilai secara jujur, objektif, dan netral sesuai rubrik; tidak memiliki konflik ' +
    'kepentingan dengan peserta; serta menjaga kerahasiaan karya dan nilai sampai hasil diumumkan resmi.';

  /** Pastikan pakta integritas sudah disetujui. Mengembalikan true jika boleh lanjut menilai. */
  async function pastikanPakta(): Promise<boolean> {
    const akun = await g.jalankan('Memeriksa akun juri...', ambilAkunJuri);
    if (!akun) return false;
    if (akun.paktaDisetujui) return true;
    const ok = await g.konfirmasi('Pakta Integritas Penjurian', TEKS_PAKTA, 'Saya Setuju');
    if (!ok) return false;
    const r = await g.jalankan('Menyimpan persetujuan...', setujuiPakta, 'Pakta integritas disetujui.');
    return !!r;
  }

  /**
   * Alur menilai satu karya:
   * isi skor 0–100 per kriteria (+ catatan) → pilih "Simpan Draf" atau "Kunci Nilai Final" → simpan.
   * Mengembalikan null jika dibatalkan.
   */
  async function nilaiKarya(karya: {
    id: number;
    idBidang: number;
    judul: string;
    nilai?: Record<string, number | null>;
    catatan?: string;
  }): Promise<HasilNilai | null> {
    if (!(await pastikanPakta())) return null;
    const kriteria = await g.jalankan('Membuka lembar penilaian...', () => ambilKriteria(karya.idBidang, true));
    if (!kriteria) return null;
    if (!kriteria.length) {
      g.toast('Rubrik bidang ini belum disusun admin.', 'warning');
      return null;
    }
    const awal = karya.nilai ?? {};

    const isian = await g.formAlert(
      karya.judul,
      [
        ...kriteria.map((k) => ({
          name: `k${k.id}`,
          type: 'number' as const,
          min: 0,
          max: 100,
          label: k.nama,
          placeholder: `${k.singkat} (bobot ${k.bobot}%${k.min ? `, min. ${k.min}` : ''}) — 0 s.d. 100`,
          value: awal[String(k.id)] ?? '',
        })),
        { name: 'catatan', type: 'textarea' as const, placeholder: 'Catatan / umpan balik untuk peserta (opsional)', value: karya.catatan ?? '' },
      ],
      'Lanjut',
      (d) => {
        for (const k of kriteria) {
          const v = (d[`k${k.id}`] ?? '').toString().trim();
          if (v === '') continue;
          const n = Number(v);
          if (Number.isNaN(n) || n < 0 || n > 100) return `Skor ${k.singkat} harus 0 sampai 100.`;
        }
        return '';
      },
      `Isi berurutan: ${kriteria.map((k) => `${k.singkat} (${k.bobot}%)`).join(', ')}. Boleh dikosongkan untuk disimpan sebagai draf.`,
    );
    if (!isian) return null;

    const nilai: Record<string, number | null> = {};
    let terisi = 0;
    let skor = 0;
    let bobotTerisi = 0;
    for (const k of kriteria) {
      const v = (isian[`k${k.id}`] ?? '').toString().trim();
      nilai[String(k.id)] = v === '' ? null : Number(v);
      if (v !== '') {
        terisi++;
        skor += Number(v) * k.bobot;
        bobotTerisi += k.bobot;
      }
    }
    if (!terisi) {
      g.toast('Isi minimal satu kriteria.', 'warning');
      return null;
    }
    const catatan = (isian.catatan ?? '').trim();
    const lengkap = terisi === kriteria.length;
    const skorAkhir = Math.round((bobotTerisi ? skor / bobotTerisi : 0) * 100) / 100;
    const dibawahMin = kriteria.filter((k) => k.min && (nilai[String(k.id)] ?? 101) < k.min).map((k) => k.singkat);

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
        `Skor ${skorAkhir.toFixed(2)} akan dikunci dan tidak dapat diubah lagi.` +
          (dibawahMin.length ? ` Catatan: ${dibawahMin.join(', ')} di bawah nilai minimum.` : ''),
        'Kunci Nilai',
      );
      if (!ok) return null;
    }

    const r = await g.jalankan(
      final ? 'Mengunci nilai...' : 'Menyimpan draf...',
      () => simpanNilai(karya.id, nilai, catatan, final),
      final ? 'Nilai final terkunci.' : 'Draf penilaian tersimpan.',
    );
    if (!r) return null;
    return { nilai, catatan, terisi, total: kriteria.length, skor: r.skor || skorAkhir, final };
  }

  return { ...g, kembali, bukaNotifikasi, bukaJadwal, bukaDokumen, keluar, nilaiKarya, pastikanPakta, TEKS_PAKTA };
}
