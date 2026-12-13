/**
 * Isi menu samping tiap peran. Dipanggil di setup <MenuSamping> (sekali per peran),
 * sehingga hanya composable peran yang bersangkutan yang dijalankan.
 */
import {
  trophyOutline, peopleOutline, schoolOutline, hammerOutline, clipboardOutline, ribbonOutline, shieldCheckmarkOutline,
  addCircleOutline, statsChartOutline, notificationsOutline, settingsOutline, helpCircleOutline, personAddOutline,
  megaphoneOutline, homeOutline, cloudUploadOutline, folderOutline, medalOutline, keyOutline,
  personOutline, folderOpenOutline, checkmarkDoneOutline, callOutline, bookOutline, playCircleOutline,
  checkboxOutline, calendarOutline, gridOutline, barChartOutline,
} from 'ionicons/icons';
import type { PeranMenu } from './useMenuSamping';
import { useAdminAksi, ADMIN_ROUTES } from './useAdminAksi';
import { useSiswaAksi, SISWA_ROUTES } from './useSiswaAksi';
import { useGuruAksi, GURU_ROUTES } from './useGuruAksi';
import { useJuriAksi, JURI_ROUTES } from './useJuriAksi';
import { usePimpinanAksi, PIMPINAN_ROUTES } from './usePimpinanAksi';

export interface MenuItem {
  label: string;
  ket: string;
  icon: string;
  to?: string;
  /** Halaman tab: pindah tanpa menumpuk riwayat. */
  tab?: boolean;
  aksi?: () => unknown;
  warna?: 'biru' | 'hijau' | 'emas' | 'abu';
  /** Tampilkan jumlah notifikasi belum dibaca. */
  notif?: boolean;
}

export interface MenuPeran {
  label: string;
  portal: string;
  keluar: string;
  profil: string;
  grup: { judul: string; menu: MenuItem[] }[];
  buka: (path: string, nama?: string) => void;
  aksiKeluar: () => unknown;
}

const notifikasi = (ket: string): MenuItem => ({
  label: 'Notifikasi', ket, icon: notificationsOutline, to: '/notifikasi', warna: 'emas', notif: true,
});

function menuAdmin(): MenuPeran {
  const a = useAdminAksi();
  return {
    label: 'Admin', portal: 'Admin SIKARYA • Kota Manado', keluar: 'Keluar Portal Admin', profil: ADMIN_ROUTES.profil,
    buka: a.buka, aksiKeluar: a.keluar,
    grup: [
      {
        judul: 'Menu utama',
        menu: [
          { label: 'Kelola Lomba', ket: 'Lomba, tahapan & penilaian', icon: trophyOutline, to: ADMIN_ROUTES.dashboard, tab: true },
          { label: 'Dewan Juri', ket: 'Akun & penugasan juri', icon: hammerOutline, to: ADMIN_ROUTES.juri, tab: true },
          { label: 'Verifikasi Data', ket: 'Akun guru, karya & sertifikat', icon: shieldCheckmarkOutline, to: ADMIN_ROUTES.verifikasi, tab: true },
          { label: 'Buat Lomba Baru', ket: 'Jadwal, bidang, kriteria & juri', icon: addCircleOutline, to: ADMIN_ROUTES.lombaBaru, tab: true },
          { label: 'Kurasi Talenta', ket: 'Database talenta daerah', icon: ribbonOutline, to: ADMIN_ROUTES.talenta, tab: true },
        ],
      },
      {
        judul: 'Administrasi',
        menu: [
          { label: 'Tambah Juri Baru', ket: 'Buat akun & kirim undangan', icon: personAddOutline, to: ADMIN_ROUTES.juriBaru, warna: 'hijau' },
          { label: 'Data Sekolah', ket: 'Daftar sekolah & email resmi', icon: schoolOutline, to: ADMIN_ROUTES.sekolah, warna: 'hijau' },
          { label: 'Kelola Pengumuman', ket: 'Buat, edit & arsip pengumuman', icon: megaphoneOutline, to: ADMIN_ROUTES.pengumuman, warna: 'hijau' },
          { label: 'Sertifikat', ket: 'Atur desain sertifikat juara & partisipasi', icon: medalOutline, to: ADMIN_ROUTES.sertifikat, warna: 'emas' },
          { label: 'Laporan Rekapitulasi', ket: 'Sekolah berprestasi & tren', icon: statsChartOutline, to: ADMIN_ROUTES.laporan, warna: 'emas' },
          notifikasi('Kabar terbaru untuk admin'),
        ],
      },
      {
        judul: 'Akun',
        menu: [
          { label: 'Profil & Keamanan', ket: 'Data diri, unit & kata sandi', icon: settingsOutline, to: ADMIN_ROUTES.profil, warna: 'abu' },
          { label: 'Pusat Bantuan', ket: 'Hubungi helpdesk Dikda Sulut', icon: helpCircleOutline, aksi: a.bukaBantuan, warna: 'abu' },
        ],
      },
    ],
  };
}

