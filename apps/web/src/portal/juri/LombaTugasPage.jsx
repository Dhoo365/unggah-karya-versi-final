/*
  Juri › Lomba Tugas / Beranda (versi mobile: JuriLombaTugas.vue)  —  /juri
*/
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoAlarmOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoCheckmarkCircleOutline,
  IoClipboardOutline,
  IoCloseCircleOutline,
  IoColorPaletteOutline,
  IoFlaskOutline,
  IoHammerOutline,
  IoPlayCircleOutline,
  IoRibbonOutline,
  IoSchoolOutline,
  IoShieldCheckmarkOutline,
  IoTimeOutline,
} from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { Kerangka, KotakCari } from '../ui.jsx';
import PengumumanTerbaru from '../bersama/PengumumanTerbaru.jsx';
import { useJuri } from './aksiJuri.js';
import { ambilAntrean, ambilTugasJuri, tanggapiPenugasan, inisialJuri } from '@sikarya/services/juriService';
import { fmtTanggal } from '@sikarya/lib/tanggal';
import { PesanError } from '@sikarya/lib/supabase';

const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();
const SAINS = /riset|inovasi|ilmiah|sains|teknologi|kir|robot/i;
const STATUS_LOMBA = { draf: 'Persiapan', dibuka: 'Pendaftaran & Penjurian', ditutup: 'Penjurian Berlangsung', selesai: 'Selesai' };
export function rentangPenjurian(t) {
  if (!t.mulaiPenjurian) return 'Belum dijadwalkan';
  return t.selesaiPenjurian && t.selesaiPenjurian !== t.mulaiPenjurian ? `${fmtTanggal(t.mulaiPenjurian, true)} – ${fmtTanggal(t.selesaiPenjurian, true)}` : fmtTanggal(t.mulaiPenjurian);
}

