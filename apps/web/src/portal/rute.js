/*
  Alamat halaman WEB, dan terjemahan alamat versi MOBILE → web.

  Database & service (notifikasi, email lupa sandi, undangan juri, tautan di pengumuman)
  menyimpan alamat versi mobile, mis. "/antreanjuri?lomba=3". keWeb() mengubahnya ke
  alamat web yang setara, mis. "/juri/antrean?lomba=3".
*/

export const RUTE = {
  masuk: '/masuk',
  daftar: '/daftar',
  admin: {
    login: '/masuk/admin',
    beranda: '/admin',
    lomba: (id) => `/admin/lomba/${id}`,
    lombaBaru: '/admin/lomba/baru',
    penilaian: (id) => `/admin/penilaian/${id}`,
    juri: '/admin/juri',
    juriBaru: '/admin/juri/baru',
    verifikasi: '/admin/verifikasi',
    kriteria: '/admin/kriteria',
    talenta: '/admin/talenta',
    sekolah: '/admin/sekolah',
    pengumuman: '/admin/pengumuman',
    pengumumanBaru: '/admin/pengumuman/baru',
    pengumumanUbah: (id) => `/admin/pengumuman/${id}`,
    sertifikat: '/admin/sertifikat',
    laporan: '/admin/laporan',
    profil: '/admin/profil',
    notifikasi: '/admin/notifikasi',
  },
  siswa: {
    login: '/masuk/siswa',
    daftar: '/daftar/siswa',
    verifikasi: '/daftar/siswa/verifikasi',
    statusAkun: '/daftar/siswa/status',
    perbaikan: '/daftar/siswa/perbaikan',
    ditolak: '/daftar/siswa/ditolak',
    beranda: '/siswa',
    lomba: '/siswa/lomba',
    unggah: '/siswa/unggah',
    karya: '/siswa/karya',
    prestasi: '/siswa/prestasi',
    profil: '/siswa/profil',
    ubahSandi: '/siswa/ubah-sandi',
    pengumuman: '/siswa/pengumuman',
    notifikasi: '/siswa/notifikasi',
  },
  guru: {
    login: '/masuk/guru',
    daftar: '/daftar/guru',
    statusAkun: '/daftar/guru/status',
    perbaikan: '/daftar/guru/perbaikan',
    ditolak: '/daftar/guru/ditolak',
    beranda: '/guru',
    siswa: '/guru/siswa',
    verifikasiSiswa: '/guru/verifikasi-siswa',
    riwayatSiswa: (nisn) => `/guru/siswa/riwayat?nisn=${nisn}`,
    kelolaStatus: (nisn) => `/guru/siswa/status?nisn=${nisn}`,
    karya: '/guru/karya',
    unggah: '/guru/unggah',
    lomba: '/guru/lomba',
    pengumuman: '/guru/pengumuman',
    profil: '/guru/profil',
    kataSandi: '/guru/kata-sandi',
    kontak: '/guru/kontak',
    panduan: '/guru/panduan',
    notifikasi: '/guru/notifikasi',
  },
  juri: {
    login: '/masuk/juri',
    lupaSandi: '/masuk/juri/sandi',
    beranda: '/juri',
    antrean: '/juri/antrean',
    riwayat: '/juri/riwayat',
    profil: '/juri/profil',
    pengumuman: '/juri/pengumuman',
    notifikasi: '/juri/notifikasi',
  },
  pimpinan: {
    login: '/masuk/pimpinan',
    beranda: '/pimpinan',
    lomba: '/pimpinan/lomba',
    prestasi: '/pimpinan/prestasi',
    profil: '/pimpinan/profil',
    laporan: '/pimpinan/laporan',
    pengumuman: '/pimpinan/pengumuman',
    notifikasi: '/pimpinan/notifikasi',
  },
};

