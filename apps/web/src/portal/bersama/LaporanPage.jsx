/*
  Laporan Prestasi (versi mobile: LaporanPrestasi.vue) — dipakai admin (/admin/laporan) & pimpinan (/pimpinan/laporan).
*/
import { useCallback, useEffect, useState } from 'react';
import { IoDownloadOutline, IoFlagOutline, IoPeopleOutline, IoSchoolOutline, IoTrendingDownOutline, IoTrophyOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { INPUT, Status } from '../ui.jsx';
import { ambilLaporan, deretTren, perubahanTren } from '@sikarya/services/laporanService';
import { buatCsv, unduhBerkas } from '@sikarya/services/pimpinanService';
import { PesanError } from '@sikarya/lib/supabase';

const lebar = (v, maks) => `${maks ? Math.max(2, Math.round((v / maks) * 100)) : 0}%`;
const simbol = (d) => (d > 0 ? '▲' : d < 0 ? '▼' : '=');
const warnaArah = (d) => (d > 0 ? 'text-emerald-700' : d < 0 ? 'text-red-700' : 'text-muted');
const NADA_PERINGKAT = { 1: 'bg-amber-400 text-amber-950', 2: 'bg-slate-300 text-slate-800', 3: 'bg-orange-300 text-orange-950' };

function Judul({ judul, sub, onCsv }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-ink">{judul}</h2>
        <p className="text-sm text-muted">{sub}</p>
      </div>
      <Button variant="outline" size="sm" icon={IoDownloadOutline} onClick={onCsv}>CSV</Button>
    </div>
  );
}

