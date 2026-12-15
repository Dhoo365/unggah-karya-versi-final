/*
  Verifikasi OTP siswa (versi mobile: SiswaVerifikasi.vue)  —  /daftar/siswa/verifikasi
*/
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoCheckmarkCircle, IoKeypadOutline, IoLogoWhatsapp, IoMailOutline, IoPersonCircleOutline, IoShieldCheckmarkOutline, IoTimeOutline } from 'react-icons/io5';
import { Button, Card } from '../../../components/ui/index.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import KotakOtp from '../../akun/KotakOtp.jsx';
import { RUTE } from '../../rute.js';
import { useSiswa } from '../aksiSiswa.js';
import { verifikasiOtp, kirimUlangOtp } from '@sikarya/services/siswaService';

const PANJANG = 6;
const HITUNG = 90;
function samarkanWa(wa) {
  const d = (wa ?? '').replace(/\D/g, '');
  if (d.length < 8) return wa;
  return `+${d.slice(0, 2)} ${d.slice(2, 5)}-${d.slice(5, 7)}••-${d.slice(-4)}`;
}
const TAHAP = [
  { title: 'Input Kode OTP 6 Digit', desc: 'Pastikan kode yang diterima sesuai dengan email atau pesan WhatsApp resmi Dikda.' },
  { title: 'Verifikasi oleh Guru Pembimbing', desc: 'Guru pembimbing di sekolah Anda memeriksa data lalu menyetujui akun.' },
  { title: 'Akses Portofolio & Lomba', desc: 'Siap mendaftar lomba tingkat Kota Manado dan mengunggah karya Anda.' },
];

export default function VerifikasiPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const [siswa, setSiswa] = useState({ nama: '', nisn: '', sekolah: '', email: '', wa: '' });
  const [digit, setDigit] = useState(Array(PANJANG).fill(''));
  const [sisa, setSisa] = useState(HITUNG);
  const [proses, setProses] = useState(false);
  const timer = useRef(null);

  const mulaiTimer = () => {
    clearInterval(timer.current);
    setSisa(HITUNG);
    timer.current = setInterval(() => setSisa((s) => (s > 0 ? s - 1 : 0)), 1000);
  };
  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem('sikarya_daftar') ?? 'null');
      if (d) setSiswa({ nama: d.nama, nisn: d.nisn, sekolah: d.sekolah, email: d.email, wa: samarkanWa(d.wa) });
    } catch {
      /* abaikan */
    }
    mulaiTimer();
    return () => clearInterval(timer.current);
  }, []);

  const label = `${String(Math.floor(sisa / 60)).padStart(2, '0')}:${String(sisa % 60).padStart(2, '0')}`;
  const lengkap = digit.every((d) => d !== '');

  const verifikasi = async (kode = digit.join('')) => {
    if (kode.length !== PANJANG || proses) return;
    setProses(true);
    try {
      const r = await a.jalankan('Memverifikasi kode...', () => verifikasiOtp(kode));
      if (!r) return setDigit(Array(PANJANG).fill(''));
      a.toast('Akun terverifikasi! Tinggal menunggu persetujuan guru pembimbing.', 'success');
      navigate(RUTE.siswa.statusAkun, { replace: true });
    } finally {
      setProses(false);
    }
  };
  const kirimUlang = async () => {
    if (sisa > 0) return;
    const r = await a.jalankan('Mengirim ulang kode...', () => kirimUlangOtp('email'), 'Kode baru dikirim ke email Anda.');
    if (!r) return;
    setDigit(Array(PANJANG).fill(''));
    mulaiTimer();
  };
  const gantiKontak = async () => {
    if (await a.konfirmasi('Ganti Email / No. HP?', 'Anda akan kembali ke formulir pendaftaran untuk memperbaiki kontak.', 'Ganti')) navigate(RUTE.siswa.daftar);
  };

  return (
    <HalamanAkun kembali={RUTE.siswa.daftar} label="Tahap Terakhir Aktivasi Akun" ikonLabel={IoShieldCheckmarkOutline} judul="Verifikasi Akun Anda"
      sub="Kode verifikasi 6 digit telah dikirimkan ke email dan nomor WhatsApp resmi siswa terdaftar." onBantuan={a.bantuan}>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {siswa.nama && (
            <Card className="space-y-4">
              <div className="flex items-center gap-3">
                <IoPersonCircleOutline className="size-12 text-navy" />
                <div className="min-w-0 flex-1"><strong className="block text-ink">{siswa.nama}</strong><span className="text-sm text-muted">NISN: {siswa.nisn}</span></div>
                <span className="rounded-full bg-soft px-3 py-1 text-xs font-semibold text-navy">{siswa.sekolah}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[[IoMailOutline, 'Email Siswa', siswa.email], [IoLogoWhatsapp, 'WhatsApp Resmi', siswa.wa]].map(([Ikon, l, v]) => (
                  <div key={l} className="rounded-xl bg-surface p-3">
                    <span className="inline-flex items-center gap-1.5 text-xs text-subtle"><Ikon /> {l}</span>
                    <strong className="block truncate text-sm text-ink">{v}</strong>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600"><IoCheckmarkCircle /> Terkirim</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
          <Card className="space-y-5 p-6 text-center sm:p-8">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <h2 className="inline-flex items-center gap-2 font-bold text-ink"><IoKeypadOutline className="text-navy" /> Masukkan 6 Digit Kode OTP</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800"><IoTimeOutline /> Berlaku 5 menit</span>
            </div>
            <KotakOtp nilai={digit} onChange={setDigit} onLengkap={verifikasi} />
            <p className="text-sm text-muted">{sisa > 0 ? <>Kirim ulang kode dalam <b className="text-ink">{label}</b></> : 'Belum menerima kode?'}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="soft" size="sm" disabled={sisa > 0} onClick={kirimUlang}>Kirim ulang kode</Button>
              <Button variant="ghost" size="sm" onClick={gantiKontak}>Ganti Email / No. HP</Button>
            </div>
            <Button size="lg" className="w-full" disabled={!lengkap} loading={proses} onClick={() => verifikasi()}>{proses ? 'Memverifikasi...' : 'Verifikasi Akun'}</Button>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" icon={IoMailOutline} onClick={() => a.bukaUrl('https://mail.google.com')}>Buka Gmail</Button>
              <Button variant="outline" size="sm" onClick={a.hubungiOperator}>Bantuan Sekolah</Button>
            </div>
          </Card>
        </div>
        <Card className="h-fit space-y-4">
          <h2 className="font-bold text-ink">Tahapan Pasca Verifikasi</h2>
          <ol className="space-y-4">
            {TAHAP.map((s, i) => (
              <li key={s.title} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-white">{i + 1}</span>
                <div><strong className="block text-sm text-ink">{s.title}</strong><p className="text-xs text-muted">{s.desc}</p></div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </HalamanAkun>
  );
}
