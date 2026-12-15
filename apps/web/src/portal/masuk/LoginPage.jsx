/*
  Halaman masuk untuk semua peran (versi mobile: AdminLogin, GuruLogin, LoginJuri, SiswaLogin, LoginPimpinan).
  Login memakai Edge Function `auth-nisn` lewat service masing-masing peran.
*/
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  IoArrowBackOutline,
  IoArrowForwardOutline,
  IoBarChartOutline,
  IoEyeOffOutline,
  IoEyeOutline,
  IoHammerOutline,
  IoIdCardOutline,
  IoLockClosedOutline,
  IoRibbonOutline,
  IoShieldCheckmarkOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Button } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { perluAturSandi, selesaiPemulihanSandi, supabase } from '@sikarya/lib/supabase';
import { loginAdmin, kirimResetSandiAdmin, aturSandiBaru, ambilAkunAdmin } from '@sikarya/services/adminService';
import { loginGuru, kirimResetSandiGuru } from '@sikarya/services/guruService';
import { loginJuri, kirimResetSandi as resetJuri, aturSandiJuri, namaJuriSaya } from '@sikarya/services/juriService';
import { loginSiswa, kirimResetSandi as resetSiswa } from '@sikarya/services/siswaService';
import { loginPimpinan, kirimResetSandiPimpinan, aturSandiPimpinan, ambilAkunPimpinan } from '@sikarya/services/pimpinanService';

const STATUS_GURU = { disetujui: RUTE.guru.beranda, menunggu: RUTE.guru.statusAkun, perbaikan: RUTE.guru.perbaikan, ditolak: RUTE.guru.ditolak };
const STATUS_SISWA = { aktif: RUTE.siswa.beranda, menunggu: RUTE.siswa.statusAkun, perbaikan: RUTE.siswa.perbaikan, ditolak: RUTE.siswa.ditolak };

const KONFIG = {
  admin: {
    judul: 'Portal Admin',
    sub: 'Pengelola lomba Disdikbud Kota Manado',
    icon: IoShieldCheckmarkOutline,
    label: 'NIP / ID Petugas',
    placeholder: 'Masukkan NIP',
    kunci: 'sikarya_admin_nip',
    cek: (id) => (id.length >= 5 ? '' : 'Masukkan NIP / ID petugas yang valid.'),
    minSandi: 8,
    login: async (id, s) => {
      const r = await loginAdmin(id, s, '');
      return { nama: r.nama, tujuan: RUTE.admin.beranda };
    },
    reset: kirimResetSandiAdmin,
    aturSandi: aturSandiBaru,
    setelahAtur: async () => (await ambilAkunAdmin()).nama,
    beranda: RUTE.admin.beranda,
  },
  guru: {
    judul: 'Portal Guru Pembimbing',
    sub: 'Kelola siswa binaan & karya lomba',
    icon: IoRibbonOutline,
    label: 'NUPTK / NIK / PegID',
    placeholder: '16 digit angka',
    angka: 16,
    kunci: 'sikarya_remember_guru',
    cek: (id) => (/^\d{16}$/.test(id) ? '' : 'NUPTK / NIK / PegID harus 16 digit angka'),
    login: async (id, s) => {
      const r = await loginGuru(id, s);
      return { nama: r.nama, tujuan: STATUS_GURU[r.status], sapa: r.status === 'disetujui' };
    },
    reset: kirimResetSandiGuru,
    daftar: RUTE.guru.daftar,
    beranda: RUTE.guru.beranda,
  },
  juri: {
    judul: 'Portal Dewan Juri',
    sub: 'Nilai karya peserta secara objektif',
    icon: IoHammerOutline,
    label: 'NIP / NIDN / ID Juri',
    placeholder: 'Masukkan ID juri',
    kunci: 'sikarya_juri_id',
    cek: (id) => (id.length >= 5 ? '' : 'Masukkan NIP / NIDN / ID Juri yang valid.'),
    minSandi: 8,
    login: async (id, s) => {
      const r = await loginJuri(id, s);
      return { nama: r.nama, tujuan: RUTE.juri.beranda };
    },
    reset: resetJuri,
    aturSandi: aturSandiJuri,
    setelahAtur: () => namaJuriSaya().catch(() => ''),
    beranda: RUTE.juri.beranda,
  },
  siswa: {
    judul: 'Portal Siswa',
    sub: 'Daftar lomba, kirim karya & unduh sertifikat',
    icon: IoTrophyOutline,
    label: 'NISN',
    placeholder: '10 digit NISN',
    angka: 10,
    kunci: 'sikarya_remember_nisn',
    cek: (id) => (/^\d{10}$/.test(id) ? '' : 'NISN harus 10 digit angka'),
    login: async (id, s) => {
      const r = await loginSiswa(id, s);
      return { nama: r.nama, tujuan: STATUS_SISWA[r.status], sapa: r.status === 'aktif' };
    },
    reset: resetSiswa,
    daftar: RUTE.siswa.daftar,
    beranda: RUTE.siswa.beranda,
  },
  pimpinan: {
    judul: 'Portal Eksekutif',
    sub: 'Pantau lomba & prestasi daerah',
    icon: IoBarChartOutline,
    label: 'NIP Pimpinan',
    placeholder: 'Masukkan NIP',
    kunci: 'sikarya_pimpinan_nip',
    cek: (id) => (id.length >= 5 ? '' : 'Masukkan NIP yang valid.'),
    minSandi: 8,
    login: async (id, s) => {
      const r = await loginPimpinan(id, s);
      return { nama: r.nama, tujuan: RUTE.pimpinan.beranda };
    },
    reset: kirimResetSandiPimpinan,
    aturSandi: aturSandiPimpinan,
    setelahAtur: async () => (await ambilAkunPimpinan()).nama,
    beranda: RUTE.pimpinan.beranda,
  },
};

