import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { FeedbackProvider } from './components/feedback/index.js';
import LandingPage from './pages/landing/LandingPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import { MOBILE_KE_WEB } from './portal/rute.js';

/*
  Peta halaman website SIKARYA.
  Semua halaman portal tersambung ke backend Supabase yang sama dengan aplikasi mobile
  (service di apps/mobile/src/services). Halaman portal dimuat terpisah (lazy) supaya
  landing page tetap ringan.

  /                    -> landing page
  /masuk, /daftar      -> pilih peran untuk masuk / daftar
  /masuk/<peran>       -> login admin | guru | juri | siswa | pimpinan
  /daftar/siswa/...    -> pendaftaran & status akun siswa
  /daftar/guru/...     -> pendaftaran & status akun guru
  /admin/...           -> portal Admin Dinas
  /siswa/...           -> portal Siswa
  /guru/...            -> portal Guru Pembimbing
  /juri/...            -> portal Dewan Juri
  /pimpinan/...        -> portal Pimpinan
  Alamat versi mobile (mis. /berandasiswa, /antreanjuri) otomatis dialihkan ke alamat web.
*/

const L = (f) => lazy(f);
const Portal = L(() => import('./portal/Portal.jsx'));
const PilihPeran = L(() => import('./portal/masuk/PilihPeranPage.jsx'));
const Login = L(() => import('./portal/masuk/LoginPage.jsx'));
const Notifikasi = L(() => import('./portal/bersama/NotifikasiPage.jsx'));
const Pengumuman = L(() => import('./portal/bersama/PengumumanPage.jsx'));
const Laporan = L(() => import('./portal/bersama/LaporanPage.jsx'));

// Admin
const AdminBeranda = L(() => import('./portal/admin/BerandaPage.jsx'));
const AdminFormLomba = L(() => import('./portal/admin/FormLombaPage.jsx'));
const AdminPenilaian = L(() => import('./portal/admin/PenilaianPage.jsx'));
const AdminJuri = L(() => import('./portal/admin/JuriPage.jsx'));
const AdminJuriBaru = L(() => import('./portal/admin/JuriBaruPage.jsx'));
const AdminVerifikasi = L(() => import('./portal/admin/VerifikasiPage.jsx'));
const AdminKriteria = L(() => import('./portal/admin/KriteriaPage.jsx'));
const AdminTalenta = L(() => import('./portal/admin/TalentaPage.jsx'));
const AdminSekolah = L(() => import('./portal/admin/SekolahPage.jsx'));
const AdminPengumuman = L(() => import('./portal/admin/PengumumanPage.jsx'));
const AdminPengumumanForm = L(() => import('./portal/admin/PengumumanFormPage.jsx'));
const AdminSertifikat = L(() => import('./portal/admin/SertifikatPage.jsx'));
const AdminProfil = L(() => import('./portal/admin/ProfilPage.jsx'));

// Siswa
const SiswaDaftar = L(() => import('./portal/siswa/akun/DaftarPage.jsx'));
const SiswaVerifikasi = L(() => import('./portal/siswa/akun/VerifikasiPage.jsx'));
const SiswaStatus = L(() => import('./portal/siswa/akun/StatusPage.jsx'));
const SiswaPerbaikan = L(() => import('./portal/siswa/akun/PerbaikanPage.jsx'));
const SiswaDitolak = L(() => import('./portal/siswa/akun/DitolakPage.jsx'));
const SiswaBeranda = L(() => import('./portal/siswa/BerandaPage.jsx'));
const SiswaLomba = L(() => import('./portal/siswa/LombaPage.jsx'));
const SiswaUnggah = L(() => import('./portal/siswa/UnggahKaryaPage.jsx'));
const SiswaKarya = L(() => import('./portal/siswa/KaryaSayaPage.jsx'));
const SiswaPrestasi = L(() => import('./portal/siswa/PrestasiPage.jsx'));
const SiswaProfil = L(() => import('./portal/siswa/ProfilPage.jsx'));
const SiswaUbahSandi = L(() => import('./portal/siswa/UbahSandiPage.jsx'));