export default function LombaTugasPage() {
  const a = useJuri();
  const navigate = useNavigate();
  const { akun, muatUlang } = useAkun();
  const [tugas, setTugas] = useState(null);
  const [karya, setKarya] = useState([]);
  const [aktif, setAktif] = useState('semua');
  const [cari, setCari] = useState('');
  const paktaDitanya = useRef(false);

  const muat = async () => {
    try {
      const [t, k] = await Promise.all([ambilTugasJuri(), ambilAntrean()]);
      setTugas(t);
      setKarya(k);
    } catch (e) {
      console.error(e);
      setTugas((x) => x ?? []);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat data juri.', 'danger');
    }
  };
  useEffect(() => {
    muat();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (akun && !akun.paktaDisetujui && !paktaDitanya.current) {
      paktaDitanya.current = true;
      a.pastikanPakta().then((ok) => ok && muatUlang());
    }
  }, [akun]); // eslint-disable-line react-hooks/exhaustive-deps

  const semuaTugas = tugas ?? [];
  const permintaan = semuaTugas.filter((t) => t.kesediaan === 'menunggu' && t.status !== 'selesai');
  const tugasAktif = semuaTugas.filter((t) => t.kesediaan === 'diterima');
  const selesai = karya.filter((k) => k.final).length;
  const total = karya.length;
  const pct = total ? Math.round((selesai / total) * 100) : 0;
  const rekap = [
    { label: 'Total Karya', value: total, tag: 'Beban', icon: IoClipboardOutline, warna: 'bg-soft text-navy', to: RUTE.juri.antrean },
    { label: 'Selesai', value: selesai, tag: `${pct}%`, icon: IoCheckmarkCircleOutline, warna: 'bg-emerald-50 text-emerald-700', to: RUTE.juri.riwayat },
    { label: 'Belum Nilai', value: total - selesai, tag: 'Wajib', icon: IoTimeOutline, warna: 'bg-orange-50 text-orange-700', to: RUTE.juri.antrean },
  ];
  const tglPengumuman = tugasAktif.filter((x) => x.status !== 'selesai' && x.pengumuman).map((x) => x.pengumuman).sort()[0];
  const tenggat = tglPengumuman
    ? (() => {
        const d = new Date(tglPengumuman);
        const hari = Math.ceil((d.getTime() - Date.now()) / 86400000);
        return { tanggal: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' }), badge: hari < 0 ? 'Lewat' : hari === 0 ? 'Hari Ini' : `${hari} Hari Lagi` };
      })()
    : null;
  const grup = new Map();
  for (const t of tugasAktif) grup.set(t.idLomba, [...(grup.get(t.idLomba) ?? []), t]);
  const lombas = [...grup.entries()].map(([idLomba, daftar]) => {
    const t0 = daftar[0];
    const milik = karya.filter((k) => k.idLomba === idLomba);
    const done = milik.filter((k) => k.final).length;
    const sains = SAINS.test(`${t0.lomba} ${t0.kategori}`);
    const rubrikSiap = daftar.every((d) => d.rubrikTerkunci);
    return { idLomba, t0, daftar, done, total: milik.length, sains, rubrikSiap };
  });
  const q = cari.trim().toLowerCase();
  const tampil = lombas.filter((l) => (aktif === 'semua' || String(l.idLomba) === aktif) && (!q || [l.t0.lomba, l.t0.kategori, ...l.daftar.map((d) => d.bidang), l.t0.jenjang.join(' ')].join(' ').toLowerCase().includes(q)));

  const jawab = async (p, bersedia) => {
    let alasan = '';
    if (bersedia) {
      if (!(await a.konfirmasi('Bersedia menjadi juri?', `Anda akan menilai ${p.bidang} — ${p.lomba} pada jadwal penjurian ${rentangPenjurian(p)}. Karya akan muncul di menu Antrean.`, 'Saya Bersedia'))) return;
    } else {
      const d = await a.formAlert('Tidak Bersedia', [{ name: 'alasan', type: 'textarea', label: 'Alasan', placeholder: 'Mis. bentrok jadwal / di luar bidang keahlian' }], 'Kirim', (v) => ((v.alasan ?? '').trim().length < 5 ? 'Tuliskan alasan minimal 5 karakter.' : ''));
      if (!d) return;
      alasan = d.alasan.trim();
    }
    const r = await a.jalankan('Mengirim jawaban...', () => tanggapiPenugasan(p.idPenugasan, bersedia, alasan), bersedia ? 'Terima kasih, Anda terdaftar sebagai juri bidang ini.' : 'Jawaban dikirim ke admin.');
    if (r) muat();
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-primary p-6 text-white sm:p-8">
          <i className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-secondary/40 blur-3xl" />
          <div className="relative flex items-start gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-white/15 text-2xl font-bold">{inisialJuri(akun?.nama ?? 'J')}</span>
            <div className="min-w-0">
              <h2 className="text-2xl font-extrabold">{akun?.nama || 'Dewan Juri'}</h2>
              <b className="block text-gold">{akun?.peran || 'Dewan Juri'}</b>
              <p className="text-sm text-white/75">ID: {akun?.nomor || '-'} • {[akun?.instansi, akun?.bidangKeahlian].filter(Boolean).join(' • ') || 'Dewan Juri SIKARYA'}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {akun?.paktaDisetujui ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 px-3 py-1 text-xs font-semibold"><IoShieldCheckmarkOutline /> Pakta Integritas Aktif</span>
                  : <button type="button" onClick={() => a.pastikanPakta().then((ok) => ok && muatUlang())} className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-950"><IoShieldCheckmarkOutline /> Setujui Pakta Integritas</button>}
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">TA {tahunAjaran}</span>
              </div>
            </div>
          </div>
        </section>
        <div className="grid grid-cols-3 gap-3">
          {rekap.map((r) => (
            <button key={r.label} type="button" onClick={() => navigate(r.to)} className="ui-press flex flex-col justify-between rounded-2xl border border-line-soft bg-white p-4 text-left shadow-sm hover:border-navy/30">
              <span className={cx('grid size-10 place-items-center rounded-xl', r.warna)}><r.icon className="size-5" /></span>
              <div className="mt-3"><b className="block text-3xl text-ink">{r.value}</b><small className="text-xs text-muted">{r.label}</small></div>
              <small className="mt-1 text-[11px] font-bold text-subtle uppercase">{r.tag}</small>
            </button>
          ))}
        </div>
      </div>

      {permintaan.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2"><h2 className="text-lg font-bold text-ink">Permintaan Menjadi Juri</h2><Pill tone="amber">{permintaan.length} menunggu jawaban</Pill></div>
          <div className="grid gap-4 2xl:grid-cols-2">
            {permintaan.map((p) => (
              <Card key={p.idPenugasan} as="article" className="space-y-3 border-amber-200">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-subtle uppercase"><IoRibbonOutline className="text-navy" /> {p.lomba}</span>
                <h3 className="text-lg font-bold text-ink">{p.bidang}</h3>
                {p.deskripsiBidang && <p className="text-sm text-muted">{p.deskripsiBidang}</p>}
                <ul className="space-y-1 text-sm text-muted">
                  <li className="flex items-center gap-2"><IoCalendarOutline className="text-navy" /> Penjurian: <b className="text-ink">{rentangPenjurian(p)}</b></li>
                  {p.jenjang.length > 0 && <li className="flex items-center gap-2"><IoSchoolOutline className="text-navy" /> Jenjang {p.jenjang.join(' / ')}</li>}
                  {p.diminta && <li className="flex items-center gap-2"><IoTimeOutline className="text-navy" /> Diminta {fmtTanggal(p.diminta)}</li>}
                </ul>
                <div className="flex justify-end gap-2 border-t border-line-soft pt-3">
                  <Button variant="danger" size="sm" icon={IoCloseCircleOutline} onClick={() => jawab(p, false)}>Tidak Bersedia</Button>
                  <Button size="sm" icon={IoCheckmarkCircle} onClick={() => jawab(p, true)}>Bersedia</Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-ink">Cabang Lomba Ditugaskan <small className="text-sm font-medium text-muted">• {lombas.length} aktif</small></h2>
            {lombas.length > 0 && <KotakCari value={cari} onChange={setCari} placeholder="Cari lomba, bidang, atau jenjang" className="w-full max-w-xs" />}
          </div>
          {lombas.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {[{ key: 'semua', label: 'Semua Lomba' }, ...lombas.map((l) => ({ key: String(l.idLomba), label: l.t0.lomba.length > 28 ? `${l.t0.lomba.slice(0, 26)}…` : l.t0.lomba }))].map((f) => (
                <button key={f.key} type="button" onClick={() => setAktif(f.key)} className={cx('ui-press rounded-full px-4 py-1.5 text-sm font-semibold', aktif === f.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft')}>{f.label}</button>
              ))}
            </div>
          )}
          {tugas === null ? (
            <Kerangka baris={2} />
          ) : !lombas.length ? (
            <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">{permintaan.length ? 'Jawab permintaan di atas untuk mulai menilai.' : 'Belum ada lomba yang ditugaskan kepada Anda. Hubungi admin SIKARYA.'}</p>
          ) : !tampil.length ? (
            <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">Tidak ada lomba yang cocok dengan "{cari}".</p>
          ) : (
            <div className="grid gap-4 2xl:grid-cols-2">
              {tampil.map((l) => {
                const persen = l.total ? Math.round((l.done / l.total) * 100) : 0;
                const Ikon = l.sains ? IoFlaskOutline : IoColorPaletteOutline;
                return (
                  <Card key={l.idLomba} as="article" className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <Pill tone="blue" icon={Ikon}>{l.t0.kategori || 'Lomba'}</Pill>
                      <Pill tone="green">{STATUS_LOMBA[l.t0.status] ?? 'Penjurian'}</Pill>
                    </div>
                    <h3 className="text-lg font-bold text-ink">{l.t0.lomba}</h3>
                    <div className="space-y-1 text-sm text-muted">
                      <p className="flex items-center gap-2"><IoSchoolOutline className="text-navy" /> {l.t0.jenjang.length ? `Jenjang ${l.t0.jenjang.join(' / ')}` : 'Semua jenjang'}</p>
                      <p className="flex items-center gap-2"><IoCalendarOutline className="text-navy" /> Penjurian: {rentangPenjurian(l.t0)}</p>
                      <p className="flex items-center gap-2"><IoHammerOutline className="text-navy" /> Bidang: {l.daftar.map((d) => d.bidang).join(', ')}</p>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs"><span className="text-muted">{l.total ? `Sisa ${l.total - l.done} karya` : 'Belum ada karya valid'}</span><b className="text-ink">{l.done}/{l.total}</b></div>
                      <i className="block h-2 overflow-hidden rounded-full bg-surface"><i className="block h-full rounded-full bg-emerald-500" style={{ width: `${persen}%` }} /></i>
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                      <Pill tone={l.rubrikSiap ? 'green' : 'orange'}>{l.rubrikSiap ? 'Rubrik Siap' : 'Menunggu Rubrik'}</Pill>
                      <Button size="sm" icon={IoPlayCircleOutline} onClick={() => navigate(`${RUTE.juri.antrean}?lomba=${l.idLomba}`)}>Mulai Menilai</Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
        <aside className="space-y-4">
          {tenggat && (
            <button type="button" onClick={a.bukaJadwal} className="ui-press flex w-full items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left">
              <IoAlarmOutline className="size-7 shrink-0 text-amber-700" />
              <span className="min-w-0 flex-1"><b className="block text-amber-950">Jadwal Pengumuman Hasil</b><small className="text-sm text-amber-900">Selesaikan dan kunci semua nilai sebelum <b>{tenggat.tanggal}</b>.</small></span>
              <Pill tone="amber">{tenggat.badge}</Pill>
            </button>
          )}
          <PengumumanTerbaru ke={RUTE.juri.pengumuman} />
          <Card className="space-y-2">
            <b className="text-ink">Dokumen Juri</b>
            {[['panduan-rubrik', 'Panduan Rubrik Penilaian'], ['pakta', 'Pakta Integritas'], ['sk', 'SK Penugasan Dewan Juri']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => a.bukaDokumen(k)} className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-ink hover:bg-surface">{l}<span className="text-xs text-navy">Buka</span></button>
            ))}
          </Card>
        </aside>
      </div>
    </div>
  );
}
