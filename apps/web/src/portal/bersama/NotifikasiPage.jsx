/*
  Notifikasi semua peran (versi mobile: NotifikasiPage.vue)  —  /{peran}/notifikasi
*/
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoAlertCircleOutline,
  IoCheckmarkCircleOutline,
  IoCheckmarkDoneOutline,
  IoCloseCircleOutline,
  IoEllipsisVertical,
  IoInformationCircleOutline,
  IoNotificationsOffOutline,
  IoNotificationsOutline,
  IoRefreshOutline,
  IoTrashOutline,
} from 'react-icons/io5';
import { Dropdown } from '../../components/feedback/index.js';
import { Button, Card } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { useAkun } from '../Portal.jsx';
import { keWeb } from '../rute.js';
import { Kerangka } from '../ui.jsx';
import { ambilNotifikasi, tandaiDibaca, hapusNotifikasi, FiturBelumAktif } from '@sikarya/services/notifikasiService';

const IKON = {
  info: [IoInformationCircleOutline, 'bg-sky-50 text-sky-700'],
  sukses: [IoCheckmarkCircleOutline, 'bg-emerald-50 text-emerald-700'],
  peringatan: [IoAlertCircleOutline, 'bg-amber-50 text-amber-700'],
  bahaya: [IoCloseCircleOutline, 'bg-red-50 text-red-700'],
};
function waktuRelatif(iso) {
  const detik = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (detik < 60) return 'Baru saja';
  if (detik < 3600) return `${Math.floor(detik / 60)} menit lalu`;
  if (detik < 86400) return `${Math.floor(detik / 3600)} jam lalu`;
  if (detik < 7 * 86400) return `${Math.floor(detik / 86400)} hari lalu`;
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
/** Kelompokkan per waktu: Hari ini / Kemarin / 7 hari terakhir / Lebih lama. */
function kelompokkan(list) {
  const awal = new Date();
  awal.setHours(0, 0, 0, 0);
  const t0 = awal.getTime();
  const grup = [
    { label: 'Hari ini', isi: [], min: t0 },
    { label: 'Kemarin', isi: [], min: t0 - 86400000 },
    { label: '7 hari terakhir', isi: [], min: t0 - 7 * 86400000 },
    { label: 'Lebih lama', isi: [], min: -Infinity },
  ];
  for (const n of list) grup.find((g) => new Date(n.waktu).getTime() >= g.min).isi.push(n);
  return grup.filter((g) => g.isi.length);
}

export default function NotifikasiPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const { peran, segarkanLonceng, belumDibaca } = useAkun();
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [belumAktif, setBelumAktif] = useState(false);
  const [filter, setFilter] = useState('semua');

  const muat = useCallback(async (diam = false) => {
    if (!diam) setMemuat(true);
    try {
      setDaftar(await ambilNotifikasi());
      setBelumAktif(false);
    } catch (e) {
      if (e instanceof FiturBelumAktif) setBelumAktif(true);
      else if (!diam) a.toast(e instanceof Error ? e.message : 'Gagal memuat notifikasi.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  // Notifikasi realtime yang datang saat halaman terbuka (jumlah di lonceng bertambah) → muat ulang diam-diam.
  const belumSebelum = useRef(belumDibaca);
  useEffect(() => {
    if (belumDibaca > belumSebelum.current) muat(true);
    belumSebelum.current = belumDibaca;
  }, [belumDibaca, muat]);

  const belum = daftar.filter((n) => !n.dibaca).length;
  const tampil = filter === 'belum' ? daftar.filter((n) => !n.dibaca) : daftar;
  const setDibaca = (id, v) => setDaftar((l) => l.map((n) => (id == null || n.id === id ? { ...n, dibaca: v } : n)));

  const tandai = async (n) => {
    if (n.dibaca) return;
    setDibaca(n.id, true);
    try {
      await tandaiDibaca(n.id);
      segarkanLonceng?.();
    } catch {
      setDibaca(n.id, false);
    }
  };
  const buka = async (n) => {
    await tandai(n);
    if (n.tautan) navigate(keWeb(n.tautan, peran));
  };
  const tandaiSemua = async () => {
    const sebelum = daftar;
    setDibaca(null, true);
    try {
      await tandaiDibaca();
      segarkanLonceng?.();
      a.toast('Semua notifikasi ditandai dibaca.', 'success');
    } catch (e) {
      setDaftar(sebelum);
      a.toast(e instanceof Error ? e.message : 'Gagal menandai notifikasi.', 'danger');
    }
  };
  const hapus = async (n) => {
    const simpan = daftar;
    setDaftar((l) => l.filter((x) => x.id !== n.id));
    try {
      await hapusNotifikasi(n.id);
      segarkanLonceng?.();
    } catch (e) {
      setDaftar(simpan);
      a.toast(e instanceof Error ? e.message : 'Gagal menghapus notifikasi.', 'danger');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {[['semua', 'Semua'], ['belum', 'Belum dibaca']].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setFilter(k)} aria-selected={filter === k}
              className={cx('ui-press inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold', filter === k ? 'border-navy bg-navy text-white' : 'border-line-soft bg-white text-muted hover:text-ink')}>
              {l}
              {k === 'belum' && belum > 0 && <b className={cx('rounded-full px-1.5 text-xs', filter === k ? 'bg-white/20' : 'bg-red-100 text-red-700')}>{belum}</b>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <small className="text-sm text-muted">{belum ? `${belum} belum dibaca` : 'Semua sudah dibaca'}</small>
          <Button variant="ghost" size="sm" icon={IoRefreshOutline} onClick={() => muat()}>Muat ulang</Button>
          <Button variant="soft" size="sm" icon={IoCheckmarkDoneOutline} disabled={!belum} onClick={tandaiSemua}>Tandai semua</Button>
        </div>
      </div>

      {belumAktif ? (
        <Card className="flex flex-col items-center gap-2 py-12 text-center">
          <IoNotificationsOffOutline className="size-10 text-subtle" />
          <b className="text-ink">Notifikasi belum aktif</b>
          <p className="text-sm text-muted">Admin perlu menjalankan pembaruan database notifikasi terlebih dahulu.</p>
        </Card>
      ) : memuat && !daftar.length ? (
        <Kerangka baris={5} />
      ) : !tampil.length ? (
        <Card className="flex flex-col items-center gap-2 py-14 text-center">
          <IoNotificationsOutline className="size-10 text-subtle" />
          <b className="text-ink">{filter === 'belum' ? 'Tidak ada notifikasi baru' : 'Belum ada notifikasi'}</b>
          <p className="max-w-sm text-sm text-muted">Kabar tentang akun, karya, penilaian, dan pengumuman lomba akan muncul di sini.</p>
        </Card>
      ) : (
        kelompokkan(tampil).map((g) => (
          <section key={g.label} className="space-y-2">
            <h2 className="text-xs font-bold tracking-wide text-subtle uppercase">{g.label}</h2>
            <Card className="divide-y divide-line-soft p-0">
              {g.isi.map((n) => {
                const [Ikon, warna] = IKON[n.jenis] ?? IKON.info;
                return (
                  <article key={n.id} tabIndex={0} onClick={() => buka(n)} onKeyDown={(e) => e.key === 'Enter' && buka(n)}
                    className={cx('ui-enter flex cursor-pointer items-start gap-4 px-5 py-4 first:rounded-t-2xl last:rounded-b-2xl hover:bg-surface/60', !n.dibaca && 'bg-soft/30')}>
                    <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', warna)}><Ikon className="size-5" /></span>
                    <div className="min-w-0 flex-1">
                      <b className={cx('block text-sm text-ink', !n.dibaca ? 'font-bold' : 'font-semibold')}>{n.judul}</b>
                      {n.pesan && <p className="mt-0.5 text-sm text-muted">{n.pesan}</p>}
                      <small className="mt-1 block text-xs text-subtle">{waktuRelatif(n.waktu)}</small>
                    </div>
                    {!n.dibaca && <i className="mt-2 size-2.5 shrink-0 rounded-full bg-primary" aria-label="Belum dibaca" />}
                    <div onClick={(e) => e.stopPropagation()}>
                      <Dropdown
                        trigger={({ toggle }) => <button type="button" aria-label="Opsi notifikasi" onClick={toggle} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white"><IoEllipsisVertical /></button>}
                        items={[
                          ...(n.dibaca ? [] : [{ label: 'Tandai sudah dibaca', icon: IoCheckmarkDoneOutline, onClick: () => tandai(n) }]),
                          { label: 'Hapus notifikasi', icon: IoTrashOutline, tone: 'danger', onClick: () => hapus(n) },
                        ]}
                      />
                    </div>
                  </article>
                );
              })}
            </Card>
          </section>
        ))
      )}
    </div>
  );
}