// Guru
const GuruDaftar = L(() => import('./portal/guru/akun/DaftarPage.jsx'));
const GuruStatus = L(() => import('./portal/guru/akun/StatusPage.jsx'));
const GuruPerbaikan = L(() => import('./portal/guru/akun/PerbaikanPage.jsx'));
const GuruDitolak = L(() => import('./portal/guru/akun/DitolakPage.jsx'));
const GuruBeranda = L(() => import('./portal/guru/BerandaPage.jsx'));
const GuruDataSiswa = L(() => import('./portal/guru/DataSiswaPage.jsx'));
const GuruVerifikasiSiswa = L(() => import('./portal/guru/VerifikasiSiswaPage.jsx'));
const GuruRiwayatSiswa = L(() => import('./portal/guru/RiwayatSiswaPage.jsx'));
const GuruKelolaStatus = L(() => import('./portal/guru/KelolaStatusPage.jsx'));
const GuruKarya = L(() => import('./portal/guru/KaryaSiswaPage.jsx'));
const GuruUnggah = L(() => import('./portal/guru/UnggahKaryaPage.jsx'));
const GuruKatalog = L(() => import('./portal/guru/KatalogLombaPage.jsx'));
const GuruProfil = L(() => import('./portal/guru/ProfilPage.jsx'));
const GuruKataSandi = L(() => import('./portal/guru/KataSandiPage.jsx'));
const GuruKontak = L(() => import('./portal/guru/KontakPage.jsx'));
const GuruPanduan = L(() => import('./portal/guru/PanduanPage.jsx'));

// Juri
const JuriLombaTugas = L(() => import('./portal/juri/LombaTugasPage.jsx'));
const JuriAntrean = L(() => import('./portal/juri/AntreanPage.jsx'));
const JuriRiwayat = L(() => import('./portal/juri/RiwayatPage.jsx'));
const JuriProfil = L(() => import('./portal/juri/ProfilPage.jsx'));

// Pimpinan
const PimpinanBeranda = L(() => import('./portal/pimpinan/BerandaPage.jsx'));
const PimpinanLomba = L(() => import('./portal/pimpinan/PantauLombaPage.jsx'));
const PimpinanPrestasi = L(() => import('./portal/pimpinan/PrestasiPage.jsx'));
const PimpinanProfil = L(() => import('./portal/pimpinan/ProfilPage.jsx'));

function Memuat() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <i className="size-8 animate-spin rounded-full border-[3px] border-navy border-r-transparent" aria-label="Memuat" />
    </div>
  );
}

/** Alihkan alamat versi mobile → web, membawa ?query dan #hash (penting untuk tautan email). */
function Alihkan({ ke }) {
  const { search, hash } = useLocation();
  const [path, q = ''] = ke.split('?');
  const gabung = [q, search.replace(/^\?/, '')].filter(Boolean).join('&');
  return <Navigate to={`${path}${gabung ? '?' + gabung : ''}${hash}`} replace />;
}