export default function LaporanPage() {
  const [data, setData] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [galat, setGalat] = useState('');
  const [tahun, setTahun] = useState(null);
  const [kategori, setKategori] = useState(null);
  const [sekolahPilih, setSekolahPilih] = useState(null);
  const [modeTren, setModeTren] = useState('kategori');
  const [namaTren, setNamaTren] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat('');
    try {
      setData(await ambilLaporan(tahun, kategori));
    } catch (e) {
      setGalat(e instanceof PesanError ? e.message : 'Gagal memuat laporan.');
    } finally {
      setMemuat(false);
    }
  }, [tahun, kategori]);
  useEffect(() => {
    muat();
  }, [muat]);

  const cakupan = `Data ${tahun ? `tahun ${tahun}` : 'semua tahun'} • ${kategori ?? 'semua kategori'}. Lomba draf tidak dihitung; juara dihitung setelah hasil diumumkan.`;
  const sekolahJuara = (data?.sekolah ?? []).filter((s) => s.juara > 0);
  const maksJuara = Math.max(0, ...sekolahJuara.map((s) => s.juara));
  const sekolahTerpilih = data?.sekolah.find((s) => s.id === sekolahPilih) ?? null;
  const juaraTampil = (data?.juara ?? []).filter((j) => !sekolahPilih || j.idSekolah === sekolahPilih);
  const g = new Map();
  for (const j of juaraTampil) g.set(j.kategori, [...(g.get(j.kategori) ?? []), j]);
  const juaraPerKategori = [...g.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(([kat, daftar]) => ({ kategori: kat, daftar }));
  const titikTren = (modeTren === 'kategori' ? data?.trenKategori : data?.trenBidang) ?? [];
  const namaTrenList = [...new Set(titikTren.map((t) => t.nama))].sort();
  const deret = deretTren(titikTren, namaTren);
  const maksDeret = Math.max(0, ...deret.map((d) => d.peserta));
  const perubahan = perubahanTren(titikTren);
  const turun = perubahan.filter((p) => (p.selisih ?? 0) < 0).map((p) => p.nama);

  const akhiran = () => `${tahun ?? 'semua-tahun'}${kategori ? '-' + kategori.replace(/\W+/g, '-') : ''}`;
  const unduhSekolah = () =>
    unduhBerkas(
      buatCsv([
        ['Peringkat', 'Sekolah', 'Jenjang', 'Pendaftaran', 'Juara 1', 'Juara 2', 'Juara 3', 'Total Juara', 'Kategori Juara'],
        ...(data?.sekolah ?? []).map((s, i) => [i + 1, s.nama, s.jenjang, s.peserta, s.emas, s.perak, s.perunggu, s.juara, s.kategoriJuara.join(', ')]),
      ]),
      `sekolah-berprestasi-${akhiran()}.csv`
    );
  const unduhJuara = () =>
    unduhBerkas(
      buatCsv([['Tahun', 'Kategori', 'Lomba', 'Bidang', 'Peringkat', 'Nama Siswa', 'Sekolah', 'Nilai'], ...juaraTampil.map((j) => [j.tahun, j.kategori, j.lomba, j.bidang, j.peringkat, j.siswa, j.sekolah, j.nilai])]),
      `daftar-juara-${akhiran()}.csv`
    );
  const unduhTren = () =>
    unduhBerkas(
      buatCsv([['Tahun', modeTren === 'kategori' ? 'Kategori' : 'Bidang', 'Pendaftaran', 'Jumlah Sekolah'], ...titikTren.map((t) => [t.tahun, t.nama, t.peserta, t.sekolah])]),
      `tren-peserta-per-${modeTren}.csv`
    );

  return (
    <div className="space-y-6">
      {/* Filter */}
      <Card className="flex flex-wrap items-end gap-4">
        <label className="w-44">
          <span className="text-sm font-semibold text-ink">Tahun</span>
          <select className={cx(INPUT, 'mt-1.5')} value={tahun ?? ''} onChange={(e) => setTahun(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Semua tahun</option>
            {(data?.pilihanTahun ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="min-w-56 flex-1">
          <span className="text-sm font-semibold text-ink">Kategori lomba</span>
          <select className={cx(INPUT, 'mt-1.5')} value={kategori ?? ''} onChange={(e) => setKategori(e.target.value || null)}>
            <option value="">Semua kategori</option>
            {(data?.pilihanKategori ?? []).map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </label>
        <p className="w-full text-xs text-subtle">{cakupan}</p>
      </Card>

      <Status memuat={memuat} galat={galat} kosong={!data} ulang={muat}>
        {data && (
          <div className={cx('space-y-6 transition-opacity', memuat && 'opacity-60')}>
            <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                [data.ringkasan.peserta, 'Pendaftaran', IoFlagOutline, 'blue'],
                [data.ringkasan.siswa, 'Siswa', IoPeopleOutline, 'sky'],
                [data.ringkasan.sekolah, 'Sekolah', IoSchoolOutline, 'purple'],
                [data.ringkasan.juara, 'Juara 1–3', IoTrophyOutline, 'amber'],
              ].map(([v, l, Ikon, tone]) => (
                <Card key={l} className="flex items-center gap-3">
                  <Pill tone={tone} className="grid size-11 place-items-center rounded-xl p-0"><Ikon className="size-6" /></Pill>
                  <div><b className="block text-2xl font-bold text-ink">{v}</b><small className="text-xs text-muted">{l}</small></div>
                </Card>
              ))}
            </section>

            <div className="grid gap-6 xl:grid-cols-2">
              {/* 1. Sekolah berprestasi */}
              <Card className="space-y-4">
                <Judul judul="Sekolah Berprestasi" sub="Jumlah juara 1–3 per sekolah. Klik sekolah untuk melihat juaranya." onCsv={unduhSekolah} />
                {!sekolahJuara.length ? (
                  <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">Belum ada juara pada pilihan ini.</p>
                ) : (
                  <ol className="space-y-2">
                    {sekolahJuara.slice(0, 10).map((s, i) => (
                      <li key={s.id}>
                        <button type="button" onClick={() => setSekolahPilih(sekolahPilih === s.id ? null : s.id)}
                          className={cx('flex w-full items-start gap-3 rounded-xl p-2 text-left hover:bg-surface', sekolahPilih === s.id && 'bg-soft/60 ring-1 ring-navy/20')}>
                          <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold', NADA_PERINGKAT[i + 1] ?? 'bg-surface text-muted')}>{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2"><b className="truncate text-sm text-ink">{s.nama}</b><span className="shrink-0 text-xs font-bold text-navy">{s.juara} juara</span></div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface" title={`${s.nama}: ${s.juara} juara`}><i className="block h-full rounded-full bg-navy" style={{ width: lebar(s.juara, maksJuara) }} /></div>
                            <small className="mt-1 block text-xs text-subtle">Juara 1: {s.emas} • Juara 2: {s.perak} • Juara 3: {s.perunggu} • {s.peserta} pendaftaran</small>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>

              {/* 2. Daftar juara */}
              <Card className="space-y-4">
                <Judul judul="Daftar Juara" sub="Cari juara berdasarkan sekolah, dikelompokkan per kategori lomba." onCsv={unduhJuara} />
                <select className={INPUT} value={sekolahPilih ?? ''} onChange={(e) => setSekolahPilih(e.target.value ? Number(e.target.value) : null)}>
                  <option value="">Semua sekolah</option>
                  {data.sekolah.map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.juara} juara)</option>)}
                </select>
                {sekolahTerpilih && (
                  <p className="rounded-xl bg-soft/50 p-3 text-sm">
                    <b>{sekolahTerpilih.nama}</b>{' '}
                    {sekolahTerpilih.juara ? `menang di kategori: ${sekolahTerpilih.kategoriJuara.join(', ')}.` : `belum meraih juara (${sekolahTerpilih.peserta} pendaftaran).`}
                  </p>
                )}
                {!juaraTampil.length && <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">Tidak ada juara untuk pilihan ini.</p>}
                <div className="max-h-[520px] space-y-4 overflow-y-auto pr-1">
                  {juaraPerKategori.map((k) => (
                    <div key={k.kategori}>
                      <h3 className="mb-1.5 flex items-center gap-2 text-sm font-bold text-ink">{k.kategori} <Pill tone="gray">{k.daftar.length}</Pill></h3>
                      <ul className="divide-y divide-line-soft rounded-xl border border-line-soft">
                        {k.daftar.map((j, i) => (
                          <li key={i} className="flex items-center gap-3 px-3 py-2">
                            <span className={cx('grid size-7 shrink-0 place-items-center rounded-lg text-xs font-bold', NADA_PERINGKAT[j.peringkat] ?? 'bg-surface text-muted')}>{j.peringkat}</span>
                            <div className="min-w-0 flex-1">
                              <b className="block truncate text-sm text-ink">{j.siswa}</b>
                              <small className="block truncate text-xs text-muted">{j.bidang} • {j.lomba} • {j.tahun}</small>
                              {!sekolahPilih && <small className="block truncate text-xs text-subtle">{j.sekolah}</small>}
                            </div>
                            {j.nilai !== null && <em className="text-sm font-bold text-navy not-italic">{j.nilai}</em>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* 3. Tren */}
            <Card className="space-y-5">
              <Judul judul="Tren Peserta per Tahun" sub={`Naik/turunnya pendaftaran tiap ${modeTren === 'kategori' ? 'kategori' : 'bidang'} lomba (semua tahun).`} onCsv={unduhTren} />
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex gap-1 rounded-xl bg-surface p-1">
                  {[['kategori', 'Per kategori'], ['bidang', 'Per bidang']].map(([m, l]) => (
                    <button key={m} type="button" onClick={() => { setModeTren(m); setNamaTren(null); }}
                      className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold', modeTren === m ? 'bg-white text-navy shadow-sm' : 'text-muted')}>{l}</button>
                  ))}
                </div>
                <select className={cx(INPUT, 'max-w-xs')} value={namaTren ?? ''} onChange={(e) => setNamaTren(e.target.value || null)}>
                  <option value="">Semua {modeTren === 'kategori' ? 'kategori' : 'bidang'} (total)</option>
                  {namaTrenList.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </div>
              {!deret.length ? (
                <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">Belum ada data peserta.</p>
              ) : (
                <div className="flex h-56 items-end gap-3 overflow-x-auto rounded-xl bg-surface/60 px-4 pt-4 pb-2" aria-label={`Jumlah pendaftaran per tahun: ${deret.map((d) => `${d.tahun} ${d.peserta}`).join(', ')}`}>
                  {deret.map((d, i) => (
                    <div key={d.tahun} className="flex h-full min-w-14 flex-1 flex-col items-center justify-end gap-1" title={`${d.tahun}: ${d.peserta} pendaftaran`}>
                      <span className="text-xs font-bold text-ink">{d.peserta}</span>
                      <div className="flex w-full max-w-12 flex-1 items-end"><i className="block w-full rounded-t-lg bg-navy" style={{ height: lebar(d.peserta, maksDeret) }} /></div>
                      <span className="text-xs font-semibold text-muted">{d.tahun}</span>
                      <small className={cx('h-4 text-[11px] font-bold', i > 0 && warnaArah(d.peserta - deret[i - 1].peserta))}>
                        {i > 0 && `${simbol(d.peserta - deret[i - 1].peserta)} ${Math.abs(d.peserta - deret[i - 1].peserta)}`}
                      </small>
                    </div>
                  ))}
                </div>
              )}
              {perubahan.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-line-soft">
                  <table className="w-full text-sm">
                    <thead className="bg-surface text-left text-xs font-bold tracking-wide text-subtle uppercase">
                      <tr><th className="px-3 py-2">{modeTren === 'kategori' ? 'Kategori' : 'Bidang'}</th><th className="px-3 py-2">Terakhir</th><th className="px-3 py-2">Sebelumnya</th><th className="px-3 py-2">Perubahan</th></tr>
                    </thead>
                    <tbody className="divide-y divide-line-soft">
                      {perubahan.map((p) => (
                        <tr key={p.nama}>
                          <td className="px-3 py-2 font-semibold text-ink">{p.nama}</td>
                          <td className="px-3 py-2">{p.peserta} <small className="text-subtle">({p.tahun})</small></td>
                          <td className="px-3 py-2">{p.pesertaSebelum ?? '–'}{p.tahunSebelum && <small className="text-subtle"> ({p.tahunSebelum})</small>}</td>
                          <td className={cx('px-3 py-2 font-bold', p.selisih !== null && warnaArah(p.selisih))}>
                            {p.selisih !== null ? <>{simbol(p.selisih)} {Math.abs(p.selisih)}{p.persen !== null && <small className="font-normal"> ({p.persen}%)</small>}</> : <Pill tone="blue">Baru</Pill>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {turun.length > 0 && (
                <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  <IoTrendingDownOutline className="mt-0.5 size-5 shrink-0" />
                  <span>Pendaftaran turun pada: <b>{turun.join(', ')}</b>. Pertimbangkan promosi lebih luas, atau evaluasi apakah bidang tersebut tetap diadakan.</span>
                </p>
              )}
            </Card>
          </div>
        )}
      </Status>
    </div>
  );
}
