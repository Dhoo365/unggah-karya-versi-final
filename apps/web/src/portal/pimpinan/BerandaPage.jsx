/*
  Pimpinan › Beranda Eksekutif (versi mobile: EksekutifPage.vue)  —  /pimpinan
*/
import { useState } from 'react';
import { IoDownloadOutline, IoHammerOutline, IoPersonOutline, IoRefreshOutline, IoSchoolOutline, IoTrophyOutline } from 'react-icons/io5';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { KotakCari, Status, useData } from '../ui.jsx';
import PengumumanTerbaru from '../bersama/PengumumanTerbaru.jsx';
import { ambilRingkasan, buatCsv, unduhBerkas, inisialNama } from '@sikarya/services/pimpinanService';

const salam = () => {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Makassar' }));
  return h < 11 ? 'Selamat Pagi' : h < 15 ? 'Selamat Siang' : h < 19 ? 'Selamat Sore' : 'Selamat Malam';
};

export default function BerandaPage() {
  const a = useAksi();
  const { akun } = useAkun();
  const { data, memuat, galat, muatUlang } = useData(ambilRingkasan, []);
  const [idLomba, setIdLomba] = useState(null);
  const [cari, setCari] = useState('');

  const namaLomba = new Map((data?.lomba ?? []).map((l) => [l.id, l.nama]));
  const lombaValid = idLomba !== null && namaLomba.has(idLomba) ? idLomba : null;
  const pesertaF = (data?.peserta ?? []).filter((p) => (lombaValid === null ? namaLomba.has(p.idLomba) : p.idLomba === lombaValid));
  const juriF = (data?.juri ?? []).filter((j) => (lombaValid === null ? namaLomba.has(j.idLomba) : j.idLomba === lombaValid));
  const totalPeserta = new Set(pesertaF.map((p) => p.idSiswa)).size;
  const petaS = new Map();
  for (const p of pesertaF) {
    const s = petaS.get(p.idSekolah) ?? { id: p.idSekolah, nama: p.sekolah, jenjang: p.jenjang, ids: new Set() };
    s.ids.add(p.idSiswa);
    petaS.set(p.idSekolah, s);
  }
  const sekolah = [...petaS.values()].map((s) => ({ id: s.id, nama: s.nama, jenjang: s.jenjang, siswa: s.ids.size })).sort((x, y) => y.siswa - x.siswa || x.nama.localeCompare(y.nama));
  const maks = Math.max(1, ...sekolah.map((s) => s.siswa));
  const petaJ = new Map();
  for (const j of juriF) {
    const r = petaJ.get(j.idJuri) ?? { id: j.idJuri, nama: j.nama, instansi: j.instansi, keahlian: j.keahlian, tugas: [] };
    r.tugas.push({ kunci: `${j.idLomba}-${j.bidang}`, teks: lombaValid === null ? `${namaLomba.get(j.idLomba)} — ${j.bidang}` : j.bidang, diterima: j.diterima });
    petaJ.set(j.idJuri, r);
  }
  const juri = [...petaJ.values()].sort((x, y) => x.nama.localeCompare(y.nama));
  const q = cari.trim().toLowerCase();
  const cocok = (...t) => !q || t.some((x) => (x ?? '').toLowerCase().includes(q));
  const sekolahCari = sekolah.filter((s) => cocok(s.nama, s.jenjang));
  const juriCari = juri.filter((j) => cocok(j.nama, j.instansi, j.keahlian, ...j.tugas.map((x) => x.teks)));
  const angka = [
    { label: 'Lomba', nilai: lombaValid === null ? data?.lomba.length ?? 0 : 1, icon: IoTrophyOutline },
    { label: 'Sekolah', nilai: sekolah.length, icon: IoSchoolOutline },
    { label: 'Peserta', nilai: totalPeserta, icon: IoPersonOutline },
    { label: 'Juri', nilai: juri.length, icon: IoHammerOutline },
  ];

  const sinkron = async () => {
    const r = await muatUlang();
    if (r) a.toast('Data terbaru dimuat.', 'success');
  };
  const unduhRekap = () => {
    if (!data) return;
    const judul = lombaValid === null ? 'Semua lomba' : namaLomba.get(lombaValid) ?? '';
    const baris = [
      ['REKAP LOMBA SIKARYA', judul, `Diunduh ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Makassar' })}`],
      [],
      ['Jumlah sekolah', sekolah.length], ['Jumlah peserta (siswa)', totalPeserta], ['Jumlah juri', juri.length],
      [],
      ['No', 'Sekolah', 'Jenjang', 'Jumlah Peserta'],
      ...sekolah.map((s, i) => [i + 1, s.nama, s.jenjang, s.siswa]),
      [],
      ['No', 'Nama Juri', 'Instansi', 'Keahlian', 'Tugas Menilai'],
      ...juri.map((j, i) => [i + 1, j.nama, j.instansi, j.keahlian, j.tugas.map((t) => t.teks + (t.diterima ? '' : ' (belum konfirmasi)')).join('; ')]),
    ];
    unduhBerkas(buatCsv(baris), `Rekap-Lomba-${new Date().toISOString().slice(0, 10)}.csv`);
  };

  return (
    <div className="space-y-6">
      <section className="relative flex flex-wrap items-end justify-between gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-navy-dark via-navy to-primary p-6 text-white sm:p-8">
        <i className="pointer-events-none absolute -top-20 -right-16 size-72 rounded-full bg-secondary/40 blur-3xl" />
        <div className="relative">
          <p className="text-white/75">{salam()}, Yth.</p>
          <h2 className="text-3xl font-extrabold">{akun?.nama || 'Pimpinan'}</h2>
          <p className="text-white/75">{[akun?.jabatan || 'Pimpinan', akun?.unit].filter(Boolean).join(' • ')}</p>
        </div>
        <div className="relative flex gap-2">
          <Button variant="white" icon={IoRefreshOutline} loading={memuat} onClick={sinkron}>Sinkronkan</Button>
          <Button variant="gold" icon={IoDownloadOutline} disabled={!data} onClick={unduhRekap}>Unduh Rekap (Excel)</Button>
        </div>
      </section>

      <Status memuat={memuat} galat={galat} kosong={!data} ulang={muatUlang}>
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[{ id: null, nama: 'Semua Lomba' }, ...(data?.lomba ?? [])].map((l) => (
              <button key={l.id ?? 'semua'} type="button" onClick={() => setIdLomba(l.id)} className={cx('ui-press rounded-full px-4 py-1.5 text-sm font-semibold', lombaValid === l.id ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>{l.nama}</button>
            ))}
          </div>
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {angka.map((x) => (
              <Card key={x.label} className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-2xl bg-soft text-navy"><x.icon className="size-6" /></span>
                <div><b className="block text-3xl text-ink">{x.nilai}</b><small className="text-sm text-muted">{x.label}</small></div>
              </Card>
            ))}
          </section>
          <KotakCari value={cari} onChange={setCari} placeholder="Cari sekolah atau juri..." />
          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="space-y-3">
              <div className="flex items-center justify-between"><h3 className="inline-flex items-center gap-2 font-bold text-ink"><IoSchoolOutline className="text-navy" /> Peserta per Sekolah</h3><small className="text-xs text-muted">{sekolah.length} sekolah • {totalPeserta} siswa</small></div>
              {!sekolah.length ? <p className="rounded-xl bg-surface p-4 text-sm text-muted">Belum ada peserta{lombaValid ? ' di lomba ini' : ''}.</p>
                : !sekolahCari.length ? <p className="rounded-xl bg-surface p-4 text-sm text-muted">Tidak ada sekolah yang cocok dengan “{cari}”.</p>
                  : (
                    <ol className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
                      {sekolahCari.map((s, i) => (
                        <li key={s.id} className="flex items-center gap-3">
                          <span className="w-6 text-right text-xs font-bold text-subtle">{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex justify-between gap-2 text-sm"><b className="truncate text-ink">{s.nama}</b><b className="shrink-0 text-navy">{s.siswa} siswa</b></div>
                            <i className="mt-1 block h-2 overflow-hidden rounded-full bg-surface"><i className="block h-full rounded-full bg-navy" style={{ width: `${(s.siswa / maks) * 100}%` }} /></i>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
            </Card>
            <Card className="space-y-3">
              <div className="flex items-center justify-between"><h3 className="inline-flex items-center gap-2 font-bold text-ink"><IoHammerOutline className="text-navy" /> Dewan Juri</h3><small className="text-xs text-muted">{juri.length} orang</small></div>
              {!juri.length ? <p className="rounded-xl bg-surface p-4 text-sm text-muted">Belum ada juri yang ditugaskan{lombaValid ? ' di lomba ini' : ''}.</p>
                : !juriCari.length ? <p className="rounded-xl bg-surface p-4 text-sm text-muted">Tidak ada juri yang cocok dengan “{cari}”.</p>
                  : (
                    <div className="max-h-[480px] space-y-3 overflow-y-auto pr-1">
                      {juriCari.map((j) => (
                        <div key={j.id} className="flex gap-3 rounded-xl border border-line-soft p-3">
                          <Avatar initials={inisialNama(j.nama)} size="sm" />
                          <div className="min-w-0 flex-1">
                            <b className="block text-sm text-ink">{j.nama}</b>
                            {(j.instansi || j.keahlian) && <small className="block text-xs text-muted">{[j.instansi, j.keahlian].filter(Boolean).join(' • ')}</small>}
                            <div className="mt-1 flex flex-wrap gap-1">{j.tugas.map((t) => <Pill key={t.kunci} tone={t.diterima ? 'blue' : 'amber'}>{t.teks}{!t.diterima && ' (belum konfirmasi)'}</Pill>)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
            </Card>
          </div>
          <PengumumanTerbaru ke={RUTE.pimpinan.pengumuman} />
        </div>
      </Status>
    </div>
  );
}
