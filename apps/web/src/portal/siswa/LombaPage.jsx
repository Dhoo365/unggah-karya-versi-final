/*
  Siswa › Lomba (versi mobile: SiswaLombaPage.vue)  —  /siswa/lomba
  Katalog lomba; siswa memilih lomba & bidang sebelum membuka formulir unggah karya.
*/
import { useState } from 'react';
import { IoCalendarOutline, IoChevronForwardOutline, IoLayersOutline } from 'react-icons/io5';
import { Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { KotakCari, Status, useData } from '../ui.jsx';
import DetailLomba, { keadaanLomba } from './DetailLomba.jsx';
import { ambilDaftarLomba, ambilKaryaSaya } from '@sikarya/services/siswaService';
import { fmtTanggal } from '@sikarya/lib/tanggal';

const SARINGAN = [
  { key: 'semua', label: 'Semua' },
  { key: 'dibuka', label: 'Dibuka' },
  { key: 'segera', label: 'Segera Dibuka' },
  { key: 'ikut', label: 'Sudah Saya Ikuti' },
];

export default function LombaPage() {
  const { akun } = useAkun();
  const { data, memuat, galat, muatUlang } = useData(async () => {
    const [lomba, karya] = await Promise.all([ambilDaftarLomba(), ambilKaryaSaya().catch(() => [])]);
    return { lomba, karya };
  }, []);
  const [cari, setCari] = useState('');
  const [saring, setSaring] = useState('semua');
  const [dipilih, setDipilih] = useState(null);

  const karya = data?.karya ?? [];
  const kartu = (data?.lomba ?? []).map((l) => {
    const k = keadaanLomba(l, akun, karya);
    const status = k.ikut ? ['Sudah Anda ikuti', 'green'] : k.belumBuka ? ['Segera dibuka', 'gray'] : k.ditutup ? ['Pendaftaran ditutup', 'gray'] : !k.cocok ? ['Bukan jenjang Anda', 'gray'] : ['Dibuka', 'blue'];
    return { data: l, ...k, status };
  });
  const q = cari.trim().toLowerCase();
  const cocokCari = (l) => !q || [l.data.nama, l.data.kategori, l.data.deskripsi, ...l.data.bidang.map((b) => b.nama)].some((x) => (x ?? '').toLowerCase().includes(q));
  const lolos = (l, s) => (s === 'semua' ? true : s === 'dibuka' ? !l.belumBuka && !l.ditutup : s === 'segera' ? l.belumBuka : l.ikut);
  const peringkat = (l) => (l.status[1] === 'blue' ? 0 : l.ikut ? 1 : l.belumBuka ? 2 : 3);
  const tampil = kartu.filter((l) => cocokCari(l) && lolos(l, saring)).sort((x, y) => peringkat(x) - peringkat(y) || (x.data.batas ?? '').localeCompare(y.data.batas ?? ''));
  const jumlah = Object.fromEntries(SARINGAN.map((s) => [s.key, kartu.filter((l) => cocokCari(l) && lolos(l, s.key)).length]));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-ink">Pilih Lomba yang Ingin Diikuti</h2>
        <p className="text-sm text-muted">Klik kartu lomba untuk melihat ketentuan, jadwal, dan bidang, lalu tekan <b className="text-ink">Daftar</b> pada bidang pilihan Anda.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={cari} onChange={setCari} placeholder="Cari nama lomba, kategori, atau bidang..." className="min-w-64 flex-1" />
      </div>
      <div className="flex flex-wrap gap-2">
        {SARINGAN.map((s) => (
          <button key={s.key} type="button" aria-selected={saring === s.key} onClick={() => setSaring(s.key)}
            className={cx('ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold', saring === s.key ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted hover:text-ink')}>
            {s.label} <span className={cx('rounded-full px-1.5 text-xs', saring === s.key ? 'bg-white/20' : 'bg-soft text-navy')}>{jumlah[s.key] ?? 0}</span>
          </button>
        ))}
      </div>
      <Status memuat={memuat} galat={galat} kosong={!data} ulang={muatUlang}>
        {!tampil.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">
            {q ? `Tidak ada lomba yang cocok dengan “${cari.trim()}”.` : saring === 'ikut' ? 'Anda belum mengikuti lomba apa pun.' : 'Belum ada lomba pada pilihan ini.'}
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {tampil.map((l) => (
              <button key={l.data.id} type="button" onClick={() => setDipilih(l.data)} aria-label={`Lihat lomba ${l.data.nama}`}
                className={cx('ui-press flex flex-col gap-3 rounded-2xl border bg-white p-5 text-left shadow-sm hover:shadow-md', l.status[1] === 'blue' ? 'border-line-soft hover:border-navy/30' : 'border-line-soft opacity-90')}>
                <div className="flex items-center justify-between gap-2">
                  <Pill tone="gray">{l.data.kategori || 'Lomba'}</Pill>
                  <Pill tone={l.status[1]}>{l.status[0]}</Pill>
                </div>
                <div className="flex gap-3">
                  {l.data.poster ? <img src={l.data.poster} alt="" className="size-16 shrink-0 rounded-xl object-cover" /> : <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-soft text-navy"><IoLayersOutline className="size-7" /></span>}
                  <div className="min-w-0">
                    <h3 className="font-bold text-ink">{l.data.nama}</h3>
                    {l.data.deskripsi && <p className="line-clamp-2 text-sm text-muted">{l.data.deskripsi}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">{l.data.bidang.map((b) => <Pill key={b.id} tone={l.sudahKirim(b.id) ? 'green' : 'blue'}>{b.nama}</Pill>)}</div>
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line-soft pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-muted"><IoCalendarOutline /> {l.belumBuka ? `Dibuka ${fmtTanggal(l.data.mulai)}` : `Batas unggah ${fmtTanggal(l.data.jadwal.batasUnggah || l.data.batas)}`}</span>
                  <span className="inline-flex items-center font-bold text-navy">{l.ikut ? 'Lihat' : 'Lihat & Daftar'} <IoChevronForwardOutline /></span>
                </div>
              </button>
            ))}
          </div>
        )}
      </Status>
      <DetailLomba lomba={dipilih} akun={akun} karya={karya} onClose={() => setDipilih(null)} />
    </div>
  );
}
