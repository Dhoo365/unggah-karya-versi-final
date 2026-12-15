/*
  Pendaftaran akun siswa (versi mobile: SiswaRegisterPage.vue)  —  /daftar/siswa
*/
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IoCheckmarkCircle, IoEyeOffOutline, IoEyeOutline, IoPersonAddOutline, IoShieldCheckmarkOutline } from 'react-icons/io5';
import { Button, Card } from '../../../components/ui/index.js';
import { cx } from '../../../lib/cx.js';
import HalamanAkun, { kekuatanSandi } from '../../akun/HalamanAkun.jsx';
import { RUTE } from '../../rute.js';
import { INPUT, Isian } from '../../ui.jsx';
import { useSiswa } from '../aksiSiswa.js';
import { daftarSiswa } from '@sikarya/services/siswaService';
import { ambilDaftarSekolah, CABDIN_DEFAULT } from '@sikarya/services/sekolahService';

const kosong = { nisn: '', nama: '', idSekolah: 0, kelas: '', email: '', wa: '', password: '', confirm: '', agree: false };

function Sandi({ value, onChange, placeholder, id }) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={lihat ? 'text' : 'password'} className={cx(INPUT, 'pr-11')} value={value} placeholder={placeholder} autoComplete="new-password" onChange={(e) => onChange(e.target.value)} />
      <button type="button" aria-label={lihat ? 'Sembunyikan' : 'Tampilkan'} onClick={() => setLihat(!lihat)} className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-subtle hover:text-navy">
        {lihat ? <IoEyeOffOutline className="size-5" /> : <IoEyeOutline className="size-5" />}
      </button>
    </div>
  );
}
export { Sandi };

