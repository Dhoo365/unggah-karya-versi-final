/*
  Siswa › Beranda (versi mobile: SiswaBeranda.vue)  —  /siswa
*/
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IoArrowForwardOutline,
  IoChevronForwardOutline,
  IoCloudUploadOutline,
  IoDesktopOutline,
  IoFlaskOutline,
  IoHappyOutline,
  IoHelpBuoyOutline,
  IoHourglassOutline,
  IoLayersOutline,
  IoPeopleOutline,
  IoSearchOutline,
  IoShieldCheckmarkOutline,
  IoSparklesOutline,
  IoSwapVerticalOutline,
  IoTimeOutline,
  IoTrophyOutline,
  IoWaterOutline,
} from 'react-icons/io5';
import { Dropdown } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { KotakCari, Status, useData } from '../ui.jsx';
import PengumumanTerbaru from '../bersama/PengumumanTerbaru.jsx';
import DetailLomba from './DetailLomba.jsx';
import { useSiswa } from './aksiSiswa.js';
import { ambilDaftarLomba, ambilRingkasanBeranda, ambilKaryaSaya } from '@sikarya/services/siswaService';
import { fmtTanggal, periodePendaftaran, belumDibuka } from '@sikarya/lib/tanggal';
import { hariIniWita } from '@sikarya/lib/tahapanLomba';

const JENJANG = [
  { key: 'semua', label: 'Semua Jenjang' },
  { key: 'SMA', label: 'SMA' },
  { key: 'SMK', label: 'SMK' },
  { key: 'SLB', label: 'SLB' },
  { key: 'MA', label: 'MA' },
];
const ALUR = [
  { judul: 'Pilih Lomba', desc: 'Lihat bidang & syarat', icon: IoSearchOutline, warna: 'bg-sky-100 text-sky-700' },
  { judul: 'Unggah Karya', desc: 'Kirim sebelum tenggat', icon: IoCloudUploadOutline, warna: 'bg-purple-100 text-purple-700' },
  { judul: 'Validasi', desc: 'Berkas dicek admin', icon: IoShieldCheckmarkOutline, warna: 'bg-emerald-100 text-emerald-700' },
  { judul: 'Penilaian', desc: 'Dinilai dewan juri', icon: IoHourglassOutline, warna: 'bg-amber-100 text-amber-700' },
  { judul: 'Pengumuman', desc: 'Hasil & sertifikat', icon: IoTrophyOutline, warna: 'bg-orange-100 text-orange-700' },
];
function gaya(kategori) {
  const k = (kategori ?? '').toLowerCase();
  if (/seni|budaya|kearifan|tari|musik|sastra/.test(k)) return { warna: 'from-amber-400 to-orange-500', icon: IoHappyOutline };
  if (/olahraga|kebugaran|atlet/.test(k)) return { warna: 'from-sky-500 to-blue-600', icon: IoWaterOutline };
  if (/sains|matematika|riset|olimpiade/.test(k)) return { warna: 'from-indigo-500 to-navy', icon: IoFlaskOutline };
  return { warna: 'from-slate-500 to-slate-700', icon: IoDesktopOutline };
}
const salam = () => {
  const jam = new Date().getHours();
  return jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
};

