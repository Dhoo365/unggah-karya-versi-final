/*
  Guru › Kontak & Data Dapodik (versi mobile: GuruKontakDapodik.vue)  —  /guru/kontak
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoCheckmarkCircle, IoInformationCircleOutline, IoLockClosedOutline, IoSaveOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { INPUT, Isian } from '../ui.jsx';
import { useGuru } from './aksiGuru.js';
import { simpanKontak } from '@sikarya/services/guruService';

export default function KontakPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const { akun, muatUlang } = useAkun();
  const [awal, setAwal] = useState({ email: '', telepon: '' });
  const [f, setF] = useState({ email: '', telepon: '' });
  const [tersimpan, setTersimpan] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    const x = { email: akun?.email ?? '', telepon: akun?.wa ?? '' };
    setAwal(x);
    setF(x);
  }, [akun?.email, akun?.wa]);

  const emailSalah = f.email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email);
  const teleponSalah = !!f.telepon && !/^(\+62|62|0)8\d{8,11}$/.test(f.telepon.replace(/[\s-]/g, ''));
  const berubah = f.email !== awal.email || f.telepon !== awal.telepon;
  const bisaSimpan = berubah && f.email && f.telepon && !emailSalah && !teleponSalah;
  const set = (k, v) => {
    setF((p) => ({ ...p, [k]: v }));
    setTersimpan(false);
  };
  const simpan = async () => {
    if (!bisaSimpan || menyimpan) return;
    setMenyimpan(true);
    const r = await a.jalankan('Menyimpan kontak...', () => simpanKontak({ email: f.email, telepon: f.telepon, alamat: '' }), 'Perubahan kontak berhasil disimpan.');
    setMenyimpan(false);
    if (!r) return;
    setAwal(f);
    setTersimpan(true);
    if (r.emailMenunggu) a.toast('Buka tautan konfirmasi di email baru untuk menyelesaikan penggantian email.', 'primary');
    muatUlang();
  };
  const tutup = async () => {
    if (berubah && !(await a.konfirmasi('Buang perubahan?', 'Perubahan kontak yang belum disimpan akan hilang.', 'Buang', true))) return;
    navigate(RUTE.guru.profil);
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_1fr]">
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 font-bold text-ink"><IoLockClosedOutline className="text-navy" /> Data Pokok (Dapodik)</h2>
          <Pill tone={akun?.status === 'disetujui' ? 'green' : 'amber'}>{akun?.status === 'disetujui' ? 'Terverifikasi' : 'Menunggu'}</Pill>
        </div>
        <dl className="space-y-3 text-sm">
          {[['Nama lengkap', akun?.nama], ['NUPTK', akun?.nuptk], ['Satuan pendidikan', akun?.sekolah], ['Kota', 'Kota Manado'], ['Mata pelajaran', akun?.mapel]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-surface px-4 py-3"><dt className="text-xs text-subtle">{k}</dt><dd className="font-semibold text-ink">{v || '-'}</dd></div>
          ))}
        </dl>
        <p className="flex gap-2 rounded-xl bg-sky-50 p-3 text-xs text-sky-900"><IoInformationCircleOutline className="mt-0.5 size-4 shrink-0" /> Data pokok diverifikasi Admin Dinas. Untuk perubahan, hubungi operator sekolah agar data Dapodik diperbarui terlebih dahulu.</p>
      </Card>
      <Card className="h-fit space-y-4">
        <h2 className="font-bold text-ink">Kontak yang Bisa Diubah</h2>
        <Isian label="Email" wajib galat={emailSalah ? 'Format email belum benar.' : ''} bantuan="Perubahan email memerlukan konfirmasi dari kotak masuk baru.">
          <input type="email" className={INPUT} value={f.email} onChange={(e) => set('email', e.target.value.trim())} />
        </Isian>
        <Isian label="Nomor WhatsApp" wajib galat={teleponSalah ? 'Gunakan format 08xx / +628xx (10–13 digit).' : ''}>
          <input type="tel" className={INPUT} value={f.telepon} placeholder="+62 812 3456 7890" onChange={(e) => set('telepon', e.target.value)} />
        </Isian>
        {tersimpan && <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><IoCheckmarkCircle /> Perubahan kontak tersimpan.</p>}
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={tutup}>Kembali</Button>
          <Button className="flex-1" icon={IoSaveOutline} loading={menyimpan} disabled={!bisaSimpan} onClick={simpan}>Simpan</Button>
        </div>
      </Card>
    </div>
  );
}