function menuSiswa(): MenuPeran {
  const a = useSiswaAksi();
  return {
    label: 'Siswa', portal: 'Portal Siswa • Kota Manado', keluar: 'Keluar Portal Siswa', profil: SISWA_ROUTES.profil,
    buka: a.buka, aksiKeluar: a.keluar,
    grup: [
      {
        judul: 'Menu utama',
        menu: [
          { label: 'Beranda', ket: 'Lomba yang dibuka & segera dibuka', icon: homeOutline, to: SISWA_ROUTES.beranda, tab: true },
          { label: 'Daftar Lomba', ket: 'Daftar & kirim karya lomba', icon: clipboardOutline, to: SISWA_ROUTES.unggah, tab: true },
          { label: 'Karya Saya', ket: 'Status karya, hasil & sertifikat', icon: folderOutline, to: SISWA_ROUTES.hasil, tab: true },
        ],
      },
      {
        judul: 'Prestasi',
        menu: [
          { label: 'Ajukan Prestasi', ket: 'Sertifikat prestasi dari luar SIKARYA', icon: medalOutline, to: SISWA_ROUTES.validasi, tab: true },
          { label: 'Pengumuman', ket: 'Informasi resmi Dikda Sulut', icon: megaphoneOutline, to: '/siswapengumuman', warna: 'emas' },
          notifikasi('Kabar lomba & hasil penilaian'),
        ],
      },
      {
        judul: 'Akun',
        menu: [
          { label: 'Profil Saya', ket: 'Data diri & sekolah', icon: personOutline, to: SISWA_ROUTES.profil, tab: true, warna: 'abu' },
          { label: 'Ubah Kata Sandi', ket: 'Keamanan akun', icon: keyOutline, to: SISWA_ROUTES.ubahSandi, warna: 'abu' },
          { label: 'Pusat Bantuan', ket: 'Guru pembimbing & helpdesk', icon: helpCircleOutline, aksi: a.hubungiOperator, warna: 'abu' },
        ],
      },
    ],
  };
}

function menuGuru(): MenuPeran {
  const a = useGuruAksi();
  return {
    label: 'Guru', portal: 'Portal Guru Pembimbing', keluar: 'Keluar Portal Guru', profil: GURU_ROUTES.profil,
    buka: a.buka, aksiKeluar: a.keluar,
    grup: [
      {
        judul: 'Menu utama',
        menu: [
          { label: 'Beranda', ket: 'Ringkasan & pengumuman', icon: homeOutline, to: GURU_ROUTES.beranda, tab: true },
          { label: 'Data Siswa', ket: 'Siswa binaan di sekolah Anda', icon: peopleOutline, to: GURU_ROUTES.siswa, tab: true },
          { label: 'Karya Siswa', ket: 'Pantau & unggah karya siswa', icon: folderOpenOutline, to: GURU_ROUTES.karya, tab: true },
          { label: 'Katalog Lomba', ket: 'Lomba yang dibuka', icon: trophyOutline, to: GURU_ROUTES.lomba, tab: true },
        ],
      },
      {
        judul: 'Pembimbingan',
        menu: [
          { label: 'Verifikasi Akun Siswa', ket: 'Setujui pendaftaran siswa', icon: checkmarkDoneOutline, to: GURU_ROUTES.verifikasiSiswa, warna: 'hijau' },
          { label: 'Unggah Karya Siswa', ket: 'Kirim karya atas nama siswa', icon: cloudUploadOutline, to: GURU_ROUTES.unggahKarya, warna: 'hijau' },
          { label: 'Pengumuman', ket: 'Informasi resmi Dikda Sulut', icon: megaphoneOutline, to: GURU_ROUTES.pengumuman, warna: 'emas' },
          notifikasi('Kabar akun & lomba'),
        ],
      },
      {
        judul: 'Akun',
        menu: [
          { label: 'Profil', ket: 'Data diri & sekolah', icon: personOutline, to: GURU_ROUTES.profil, tab: true, warna: 'abu' },
          { label: 'Kata Sandi', ket: 'Keamanan akun', icon: keyOutline, to: GURU_ROUTES.keamanan, warna: 'abu' },
          { label: 'Panduan Guru', ket: 'Cara memakai SIKARYA', icon: bookOutline, to: GURU_ROUTES.panduan, warna: 'abu' },
          { label: 'Kontak & Bantuan', ket: 'Hubungi helpdesk Dikda Sulut', icon: callOutline, to: GURU_ROUTES.kontak, warna: 'abu' },
        ],
      },
    ],
  };
}