export default function BerandaPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const { data, memuat, galat, muatUlang } = useData(async () => {
    const [lomba, ringkasan, karya] = await Promise.all([ambilDaftarLomba(), ambilRingkasanBeranda().catch(() => null), ambilKaryaSaya().catch(() => [])]);
    return { lomba, ringkasan: ringkasan ?? { lombaAktif: 0, sekolah: 0, peserta: 0, daftarSekolah: [], pesertaBidang: {} }, karya };
  }, []);
  const [jenjang, setJenjang] = useState('semua');
  const [urutan, setUrutan] = useState('tenggat');
  const [query, setQuery] = useState('');
  const [dipilih, setDipilih] = useState(null);

  const lomba = data?.lomba ?? [];
  const karya = data?.karya ?? [];
  const pb = data?.ringkasan.pesertaBidang ?? {};
  const pesertaLomba = (l) => l.bidang.reduce((n, b) => n + (pb[b.id] ?? 0), 0);
  const cocokJenjang = (l) => jenjang === 'semua' || !l.jenjang.length || l.jenjang.includes(jenjang);
  const q = query.trim().toLowerCase();
  const aktif = lomba
    .filter((l) => cocokJenjang(l) && !belumDibuka(l.mulai) && !(l.jadwal.batasUnggah && l.jadwal.batasUnggah < hariIniWita()))
    .filter((l) => !q || [l.nama, l.kategori, l.deskripsi, ...l.bidang.map((b) => b.nama)].some((t) => (t ?? '').toLowerCase().includes(q)))
    .sort((x, y) => (urutan === 'judul' ? x.nama.localeCompare(y.nama) : (x.batas ? Date.parse(x.batas) : Infinity) - (y.batas ? Date.parse(y.batas) : Infinity)));
  const segera = lomba.filter((l) => belumDibuka(l.mulai) && cocokJenjang(l)).sort((x, y) => (x.mulai ?? '').localeCompare(y.mulai ?? ''));

  const angka = [
    { label: 'Karya Terkirim', value: karya.length, icon: IoCloudUploadOutline },
    { label: 'Dalam Penilaian', value: karya.filter((x) => x.status === 'penjurian').length, icon: IoHourglassOutline },
    { label: 'Juara', value: karya.filter((x) => x.peringkat !== null && x.peringkat <= 3).length, icon: IoTrophyOutline },
  ];
  const proses = karya.filter((x) => x.status === 'penjurian').length;
  const pesanSapa = !karya.length ? 'Belum ada karya. Pilih lomba di bawah untuk mulai!' : proses ? `${proses} karya sedang diproses — lihat statusnya` : 'Lihat hasil & sertifikat karyamu';
  const namaDepan = (akun?.nama ?? '').trim().split(/\s+/)[0] || 'Siswa';

  return (
    <div className="space-y-6">
      {/* Sapaan */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-primary p-6 text-white sm:p-8">
        <i className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-secondary/40 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold"><IoSparklesOutline className="text-gold" /> Portal Kurasi Talenta • {new Date().getFullYear()}</span>
            <p className="mt-4 text-white/80">{salam()},</p>
            <h2 className="text-3xl font-extrabold">{namaDepan} 👋</h2>
            <p className="mt-1 text-sm text-white/70">{[akun?.sekolah, akun?.kelas && `Kelas ${akun.kelas}`].filter(Boolean).join(' • ') || 'Dinas Pendidikan Daerah Provinsi Sulut'}</p>
            <button type="button" onClick={() => navigate(RUTE.siswa.karya)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/20 hover:bg-white/20">
              {pesanSapa} <IoArrowForwardOutline />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {angka.map((x) => (
              <div key={x.label} className="rounded-2xl bg-white/10 px-4 py-3 text-center ring-1 ring-white/15">
                <x.icon className="mx-auto size-5 text-gold" />
                <b className="mt-1 block text-2xl">{x.value}</b>
                <small className="text-[11px] text-white/70">{x.label}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Alur */}
      <Card>
        <h2 className="mb-4 font-bold text-ink">Alur Mengikuti Lomba</h2>
        <ol className="grid gap-3 sm:grid-cols-5">
          {ALUR.map((x, i) => (
            <li key={x.judul} className="relative flex items-center gap-3 sm:flex-col sm:text-center">
              <span className={cx('grid size-11 shrink-0 place-items-center rounded-2xl', x.warna)}><x.icon className="size-5" /></span>
              <span><b className="block text-sm text-ink">{i + 1}. {x.judul}</b><small className="text-xs text-muted">{x.desc}</small></span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Lomba aktif */}
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-ink">Lomba Aktif</h2>
              <p className="text-sm text-muted">Klik lomba untuk melihat bidang & persyaratannya</p>
            </div>
            <Link to={RUTE.siswa.lomba} className="inline-flex items-center text-sm font-bold text-navy hover:underline">Semua lomba <IoChevronForwardOutline /></Link>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <KotakCari value={query} onChange={setQuery} placeholder="Cari lomba, bidang, atau kategori..." className="min-w-56 flex-1" />
            <Dropdown
              trigger={({ toggle }) => <Button variant="outline" icon={IoSwapVerticalOutline} onClick={toggle}>{urutan === 'judul' ? 'Nama A–Z' : 'Tenggat terdekat'}</Button>}
              items={[{ label: 'Tenggat terdekat', onClick: () => setUrutan('tenggat') }, { label: 'Nama lomba (A–Z)', onClick: () => setUrutan('judul') }]}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {JENJANG.map((j) => (
              <button key={j.key} type="button" onClick={() => setJenjang(j.key)}
                className={cx('ui-press rounded-full px-4 py-1.5 text-sm font-semibold', jenjang === j.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>{j.label}</button>
            ))}
            <button type="button" className="ml-auto text-sm font-semibold text-navy hover:underline"
              onClick={() => a.info('Syarat Peserta', 'Siswa aktif SMA/SMK/SLB/MA di Kota Manado, NISN terdaftar di Dapodik, mendapat rekomendasi sekolah, dan didampingi guru pembimbing resmi. Persyaratan tiap lomba dapat dilihat dengan mengklik kartu lomba.')}>
              Lihat Syarat
            </button>
          </div>

          <Status memuat={memuat} galat={galat} kosong={!data} ulang={muatUlang}>
            {!aktif.length ? (
              <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
                {q ? `Tidak ada lomba yang cocok dengan "${query.trim()}".` : 'Belum ada lomba yang sedang membuka pendaftaran untuk jenjang ini.'}
              </p>
            ) : (
              <div className="grid gap-4 2xl:grid-cols-2">
                {aktif.map((l) => {
                  const g = gaya(l.kategori);
                  return (
                    <button key={l.id} type="button" onClick={() => setDipilih(l)} className="ui-press group flex flex-col overflow-hidden rounded-2xl border border-line-soft bg-white text-left shadow-sm hover:border-navy/30 hover:shadow-md">
                      <div className={cx('relative flex h-28 items-end bg-gradient-to-br p-4 text-white', g.warna)}>
                        {l.poster && <img src={l.poster} alt="" className="absolute inset-0 size-full object-cover opacity-40" />}
                        <g.icon className="absolute top-4 right-4 size-8 opacity-70" />
                        <span className="relative flex gap-2"><span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold">{l.jenjang.length ? l.jenjang.join(' / ') : 'Semua Jenjang'}</span><span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-xs font-bold">Buka</span></span>
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <small className="text-xs font-semibold text-subtle">{l.kategori}</small>
                        <h3 className="font-bold text-ink group-hover:text-navy">{l.nama}</h3>
                        <p className="line-clamp-2 text-sm text-muted">{l.deskripsi || l.bidang.map((b) => b.nama).join(', ')}</p>
                        <div className="flex flex-wrap gap-1">
                          <Pill tone="blue" icon={IoLayersOutline}>{l.bidang.length} Bidang</Pill>
                          {l.bidang.slice(0, 2).map((b) => <Pill key={b.id} tone="gray">{b.nama}</Pill>)}
                          {l.bidang.length > 2 && <Pill tone="gray">+{l.bidang.length - 2}</Pill>}
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line-soft pt-3 text-xs text-muted">
                          <span className="inline-flex items-center gap-1"><IoTimeOutline /> {periodePendaftaran(l.mulai, l.jadwal.batasDaftar || l.batas)}</span>
                          <span className="inline-flex items-center gap-1"><IoPeopleOutline /> {pesertaLomba(l)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Status>
        </section>

        <aside className="space-y-4">
          <Card className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-2xl bg-soft text-navy"><IoLayersOutline className="size-6" /></span>
            <div><b className="block text-2xl font-bold text-ink">{(data?.ringkasan.lombaAktif ?? 0).toLocaleString('id-ID')}</b><small className="text-sm text-muted">Lomba aktif dibuka</small></div>
          </Card>
          <PengumumanTerbaru ke={RUTE.siswa.pengumuman} />
          {segera.length > 0 && (
            <Card>
              <h3 className="mb-2 inline-flex items-center gap-2 font-bold text-ink"><IoTimeOutline className="text-amber-600" /> Segera Dibuka</h3>
              <div className="space-y-1">
                {segera.map((l) => (
                  <button key={l.id} type="button" onClick={() => setDipilih(l)} className="flex w-full items-center justify-between gap-2 rounded-xl p-2 text-left hover:bg-surface">
                    <span className="min-w-0"><b className="block truncate text-sm text-ink">{l.nama}</b><small className="text-xs text-muted">Pendaftaran mulai {fmtTanggal(l.mulai)}</small></span>
                    <IoChevronForwardOutline className="shrink-0 text-subtle" />
                  </button>
                ))}
              </div>
            </Card>
          )}
          <Card className="flex items-center gap-3 bg-gold/15">
            <IoHelpBuoyOutline className="size-8 shrink-0 text-navy" />
            <div className="min-w-0 flex-1"><b className="block text-sm text-ink">Butuh Panduan Pendaftaran?</b><small className="text-xs text-muted">Hubungi Helpdesk Teknis Dinas Dikda Sulut</small></div>
            <Button size="sm" onClick={a.bantuan}>Bantuan</Button>
          </Card>
        </aside>
      </div>

      <DetailLomba lomba={dipilih} akun={akun} karya={karya} pesertaBidang={pb} onClose={() => setDipilih(null)} />
    </div>
  );
}
