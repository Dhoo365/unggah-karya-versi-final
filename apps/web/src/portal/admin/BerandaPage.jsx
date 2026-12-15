/*
  Admin › Kelola Lomba (versi mobile: AdminBeranda.vue)
  Data: ambilStatistikAdmin, ambilDaftarLombaAdmin, ambilPengumumanAdmin (Supabase)
*/
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IoAddCircleOutline,
  IoBarChartOutline,
  IoCheckmarkCircleOutline,
  IoChevronDownOutline,
  IoChevronForwardOutline,
  IoCloudUploadOutline,
  IoCreateOutline,
  IoDocumentTextOutline,
  IoHammerOutline,
  IoMegaphoneOutline,
  IoPeopleOutline,
  IoShieldCheckmarkOutline,
  IoStatsChartOutline,
  IoTrashOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Button, Card, Pill, StatCard } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { fmtTgl, Judul, KotakCari, LihatGambar, Segmen, Status, useData } from '../ui.jsx';
import {
  aturStatusLomba,
  hapusLomba,
  ambilStatistikAdmin,
  ambilDaftarLombaAdmin,
  ambilPengumumanAdmin,
  hitungPengumumanAdmin,
  urlJuknis,
  urlDokumenLomba,
  JENJANG_LOMBA,
} from '@sikarya/services/adminService';
import { namaBerkas } from '@sikarya/lib/supabase';
import { daftarTahap, tahapSekarang, diarsipkan, tahunLomba, ARSIP_HARI, hariIniWita } from '@sikarya/lib/tahapanLomba';

const LABEL_JENJANG = Object.fromEntries(JENJANG_LOMBA.map((j) => [j.kode, j.label]));
const NADA_JENJANG = { SMA: 'blue', SMK: 'sky', SLB: 'amber' };
const STATUS = {
  draf: { label: 'Draf', tone: 'gray' },
  dibuka: { label: 'Pendaftaran Buka', tone: 'green' },
  ditutup: { label: 'Tahap Penjurian', tone: 'amber' },
  selesai: { label: 'Selesai', tone: 'gray' },
};
const KET_STATUS = {
  draf: ' (belum terlihat sekolah & siswa)',
  dibuka: ' (pendaftaran & unggah karya)',
  ditutup: ' (juri menilai)',
  selesai: ' (hasil diumumkan)',
};

