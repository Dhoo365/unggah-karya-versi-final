/*
  Pimpinan › Pantau Lomba (versi mobile: PantauLombaPage.vue)  —  /pimpinan/lomba   (baca-saja)
*/
import { useCallback, useEffect, useState } from 'react';
import {
  IoBasketballOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoColorPaletteOutline,
  IoDocumentTextOutline,
  IoFlaskOutline,
  IoGridOutline,
  IoHammerOutline,
  IoHourglassOutline,
  IoPeopleOutline,
  IoRefreshOutline,
  IoSchoolOutline,
  IoTimeOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { INPUT, Kerangka, KotakCari } from '../ui.jsx';
import { ambilDasbor, progresLomba, fmtTanggal } from '@sikarya/services/pimpinanService';
import { PesanError, supabase } from '@sikarya/lib/supabase';
import { daftarTahap, jadwalDariBaris, KOLOM_JADWAL, tahapSekarang } from '@sikarya/lib/tahapanLomba';

const SAINS = /riset|inovasi|ilmiah|sains|teknologi|kir|robot|osn/i;
const OLAHRAGA = /o2sn|olahraga|atletik|renang|bulu|pencak|karate|senam/i;
const tahapLomba = (l) => (l.status === 'selesai' || (l.valid > 0 && l.dinilai >= l.valid) ? 'final' : l.valid > 0 && l.juri.length ? 'penjurian' : 'awal');
const NADA_TAHAP = { final: 'green', penjurian: 'amber', awal: 'blue' };
function sisaWaktu(iso) {
  if (!iso) return 'Belum dijadwalkan';
  const jam = Math.round((Date.parse(iso) - Date.now()) / 3600000);
  if (jam < 0) return 'Lewat jadwal';
  if (jam < 48) return `${jam} Jam Tersisa`;
  return `${Math.ceil(jam / 24)} Hari Tersisa`;
}
function labelStatus(l) {
  if (l.status === 'selesai') return 'Selesai • hasil diumumkan';
  if (l.tahap === 'final') return 'Penilaian tuntas';
  if (l.tahap === 'penjurian') return 'Penjurian berjalan';
  return l.status === 'ditutup' ? 'Pendaftaran ditutup' : 'Pendaftaran dibuka';
}
/** Jadwal tahapan lengkap satu lomba (tabel Lomba dapat dibaca semua akun yang login). */
async function ambilJadwalLomba(id) {
  const { data, error } = await supabase.from('Lomba').select(KOLOM_JADWAL).eq('id', id).maybeSingle();
  if (error) throw new PesanError('Gagal memuat jadwal lomba.');
  return data ? jadwalDariBaris(data) : null;
}
const NADA_KEADAAN = { selesai: ['Selesai', 'gray'], berjalan: ['Berjalan', 'green'], nanti: ['Akan datang', 'blue'], kosong: ['Belum diatur', 'gray'] };

const statusJuri = (j) => (!j.total ? ['Menunggu karya', 'gray'] : j.selesai >= j.total ? ['Selesai', 'green'] : ['Sedang menilai', 'amber']);

export default function PantauLombaPage() {
  const a = useAksi();
  const [dasbor, setDasbor] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [diperbarui, setDiperbarui] = useState('-');
  const [aktif, setAktif] = useState('semua');
  const [jenjang, setJenjang] = useState('');
  const [cari, setCari] = useState('');
  const [rekap, setRekap] = useState(null);
  const [panelId, setPanelId] = useState(null);
  const [jadwal, setJadwal] = useState({ id: null, memuat: false, data: null });

  const bukaDetail = async (l) => {
    setRekap(l);
    setJadwal({ id: l.id, memuat: true, data: null });
    try {
      const j = await ambilJadwalLomba(l.id);
      setJadwal((x) => (x.id === l.id ? { id: l.id, memuat: false, data: j } : x));
    } catch (e) {
      console.error(e);
      setJadwal((x) => (x.id === l.id ? { id: l.id, memuat: false, data: null, galat: true } : x));
    }
  };

  const muat = useCallback(async (paksa = false) => {
    setMemuat(true);
    try {
      setDasbor(await ambilDasbor(paksa));
      setDiperbarui(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }));
    } catch (e) {
      console.error(e);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat data lomba.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const kategori = [...new Set((dasbor?.lomba ?? []).map((l) => l.kategori).filter(Boolean))];
  const filters = [{ key: 'semua', label: 'Semua Lomba', icon: IoGridOutline }, ...kategori.map((k) => ({ key: k, label: k, icon: OLAHRAGA.test(k) ? IoBasketballOutline : SAINS.test(k) ? IoFlaskOutline : IoColorPaletteOutline }))];
  const q = cari.trim().toLowerCase();
  const lomba = (dasbor?.lomba ?? [])
    .filter((l) => aktif === 'semua' || l.kategori === aktif)
    .filter((l) => !jenjang || !l.jenjang.length || l.jenjang.includes(jenjang))
    .filter((l) => !q || [l.nama, l.bidang, l.kategori].some((x) => (x ?? '').toLowerCase().includes(q)))
    .map((l) => ({ ...l, tahap: tahapLomba(l), progres: progresLomba(l), juriSelesai: l.juri.filter((j) => j.total > 0 && j.selesai >= j.total).length }))
    .sort((x, y) => ({ penjurian: 0, awal: 1, final: 2 })[x.tahap] - ({ penjurian: 0, awal: 1, final: 2 })[y.tahap]);
  const sekolah = (dasbor?.sekolah ?? []).filter((s) => !jenjang || s.jenjang === jenjang);
  const aktifS = sekolah.filter((x) => x.karya > 0).length;
  const negeri = sekolah.filter((x) => x.negeri);
  const swasta = sekolah.filter((x) => !x.negeri);
  const ikutN = negeri.filter((x) => x.karya > 0).length;
  const ikutS = swasta.filter((x) => x.karya > 0).length;
  const total = sekolah.length;
  const belumIkut = sekolah.filter((x) => x.karya === 0).map((x) => x.nama);
  const lombaJuri = (dasbor?.lomba ?? []).filter((l) => l.status !== 'draf' && l.juri.length).sort((x, y) => (x.status === 'selesai' ? 2 : x.valid > x.dinilai ? 0 : 1) - (y.status === 'selesai' ? 2 : y.valid > y.dinilai ? 0 : 1));
  const panel = lombaJuri.find((l) => l.id === panelId) ?? null;
  const pantauJuri = (id) => (lombaJuri.some((l) => l.id === id) ? setPanelId(id) : a.info('Pantau Juri', 'Belum ada juri yang ditugaskan untuk lomba ini.'));

  if (memuat && !dasbor) return <Kerangka baris={3} />;

  const tahap = jadwal.data ? daftarTahap(jadwal.data) : [];
  const kini = jadwal.data ? tahapSekarang(jadwal.data) : null;

  return (
    <div className="space-y-6">
      {/* ---------- Ringkasan ---------- */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-navy-dark via-navy to-primary p-5 text-white shadow-sm">
          <i className="pointer-events-none absolute -top-16 -right-10 size-40 rounded-full bg-secondary/40 blur-3xl" />
          <div className="relative">
            <small className="text-[11px] font-bold tracking-wide text-white/70 uppercase">
              Pantauan Lomba TA {new Date().getMonth() >= 6 ? `${new Date().getFullYear()}/${new Date().getFullYear() + 1}` : `${new Date().getFullYear() - 1}/${new Date().getFullYear()}`}
            </small>
            <p className="mt-1 text-sm text-white/85">Diperbarui {diperbarui} WITA</p>
          </div>
          <Button variant="white" size="sm" icon={IoRefreshOutline} loading={memuat} className="relative mt-4 w-fit" onClick={() => muat(true)}>Muat ulang</Button>
        </div>
        {[
          [dasbor?.lombaTotal ?? 0, 'Ajang lomba', IoTrophyOutline, 'bg-soft text-navy'],
          [dasbor?.karyaValid ? `${Math.round((dasbor.karyaDinilai / dasbor.karyaValid) * 100)}%` : '0%', 'Karya selesai dinilai', IoCheckmarkCircle, 'bg-emerald-50 text-emerald-700'],
          [total ? `${Math.round((aktifS / total) * 100)}%` : '0%', 'Sekolah berpartisipasi', IoSchoolOutline, 'bg-amber-50 text-amber-700'],
        ].map(([v, l, I, warna]) => (
          <Card key={l} className="flex items-center gap-4">
            <span className={cx('grid size-12 shrink-0 place-items-center rounded-2xl', warna)}><I className="size-6" /></span>
            <div className="min-w-0"><b className="block text-2xl leading-tight text-ink">{v}</b><small className="text-sm text-muted">{l}</small></div>
          </Card>
        ))}
      </section>

      {/* ---------- Keterlibatan & medali ---------- */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-bold text-ink">Keterlibatan Sekolah</h3>
            <p className="text-2xl font-bold text-navy">{total ? ((aktifS / total) * 100).toFixed(1) : '0.0'}% <small className="text-sm font-medium text-muted">{aktifS}/{total} sekolah</small></p>
          </div>
          <div className="flex h-3 overflow-hidden rounded-full bg-surface">
            <i className="block h-full bg-navy" style={{ width: `${total ? (ikutN / total) * 100 : 0}%` }} />
            <i className="block h-full bg-gold" style={{ width: `${total ? (ikutS / total) * 100 : 0}%` }} />
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
            <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-navy" /> Negeri {ikutN}/{negeri.length} ({negeri.length ? Math.round((ikutN / negeri.length) * 100) : 0}%)</span>
            <span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-gold" /> Swasta {ikutS}/{swasta.length} ({swasta.length ? Math.round((ikutS / swasta.length) * 100) : 0}%)</span>
          </div>
          {belumIkut.length > 0 && (
            <details className="rounded-xl bg-surface p-3 text-sm">
              <summary className="cursor-pointer font-semibold text-ink">{belumIkut.length} sekolah belum mengirim karya</summary>
              <ul className="mt-2 max-h-48 list-disc space-y-0.5 overflow-y-auto pl-5 text-xs text-muted">{belumIkut.map((n) => <li key={n}>{n}</li>)}</ul>
            </details>
          )}
        </Card>
        <Card className="space-y-3">
          <h3 className="font-bold text-ink">Medali Terkumpul</h3>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[['emas', 'Juara 1', 'bg-amber-100 text-amber-800'], ['perak', 'Juara 2', 'bg-slate-100 text-slate-700'], ['perunggu', 'Juara 3', 'bg-orange-100 text-orange-800'], ['harapan', 'Harapan', 'bg-sky-100 text-sky-800']].map(([k, l, c]) => (
              <div key={k} className={cx('rounded-xl px-1 py-3', c)}><b className="block text-2xl">{dasbor?.medali?.[k] ?? 0}</b><small className="text-[11px] font-semibold whitespace-nowrap">{l}</small></div>
            ))}
          </div>
        </Card>
      </section>

      {/* ---------- Filter ---------- */}
      <section className="space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <KotakCari value={cari} onChange={setCari} placeholder="Cari lomba, bidang, atau kategori..." className="md:flex-1" />
          <div className="flex gap-3">
            <select className={cx(INPUT, 'w-auto min-w-40 flex-1 md:flex-none')} value={jenjang} onChange={(e) => setJenjang(e.target.value)}>
              <option value="">Semua Jenjang</option>
              {['SMA', 'SMK', 'SLB'].map((j) => <option key={j}>{j}</option>)}
            </select>
            <Button variant="outline" icon={IoHammerOutline} className="h-11 shrink-0" onClick={() => (lombaJuri[0] ? setPanelId(lombaJuri[0].id) : a.info('Pantau Juri', 'Belum ada juri yang ditugaskan ke lomba mana pun.'))}>Pantau Juri</Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button key={f.key} type="button" onClick={() => setAktif(f.key)} className={cx('ui-press inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold', aktif === f.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}><f.icon /> {f.label}</button>
          ))}
        </div>
      </section>

      {/* ---------- Daftar lomba ---------- */}
      {!lomba.length ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Tidak ada lomba pada pilihan ini.</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
          {lomba.map((l) => (
            <Card key={l.id} as="article" className="ui-enter flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2"><Pill tone="gray">{l.kategori || 'Lomba'}</Pill><Pill tone={NADA_TAHAP[l.tahap]}>{labelStatus(l)}</Pill></div>
              <div>
                <h3 className="text-lg leading-snug font-bold text-ink">{l.nama}</h3>
                <p className="mt-1 text-sm text-muted">{l.jenjang.length ? `Jenjang ${l.jenjang.join(' / ')}` : 'Semua jenjang'}{l.bidang && ` • ${l.bidang}`}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[[l.peserta, 'Peserta'], [l.valid, 'Karya valid'], [l.sekolah, 'Sekolah']].map(([v, t]) => (
                  <div key={t} className="rounded-xl bg-surface px-1 py-2.5"><b className="block text-xl text-ink">{v}</b><small className="text-xs whitespace-nowrap text-muted">{t}</small></div>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-sm"><span className="text-muted">Progres penilaian ({l.dinilai}/{l.valid})</span><b className="text-ink">{l.progres}%</b></div>
                <i className="mt-1.5 block h-2 overflow-hidden rounded-full bg-surface"><i className={cx('block h-full rounded-full', l.tahap === 'final' ? 'bg-emerald-500' : 'bg-navy')} style={{ width: `${l.progres}%` }} /></i>
              </div>
              <ul className="space-y-1.5 text-sm text-muted">
                <li className="flex items-center gap-2"><IoHammerOutline className="size-4 shrink-0" /> Juri selesai {l.juriSelesai}/{l.juri.length}</li>
                <li className="flex items-start gap-2">
                  <IoTimeOutline className="mt-0.5 size-4 shrink-0" />
                  <span>{l.pengumuman ? <>Pengumuman {fmtTanggal(l.pengumuman)} <span className="text-subtle">• {sisaWaktu(l.pengumuman)}</span></> : 'Tanggal pengumuman belum diatur'}</span>
                </li>
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 border-t border-line-soft pt-4">
                <Button variant="soft" size="sm" icon={IoDocumentTextOutline} onClick={() => bukaDetail(l)}>Detail & Rekap</Button>
                <Button variant="ghost" size="sm" icon={IoPeopleOutline} onClick={() => pantauJuri(l.id)}>Pantau Juri</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ---------- Detail lomba: agenda + rekap ---------- */}
      <Modal open={!!rekap} onClose={() => setRekap(null)} title={rekap?.nama ?? ''} subtitle={rekap ? labelStatus(rekap) : ''} icon={IoDocumentTextOutline} size="xl"
        footer={<><Button variant="ghost" onClick={() => setRekap(null)}>Tutup</Button>{rekap && <Button variant="soft" icon={IoHammerOutline} onClick={() => { const id = rekap.id; setRekap(null); pantauJuri(id); }}>Pantau Juri</Button>}</>}>
        {rekap && (
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <section className="space-y-3">
              <h4 className="flex items-center gap-2 text-sm font-bold text-ink"><IoCalendarOutline className="size-4 text-navy" /> Agenda & Jadwal Tahapan</h4>
              {kini && <p className="rounded-xl bg-soft/60 px-3 py-2 text-sm font-semibold text-navy">{kini.teks}</p>}
              {jadwal.memuat ? (
                <div className="space-y-3">{[0, 1, 2, 3, 4].map((i) => <i key={i} className="block h-10 animate-pulse rounded-xl bg-surface" />)}</div>
              ) : !jadwal.data ? (
                <p className="rounded-xl bg-surface p-4 text-sm text-muted">{jadwal.galat ? 'Jadwal gagal dimuat. Tutup lalu buka lagi detail ini.' : 'Jadwal lomba belum diatur admin.'}</p>
              ) : (
                <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[6px] before:w-px before:bg-line">
                  {tahap.map((t) => {
                    const [teks, nada] = NADA_KEADAAN[t.keadaan];
                    return (
                      <li key={t.kode} className="relative flex items-start gap-3">
                        <i className={cx('relative mt-1 size-[13px] shrink-0 rounded-full ring-[3px] ring-white', t.keadaan === 'berjalan' ? 'bg-emerald-500' : t.keadaan === 'selesai' ? 'bg-navy' : 'bg-line')} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2"><b className="text-sm text-ink">{t.label}</b><Pill tone={nada}>{teks}</Pill></div>
                          <p className={cx('text-sm', t.keadaan === 'kosong' ? 'text-subtle italic' : 'text-muted')}>{t.rentang}{t.kode === 'unggah' && t.selesai && rekap.batas ? ` • batas ${new Date(rekap.batas).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' })} WITA` : ''}</p>
                          <p className="text-xs text-subtle">{t.ket}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
            <section className="space-y-3">
              <h4 className="flex items-center gap-2 text-sm font-bold text-ink"><IoDocumentTextOutline className="size-4 text-navy" /> Rekap Lomba</h4>
              <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {[['Peserta', rekap.peserta], ['Karya masuk', rekap.karya], ['Karya valid', rekap.valid], ['Menunggu verifikasi', rekap.menunggu], ['Bermasalah', rekap.bermasalah], ['Selesai dinilai', rekap.dinilai], ['Diumumkan', rekap.diumumkan], ['Juara', rekap.juara], ['Rata-rata nilai', rekap.rata !== null ? rekap.rata.toFixed(2) : '-'], ['Sekolah', rekap.sekolah], ['Juri', rekap.juri.length], ['Progres', `${progresLomba(rekap)}%`]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-surface px-3 py-2.5"><dt className="text-xs text-subtle">{k}</dt><dd className="text-lg font-bold text-ink">{v}</dd></div>
                ))}
              </dl>
              <p className="text-xs text-subtle">{rekap.bidang ? `Bidang: ${rekap.bidang}` : 'Belum ada bidang lomba.'}</p>
            </section>
          </div>
        )}
      </Modal>

      <Modal open={!!panel} onClose={() => setPanelId(null)} title="Pantau Dewan Juri" subtitle={panel?.nama} icon={IoHammerOutline} size="lg" footer={<Button variant="ghost" onClick={() => setPanelId(null)}>Tutup</Button>}>
        {panel && (
          <div className="space-y-4">
            {lombaJuri.length > 1 && (
              <select className={INPUT} value={panel.id} onChange={(e) => setPanelId(Number(e.target.value))}>
                {lombaJuri.map((l) => <option key={l.id} value={l.id}>{l.nama}</option>)}
              </select>
            )}
            <ul className="space-y-2">
              {panel.juri.map((j, i) => {
                const [t, tone] = statusJuri(j);
                const p = j.total ? Math.round((j.selesai / j.total) * 100) : 0;
                return (
                  <li key={i} className="rounded-xl border border-line-soft p-3">
                    <div className="flex items-center justify-between gap-2"><b className="text-sm text-ink">{j.nama}</b><Pill tone={tone} icon={tone === 'amber' ? IoHourglassOutline : undefined}>{t}</Pill></div>
                    <div className="mt-2 flex items-center gap-2"><i className="block h-2 flex-1 overflow-hidden rounded-full bg-surface"><i className="block h-full rounded-full bg-navy" style={{ width: `${p}%` }} /></i><small className="text-xs text-muted">{j.selesai}/{j.total}</small></div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Modal>
    </div>
  );
}