// alamat mobile → alamat web (bagian path saja; query & hash ikut dibawa)
export const MOBILE_KE_WEB = {
  '/onboarding': '/',
  '/onboarding2': '/',
  '/onboarding3': '/',
  '/pilihlogin': '/masuk',
  '/masuk': '/masuk',
  '/pilihakun': '/daftar',
  // admin
  '/adminlogin': RUTE.admin.login,
  '/beranda': RUTE.admin.beranda,
  '/adminprofil': RUTE.admin.profil,
  '/adminverifikasi': RUTE.admin.verifikasi,
  '/juri': RUTE.admin.juri, // di mobile, /juri = halaman Dewan Juri milik admin
  '/kriteria': RUTE.admin.kriteria,
  '/talenta': RUTE.admin.talenta,
  '/peserta': RUTE.admin.verifikasi + '?tab=sertifikat',
  '/admin/laporan': RUTE.admin.laporan,
  // juri
  '/loginjuri': RUTE.juri.login,
  '/jurilupasandi': RUTE.juri.lupaSandi,
  '/berandajuri': RUTE.juri.beranda,
  '/antreanjuri': RUTE.juri.antrean,
  '/riwayatjuri': RUTE.juri.riwayat,
  '/profiljuri': RUTE.juri.profil,
  '/juripengumuman': RUTE.juri.pengumuman,
  // guru
  '/loginguru': RUTE.guru.login,
  '/berandaguru': RUTE.guru.beranda,
  '/datasiswa': RUTE.guru.siswa,
  '/karyasiswa': RUTE.guru.karya,
  '/kataloglomba': RUTE.guru.lomba,
  '/gurupengumuman': RUTE.guru.pengumuman,
  '/guruprofil': RUTE.guru.profil,
  '/gurukatasandi': RUTE.guru.kataSandi,
  '/gurukontak': RUTE.guru.kontak,
  '/gurupanduan': RUTE.guru.panduan,
  '/gurupendaftaran': RUTE.guru.daftar,
  '/gurustatusakun': RUTE.guru.statusAkun,
  '/gurustatusperbaikan': RUTE.guru.perbaikan,
  '/guruditolak': RUTE.guru.ditolak,
  '/gururiwayatsiswa': '/guru/siswa/riwayat',
  '/gurukelolastatus': '/guru/siswa/status',
  '/guruunggahkarya': RUTE.guru.unggah,
  '/guruverifikasisiswa': RUTE.guru.verifikasiSiswa,
  // siswa
  '/siswaregister': RUTE.siswa.daftar,
  '/siswalogin': RUTE.siswa.login,
  '/siswaverifikasi': RUTE.siswa.verifikasi,
  '/siswaverifikasistatus': RUTE.siswa.statusAkun,
  '/siswastatusperbaikan': RUTE.siswa.perbaikan,
  '/siswastatusakunditolak': RUTE.siswa.ditolak,
  '/siswalomba': RUTE.siswa.lomba,
  '/siswavalidasi': RUTE.siswa.prestasi,
  '/validasisertifikat': RUTE.siswa.prestasi,
  '/siswahasil': RUTE.siswa.karya,
  '/siswaprofil': RUTE.siswa.profil,
  '/siswaubahsandi': RUTE.siswa.ubahSandi,
  '/berandasiswa': RUTE.siswa.beranda,
  '/unggahkarya': RUTE.siswa.unggah,
  '/siswapengumuman': RUTE.siswa.pengumuman,
  // pimpinan
  '/loginpimpinan': RUTE.pimpinan.login,
  '/eksekutif': RUTE.pimpinan.beranda,
  '/pantaulomba': RUTE.pimpinan.lomba,
  '/prestasi': RUTE.pimpinan.prestasi,
  '/profilpimpinan': RUTE.pimpinan.profil,
  '/pimpinanpengumuman': RUTE.pimpinan.pengumuman,
  '/laporan': RUTE.pimpinan.laporan,
};

// Path web yang sudah benar (tidak diterjemahkan lagi)
const SUDAH_WEB = /^\/(admin|siswa|guru|pimpinan|masuk|daftar)(\/|$|\?)|^\/juri\/|^\/[a-z]+\/notifikasi/;

/** Ubah alamat versi mobile menjadi alamat web. Alamat web dikembalikan apa adanya. */
export function keWeb(path, peran) {
  if (!path || /^https?:/i.test(path)) return path;
  if (path === '/notifikasi') return peran ? RUTE[peran]?.notifikasi ?? '/masuk' : '/masuk';
  const m = path.match(/^([^?#]*)(.*)$/);
  const [utama, sisa] = [m[1], m[2]];
  if (SUDAH_WEB.test(path) && !MOBILE_KE_WEB[utama]) return path;
  // /admin/lomba/…, /admin/penilaian/…, /admin/pengumuman/… sama di mobile & web
  if (utama.startsWith('/admin/')) return path;
  const tujuan = MOBILE_KE_WEB[utama];
  return tujuan ? tujuan + sisa : path;
}
