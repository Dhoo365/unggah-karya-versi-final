import { createRouter, createWebHistory } from '@ionic/vue-router';

// Halaman onboarding
import OnboardingPage from '@/views/OnboardingPage.vue';
import OnBoardingSlide2 from '@/views/OnBoardingSlide2.vue';
import OnBoardingSlide3 from '../views/OnBoardingSlide3.vue';
import PilihAkunPage from '../views/PilihAkunPage.vue';
import PilihLoginPage from '../views/PilihLoginPage.vue';

// Halaman admin
import AdminLogin from '../views/admin/AdminLogin.vue';
import AdminBeranda from '@/views/admin/AdminBeranda.vue';  
import AdminJuri from '@/views/admin/AdminJuri.vue';
import AdminKriteria from '@/views/admin/AdminKriteria.vue';
import AdminTalenta from '@/views/admin/AdminTalenta.vue';
import AdminVerifikasi from '@/views/admin/AdminVerifikasi.vue';

// Halaman juri
import JuriLombaTugas from '@/views/juri/JuriLombaTugas.vue';
import JuriAnteran from '../views/juri/JuriAnteran.vue';
import JuriRiwayat from '../views/juri/JuriRiwayat.vue';
import JuriProfil from '../views/juri/JuriProfil.vue';

//Halaman Guru
import GuruLogin from '../views/Guru/GuruLogin.vue';
import GuruBeranda from '../views/Guru/GuruBeranda.vue';
import GuruDataSiswa from '../views/Guru/GuruDataSiswa.vue';
import GuruKaryaSiswa from '../views/Guru/GuruKaryaSiswa.vue';
import GuruKatalogLomba from '../views/Guru/GuruKatalogLomba.vue';
import GuruPengumuman from '../views/Guru/GuruPengumuman.vue';
import GuruProfil from '../views/Guru/GuruProfil.vue';
import GuruKataSandi from '../views/Guru/GuruKataSandi.vue';
import GuruKontakDapodik from '../views/Guru/GuruKontakDapodik.vue';
import GuruPanduan from '../views/Guru/GuruPanduan.vue';
import GuruPendaftaran from '../views/Guru/GuruPendaftaran.vue';
import GuruStatusAkun from '../views/Guru/GuruStatusAkun.vue';
import GuruStatusPerbaikan from '../views/Guru/GuruStatusPerbaikan.vue';
import GuruPengajuanDitolak from '../views/Guru/GuruPengajuanDitolak.vue';
import GuruRiwayatSiswa from '../views/Guru/GuruRiwayatSiswa.vue';
import GuruKelolaStatus from '../views/Guru/GuruKelolaStatus.vue';
import GuruUnggahKarya from '../views/Guru/GuruUnggahKarya.vue';
import GuruVerifikasiSiswa from '../views/Guru/GuruVerifikasiSiswa.vue';

//Halaman Siswa
import SiswaLogin from '../views/Siswa/SiswaLogin.vue';
import SiswaRegisterPage from '../views/Siswa/SiswaRegisterPage.vue';
import SiswaVerifikasi from '../views/Siswa/SiswaVerifikasi.vue';
import SiswaVerifikasiStatus from '../views/Siswa/SiswaVerifikasiStatus.vue';
import SiswaStatusPerbaikan from '../views/Siswa/SiswaStatusPerbaikan.vue';
import SiswaStatusAkunDitolak from '../views/Siswa/SiswaStatusAkunDitolak.vue';
import SiswaValidasiSertifikat from '../views/Siswa/SiswaValidasiSertifikat.vue';
import SiswaHasilLomba from '../views/Siswa/SiswaHasilLomba.vue';
import SiswaProfil from '../views/Siswa/SiswaProfil.vue';
import SiswaUbahSandi from '../views/Siswa/SiswaUbahSandi.vue';
import SiswaBeranda from '../views/Siswa/SiswaBeranda.vue';
import SiswaUnggahKarya from '../views/Siswa/SiswaUnggahKarya.vue';

// Pimpinan
import EksekutifPage from '../views/Pimpinan/EksekutifPage.vue';
import PantauLombaPage from '../views/Pimpinan/PantauLombaPage.vue';
import PrestasiPage from '../views/Pimpinan/PrestasiPage.vue';
import ProfilPimpinan from '../views/Pimpinan/ProfilPimpinan.vue';
import LoginPimpinan from '../views/Pimpinan/LoginPimpinan.vue';

// Halaman contoh (tersambung ke backend)
import HomePage from '@/views/HomePage.vue';
import NotifikasiPage from '@/views/NotifikasiPage.vue';
import LoginJuri from '../views/juri/LoginJuri.vue';
import JuriLupaSandi from '../views/juri/JuriLupaSandi.vue';