const baca = (k) => {
  try {
    return localStorage.getItem(k) ?? '';
  } catch {
    return '';
  }
};

export default function LoginPage({ peran }) {
  const k = KONFIG[peran];
  const a = useAksi();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [id, setId] = useState(() => params.get('id') ?? baca(k.kunci));
  const [sandi, setSandi] = useState('');
  const [lihat, setLihat] = useState(false);
  const [ingat, setIngat] = useState(() => !!baca(k.kunci));
  const [galat, setGalat] = useState({});
  const [memuat, setMemuat] = useState(false);

  const tujuanLanjut = (bawaan) => {
    const l = params.get('lanjut');
    return l && l.startsWith('/' + (peran === 'admin' ? 'admin' : peran)) ? l : bawaan;
  };

  // Dibuka dari email undangan / lupa sandi: minta sandi baru lalu masuk
  useEffect(() => {
    if (!k.aturSandi) return;
    (async () => {
      if (!(await perluAturSandi())) return;
      const d = await a.formAlert(
        'Atur Kata Sandi Baru',
        [
          { name: 'sandi', type: 'password', placeholder: 'Kata sandi baru (min. 8 karakter)' },
          { name: 'ulang', type: 'password', placeholder: 'Ulangi kata sandi baru' },
        ],
        'Simpan',
        (v) => ((v.sandi ?? '').length < 8 ? 'Kata sandi minimal 8 karakter.' : v.sandi !== v.ulang ? 'Konfirmasi kata sandi tidak sama.' : ''),
        `Setelah ini Anda masuk dengan ${k.label} dan kata sandi tersebut.`
      );
      if (!d) {
        selesaiPemulihanSandi();
        await supabase.auth.signOut();
        return;
      }
      const r = await a.jalankan('Menyimpan kata sandi...', () => k.aturSandi(d.sandi));
      if (!r) return;
      selesaiPemulihanSandi();
      try {
        const nama = await k.setelahAtur();
        a.toast(`Kata sandi tersimpan. Selamat datang${nama ? ', ' + nama : ''}`, 'success');
        navigate(k.beranda, { replace: true });
      } catch {
        await supabase.auth.signOut();
        a.toast('Kata sandi tersimpan. Silakan masuk.', 'success');
      }
    })();
  }, [peran]); // eslint-disable-line react-hooks/exhaustive-deps

  const masuk = async (e) => {
    e.preventDefault();
    if (memuat) return;
    const v = id.trim();
    const g = { id: k.cek(v), sandi: !sandi ? 'Kata sandi wajib diisi' : k.minSandi && sandi.length < k.minSandi ? `Kata sandi minimal ${k.minSandi} karakter.` : '' };
    setGalat(g);
    if (g.id || g.sandi) return;
    setMemuat(true);
    try {
      try {
        if (ingat) localStorage.setItem(k.kunci, v);
        else localStorage.removeItem(k.kunci);
      } catch {
        /* abaikan */
      }
      const r = await a.jalankan('Memverifikasi akun...', () => k.login(v, sandi));
      if (!r) return;
      setSandi('');
      if (r.sapa !== false) a.toast(`Selamat datang${r.nama ? ', ' + r.nama : ''}`, 'success');
      navigate(tujuanLanjut(r.tujuan), { replace: true });
    } finally {
      setMemuat(false);
    }
  };

  const lupa = async () => {
    const isian = await a.formAlert(
      'Lupa Kata Sandi',
      [{ name: 'id', type: 'text', label: k.label, placeholder: k.placeholder, value: id }],
      'Kirim Tautan',
      (d) => k.cek((d.id ?? '').trim()),
      'Tautan atur ulang kata sandi akan dikirim ke email yang terdaftar.'
    );
    if (!isian) return;
    await a.jalankan('Mengirim tautan...', () => k.reset(isian.id.trim()), `Jika ${k.label} terdaftar, tautan atur ulang sudah dikirim ke email Anda.`);
  };

  const Ikon = k.icon;
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[1fr_1.1fr]">
      {/* Panel kiri */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-navy-dark via-navy to-primary p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <i className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-secondary/40 blur-3xl" />
        <Link to="/" className="relative flex items-center gap-3">
          <img src="/assets/Logo.png" alt="" className="size-11 rounded-xl bg-white object-contain p-1" />
          <b className="text-xl font-extrabold tracking-wide">SIKARYA</b>
        </Link>
        <div className="relative">
          <span className="grid size-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20"><Ikon className="size-8 text-gold" /></span>
          <h2 className="mt-6 text-4xl leading-tight font-extrabold">{k.judul}</h2>
          <p className="mt-3 max-w-md text-ice">{k.sub}. Sistem Unggah Karya Lomba pelajar Kota Manado, Dinas Pendidikan Daerah Provinsi Sulawesi Utara.</p>
        </div>
        <small className="relative text-xs text-ice">© 2026 SIKARYA • Dikda Provinsi Sulawesi Utara</small>
      </aside>

      {/* Formulir */}
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link to={RUTE.masuk} className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-muted hover:text-navy">
          <IoArrowBackOutline className="size-4" /> Pilih peran lain
        </Link>
        <div className="m-auto w-full max-w-md py-10">
          <span className="grid size-14 place-items-center rounded-2xl bg-soft text-navy lg:hidden"><Ikon className="size-7" /></span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">Masuk {k.judul.replace('Portal ', '')}</h1>
          <p className="mt-1 text-muted">Gunakan akun resmi yang terdaftar di SIKARYA.</p>

          <form onSubmit={masuk} noValidate className="mt-8 space-y-5">
            <label className="block">
              <span className="text-sm font-semibold text-ink">{k.label}</span>
              <span className={cx('mt-1.5 flex h-12 items-center gap-3 rounded-xl border bg-white px-4 focus-within:ring-4', galat.id ? 'border-red-400 focus-within:ring-red-100' : 'border-line focus-within:border-navy focus-within:ring-soft')}>
                <IoIdCardOutline className="size-5 text-subtle" />
                <input
                  value={id}
                  onChange={(e) => { setId(k.angka ? e.target.value.replace(/\D/g, '').slice(0, k.angka) : e.target.value); setGalat((g) => ({ ...g, id: '' })); }}
                  inputMode={k.angka ? 'numeric' : undefined}
                  placeholder={k.placeholder}
                  autoComplete="username"
                  className="h-full flex-1 bg-transparent text-sm outline-none"
                />
              </span>
              {galat.id && <small className="mt-1 block text-xs font-medium text-red-600">{galat.id}</small>}
            </label>
            <label className="block">
              <span className="flex justify-between text-sm font-semibold text-ink">
                Kata Sandi
                <button type="button" onClick={lupa} className="text-xs font-bold text-navy hover:underline">Lupa kata sandi?</button>
              </span>
              <span className={cx('mt-1.5 flex h-12 items-center gap-3 rounded-xl border bg-white px-4 focus-within:ring-4', galat.sandi ? 'border-red-400 focus-within:ring-red-100' : 'border-line focus-within:border-navy focus-within:ring-soft')}>
                <IoLockClosedOutline className="size-5 text-subtle" />
                <input
                  type={lihat ? 'text' : 'password'}
                  value={sandi}
                  onChange={(e) => { setSandi(e.target.value); setGalat((g) => ({ ...g, sandi: '' })); }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="h-full flex-1 bg-transparent text-sm outline-none"
                />
                <button type="button" onClick={() => setLihat(!lihat)} aria-label={lihat ? 'Sembunyikan sandi' : 'Tampilkan sandi'} className="text-subtle hover:text-navy">
                  {lihat ? <IoEyeOffOutline className="size-5" /> : <IoEyeOutline className="size-5" />}
                </button>
              </span>
              {galat.sandi && <small className="mt-1 block text-xs font-medium text-red-600">{galat.sandi}</small>}
            </label>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={ingat} onChange={(e) => setIngat(e.target.checked)} className="size-4 accent-navy" />
              Ingat {k.label.split(' ')[0]} di perangkat ini
            </label>
            <Button type="submit" size="lg" className="w-full" iconRight={IoArrowForwardOutline} loading={memuat}>Masuk</Button>
          </form>

          {k.daftar && (
            <p className="mt-6 text-center text-sm text-muted">
              Belum punya akun? <Link to={k.daftar} className="font-bold text-navy hover:underline">Daftar sekarang</Link>
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