export default function DaftarPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const [f, setF] = useState(kosong);
  const [sekolahList, setSekolahList] = useState([]);
  const [mengirim, setMengirim] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    ambilDaftarSekolah().then(setSekolahList).catch(() => a.toast('Gagal memuat daftar sekolah. Periksa koneksi internet.', 'danger'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sekolah = sekolahList.find((s) => s.id === f.idSekolah);
  const nisnOk = /^\d{10}$/.test(f.nisn);
  const kuat = kekuatanSandi(f.password);

  const cekForm = () => {
    if (f.nisn.length !== 10) return 'NISN harus 10 digit angka.';
    if (f.nama.trim().length < 3) return 'Nama lengkap wajib diisi.';
    if (!f.idSekolah) return 'Pilih asal sekolah dari daftar.';
    if (f.kelas.trim().length < 2) return 'Kelas & jurusan wajib diisi.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return 'Alamat email tidak valid.';
    if (f.wa.replace(/\D/g, '').length < 10) return 'Nomor WhatsApp tidak valid.';
    if (f.password.length < 8 || !/[a-zA-Z]/.test(f.password) || !/\d/.test(f.password)) return 'Kata sandi minimal 8 karakter berisi huruf dan angka.';
    if (f.password !== f.confirm) return 'Konfirmasi kata sandi tidak cocok.';
    if (!f.agree) return 'Centang pernyataan kebenaran data terlebih dahulu.';
    return '';
  };

  const kirim = async (e) => {
    e.preventDefault();
    if (mengirim) return;
    const err = cekForm();
    if (err) return a.toast(err, 'danger');
    setMengirim(true);
    try {
      const r = await a.jalankan('Mendaftarkan akun...', () =>
        daftarSiswa({
          nisn: f.nisn, nama: f.nama.trim(), jenjang: sekolah?.jenjang || 'SMA', cabdin: CABDIN_DEFAULT,
          sekolah: sekolah?.nama ?? '', idSekolah: f.idSekolah, kelas: f.kelas.trim(), email: f.email.trim(), wa: f.wa.trim(), password: f.password,
        })
      );
      if (!r) return;
      // Simpan ringkasan (tanpa kata sandi) untuk halaman status akun.
      try {
        sessionStorage.setItem('sikarya_daftar', JSON.stringify({ nama: f.nama.trim(), nisn: f.nisn, sekolah: sekolah?.nama ?? '', email: f.email.trim(), wa: f.wa.trim(), tiket: r.tiket }));
      } catch {
        /* abaikan */
      }
      setF((p) => ({ ...p, password: '', confirm: '' }));
      a.toast('Pendaftaran terkirim! Tinggal menunggu persetujuan guru pembimbing.', 'success');
      navigate(RUTE.siswa.statusAkun, { replace: true });
    } finally {
      setMengirim(false);
    }
  };

  return (
    <HalamanAkun
      kembali={RUTE.daftar}
      label="Akun Resmi Peserta"
      ikonLabel={IoPersonAddOutline}
      judul="Daftar Akun Siswa Baru"
      sub="Registrasi peserta lomba talenta & karya seni tingkat SMA/SMK/SLB se-Kota Manado."
      onBantuan={a.bantuan}
    >
      <p className="flex gap-3 rounded-2xl border border-navy/15 bg-soft/50 p-4 text-sm text-muted">
        <IoShieldCheckmarkOutline className="size-6 shrink-0 text-navy" />
        <span><b className="block text-ink">Verifikasi oleh Guru Pembimbing</b>Isi data sesuai identitas sekolah Anda. Setelah mendaftar, guru pembimbing di sekolah Anda akan memeriksa dan menyetujui akun sebelum bisa mengikuti lomba.</span>
      </p>

      <form noValidate onSubmit={kirim}>
        <Card className="space-y-8 p-6 sm:p-8">
          <section className="space-y-4">
            <h2 className="text-sm font-bold tracking-wide text-subtle uppercase">Identitas Siswa</h2>
            <Isian label="Nomor Induk Siswa Nasional (NISN)" wajib bantuan={nisnOk ? 'Format NISN benar. Keaslian data akan diperiksa guru pembimbing.' : 'Ketik 10 angka NISN sesuai kartu pelajar / rapor Anda.'}>
              <div className="relative">
                <input inputMode="numeric" className={cx(INPUT, 'pr-24')} value={f.nisn} maxLength={10} placeholder="10 digit NISN aktif" onChange={(e) => set('nisn', e.target.value.replace(/\D/g, '').slice(0, 10))} />
                <span className={cx('absolute top-1/2 right-3 inline-flex -translate-y-1/2 items-center gap-1 text-xs font-bold', nisnOk ? 'text-emerald-600' : 'text-subtle')}>
                  {nisnOk ? <><IoCheckmarkCircle /> Format OK</> : `${f.nisn.length}/10`}
                </span>
              </div>
            </Isian>
            <Isian label="Nama Lengkap Siswa" wajib>
              <input className={INPUT} value={f.nama} placeholder="Nama sesuai kartu identitas / akta" onChange={(e) => set('nama', e.target.value)} />
            </Isian>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-bold tracking-wide text-subtle uppercase">Asal Sekolah</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Isian label="Asal Sekolah (SMA / SMK / SLB di Kota Manado)" wajib bantuan={sekolah ? `Jenjang: ${sekolah.jenjang || 'SMA'}` : undefined}>
                <select className={INPUT} value={f.idSekolah} onChange={(e) => set('idSekolah', Number(e.target.value))}>
                  <option value={0} disabled>{sekolahList.length ? 'Pilih sekolah' : 'Memuat daftar sekolah...'}</option>
                  {sekolahList.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
                </select>
              </Isian>
              <Isian label="Kelas & Konsentrasi Keahlian / Jurusan" wajib>
                <input className={INPUT} value={f.kelas} placeholder="Contoh: XII RPL / XI IPA" onChange={(e) => set('kelas', e.target.value)} />
              </Isian>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-sm font-bold tracking-wide text-subtle uppercase">Kontak & Keamanan Akun</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Isian label="Alamat Email Aktif" wajib bantuan="Sertifikat digital dan berkas kurasi dikirim ke email ini.">
                <input type="email" className={INPUT} value={f.email} placeholder="nama.siswa@gmail.com" autoComplete="email" onChange={(e) => set('email', e.target.value)} />
              </Isian>
              <Isian label="Nomor WhatsApp Aktif" wajib>
                <input type="tel" className={INPUT} value={f.wa} placeholder="+62 812 3456 7890" autoComplete="tel" onChange={(e) => set('wa', e.target.value)} />
              </Isian>
              <div>
                <Isian label="Kata Sandi Baru" wajib>
                  <Sandi value={f.password} onChange={(v) => set('password', v)} placeholder="Minimal 8 karakter (huruf & angka)" />
                </Isian>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-subtle">Kekuatan Sandi</span>
                  <div className="flex flex-1 gap-1">
                    {[1, 2, 3].map((n) => <i key={n} className={cx('h-1.5 flex-1 rounded-full', n <= kuat.level ? ['', 'bg-red-500', 'bg-amber-500', 'bg-emerald-500'][kuat.level] : 'bg-surface')} />)}
                  </div>
                  {kuat.label && <b className="text-xs text-ink">{kuat.label}</b>}
                </div>
              </div>
              <Isian label="Konfirmasi Kata Sandi" wajib galat={f.confirm && f.confirm !== f.password ? 'Belum sama dengan kata sandi.' : ''}>
                <Sandi value={f.confirm} onChange={(v) => set('confirm', v)} placeholder="Ulangi kata sandi di atas" />
              </Isian>
            </div>
          </section>

          <label className="flex cursor-pointer gap-3 rounded-xl bg-surface p-4 text-sm text-muted">
            <input type="checkbox" checked={f.agree} onChange={(e) => set('agree', e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-navy" />
            <span>Saya menyatakan seluruh data yang diisikan benar, otentik, dan bersedia mematuhi pedoman lomba Dinas Pendidikan Daerah Provinsi Sulawesi Utara.</span>
          </label>

          <div className="space-y-3">
            <Button type="submit" size="lg" className="w-full" icon={IoPersonAddOutline} loading={mengirim}>{mengirim ? 'Mendaftarkan...' : 'Daftar Sekarang'}</Button>
            <p className="text-center text-sm text-muted">
              Sudah memiliki akun terdaftar? <Link to={RUTE.siswa.login} className="font-bold text-navy hover:underline">Masuk di sini</Link>
            </p>
            <p className="text-center text-xs text-subtle">
              <button type="button" className="hover:text-navy hover:underline" onClick={() => a.info('Kebijakan Privasi', 'Data siswa hanya digunakan untuk keperluan lomba dan verifikasi peserta oleh guru pembimbing serta Dinas Pendidikan Kota Manado, dan tidak dibagikan kepada pihak lain.')}>Kebijakan Privasi</button>
            </p>
          </div>
        </Card>
      </form>
    </HalamanAkun>
  );
}