function menuJuri(): MenuPeran {
  const a = useJuriAksi();
  return {
    label: 'Juri', portal: 'Portal Juri • Kota Manado', keluar: 'Keluar Portal Juri', profil: JURI_ROUTES.profil,
    buka: a.buka, aksiKeluar: a.keluar,
    grup: [
      {
        judul: 'Menu utama',
        menu: [
          { label: 'Lomba Tugas', ket: 'Permintaan & lomba yang Anda nilai', icon: clipboardOutline, to: JURI_ROUTES.beranda, tab: true },
          { label: 'Antrean Penilaian', ket: 'Karya yang menunggu nilai', icon: playCircleOutline, to: JURI_ROUTES.antrean, tab: true },
          { label: 'Riwayat Penilaian', ket: 'Nilai yang sudah dikunci', icon: checkboxOutline, to: JURI_ROUTES.riwayat, tab: true },
        ],
      },
      {
        judul: 'Informasi',
        menu: [
          { label: 'Pengumuman', ket: 'Informasi resmi untuk juri', icon: megaphoneOutline, to: '/juripengumuman', warna: 'emas' },
          { label: 'Jadwal Penjurian', ket: 'Tanggal penilaian tiap lomba', icon: calendarOutline, aksi: a.bukaJadwal, warna: 'emas' },
          notifikasi('Permintaan & kabar penilaian'),
        ],
      },
      {
        judul: 'Akun',
        menu: [
          { label: 'Profil Juri', ket: 'Data diri & keahlian', icon: personOutline, to: JURI_ROUTES.profil, tab: true, warna: 'abu' },
          { label: 'Pusat Bantuan', ket: 'Hubungi helpdesk Dikda Sulut', icon: helpCircleOutline, aksi: a.bukaBantuan, warna: 'abu' },
        ],
      },
    ],
  };
}

function menuPimpinan(): MenuPeran {
  const a = usePimpinanAksi();
  return {
    label: 'Pimpinan', portal: 'Portal Pimpinan • Kota Manado', keluar: 'Keluar Portal Eksekutif', profil: PIMPINAN_ROUTES.profil,
    buka: a.buka, aksiKeluar: a.keluar,
    grup: [
      {
        judul: 'Menu utama',
        menu: [
          { label: 'Ringkasan Lomba', ket: 'Peserta per sekolah & dewan juri', icon: gridOutline, to: PIMPINAN_ROUTES.eksekutif, tab: true },
          { label: 'Pantau Lomba', ket: 'Progres tiap lomba & juri', icon: barChartOutline, to: PIMPINAN_ROUTES.lomba, tab: true },
          { label: 'Prestasi', ket: 'Juara & capaian sekolah', icon: ribbonOutline, to: PIMPINAN_ROUTES.prestasi, tab: true },
        ],
      },
      {
        judul: 'Laporan',
        menu: [
          { label: 'Laporan Prestasi', ket: 'Sekolah berprestasi & tren', icon: statsChartOutline, to: PIMPINAN_ROUTES.laporan, warna: 'emas' },
          { label: 'Agenda Lomba', ket: 'Jadwal kegiatan mendatang', icon: calendarOutline, aksi: a.bukaAgenda, warna: 'emas' },
          { label: 'Pengumuman', ket: 'Informasi resmi Dikda Sulut', icon: megaphoneOutline, to: '/pimpinanpengumuman', warna: 'emas' },
          notifikasi('Kabar terbaru'),
        ],
      },
      {
        judul: 'Akun',
        menu: [
          { label: 'Profil & Keamanan', ket: 'Data diri & kata sandi', icon: settingsOutline, to: PIMPINAN_ROUTES.profil, tab: true, warna: 'abu' },
          { label: 'Pusat Bantuan', ket: 'Hubungi helpdesk Dikda Sulut', icon: helpCircleOutline, aksi: a.bukaBantuan, warna: 'abu' },
        ],
      },
    ],
  };
}

const PEMBUAT: Record<PeranMenu, () => MenuPeran> = {
  admin: menuAdmin, siswa: menuSiswa, guru: menuGuru, juri: menuJuri, pimpinan: menuPimpinan,
};

export const buatMenuPeran = (peran: PeranMenu) => PEMBUAT[peran]();
