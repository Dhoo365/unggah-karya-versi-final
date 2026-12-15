/*
  Guru › Beranda (versi mobile: GuruBeranda.vue)  —  /guru
*/
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IoChevronForwardOutline,
  IoCloudUploadOutline,
  IoFolderOutline,
  IoHourglassOutline,
  IoIdCardOutline,
  IoLockClosedOutline,
  IoMegaphoneOutline,
  IoPeopleOutline,
  IoPersonAddOutline,
  IoSchoolOutline,
  IoShieldCheckmarkOutline,
  IoSwapHorizontalOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import PengumumanTerbaru from '../bersama/PengumumanTerbaru.jsx';
import { ambilSiswaMenunggu, ambilStatistikGuru, ambilAktivitasTerbaru } from '@sikarya/services/guruService';

const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();
function waktuRelatif(iso) {
  const menit = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (menit < 1) return 'Baru saja';
  if (menit < 60) return `${menit} menit lalu`;
  if (menit < 1440) return `${Math.floor(menit / 60)} jam lalu`;
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}
const MENU = [
  { title: 'Data Siswa', desc: 'Status aktif, lulus & riwayat audit', icon: IoIdCardOutline, to: RUTE.guru.siswa },
  { title: 'Karya Siswa', desc: 'Diajukan, diterima, ditolak & revisi', icon: IoFolderOutline, to: RUTE.guru.karya },
  { title: 'Lomba', desc: 'Jadwal & periode lomba aktif', icon: IoTrophyOutline, to: RUTE.guru.lomba },
  { title: 'Pengumuman', desc: 'Edaran resmi Dispen Dikda Sulut', icon: IoMegaphoneOutline, to: RUTE.guru.pengumuman },
];