export default function App() {
  return (
    <FeedbackProvider>
      <Suspense fallback={<Memuat />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/masuk" element={<PilihPeran mode="masuk" />} />
          <Route path="/daftar" element={<PilihPeran mode="daftar" />} />
          <Route path="/masuk/admin" element={<Login peran="admin" />} />
          <Route path="/masuk/guru" element={<Login peran="guru" />} />
          <Route path="/masuk/juri" element={<Login peran="juri" />} />
          <Route path="/masuk/juri/sandi" element={<Login peran="juri" />} />
          <Route path="/masuk/siswa" element={<Login peran="siswa" />} />
          <Route path="/masuk/pimpinan" element={<Login peran="pimpinan" />} />

          {/* Pendaftaran & status akun (tanpa sidebar) */}
          <Route path="/daftar/siswa" element={<SiswaDaftar />} />
          <Route path="/daftar/siswa/verifikasi" element={<SiswaVerifikasi />} />
          <Route path="/daftar/siswa/status" element={<SiswaStatus />} />
          <Route path="/daftar/siswa/perbaikan" element={<SiswaPerbaikan />} />
          <Route path="/daftar/siswa/ditolak" element={<SiswaDitolak />} />
          <Route path="/daftar/guru" element={<GuruDaftar />} />
          <Route path="/daftar/guru/status" element={<GuruStatus />} />
          <Route path="/daftar/guru/perbaikan" element={<GuruPerbaikan />} />
          <Route path="/daftar/guru/ditolak" element={<GuruDitolak />} />

          {/* Portal Admin */}
          <Route path="/admin" element={<Portal peran="admin" />}>
            <Route index element={<AdminBeranda />} />
            <Route path="lomba/:id" element={<AdminFormLomba />} />
            <Route path="penilaian/:id" element={<AdminPenilaian />} />
            <Route path="juri" element={<AdminJuri />} />
            <Route path="juri/baru" element={<AdminJuriBaru />} />
            <Route path="verifikasi" element={<AdminVerifikasi />} />
            <Route path="kriteria" element={<AdminKriteria />} />
            <Route path="talenta" element={<AdminTalenta />} />
            <Route path="sekolah" element={<AdminSekolah />} />
            <Route path="pengumuman" element={<AdminPengumuman />} />
            <Route path="pengumuman/baru" element={<AdminPengumumanForm />} />
            <Route path="pengumuman/:id" element={<AdminPengumumanForm />} />
            <Route path="sertifikat" element={<AdminSertifikat />} />
            <Route path="laporan" element={<Laporan />} />
            <Route path="profil" element={<AdminProfil />} />
            <Route path="notifikasi" element={<Notifikasi />} />
          </Route>

          {/* Portal Siswa */}
          <Route path="/siswa" element={<Portal peran="siswa" />}>
            <Route index element={<SiswaBeranda />} />
            <Route path="lomba" element={<SiswaLomba />} />
            <Route path="unggah" element={<SiswaUnggah />} />
            <Route path="karya" element={<SiswaKarya />} />
            <Route path="prestasi" element={<SiswaPrestasi />} />
            <Route path="profil" element={<SiswaProfil />} />
            <Route path="ubah-sandi" element={<SiswaUbahSandi />} />
            <Route path="pengumuman" element={<Pengumuman />} />
            <Route path="notifikasi" element={<Notifikasi />} />
          </Route>

          {/* Portal Guru */}
          <Route path="/guru" element={<Portal peran="guru" />}>
            <Route index element={<GuruBeranda />} />
            <Route path="siswa" element={<GuruDataSiswa />} />
            <Route path="siswa/riwayat" element={<GuruRiwayatSiswa />} />
            <Route path="siswa/status" element={<GuruKelolaStatus />} />
            <Route path="verifikasi-siswa" element={<GuruVerifikasiSiswa />} />
            <Route path="karya" element={<GuruKarya />} />
            <Route path="unggah" element={<GuruUnggah />} />
            <Route path="lomba" element={<GuruKatalog />} />
            <Route path="pengumuman" element={<Pengumuman />} />
            <Route path="profil" element={<GuruProfil />} />
            <Route path="kata-sandi" element={<GuruKataSandi />} />
            <Route path="kontak" element={<GuruKontak />} />
            <Route path="panduan" element={<GuruPanduan />} />
            <Route path="notifikasi" element={<Notifikasi />} />
          </Route>

          {/* Portal Juri */}
          <Route path="/juri" element={<Portal peran="juri" />}>
            <Route index element={<JuriLombaTugas />} />
            <Route path="antrean" element={<JuriAntrean />} />
            <Route path="riwayat" element={<JuriRiwayat />} />
            <Route path="profil" element={<JuriProfil />} />
            <Route path="pengumuman" element={<Pengumuman />} />
            <Route path="notifikasi" element={<Notifikasi />} />
          </Route>

          {/* Portal Pimpinan */}
          <Route path="/pimpinan" element={<Portal peran="pimpinan" />}>
            <Route index element={<PimpinanBeranda />} />
            <Route path="lomba" element={<PimpinanLomba />} />
            <Route path="prestasi" element={<PimpinanPrestasi />} />
            <Route path="laporan" element={<Laporan />} />
            <Route path="profil" element={<PimpinanProfil />} />
            <Route path="pengumuman" element={<Pengumuman />} />
            <Route path="notifikasi" element={<Notifikasi />} />
          </Route>

          {/* Alamat lama web & alamat versi mobile */}
          <Route path="/onboarding" element={<Navigate to="/masuk" replace />} />
          {Object.entries(MOBILE_KE_WEB)
            .filter(([dari]) => !['/juri', '/masuk', '/admin/laporan'].includes(dari))
            .map(([dari, ke]) => (
              <Route key={dari} path={dari} element={<Alihkan ke={ke} />} />
            ))}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </FeedbackProvider>
  );
}