export default function BerandaPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const [query, setQuery] = useState('');
  const [jenjang, setJenjang] = useState('semua');
  const [mode, setMode] = useState('aktif');
  const [tahun, setTahun] = useState('');
  const [poster, setPoster] = useState(null);

  const { data, memuat, galat, muatUlang } = useData(async () => {
    const [stat, lomba, pengumuman] = await Promise.all([ambilStatistikAdmin(), ambilDaftarLombaAdmin(), ambilPengumumanAdmin(3)]);
    const jumlahPengumuman = await hitungPengumumanAdmin().catch(() => 0);
    return { stat, lomba, pengumuman, jumlahPengumuman };
  });

  const lombas = useMemo(
    () =>
      (data?.lomba ?? []).map((l) => {
        const kode = l.jenjang[0] ?? '';
        return {
          ...l,
          level: l.jenjang.length > 1 ? 'Multi-jenjang' : LABEL_JENJANG[kode] ?? 'Semua Jenjang',
          levelTone: l.jenjang.length > 1 ? 'gray' : NADA_JENJANG[kode] ?? 'gray',
          st: STATUS[l.status] ?? STATUS.draf,
          jenjangTeks: [l.kategori, l.jenjang.map((j) => LABEL_JENJANG[j] ?? j).join(', ') || 'Semua jenjang'].filter(Boolean).join(' • '),
          tahap: daftarTahap(l.jadwal),
          tahapKini: tahapSekarang(l.jadwal),
          arsip: diarsipkan(l.status, l.jadwal),
          cari: `${l.judul} ${l.kategori ?? ''} ${l.bidang.map((b) => b.nama).join(' ')}`.toLowerCase(),
        };
      }),
    [data]
  );
  const jumlahArsip = lombas.filter((l) => l.arsip).length;
  const tahunArsip = [...new Set(lombas.filter((l) => l.arsip).map((l) => tahunLomba(l.jadwal)).filter(Boolean))].sort().reverse();
  const q = query.trim().toLowerCase();
  const tampil = lombas.filter(
    (l) =>
      (mode === 'arsip') === l.arsip &&
      (mode !== 'arsip' || !tahun || tahunLomba(l.jadwal) === tahun) &&
      (jenjang === 'semua' || l.jenjang.includes(jenjang)) &&
      (!q || l.cari.includes(q))
  );

  const stat = data?.stat ?? {};
  const tahunAjaran = (() => {
    const d = new Date();
    const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
    return `${awal}/${awal + 1}`;
  })();

  const ubahStatus = async (l) => {
    const st = await a.pilihRadio(
      'Status Lomba',
      Object.keys(STATUS)
        .sort((x, y) => (x === l.status ? -1 : y === l.status ? 1 : 0))
        .map((k) => ({ label: STATUS[k].label + KET_STATUS[k], value: k })),
      'Simpan'
    );
    if (!st || st === l.status) return;
    if (await a.jalankan('Menyimpan status...', () => aturStatusLomba(l.id, st), 'Status lomba diperbarui.')) muatUlang();
  };
  const hapus = async (l) => {
    const ok = await a.konfirmasi(
      'Hapus lomba?',
      `"${l.judul}" beserta bidang, kriteria, dan penugasan jurinya akan dihapus. Lomba yang sudah memiliki peserta tidak bisa dihapus.`,
      'Hapus',
      true
    );
    if (!ok) return;
    if (await a.jalankan('Menghapus lomba...', () => hapusLomba(l.id), 'Lomba dihapus.')) muatUlang();
  };

  const pengumuman = (data?.pengumuman ?? []).map((p) => ({
    ...p,
    sub:
      (p.status === 'terbit' ? `Diterbitkan • ${fmtTgl(p.waktu)}` : `Draf • dibuat ${fmtTgl(p.waktu)}`) +
      (p.diperbarui ? ' • diperbarui' : '') +
      (p.tampilSampai ? ` • tampil s.d. ${fmtTgl(p.tampilSampai)}` : ' • tampil tanpa batas'),
    badge: p.status !== 'terbit' ? 'Draf' : p.tampilSampai && p.tampilSampai < hariIniWita() ? 'Diarsipkan' : 'Diterbitkan',
  }));

  return (
    <div className="space-y-8">
      <LihatGambar src={poster?.src} judul={poster?.judul} onClose={() => setPoster(null)} />

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-primary p-6 text-white shadow-lg sm:p-8">
        <i className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-secondary/40 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <Link to={RUTE.admin.profil} className="flex items-center gap-4">
            <span className="grid size-14 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20"><IoShieldCheckmarkOutline className="size-7 text-gold" /></span>
            <span>
              <b className="block text-2xl font-extrabold">{akun.nama || 'Administrator'}</b>
              <span className="text-sm text-ice">{akun.unit || 'Dinas Pendidikan Daerah Prov. Sulawesi Utara'}</span>
            </span>
          </Link>
          <div className="flex flex-wrap gap-3">
            <Button variant="gold" icon={IoAddCircleOutline} onClick={() => navigate(RUTE.admin.lombaBaru)}>Buat Lomba</Button>
            <Button variant="white" icon={IoStatsChartOutline} onClick={() => navigate(RUTE.admin.laporan)}>Laporan</Button>
          </div>
        </div>
        <p className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
          <i className="size-2 rounded-full bg-emerald-400" /> Hak Akses Verifikator Utama • Aktif {new Date().getFullYear()}
        </p>
      </section>

      {/* ---------- Statistik ---------- */}
      <section className="space-y-4">
        <Judul judul="Statistik Kinerja Lomba" sub={`Tahun Ajaran ${tahunAjaran}`} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Lomba Aktif" value={stat.lombaAktif ?? '—'} icon={IoTrophyOutline} tone="blue" />
          <StatCard label="Siswa Terdaftar" value={stat.siswaTerdaftar ?? '—'} icon={IoPeopleOutline} tone="sky" />
          <StatCard label="Dewan Juri Aktif" value={stat.juriAktif ?? '—'} icon={IoHammerOutline} tone="amber" />
          <StatCard label="Sertifikat Valid" value={stat.sertifikatValid ?? '—'} icon={IoCheckmarkCircleOutline} tone="green" />
        </div>
        {(stat.guruMenunggu > 0 || stat.karyaMenunggu > 0) && (
          <Link to={RUTE.admin.verifikasi} className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100">
            <IoShieldCheckmarkOutline className="size-5" />
            <span className="flex-1">
              Menunggu verifikasi: <b>{stat.guruMenunggu ?? 0} akun guru</b> • <b>{stat.karyaMenunggu ?? 0} karya</b>
            </span>
            <IoChevronForwardOutline className="size-4" />
          </Link>
        )}
      </section>

      <div className="grid gap-8 2xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* ---------- Data lomba ---------- */}
        <section className="min-w-0 space-y-4">
          <Judul
            judul={mode === 'arsip' ? 'Arsip Lomba' : 'Data Lomba Terkini'}
            sub={mode === 'arsip' ? `Lomba selesai lebih dari ${ARSIP_HARI} hari setelah pengumuman. Data tetap tersimpan.` : 'Kelola kuota per sekolah, bentuk karya, jadwal & juknis'}
          />
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <KotakCari value={query} onChange={setQuery} placeholder="Cari nama lomba, kategori, atau bidang..." className="lg:flex-1" />
            <select value={jenjang} onChange={(e) => setJenjang(e.target.value)} className="h-11 rounded-xl border border-line-soft bg-white px-3 text-sm font-semibold text-ink">
              <option value="semua">Semua Jenjang</option>
              {JENJANG_LOMBA.map((j) => <option key={j.kode} value={j.kode}>{j.label}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Segmen
              items={[
                { id: 'aktif', label: 'Berjalan & terbaru', jumlah: lombas.length - jumlahArsip },
                { id: 'arsip', label: 'Arsip', jumlah: jumlahArsip },
              ]}
              aktif={mode}
              onChange={setMode}
            />
            {mode === 'arsip' && tahunArsip.length > 0 && (
              <select value={tahun} onChange={(e) => setTahun(e.target.value)} className="h-9 rounded-full border border-line-soft bg-white px-3 text-sm">
                <option value="">Semua tahun</option>
                {tahunArsip.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            )}
          </div>

          <Status
            memuat={memuat}
            galat={galat}
            ulang={muatUlang}
            kosong={!tampil.length}
            ikon={IoTrophyOutline}
            pesanKosong={!lombas.length ? 'Belum ada lomba. Klik "Buat Lomba" untuk membuat lomba pertama.' : 'Tidak ada lomba yang cocok dengan pencarian / filter.'}
          >
            <div className="grid gap-5">
              {tampil.map((l) => (
                <div key={l.id} className="@container">
                <Card as="article" className="ui-enter grid gap-5 @2xl:grid-cols-[minmax(0,1fr)_280px]">
                  {/* Kiri: identitas lomba */}
                  <div className="flex min-w-0 flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <Pill tone={l.levelTone}>{l.level}</Pill>
                        <button type="button" onClick={() => ubahStatus(l)} title="Ubah status lomba" className="ui-press">
                          <Pill tone={l.st.tone} icon={IoChevronDownOutline}>{l.st.label}</Pill>
                        </button>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button type="button" aria-label="Ubah" title="Ubah lomba" onClick={() => navigate(RUTE.admin.lomba(l.id))} className="ui-press grid size-9 place-items-center rounded-lg text-muted hover:bg-surface hover:text-navy">
                          <IoCreateOutline className="size-5" />
                        </button>
                        <button type="button" aria-label="Hapus" title="Hapus lomba" onClick={() => hapus(l)} className="ui-press grid size-9 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600">
                          <IoTrashOutline className="size-5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      {l.poster && (
                        <button type="button" onClick={() => setPoster({ src: urlDokumenLomba(l.poster), judul: l.judul })} className="ui-press shrink-0" aria-label={`Lihat poster ${l.judul}`}>
                          <img src={urlDokumenLomba(l.poster)} alt="" className="size-20 rounded-xl object-cover ring-1 ring-line-soft" />
                        </button>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-lg leading-snug font-bold text-ink">{l.judul}</h3>
                        <p className="mt-1 text-sm text-muted">{l.jenjangTeks}</p>
                      </div>
                    </div>
                    <p className="w-fit rounded-xl bg-soft/50 px-3 py-2 text-sm font-semibold text-navy">{l.tahapKini.teks}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {l.bidang.length ? (
                        l.bidang.map((b) => (
                          <span key={b.id} className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1 text-xs font-semibold text-ink">
                            {b.nama} <small className="rounded bg-white px-1 text-subtle">{b.peserta}</small>
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-subtle">Belum ada bidang lomba</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
                      <span className="text-muted">
                        Peserta: <b className="text-ink">{l.terisi}{l.kuotaTotal ? ` / ${l.kuotaTotal}` : ''} siswa</b>
                      </span>
                      <span className="text-xs text-subtle">{l.kuota ? `Maks. ${l.kuota}/sekolah/bidang` : 'Tanpa batas per sekolah'}</span>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
                      {l.status !== 'draf' && (
                        <Button variant="soft" size="sm" icon={IoBarChartOutline} onClick={() => navigate(RUTE.admin.penilaian(l.id))}>
                          Pantau penilaian & hasil
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" iconRight={IoChevronForwardOutline} onClick={() => navigate(RUTE.admin.lomba(l.id))}>Kelola Lomba</Button>
                      <button
                        type="button"
                        onClick={() => (l.juknis ? a.bukaUrl(urlJuknis(l.juknis)) : navigate(RUTE.admin.lomba(l.id)))}
                        className="ml-auto inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs font-semibold text-muted hover:text-navy"
                        title={l.juknis ? namaBerkas(l.juknis) : 'Unggah juknis di halaman Kelola Lomba'}
                      >
                        {l.juknis ? <IoDocumentTextOutline className="size-4 shrink-0" /> : <IoCloudUploadOutline className="size-4 shrink-0" />}
                        <span className="truncate">{l.juknis ? namaBerkas(l.juknis) : 'Juknis belum diunggah'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Kanan: jadwal tahapan */}
                  <div className="rounded-2xl bg-surface/70 p-4">
                    <p className="mb-3 text-xs font-bold tracking-wide text-subtle uppercase">Jadwal tahapan</p>
                    <ol className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-line">
                      {l.tahap.map((t) => (
                        <li key={t.kode} className="relative flex items-start gap-3">
                          <i
                            className={cx(
                              'relative mt-1 size-[11px] shrink-0 rounded-full ring-2 ring-white',
                              t.keadaan === 'berjalan' ? 'bg-emerald-500' : t.keadaan === 'selesai' ? 'bg-navy' : 'bg-line'
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className={cx('block text-xs font-semibold', t.keadaan === 'berjalan' ? 'text-emerald-700' : 'text-ink')}>
                              {t.label}
                              {t.keadaan === 'berjalan' && <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-px text-[10px]">berjalan</span>}
                            </span>
                            <span className={cx('block text-xs', t.keadaan === 'kosong' ? 'text-subtle italic' : 'text-muted')}>{t.rentang}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </Card>
                </div>
              ))}
            </div>
          </Status>
        </section>

        {/* ---------- Pengumuman ---------- */}
        <aside className="space-y-4">
          <Judul
            judul="Pengumuman Portal"
            aksi={
              <Link to={RUTE.admin.pengumuman} className="text-sm font-bold text-navy hover:underline">
                Lihat semua{data?.jumlahPengumuman ? ` (${data.jumlahPengumuman})` : ''}
              </Link>
            }
          />
          <Card className="space-y-2 p-3">
            {!pengumuman.length && <p className="p-3 text-sm text-muted">Belum ada pengumuman. Pengumuman tampil di portal siswa & guru.</p>}
            {pengumuman.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate(`${RUTE.admin.pengumuman}?id=${p.id}`)}
                className={cx('flex w-full items-start gap-3 rounded-xl p-3 text-left hover:bg-surface', p.status !== 'terbit' && 'border border-dashed border-line')}
              >
                <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', p.status === 'terbit' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
                  {p.status === 'terbit' ? <IoMegaphoneOutline className="size-5" /> : <IoCreateOutline className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-sm font-semibold text-ink">{p.judul}</b>
                  <small className="block text-xs text-muted">{p.sub}</small>
                </span>
                <Pill tone={p.badge === 'Draf' ? 'amber' : p.badge === 'Diarsipkan' ? 'gray' : 'green'}>{p.badge}</Pill>
              </button>
            ))}
          </Card>
          <Button className="w-full" icon={IoCloudUploadOutline} onClick={() => navigate(RUTE.admin.pengumumanBaru)}>Buat Pengumuman Baru</Button>
        </aside>
      </div>
    </div>
  );
}