const routes = [
  { path: '/', redirect: '/onboarding' },

  // onboarding
  { 
    path: '/onboarding',
    name: 'Onboarding', 
    component: OnboardingPage 
  },
  { 
    path: '/onboarding2', 
    name: 'OnboardingSlide2', 
    component: OnBoardingSlide2 
  },
  { 
    path: '/onboarding3', 
    name: 'OnboardingSlide3', 
    component: OnBoardingSlide3
  },
  {
    path: '/pilihlogin',
    name: 'PilihLoginPage',
    component: PilihLoginPage
  },
  {
    path: '/masuk',
    // Halaman Masuk tunggal sudah dihapus; tautan lama (mis. di email sekolah) diarahkan ke portal pilih peran.
    redirect: '/pilihlogin'
  },
  {
    path: '/admin/juri/baru',
    name: 'AdminJuriBaru',
    component: () => import('../views/admin/AdminJuriBaru.vue')
  },
  {
    path: '/admin/sekolah',
    name: 'AdminSekolah',
    component: () => import('../views/admin/AdminSekolah.vue')
  },
  {
    path: '/admin/pengumuman',
    name: 'AdminPengumuman',
    component: () => import('../views/admin/AdminPengumuman.vue')
  },
  {
    path: '/admin/pengumuman/baru',
    name: 'AdminPengumumanBaru',
    component: () => import('../views/admin/AdminPengumumanBaru.vue')
  },
  {
    // Ubah pengumuman (formulir yang sama dengan buat baru).
    path: '/admin/pengumuman/:id(\\d+)',
    name: 'AdminPengumumanUbah',
    component: () => import('../views/admin/AdminPengumumanBaru.vue')
  },
  {
    path: '/admin/sertifikat',
    name: 'AdminTemplateSertifikat',
    component: () => import('../views/admin/AdminTemplateSertifikat.vue')
  },
  {
    path: '/admin/laporan',
    name: 'AdminLaporan',
    component: () => import('../views/LaporanPrestasi.vue')
  },
  {
    path: '/laporan',
    name: 'LaporanPimpinan',
    component: () => import('../views/LaporanPrestasi.vue')
  },
  {
    path: '/pilihakun',
    name: 'PilihAkunPage',
    component: PilihAkunPage
  },

  // admin
  {
    path: '/adminlogin',
    name: 'AdminLogin',
    component: AdminLogin
  },
  {
    path: '/adminprofil',
    name: 'AdminProfil',
    component: () => import('../views/admin/AdminProfil.vue')
  },
  {
    path: '/adminverifikasi',
    name: 'AdminVerifikasi',
    component: AdminVerifikasi
  },
  { 
    path: '/beranda', 
    name: 'Beranda', 
    component: AdminBeranda 
  },
  {
    path: '/admin/penilaian/:id',
    name: 'AdminPenilaian',
    component: () => import('../views/admin/AdminPenilaian.vue')
  },
  {
    path: '/admin/lomba/:id',
    name: 'AdminFormLomba',
    component: () => import('../views/admin/AdminFormLomba.vue')
  },
  {
    // Validasi sertifikat kini bagian dari Verifikasi Data (tautan lama, mis. notifikasi, tetap jalan).
    path: '/peserta',
    redirect: '/adminverifikasi?tab=sertifikat'
  },
  { 
    path: '/juri', 
    name: 'Juri', 
    component: AdminJuri 
  },
  { 
    path: '/kriteria', 
    name: 'Kriteria', 
    component: AdminKriteria 
  },
  { 
    path: '/talenta', 
    name: 'Talenta', 
    component: AdminTalenta 
  },

  // juri
  { 
    path: '/berandajuri', 
    name: 'BerandaJuri', 
    component: JuriLombaTugas 
  },
  {
    path: '/antreanjuri',
    name: 'AntreanJuri',
    component: JuriAnteran
  },
  {
    path: '/riwayatjuri',
    name: 'RiwayatJuri',
    component: JuriRiwayat
  },
  {
    path: '/profiljuri',
    name: 'ProfilJuri',
    component: JuriProfil
  },
  {
    path: '/loginjuri',
    name: 'LoginJuri',
    component: LoginJuri
  },
  {
    path: '/jurilupasandi',
    name: 'JuriLupaSandi',
    component: JuriLupaSandi
  },

  // Guru
  {
    path: '/loginguru',
    name: 'LoginGuru',
    component: GuruLogin
  },
 {
  path: '/berandaguru',
  name: 'BerandaGuru',
  component: GuruBeranda
 },
 {
  path: '/datasiswa',
  name: 'DataSiswa',
  component: GuruDataSiswa
 },
 {
  path: '/karyasiswa',
  name: 'KaryaSiswa',
  component: GuruKaryaSiswa
 },
 {
  path: '/kataloglomba',
  name: 'KatalogLomba',
  component: GuruKatalogLomba
 },
 {
  path: '/gurupengumuman',
  name: 'GuruPengumuman',
  component: GuruPengumuman
 },
 // Halaman pengumuman yang sama untuk peran lain (isi disaring RLS sesuai penerima).
 { path: '/siswapengumuman', name: 'SiswaPengumuman', component: GuruPengumuman },
 { path: '/juripengumuman', name: 'JuriPengumuman', component: GuruPengumuman },
 { path: '/pimpinanpengumuman', name: 'PimpinanPengumuman', component: GuruPengumuman },
 {
  path: '/guruprofil',
  name: 'GuruProfil',
  component: GuruProfil
 },
 {
  path: '/gurukatasandi',
  name: 'gurukatasandi',
  component: GuruKataSandi
 },
 {
  path: '/gurukontak',
  name: 'GuruKontak',
  component: GuruKontakDapodik
 },
 {
  path: '/gurupanduan',
  name: 'GuruPanduan',
  component: GuruPanduan
 },
 {
  path: '/gurupendaftaran',
  name: 'GuruPendaftaran',
  component: GuruPendaftaran
 },
 {
  path: '/gurustatusakun',
  name: 'GuruStatusAkun',
  component: GuruStatusAkun
 },
 {
  path: '/gurustatusperbaikan',
  name: 'GuruStatusPerbaikan',
  component: GuruStatusPerbaikan
 },
 {
  path:'/guruditolak',
  name: 'guruditolak',
  component: GuruPengajuanDitolak
 },
 {
  path: '/gururiwayatsiswa',
  name: 'GuruRiwayatSiswa',
  component: GuruRiwayatSiswa
 },
 {
  path: '/gurukelolastatus',
  name: 'GuruKelolaStatus',
  component: GuruKelolaStatus
 },
 {
  path: '/guruunggahkarya',
  name: 'GuruUnggahKarya',
  component: GuruUnggahKarya
 },
 {
  path: '/guruverifikasisiswa',
  name: 'GuruVerifikasiSiswa',
  component: GuruVerifikasiSiswa
 },

 //Siswa
 {
  path: '/siswaregister',
  name: 'SiswaRegister',
  component: SiswaRegisterPage
 },
 {
  path: '/siswalogin',
  name: 'SiswaLogin',
  component: SiswaLogin
 },
 {
  path: '/siswaverifikasi',
  name: 'SiswaVerifikasi',
  component: SiswaVerifikasi
 },
 {
  path: '/siswaverifikasistatus',
  name: 'SiswaVerifikasiStatus',
  component: SiswaVerifikasiStatus
 },
 {
  path: '/siswastatusperbaikan',
  name: 'SiswaStatusPerbaikan',
  component: SiswaStatusPerbaikan
 },
 {
  path: '/siswastatusakunditolak',
  name: 'SiswaStatusAkunDitolak',
  component: SiswaStatusAkunDitolak
 },
 {
  // Tab Lomba siswa: katalog lomba, lalu formulir unggah (/unggahkarya?id=…&bidang=…).
  path: '/siswalomba',
  name: 'SiswaLomba',
  component: () => import('../views/Siswa/SiswaLombaPage.vue')
 },
 {
  path: '/siswavalidasi',
  name: 'SiswaValidasi',
  component: SiswaValidasiSertifikat
 },
 {
  path: '/siswahasil',
  name: 'SiswaHasil',
  component: SiswaHasilLomba
 },
 {
  path: '/siswaprofil',
  name: 'SiswaProfil',
  component: SiswaProfil
 },
 {
  path: '/siswaubahsandi',
  name: 'SiswaUbahSandi',
  component: SiswaUbahSandi
 },
  {
    path: '/berandasiswa',
    name: 'BerandaSiswa',
    component: SiswaBeranda
  },
  {
    path: '/unggahkarya',
    name: 'UnggahKarya',
    component: SiswaUnggahKarya
  },
  {
    path: '/validasisertifikat',
    name: 'ValidasiSertifikat',
    component: SiswaValidasiSertifikat
  },

  //Pimpinan
  {
    path: '/loginpimpinan',
    name: 'LoginPimpinan',
    component: LoginPimpinan
  },
  {
    path: '/eksekutif',
    name: 'Eksekutif',
    component: EksekutifPage
  },
  {
    path: '/pantaulomba',
    name: 'PantauLomba',
    component: PantauLombaPage
  },
  {
    path: '/prestasi',
    name: 'Prestasi',
    component: PrestasiPage
  },
  {
    path: '/profilpimpinan',
    name: 'ProfilPimpinan',
    component: ProfilPimpinan
  },

  // contoh koneksi ke backend
  { path: '/home', name: 'Home', component: HomePage },
  // Notifikasi (semua peran)
  { path: '/notifikasi', name: 'Notifikasi', component: NotifikasiPage },
  { path: '/about', name: 'About', component: () => import('@/views/AboutPage.vue') },
];

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});
