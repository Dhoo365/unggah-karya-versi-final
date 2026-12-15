/*
  Guru › Data Siswa (versi mobile: GuruDataSiswa.vue)  —  /guru/siswa
  Daftar siswa sekolah + panel kelola status, revisi data, dan audit trail.
*/
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoCheckmarkCircle,
  IoCreateOutline,
  IoDocumentTextOutline,
  IoPersonOutline,
  IoSaveOutline,
  IoSchoolOutline,
  IoTimeOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { AREA, INPUT, Isian, Kerangka, KotakCari } from '../ui.jsx';
import { useGuru } from './aksiGuru.js';
import { ubahStatusSiswa, ambilDataSiswa, ambilRiwayatStatus, revisiDataSiswa } from '@sikarya/services/guruService';

export const LABEL_STATUS = { aktif: 'Aktif', lulus: 'Lulus', nonaktif: 'Pindah', ditangguhkan: 'Ditangguhkan' };
export const TONE_STATUS = { aktif: 'green', lulus: 'blue', nonaktif: 'gray', ditangguhkan: 'amber' };
const LABEL_AUDIT = { aktif: 'Aktif', lulus: 'Lulus', nonaktif: 'Pindah / Non-Aktif', ditangguhkan: 'Ditangguhkan', menunggu: 'Menunggu', perbaikan: 'Perlu Perbaikan', ditolak: 'Ditolak' };
export const OPSI_STATUS = [
  { value: 'aktif', title: 'Aktif', desc: 'Dapat mengajukan karya & mengikuti lomba' },
  { value: 'lulus', title: 'Lulus', desc: 'Telah menyelesaikan masa studi di sekolah ini' },
  { value: 'nonaktif', title: 'Tidak Aktif / Pindah', desc: 'Mutasi ke luar daerah atau non-aktif' },
];
const JENJANG = ['SMA', 'SMK', 'SLB'];
const inisial = (n) => n.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

/** Baris audit dari database → teks timeline. */
export function teksRiwayat(r) {
  const d = new Date(r.waktu);
  return {
    id: r.id,
    tanggal: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' }),
    jam: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA',
    verifikasi: r.jenis === 'verifikasi_akun',
    teks:
      r.jenis === 'ubah_data'
        ? 'Data siswa direvisi'
        : r.jenis === 'verifikasi_akun'
          ? `Akun ${r.statusBaru === 'aktif' ? 'disetujui' : LABEL_AUDIT[r.statusBaru]?.toLowerCase() ?? r.statusBaru}`
          : `Status diubah dari ${LABEL_AUDIT[r.statusLama ?? ''] ?? r.statusLama} ke ${LABEL_AUDIT[r.statusBaru] ?? r.statusBaru}`,
    oleh: r.oleh,
    catatan: r.catatan,
  };
}

export function Timeline({ riwayat }) {
  if (!riwayat.length) return <p className="rounded-xl bg-surface p-4 text-sm text-muted">Belum ada riwayat perubahan.</p>;
  return (
    <ol className="relative space-y-4 border-l-2 border-line-soft pl-5">
      {riwayat.map((r) => (
        <li key={r.id} className="relative">
          <i className={cx('absolute top-1 -left-[27px] size-3 rounded-full ring-4 ring-white', r.verifikasi ? 'bg-primary' : 'bg-navy')} />
          <small className="text-xs text-subtle">{r.tanggal} • {r.jam}</small>
          <b className="block text-sm text-ink">{r.teks}</b>
          <small className="flex items-center gap-1 text-xs text-muted"><IoPersonOutline /> Oleh: {r.oleh}</small>
          {r.catatan && <p className="mt-1 rounded-lg bg-surface px-2 py-1 text-xs text-muted">Catatan: "{r.catatan}"</p>}
        </li>
      ))}
    </ol>
  );
}

