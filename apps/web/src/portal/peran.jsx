/*
  Konfigurasi tiap peran: cara memuat akun, keluar, menu sidebar (sama dengan menu samping mobile),
  dan judul halaman yang tidak ada di menu.
*/
import {
  IoAddCircleOutline,
  IoBarChartOutline,
  IoBookOutline,
  IoCalendarOutline,
  IoCallOutline,
  IoCheckboxOutline,
  IoCheckmarkDoneOutline,
  IoClipboardOutline,
  IoCloudUploadOutline,
  IoFolderOpenOutline,
  IoFolderOutline,
  IoHammerOutline,
  IoHelpCircleOutline,
  IoHomeOutline,
  IoKeyOutline,
  IoMedalOutline,
  IoMegaphoneOutline,
  IoNotificationsOutline,
  IoPeopleOutline,
  IoPersonAddOutline,
  IoPersonOutline,
  IoPlayCircleOutline,
  IoRibbonOutline,
  IoSchoolOutline,
  IoSettingsOutline,
  IoShieldCheckmarkOutline,
  IoStatsChartOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { RUTE } from './rute.js';
import { ambilAkunAdmin, keluarAdmin } from '@sikarya/services/adminService';
import { ambilAkunGuru, keluarAkun as keluarGuru } from '@sikarya/services/guruService';
import { ambilAkunJuri, ambilJadwal, keluarJuri } from '@sikarya/services/juriService';
import { ambilAkunSiswa, keluarSiswa } from '@sikarya/services/siswaService';
import { ambilAkunPimpinan, keluarPimpinan } from '@sikarya/services/pimpinanService';
import { opsiHelpdesk, PESAN_HELPDESK_KOSONG } from '@sikarya/lib/kontak';

/** Menu "Pusat Bantuan" (kontak helpdesk dari lib/kontak.ts, sama dengan mobile) */
export async function bukaBantuan(a) {
  const opsi = opsiHelpdesk();
  if (!opsi.length) return a.info('Pusat Bantuan', PESAN_HELPDESK_KOSONG);
  const p = await a.pilihMenu('Pusat Bantuan Dikda Sulut', opsi);
  if (p) a.bukaUrl(p);
}

const bantuan = (a) => ({ label: 'Pusat Bantuan', icon: IoHelpCircleOutline, onClick: () => bukaBantuan(a) });
const notifikasi = (to) => ({ to, label: 'Notifikasi', icon: IoNotificationsOutline, title: 'Notifikasi', subtitle: 'Kabar terbaru untuk akun Anda' });

export const KONFIG_PERAN = {
  admin: {
    label: 'Admin',
    login: RUTE.admin.login,
    ambilAkun: ambilAkunAdmin,
    keluar: keluarAdmin,
    judulKeluar: 'Keluar dari Portal Admin?',
    pesanKeluar: 'Sesi administrator akan diakhiri dan tercatat di log audit.',
    brand: { icon: IoShieldCheckmarkOutline, title: 'Admin SIKARYA', subtitle: 'Kota Manado' },
    profilPath: RUTE.admin.profil,
    profil: (k) => ({ name: k.nama, role: 'Administrator', org: k.unit || 'Disdikbud Kota Manado', email: k.email }),
    footnote: (k) => ({ left: k.unit || 'Kota Manado', right: k.nomor ? `NIP ${k.nomor}` : '' }),
    menu: (a) => [
      {
        label: 'Menu utama',
        items: [
          { to: RUTE.admin.beranda, end: true, label: 'Kelola Lomba', icon: IoTrophyOutline, title: 'Kelola Lomba', subtitle: 'Lomba, tahapan & penilaian' },
          { to: RUTE.admin.juri, label: 'Dewan Juri', icon: IoHammerOutline, title: 'Dewan Juri', subtitle: 'Akun & penugasan juri' },
          { to: RUTE.admin.verifikasi, label: 'Verifikasi Data', icon: IoShieldCheckmarkOutline, title: 'Verifikasi Data', subtitle: 'Akun guru, karya & sertifikat' },
          { to: RUTE.admin.lombaBaru, label: 'Buat Lomba Baru', icon: IoAddCircleOutline, title: 'Buat Lomba Baru', subtitle: 'Jadwal, bidang, kriteria & juri' },
          { to: RUTE.admin.talenta, label: 'Kurasi Talenta', icon: IoRibbonOutline, title: 'Kurasi Talenta', subtitle: 'Database talenta daerah' },
        ],
      },
      {
        label: 'Administrasi',
        items: [
          { to: RUTE.admin.juriBaru, label: 'Tambah Juri Baru', icon: IoPersonAddOutline, title: 'Tambah Juri Baru', subtitle: 'Buat akun & kirim undangan' },
          { to: RUTE.admin.sekolah, label: 'Data Sekolah', icon: IoSchoolOutline, title: 'Data Sekolah', subtitle: 'Daftar sekolah & email resmi' },
          { to: RUTE.admin.pengumuman, label: 'Kelola Pengumuman', icon: IoMegaphoneOutline, title: 'Kelola Pengumuman', subtitle: 'Buat, edit & arsip pengumuman' },
          { to: RUTE.admin.sertifikat, label: 'Sertifikat', icon: IoMedalOutline, title: 'Sertifikat', subtitle: 'Desain sertifikat juara & partisipasi' },
          { to: RUTE.admin.laporan, label: 'Laporan Rekapitulasi', icon: IoStatsChartOutline, title: 'Laporan Rekapitulasi', subtitle: 'Sekolah berprestasi & tren' },
          notifikasi(RUTE.admin.notifikasi),
        ],
      },
      {
        label: 'Akun',
        items: [
          { to: RUTE.admin.profil, label: 'Profil & Keamanan', icon: IoSettingsOutline, title: 'Profil & Keamanan', subtitle: 'Data diri, unit & kata sandi' },
          bantuan(a),
        ],
      },
    ],
    pages: [
      { to: '/admin/lomba', title: 'Form Lomba', subtitle: 'Jadwal, bidang, kriteria & juri' },
      { to: '/admin/penilaian', title: 'Progres Penilaian', subtitle: 'Pantau juri & umumkan hasil' },
      { to: '/admin/kriteria', title: 'Kriteria & Rubrik', subtitle: 'Bobot penilaian per bidang' },
      { to: '/admin/pengumuman/baru', title: 'Pengumuman Baru', subtitle: 'Tulis & terbitkan pengumuman' },
    ],
  },

  siswa: {
    label: 'Siswa',
    login: RUTE.siswa.login,
    ambilAkun: ambilAkunSiswa,
    keluar: keluarSiswa,
    judulKeluar: 'Keluar dari Portal Siswa?',
    brand: { icon: IoTrophyOutline, title: 'SIKARYA Siswa', subtitle: 'Portal Siswa • Kota Manado' },
    profilPath: RUTE.siswa.profil,
    profil: (k) => ({ name: k.nama, role: `Siswa • ${k.jenjang || 'Peserta'}`, org: k.sekolah, email: k.email }),
    footnote: (k) => ({ left: k.sekolah, right: k.nisn ? `NISN ${k.nisn}` : '' }),
    cekStatus: (k) => ({ menunggu: RUTE.siswa.statusAkun, perbaikan: RUTE.siswa.perbaikan, ditolak: RUTE.siswa.ditolak }[k.status]),
    menu: (a) => [
      {
        label: 'Menu utama',
        items: [
          { to: RUTE.siswa.beranda, end: true, label: 'Beranda', icon: IoHomeOutline, title: 'Beranda', subtitle: 'Lomba yang dibuka & segera dibuka' },
          { to: RUTE.siswa.lomba, label: 'Lomba', icon: IoTrophyOutline, title: 'Lomba', subtitle: 'Pilih lomba, lalu daftar & kirim karya' },
          { to: RUTE.siswa.karya, label: 'Karya Saya', icon: IoFolderOutline, title: 'Karya Saya', subtitle: 'Status karya, hasil & sertifikat' },
        ],
      },
      {
        label: 'Prestasi',
        items: [
          { to: RUTE.siswa.prestasi, label: 'Ajukan Prestasi', icon: IoMedalOutline, title: 'Ajukan Prestasi', subtitle: 'Sertifikat prestasi dari luar SIKARYA' },
          { to: RUTE.siswa.pengumuman, label: 'Pengumuman', icon: IoMegaphoneOutline, title: 'Pengumuman', subtitle: 'Informasi resmi Dikda Sulut' },
          notifikasi(RUTE.siswa.notifikasi),
        ],
      },
      {
        label: 'Akun',
        items: [
          { to: RUTE.siswa.profil, label: 'Profil Saya', icon: IoPersonOutline, title: 'Profil Saya', subtitle: 'Data diri & sekolah' },
          { to: RUTE.siswa.ubahSandi, label: 'Ubah Kata Sandi', icon: IoKeyOutline, title: 'Ubah Kata Sandi', subtitle: 'Keamanan akun' },
          bantuan(a),
        ],
      },
    ],
    pages: [{ to: RUTE.siswa.unggah, title: 'Formulir Unggah Karya', subtitle: 'Daftar lomba & kirim karya' }],
  },

  guru: {
    label: 'Guru',
    login: RUTE.guru.login,
    ambilAkun: ambilAkunGuru,
    keluar: keluarGuru,
    judulKeluar: 'Keluar dari Portal Guru?',
    brand: { icon: IoRibbonOutline, title: 'SIKARYA Guru', subtitle: 'Portal Guru Pembimbing' },
    profilPath: RUTE.guru.profil,
    profil: (k) => ({ name: k.nama, role: 'Guru Pembimbing', org: k.sekolah, email: k.email }),
    footnote: (k) => ({ left: k.sekolah, right: k.jenjangSekolah }),
    cekStatus: (k) => ({ menunggu: RUTE.guru.statusAkun, perbaikan: RUTE.guru.perbaikan, ditolak: RUTE.guru.ditolak }[k.status]),
    menu: (a) => [
      {
        label: 'Menu utama',
        items: [
          { to: RUTE.guru.beranda, end: true, label: 'Beranda', icon: IoHomeOutline, title: 'Beranda', subtitle: 'Ringkasan & pengumuman' },
          { to: RUTE.guru.siswa, label: 'Data Siswa', icon: IoPeopleOutline, title: 'Data Siswa', subtitle: 'Siswa binaan di sekolah Anda' },
          { to: RUTE.guru.karya, label: 'Karya Siswa', icon: IoFolderOpenOutline, title: 'Karya Siswa', subtitle: 'Pantau & unggah karya siswa' },
          { to: RUTE.guru.lomba, label: 'Katalog Lomba', icon: IoTrophyOutline, title: 'Katalog Lomba', subtitle: 'Lomba yang dibuka' },
        ],
      },
      {
        label: 'Pembimbingan',
        items: [
          { to: RUTE.guru.verifikasiSiswa, label: 'Verifikasi Akun Siswa', icon: IoCheckmarkDoneOutline, title: 'Verifikasi Akun Siswa', subtitle: 'Setujui pendaftaran siswa' },
          { to: RUTE.guru.unggah, label: 'Unggah Karya Siswa', icon: IoCloudUploadOutline, title: 'Unggah Karya Siswa', subtitle: 'Kirim karya atas nama siswa' },
          { to: RUTE.guru.pengumuman, label: 'Pengumuman', icon: IoMegaphoneOutline, title: 'Pengumuman', subtitle: 'Informasi resmi Dikda Sulut' },
          notifikasi(RUTE.guru.notifikasi),
        ],
      },
      {
        label: 'Akun',
        items: [
          { to: RUTE.guru.profil, label: 'Profil', icon: IoPersonOutline, title: 'Profil', subtitle: 'Data diri & sekolah' },
          { to: RUTE.guru.kataSandi, label: 'Kata Sandi', icon: IoKeyOutline, title: 'Kata Sandi', subtitle: 'Keamanan akun' },
          { to: RUTE.guru.panduan, label: 'Panduan Guru', icon: IoBookOutline, title: 'Panduan Guru', subtitle: 'Cara memakai SIKARYA' },
          { to: RUTE.guru.kontak, label: 'Kontak & Bantuan', icon: IoCallOutline, title: 'Kontak & Bantuan', subtitle: 'Hubungi helpdesk Dikda Sulut' },
        ],
      },
    ],
    pages: [
      { to: '/guru/siswa/riwayat', title: 'Riwayat Siswa', subtitle: 'Portofolio & riwayat status' },
      { to: '/guru/siswa/status', title: 'Kelola Status Siswa', subtitle: 'Ubah status & catatan audit' },
    ],
  },

  juri: {
    label: 'Juri',
    login: RUTE.juri.login,
    ambilAkun: ambilAkunJuri,
    keluar: keluarJuri,
    judulKeluar: 'Keluar dari Portal Juri?',
    pesanKeluar: 'Draf penilaian tetap tersimpan. Anda perlu masuk kembali untuk melanjutkan.',
    brand: { icon: IoHammerOutline, title: 'SIKARYA Juri', subtitle: 'Portal Juri • Kota Manado' },
    profilPath: RUTE.juri.profil,
    profil: (k) => ({ name: k.nama, role: k.peran || 'Dewan Juri', org: k.instansi, email: k.email }),
    footnote: (k) => ({ left: k.instansi || 'Dewan Juri', right: k.aktif ? 'Aktif' : 'Nonaktif' }),
    menu: (a) => [
      {
        label: 'Menu utama',
        items: [
          { to: RUTE.juri.beranda, end: true, label: 'Lomba Tugas', icon: IoClipboardOutline, title: 'Lomba Tugas', subtitle: 'Permintaan & lomba yang Anda nilai' },
          { to: RUTE.juri.antrean, label: 'Antrean Penilaian', icon: IoPlayCircleOutline, title: 'Antrean Penilaian', subtitle: 'Karya yang menunggu nilai' },
          { to: RUTE.juri.riwayat, label: 'Riwayat Penilaian', icon: IoCheckboxOutline, title: 'Riwayat Penilaian', subtitle: 'Nilai yang sudah dikunci' },
        ],
      },
      {
        label: 'Informasi',
        items: [
          { to: RUTE.juri.pengumuman, label: 'Pengumuman', icon: IoMegaphoneOutline, title: 'Pengumuman', subtitle: 'Informasi resmi untuk juri' },
          {
            label: 'Jadwal Penjurian',
            icon: IoCalendarOutline,
            onClick: async () => {
              const jadwal = await a.jalankan('Memuat jadwal...', ambilJadwal);
              if (!jadwal) return;
              if (!jadwal.length) return a.toast('Belum ada jadwal penjurian.');
              a.info('Jadwal Penjurian', jadwal.map((j) => `${j.tanggal} — ${j.kegiatan}`).join('\n'));
            },
          },
          notifikasi(RUTE.juri.notifikasi),
        ],
      },
      {
        label: 'Akun',
        items: [{ to: RUTE.juri.profil, label: 'Profil Juri', icon: IoPersonOutline, title: 'Profil Juri', subtitle: 'Data diri & keahlian' }, bantuan(a)],
      },
    ],
  },

  pimpinan: {
    label: 'Pimpinan',
    login: RUTE.pimpinan.login,
    ambilAkun: ambilAkunPimpinan,
    keluar: keluarPimpinan,
    judulKeluar: 'Keluar dari Portal Eksekutif?',
    pesanKeluar: 'Sesi Anda akan diakhiri.',
    brand: { icon: IoBarChartOutline, title: 'SIKARYA Pimpinan', subtitle: 'Portal Eksekutif • Kota Manado' },
    profilPath: RUTE.pimpinan.profil,
    profil: (k) => ({ name: k.nama, role: k.jabatan || 'Pimpinan', org: k.unit, email: k.email }),
    footnote: (k) => ({ left: k.unit || 'Kota Manado', right: k.jabatan }),
    menu: (a) => [
      {
        label: 'Menu utama',
        items: [
          { to: RUTE.pimpinan.beranda, end: true, label: 'Beranda', icon: IoHomeOutline, title: 'Beranda', subtitle: 'Peserta per sekolah & dewan juri' },
          { to: RUTE.pimpinan.lomba, label: 'Pantau Lomba', icon: IoBarChartOutline, title: 'Pantau Lomba', subtitle: 'Progres tiap lomba & juri' },
          { to: RUTE.pimpinan.prestasi, label: 'Prestasi', icon: IoRibbonOutline, title: 'Prestasi', subtitle: 'Juara & capaian sekolah' },
        ],
      },
      {
        label: 'Laporan',
        items: [
          { to: RUTE.pimpinan.laporan, label: 'Laporan Prestasi', icon: IoStatsChartOutline, title: 'Laporan Prestasi', subtitle: 'Sekolah berprestasi & tren' },
          { to: RUTE.pimpinan.pengumuman, label: 'Pengumuman', icon: IoMegaphoneOutline, title: 'Pengumuman', subtitle: 'Informasi resmi Dikda Sulut' },
          notifikasi(RUTE.pimpinan.notifikasi),
        ],
      },
      {
        label: 'Akun',
        items: [{ to: RUTE.pimpinan.profil, label: 'Profil & Keamanan', icon: IoSettingsOutline, title: 'Profil & Keamanan', subtitle: 'Data diri & kata sandi' }, bantuan(a)],
      },
    ],
  },
};