export default function BerandaPage() {
  const navigate = useNavigate();
  const { akun } = useAkun();
  const [menunggu, setMenunggu] = useState(0);
  const [stat, setStat] = useState(null);
  const [feed, setFeed] = useState([]);
  const [lengkap, setLengkap] = useState(false);

  useEffect(() => {
    ambilSiswaMenunggu().then((d) => setMenunggu(d.length)).catch(() => setMenunggu(0));
    ambilStatistikGuru().then(setStat).catch((e) => console.error(e));
  }, []);
  useEffect(() => {
    ambilAktivitasTerbaru(lengkap ? 50 : 5).then(setFeed).catch((e) => console.error(e));
  }, [lengkap]);

  const sekolah = akun?.sekolah || 'Sekolah Anda';
  const metrik = [
    { label: 'Total Siswa', value: stat?.totalSiswa ?? 0, note: 'Bimbingan', icon: IoPeopleOutline },
    { label: 'Siswa Aktif', value: stat?.siswaAktif ?? 0, note: 'Terdaftar', icon: IoShieldCheckmarkOutline },
    { label: 'Siswa Lulus', value: stat?.siswaLulus ?? 0, note: 'Alumni', icon: IoSchoolOutline },
  ];
  const status = [
    { label: 'Menunggu', value: stat?.karyaMenunggu ?? 0, note: 'Perlu Verifikasi', tone: 'bg-amber-400', filter: 'menunggu' },
    { label: 'Diterima', value: stat?.karyaValid ?? 0, note: 'Lolos Seleksi', tone: 'bg-emerald-500', filter: 'diterima' },
    { label: 'Revisi', value: stat?.karyaRevisi ?? 0, note: 'Butuh Revisi', tone: 'bg-red-500', filter: 'revisi' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-primary p-6 text-white sm:p-8">
          <i className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-secondary/40 blur-3xl" />
          <div className="relative">
            <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">Portal Guru Terpadu {tahunAjaran}</span>
            <h2 className="mt-4 text-3xl font-extrabold">Dashboard Pembimbing</h2>
            <p className="mt-2 max-w-lg text-white/75">Kelola kelengkapan data siswa, pengajuan karya kompetisi, serta monitoring status penilaian tingkat dinas.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="gold" icon={IoCloudUploadOutline} onClick={() => navigate(RUTE.guru.unggah)}>Upload Karya Siswa</Button>
              <Button variant="white" icon={IoSwapHorizontalOutline} onClick={() => navigate(RUTE.guru.siswa)}>Kelola Status</Button>
            </div>
          </div>
        </section>
        <Card as={Link} to={RUTE.guru.profil} className="flex flex-col justify-between gap-4 hover:border-navy/30">
          <div className="flex items-start gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-soft text-xl font-bold text-navy">{(akun?.nama ?? 'G').split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase()}</span>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold text-ink">{akun?.nama || 'Memuat...'}</h3>
              <p className="text-sm text-muted">NIP: {akun?.nip || akun?.nuptk || '-'}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Pill tone="blue" icon={IoSchoolOutline}>{sekolah}</Pill>
                <Pill tone="gray">{akun?.mapel ? `Guru Pembimbing ${akun.mapel}` : 'Guru Pembimbing'}</Pill>
              </div>
            </div>
          </div>
          <p className="flex gap-2 rounded-xl bg-surface p-3 text-xs text-muted"><IoLockClosedOutline className="mt-0.5 shrink-0 text-navy" /><span><b className="text-ink">Hak Akses Terbatas:</b> pengelolaan & isolasi data khusus siswa <b className="text-ink">{sekolah}</b> yang terverifikasi.</span></p>
        </Card>
      </div>

      {/* Metrik */}
      <section className="space-y-3">
        <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-ink">Metrik Siswa & Karya Sekolah</h2><Pill tone="gray">{sekolah}</Pill></div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {metrik.map((m) => (
            <button key={m.label} type="button" onClick={() => navigate(RUTE.guru.siswa)} className="ui-press rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
              <span className="flex items-center justify-between text-xs font-bold text-subtle uppercase">{m.label} <m.icon className="size-4 text-navy" /></span>
              <b className="mt-1 block text-3xl text-ink">{m.value}</b><small className="text-xs text-muted">{m.note}</small>
            </button>
          ))}
          {status.map((s) => (
            <button key={s.label} type="button" onClick={() => navigate(`${RUTE.guru.karya}?status=${s.filter}`)} className="ui-press rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
              <span className="flex items-center gap-2 text-xs font-bold text-subtle uppercase"><i className={cx('size-2.5 rounded-full', s.tone)} /> Karya {s.label}</span>
              <b className="mt-1 block text-3xl text-ink">{s.value}</b><small className="text-xs text-muted">{s.note}</small>
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-6">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-ink">Menu Utama Guru</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => navigate(RUTE.guru.verifikasiSiswa)} className="ui-press flex items-center gap-4 rounded-2xl border-2 border-amber-200 bg-amber-50/60 p-4 text-left sm:col-span-2 hover:border-amber-300">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-400 text-white"><IoPersonAddOutline className="size-6" /></span>
                <span className="min-w-0 flex-1">
                  <b className="flex items-center gap-2 text-ink">Verifikasi Akun Siswa {menunggu > 0 && <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">{menunggu}</span>}</b>
                  <small className="text-sm text-muted">Setujui, minta perbaikan, atau tolak pendaftaran siswa baru</small>
                </span>
                <IoChevronForwardOutline className="text-subtle" />
              </button>
              {MENU.map((m) => (
                <button key={m.title} type="button" onClick={() => navigate(m.to)} className="ui-press flex items-center gap-4 rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-soft text-navy"><m.icon className="size-6" /></span>
                  <span className="min-w-0 flex-1"><b className="block text-ink">{m.title}</b><small className="text-sm text-muted">{m.desc}</small></span>
                </button>
              ))}
            </div>
          </section>
          <PengumumanTerbaru ke={RUTE.guru.pengumuman} />
        </div>
        <Card className="h-fit space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-ink">Aktivitas & Audit Trail</h2>
            <button type="button" className="text-sm font-bold text-navy hover:underline" onClick={() => setLengkap(!lengkap)}>{lengkap ? 'Ringkas' : 'Riwayat Lengkap'}</button>
          </div>
          {!feed.length && <p className="rounded-xl bg-surface p-4 text-sm text-muted">Belum ada aktivitas. Perubahan status dan verifikasi siswa akan tampil di sini.</p>}
          <div className={cx('space-y-2', lengkap && 'max-h-[560px] overflow-y-auto pr-1')}>
            {feed.map((x, i) => {
              const verif = x.jenis === 'verifikasi_akun';
              return (
                <button key={i + x.judul} type="button" onClick={() => navigate(verif ? RUTE.guru.verifikasiSiswa : RUTE.guru.siswa)} className="flex w-full items-start gap-3 rounded-xl p-2 text-left hover:bg-surface">
                  <span className={cx('grid size-9 shrink-0 place-items-center rounded-lg', verif ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700')}>{verif ? <IoHourglassOutline /> : <IoSwapHorizontalOutline />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2"><small className="text-xs font-bold text-subtle">{verif ? 'Verifikasi Akun' : 'Audit Status'}</small><small className="text-xs text-subtle">{waktuRelatif(x.waktu)}</small></span>
                    <b className="block text-sm text-ink">{x.judul}</b>
                    <small className="line-clamp-2 text-xs text-muted">{x.catatan ? `"${x.catatan}" • ` : ''}Oleh {x.oleh}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