export default function DataSiswaPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const sekolah = akun?.sekolah || 'Sekolah Anda';
  const [siswa, setSiswa] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [query, setQuery] = useState('');
  const [aktif, setAktif] = useState('semua');
  const [fokus, setFokus] = useState('');
  const [riwayat, setRiwayat] = useState([]);
  const [status, setStatus] = useState('aktif');
  const [catatan, setCatatan] = useState('');
  const [galatCatatan, setGalatCatatan] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);
  const [revisi, setRevisi] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const data = await ambilDataSiswa();
      setSiswa(data);
      setFokus((f) => (data.some((s) => s.nisn === f) ? f : data[0]?.nisn ?? ''));
      return data;
    } catch (e) {
      console.error(e);
      a.toast('Gagal memuat data siswa. Pastikan akun guru Anda sudah disetujui.', 'danger');
      return null;
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const detail = siswa.find((s) => s.nisn === fokus) ?? null;
  const muatRiwayat = async (s) => {
    if (!s) return setRiwayat([]);
    try {
      setRiwayat((await ambilRiwayatStatus(s.id)).map(teksRiwayat));
    } catch (e) {
      console.error(e);
    }
  };
  useEffect(() => {
    setStatus(detail?.status ?? 'aktif');
    setCatatan('');
    setGalatCatatan('');
    muatRiwayat(detail);
  }, [detail?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const filters = [
    { key: 'semua', label: 'Semua', count: siswa.length },
    { key: 'aktif', label: 'Siswa Aktif', count: siswa.filter((s) => s.status === 'aktif').length },
    { key: 'lulus', label: 'Siswa Lulus', count: siswa.filter((s) => s.status === 'lulus').length },
  ];
  const q = query.trim().toLowerCase();
  const tampil = siswa.filter((s) => (aktif === 'semua' || s.status === aktif) && (!q || s.nama.toLowerCase().includes(q) || s.nisn.includes(q)));
  const adaPerubahan = !!detail && (status !== detail.status || catatan.trim() !== '');

  const pilih = async (s) => {
    if (s.nisn === fokus) return;
    if (adaPerubahan && !(await a.konfirmasi('Buang perubahan?', 'Perubahan status yang belum disimpan akan hilang.', 'Buang', true))) return;
    setFokus(s.nisn);
  };
  const simpan = async () => {
    const d = detail;
    if (!d || menyimpan) return;
    if (status === d.status) return a.toast('Pilih status yang berbeda dari status sekarang.', 'warning');
    if (catatan.trim().length < 5) return setGalatCatatan('Catatan wajib diisi (minimal 5 karakter) untuk audit.');
    if (!(await a.konfirmasi('Simpan perubahan status?', `${d.nama}: ${LABEL_STATUS[d.status]} → ${LABEL_STATUS[status]}. Perubahan tercatat di audit trail.`, 'Simpan'))) return;
    setMenyimpan(true);
    const r = await a.jalankan('Menyimpan status...', () => ubahStatusSiswa(d.nisn, status, catatan.trim()), 'Status siswa diperbarui.');
    setMenyimpan(false);
    if (!r) return;
    setSiswa((l) => l.map((x) => (x.id === d.id ? { ...x, status } : x)));
    setCatatan('');
    muatRiwayat(d);
  };

  const adaRevisi = revisi && (revisi.nama.trim() !== revisi.asal.nama || revisi.nisn.trim() !== revisi.asal.nisn || revisi.kelas.trim() !== revisi.asal.kelas || revisi.jenjang !== revisi.asal.jenjang);
  const tutupRevisi = async () => {
    if ((adaRevisi || revisi?.catatan.trim()) && !(await a.konfirmasi('Buang revisi?', 'Perubahan yang belum disimpan akan hilang.', 'Buang', true))) return;
    setRevisi(null);
  };
  const simpanRevisi = async () => {
    const r = revisi;
    if (!r) return;
    if (r.nama.trim().length < 3) return a.toast('Nama lengkap minimal 3 karakter.', 'warning');
    if (!/^\d{10}$/.test(r.nisn.trim())) return a.toast('NISN harus 10 digit angka.', 'warning');
    if (!r.kelas.trim()) return a.toast('Kelas wajib diisi.', 'warning');
    if (!r.jenjang) return a.toast('Pilih jenjang siswa.', 'warning');
    if (r.catatan.trim().length < 5) return a.toast('Tulis alasan revisi (minimal 5 karakter).', 'warning');
    const nisnBerubah = r.nisn.trim() !== r.asal.nisn;
    if (!(await a.konfirmasi('Simpan revisi data?', `Data ${r.asal.nama} akan diperbarui dan tercatat di riwayat.${nisnBerubah ? ' NISN baru langsung dipakai siswa untuk masuk.' : ''}`, 'Simpan'))) return;
    const hasil = await a.jalankan('Menyimpan revisi...', () => revisiDataSiswa(r.asal.id, { nama: r.nama.trim(), nisn: r.nisn.trim(), kelas: r.kelas.trim(), jenjang: r.jenjang, catatan: r.catatan.trim() }), 'Data siswa diperbarui.');
    if (!hasil) return;
    if (fokus === r.asal.nisn) setFokus(r.nisn.trim());
    setRevisi(null);
    await muat();
    muatRiwayat(siswa.find((s) => s.id === r.asal.id));
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <KotakCari value={query} onChange={setQuery} placeholder="Cari nama atau NISN siswa..." className="min-w-64 flex-1" />
        </div>
        <div className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button key={f.key} type="button" onClick={() => setAktif(f.key)}
              className={cx('ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold', aktif === f.key ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted hover:text-ink')}>
              {f.label} <span className={cx('rounded-full px-1.5 text-xs', aktif === f.key ? 'bg-white/20' : 'bg-soft text-navy')}>{f.count}</span>
            </button>
          ))}
        </div>
        {memuat && !siswa.length ? (
          <Kerangka />
        ) : !tampil.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">{siswa.length ? 'Tidak ada siswa yang cocok.' : 'Belum ada siswa terverifikasi di sekolah Anda.'}</p>
        ) : (
          <Card className="overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs font-bold tracking-wide text-subtle uppercase">
                <tr><th className="px-4 py-3">Siswa</th><th className="hidden px-4 py-3 md:table-cell">Kelas</th><th className="hidden px-4 py-3 lg:table-cell">Karya</th><th className="px-4 py-3">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {tampil.map((s) => (
                  <tr key={s.id} onClick={() => pilih(s)} className={cx('cursor-pointer', s.nisn === fokus ? 'bg-soft/60' : 'hover:bg-surface/60')}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar initials={inisial(s.nama)} size="sm" tone={s.nisn === fokus ? 'navy' : s.status === 'aktif' ? 'blue' : 'gray'} />
                        <div className="min-w-0"><b className="block truncate text-ink">{s.nama}</b><small className="text-xs text-muted">NISN {s.nisn}</small></div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-muted md:table-cell">{s.kelas || '-'}{s.jenjang && <small className="block text-xs text-subtle">{s.jenjang}</small>}</td>
                    <td className="hidden px-4 py-3 lg:table-cell">{s.jumlahKarya ? <span className="inline-flex items-center gap-1 text-amber-700"><IoTrophyOutline /> {s.jumlahKarya}</span> : <span className="text-subtle">-</span>}</td>
                    <td className="px-4 py-3"><Pill tone={TONE_STATUS[s.status]}>{LABEL_STATUS[s.status]}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>

      {/* Panel kelola */}
      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        {!detail ? (
          <Card className="p-8 text-center text-sm text-muted">Pilih siswa untuk melihat detail dan mengelola statusnya.</Card>
        ) : (
          <>
            <Card className="space-y-4">
              <div className="flex items-start gap-3">
                <Avatar initials={inisial(detail.nama)} tone="navy" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-ink">{detail.nama}</h3>
                  <small className="text-xs text-muted">NISN {detail.nisn} • {detail.kelas || '-'} • {sekolah}</small>
                </div>
                <Pill tone={TONE_STATUS[detail.status]}>{LABEL_STATUS[detail.status]}</Pill>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="soft" size="sm" icon={IoTrophyOutline} onClick={() => navigate(RUTE.guru.riwayatSiswa(detail.nisn))}>Riwayat Lomba</Button>
                <Button variant="outline" size="sm" icon={IoCreateOutline} onClick={() => setRevisi({ asal: detail, nama: detail.nama, nisn: detail.nisn, kelas: detail.kelas === '-' ? '' : detail.kelas, jenjang: detail.jenjang, catatan: '' })}>Revisi Data</Button>
              </div>
            </Card>
            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <b className="text-ink">Kelola Status</b>
                <button type="button" className="text-xs font-semibold text-navy hover:underline" onClick={() => navigate(RUTE.guru.kelolaStatus(detail.nisn))}>Halaman penuh</button>
              </div>
              <div className="space-y-2">
                {OPSI_STATUS.map((o) => (
                  <button key={o.value} type="button" onClick={() => setStatus(o.value)} aria-pressed={status === o.value}
                    className={cx('ui-press flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left', status === o.value ? 'border-navy bg-soft/50' : 'border-line-soft hover:border-line')}>
                    <span className={cx('grid size-5 shrink-0 place-items-center rounded-full border-2', status === o.value ? 'border-navy bg-navy text-white' : 'border-line')}>{status === o.value && <IoCheckmarkCircle className="size-4" />}</span>
                    <span><b className="block text-sm text-ink">{o.title}</b><small className="text-xs text-muted">{o.desc}</small></span>
                  </button>
                ))}
              </div>
              <Isian label="Catatan perubahan (wajib untuk audit)" galat={galatCatatan}>
                <textarea rows={3} className={AREA} value={catatan} placeholder="Mis. Lulus TA 2025/2026 sesuai SK kelulusan" onChange={(e) => { setCatatan(e.target.value); setGalatCatatan(''); }} />
              </Isian>
              <div className="flex gap-2">
                <Button variant="ghost" className="flex-1" disabled={!adaPerubahan} onClick={() => { setStatus(detail.status); setCatatan(''); setGalatCatatan(''); }}>Batal</Button>
                <Button className="flex-1" icon={IoSaveOutline} loading={menyimpan} disabled={!adaPerubahan} onClick={simpan}>Simpan</Button>
              </div>
            </Card>
            <Card className="space-y-3">
              <b className="flex items-center gap-2 text-ink"><IoTimeOutline className="text-navy" /> Audit Trail</b>
              <div className="max-h-80 overflow-y-auto pt-1"><Timeline riwayat={riwayat} /></div>
            </Card>
          </>
        )}
      </aside>

      <Modal open={!!revisi} onClose={tutupRevisi} title="Revisi Data Siswa" subtitle={revisi?.asal.nama} icon={IoDocumentTextOutline}
        footer={<><Button variant="ghost" onClick={tutupRevisi}>Batal</Button><Button icon={IoSaveOutline} disabled={!adaRevisi} onClick={simpanRevisi}>Simpan Revisi</Button></>}>
        {revisi && (
          <div className="space-y-4">
            <Isian label="Nama lengkap" wajib><input className={INPUT} value={revisi.nama} onChange={(e) => setRevisi({ ...revisi, nama: e.target.value })} /></Isian>
            <div className="grid gap-4 sm:grid-cols-2">
              <Isian label="NISN" wajib bantuan={revisi.nisn !== revisi.asal.nisn ? 'NISN baru langsung dipakai siswa untuk masuk.' : undefined}>
                <input inputMode="numeric" className={INPUT} value={revisi.nisn} maxLength={10} onChange={(e) => setRevisi({ ...revisi, nisn: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
              </Isian>
              <Isian label="Kelas" wajib><input className={INPUT} value={revisi.kelas} onChange={(e) => setRevisi({ ...revisi, kelas: e.target.value })} /></Isian>
            </div>
            <div>
              <span className="text-sm font-semibold text-ink">Jenjang</span>
              <div className="mt-1.5 flex gap-2">
                {JENJANG.map((j) => (
                  <button key={j} type="button" onClick={() => setRevisi({ ...revisi, jenjang: j })} className={cx('rounded-full px-4 py-1.5 text-sm font-semibold', revisi.jenjang === j ? 'bg-navy text-white' : 'bg-surface text-muted')}><IoSchoolOutline className="mr-1 inline" />{j}</button>
                ))}
              </div>
            </div>
            <Isian label="Alasan revisi" wajib><textarea rows={3} className={AREA} value={revisi.catatan} placeholder="Mis. salah ketik nama sesuai akta" onChange={(e) => setRevisi({ ...revisi, catatan: e.target.value })} /></Isian>
          </div>
        )}
      </Modal>
    </div>
  );
}
