/*
  Guru › Profil (versi mobile: GuruProfil.vue)  —  /guru/profil
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoBookOutline,
  IoCallOutline,
  IoCloudUploadOutline,
  IoCopyOutline,
  IoDocumentTextOutline,
  IoDownloadOutline,
  IoEyeOutline,
  IoHelpCircleOutline,
  IoKeyOutline,
  IoLayersOutline,
  IoMailOutline,
  IoMedalOutline,
  IoNotificationsOutline,
  IoPeopleOutline,
  IoSchoolOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Button, Card } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun, inisial } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { salinTeks } from '../ui.jsx';
import { GrupAksi, KartuProfil, TombolKeluar } from '../bersama/profil.jsx';
import { useGuru } from './aksiGuru.js';
import { ambilUrlSK, unggahSK, ambilUrlPanduan, simpanKontak, aturNotifikasi, ambilStatistikGuru, ambilPreferensiNotifikasi } from '@sikarya/services/guruService';

export default function ProfilPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const { akun, muatUlang } = useAkun();
  const [stat, setStat] = useState({ siswa: 0, karya: 0, juara: 0, valid: 0 });
  const [notif, setNotif] = useState(true);
  const [simpanNotif, setSimpanNotif] = useState(false);

  useEffect(() => {
    try {
      setNotif(ambilPreferensiNotifikasi());
    } catch {
      /* abaikan */
    }
    ambilStatistikGuru().then((s) => setStat({ siswa: s.totalSiswa, karya: s.karyaTotal, juara: s.siswaJuara, valid: s.karyaValid })).catch((e) => console.error(e));
  }, []);

  const statistik = [
    { label: 'Total Bimbingan', nilai: stat.siswa, satuan: 'Siswa', icon: IoPeopleOutline, to: RUTE.guru.siswa },
    { label: 'Karya Dikurasi', nilai: stat.karya, satuan: 'Karya', icon: IoLayersOutline, to: RUTE.guru.karya },
    { label: 'Siswa Juara', nilai: stat.juara, satuan: 'Prestasi', icon: IoTrophyOutline, to: `${RUTE.guru.karya}?status=diterima` },
    { label: 'Karya Valid', nilai: stat.valid, satuan: 'Karya', icon: IoMedalOutline, to: `${RUTE.guru.karya}?status=diterima` },
  ];
  const infoSk = akun?.namaSk ? `${akun.nomorSk ? `No: ${akun.nomorSk} • ` : ''}${akun.namaSk}` : 'Belum ada berkas SK';

  const lihatSK = async () => {
    const url = await a.jalankan('Membuka dokumen...', ambilUrlSK);
    if (url) a.bukaUrl(url);
  };
  const unduhSK = async () => {
    const url = await a.jalankan('Menyiapkan unduhan...', ambilUrlSK);
    if (!url) return;
    const el = document.createElement('a');
    el.href = url;
    el.download = `SK-Pembimbing-${new Date().getFullYear()}.pdf`;
    el.target = '_blank';
    el.rel = 'noopener';
    el.click();
  };
  const perbaruiSK = async () => {
    const file = await a.pilihBerkas('application/pdf', 5);
    if (!file) return;
    const r = await a.jalankan('Mengunggah SK...', () => unggahSK(file), 'SK berhasil diperbarui.');
    if (r) muatUlang();
  };
  const editKontak = async () => {
    const d = await a.formAlert(
      'Informasi Kontak',
      [
        { name: 'email', type: 'email', label: 'Email', value: akun?.email ?? '' },
        { name: 'telepon', type: 'tel', label: 'No. WhatsApp', value: akun?.wa ?? '' },
      ],
      'Simpan',
      (v) => (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email ?? '') ? 'Format email tidak valid.' : (v.telepon ?? '').replace(/\D/g, '').length < 10 ? 'Nomor WhatsApp minimal 10 digit.' : '')
    );
    if (!d) return;
    const r = await a.jalankan('Menyimpan kontak...', () => simpanKontak({ email: d.email.trim(), telepon: d.telepon.trim() }));
    if (!r) return;
    a.toast(r.emailMenunggu ? 'Nomor tersimpan. Buka tautan konfirmasi di email baru untuk mengganti email.' : 'Kontak berhasil diperbarui.', 'success');
    muatUlang();
  };
  const ubahNotif = async () => {
    if (simpanNotif) return;
    const baru = !notif;
    setNotif(baru);
    setSimpanNotif(true);
    try {
      await aturNotifikasi(baru);
      a.toast(baru ? 'Notifikasi diaktifkan.' : 'Notifikasi dimatikan.', 'success');
    } catch {
      setNotif(!baru);
      a.toast('Gagal menyimpan pengaturan notifikasi.', 'danger');
    } finally {
      setSimpanNotif(false);
    }
  };
  const panduan = async () => {
    const url = await a.jalankan('Membuka panduan...', ambilUrlPanduan);
    if (url) a.bukaUrl(url);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <KartuProfil
          inisial={inisial((akun?.nama ?? 'G').replace(/,.*$/, ''))}
          nama={akun?.nama || 'Memuat...'}
          label={akun?.mapel ? `Guru Pembimbing • ${akun.mapel}` : 'Guru Pembimbing'}
          ikonLabel={IoSchoolOutline}
          aksi={<Button variant="outline" size="sm" onClick={editKontak}>Ubah Kontak</Button>}
          data={[
            ['Sekolah', akun?.sekolah],
            ['NUPTK', <span key="n" className="inline-flex items-center gap-1">{akun?.nuptk || '-'} {akun?.nuptk && <button type="button" aria-label="Salin NUPTK" onClick={() => salinTeks(akun.nuptk, a.toast, 'NUPTK disalin.')} className="text-subtle hover:text-navy"><IoCopyOutline /></button>}</span>],
            ['NIP', akun?.nip || '-'],
            ['Email', akun?.email],
            ['WhatsApp', akun?.wa || '-'],
          ]}
        />
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statistik.map((s) => (
            <button key={s.label} type="button" onClick={() => navigate(s.to)} className="ui-press rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
              <s.icon className="size-6 text-navy" />
              <b className="mt-2 block text-2xl text-ink">{s.nilai} <small className="text-sm font-medium text-muted">{s.satuan}</small></b>
              <small className="text-xs text-muted">{s.label}</small>
            </button>
          ))}
        </section>
        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-red-50 text-red-600"><IoDocumentTextOutline className="size-6" /></span>
            <div className="min-w-0 flex-1">
              <b className="block text-ink">SK Kepala Sekolah Penetapan Pembimbing Lomba {new Date().getFullYear()}</b>
              <small className="text-sm text-muted">{infoSk}</small>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="soft" size="sm" icon={IoEyeOutline} disabled={!akun?.namaSk} onClick={lihatSK}>Lihat</Button>
            <Button variant="outline" size="sm" icon={IoDownloadOutline} disabled={!akun?.namaSk} onClick={unduhSK}>Unduh</Button>
            <Button size="sm" icon={IoCloudUploadOutline} onClick={perbaruiSK}>Perbarui SK</Button>
          </div>
        </Card>
      </div>
      <aside className="space-y-6">
        <GrupAksi
          judul="Akun & Keamanan"
          items={[
            { label: 'Ubah Informasi Kontak', ket: 'Email dan nomor WhatsApp', icon: IoCallOutline, onClick: editKontak },
            { label: 'Keamanan & Kata Sandi', ket: 'Ganti kata sandi akun guru', icon: IoKeyOutline, onClick: () => navigate(RUTE.guru.kataSandi) },
            {
              label: 'Notifikasi',
              ket: notif ? 'Aktif — kabar verifikasi & penilaian' : 'Dimatikan',
              icon: IoNotificationsOutline,
              onClick: ubahNotif,
              akhir: <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition', notif ? 'bg-navy' : 'bg-line')}><i className={cx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', notif ? 'left-[22px]' : 'left-0.5')} /></span>,
            },
          ]}
        />
        <GrupAksi
          judul="Bantuan"
          items={[
            { label: 'Panduan Guru Pembimbing', ket: 'Tata cara verifikasi & unggah karya', icon: IoBookOutline, onClick: () => navigate(RUTE.guru.panduan) },
            { label: 'Unduh Panduan (PDF)', ket: 'Dokumen panduan resmi', icon: IoDownloadOutline, onClick: panduan },
            { label: 'Kontak & Dapodik', ket: 'Kontak operator & sinkronisasi data', icon: IoMailOutline, onClick: () => navigate(RUTE.guru.kontak) },
            { label: 'Pusat Bantuan', ket: 'Helpdesk Dikda Sulut', icon: IoHelpCircleOutline, onClick: a.bantuan },
          ]}
        />
        <TombolKeluar onClick={a.keluar} label="Keluar dari Portal Guru" />
      </aside>
    </div>
  );
}
