/*
  Portal: pembungkus semua halaman yang butuh login.
  - memeriksa sesi Supabase + peran (ambilAkunAdmin/Guru/Juri/Siswa/Pimpinan, sama dengan mobile)
  - menampilkan sidebar + header (DashboardLayout) dengan menu seperti menu samping mobile
  - notifikasi di lonceng diambil langsung dari tabel Notifikasi (realtime)
  Halaman di dalamnya membaca akun lewat useAkun().
*/
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  IoAlertCircleOutline,
  IoCheckmarkCircleOutline,
  IoInformationCircleOutline,
  IoLogOutOutline,
  IoWarningOutline,
} from 'react-icons/io5';
import DashboardLayout from '../components/layout/DashboardLayout.jsx';
import { useAksi } from './aksi.js';
import { keWeb } from './rute.js';
import { KONFIG_PERAN } from './peran.jsx';
import { ambilNotifikasi, dengarkanNotifikasi, hitungBelumDibaca, tandaiDibaca } from '@sikarya/services/notifikasiService';
import { supabase } from '@sikarya/lib/supabase';

export const AkunCtx = createContext(null);
/** { akun, peran, muatUlang } untuk halaman di dalam portal */
export const useAkun = () => useContext(AkunCtx);

const IKON_NOTIF = { info: IoInformationCircleOutline, sukses: IoCheckmarkCircleOutline, peringatan: IoWarningOutline, bahaya: IoAlertCircleOutline };
const NADA_NOTIF = { info: 'blue', sukses: 'green', peringatan: 'amber', bahaya: 'red' };

export function waktuRelatif(iso) {
  const d = (Date.now() - new Date(iso).getTime()) / 1000;
  if (d < 60) return 'Baru saja';
  if (d < 3600) return `${Math.floor(d / 60)} menit lalu`;
  if (d < 86400) return `${Math.floor(d / 3600)} jam lalu`;
  if (d < 172800) return 'Kemarin';
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Notifikasi asli untuk lonceng di header */
function useNotifikasiLonceng(peran, aktif) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [belum, setBelum] = useState(0);

  const muat = useCallback(async () => {
    try {
      const [daftar, n] = await Promise.all([ambilNotifikasi(12), hitungBelumDibaca()]);
      setItems(daftar);
      setBelum(n);
    } catch {
      /* fitur notifikasi belum aktif: lonceng tetap tampil kosong */
    }
  }, []);

  useEffect(() => {
    if (!aktif) return;
    muat();
    let kanal;
    try {
      kanal = dengarkanNotifikasi(() => muat(), () => muat());
    } catch {
      /* realtime tidak tersedia */
    }
    return () => kanal && supabase.removeChannel(kanal);
  }, [aktif, muat]);

  return useMemo(
    () => ({
      items: items.map((n) => ({ ...n, icon: IKON_NOTIF[n.jenis] ?? IoInformationCircleOutline, tone: NADA_NOTIF[n.jenis] ?? 'blue', isi: n.pesan, waktu: waktuRelatif(n.waktu) })),
      belum,
      muat,
      semua: keWeb('/notifikasi', peran),
      tandaiSemua: async () => {
        await tandaiDibaca().catch(() => {});
        muat();
      },
      klik: async (n) => {
        if (!n.dibaca) tandaiDibaca(n.id).then(muat).catch(() => {});
        if (n.tautan) navigate(keWeb(n.tautan, peran));
        else navigate(keWeb('/notifikasi', peran));
      },
    }),
    [items, belum, peran, muat, navigate]
  );
}

export default function Portal({ peran }) {
  const k = KONFIG_PERAN[peran];
  const a = useAksi();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [akun, setAkun] = useState(null);
  const [galat, setGalat] = useState('');

  const muatUlang = useCallback(async () => {
    try {
      const data = await k.ambilAkun();
      setAkun(data);
      setGalat('');
      return data;
    } catch (e) {
      setAkun(null);
      setGalat(a.pesanGalat(e, 'Sesi berakhir. Silakan masuk kembali.'));
      return null;
    }
  }, [k]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    muatUlang();
  }, [muatUlang]);

  // Belum login / bukan perannya → ke halaman masuk peran ini (alamat tujuan diingat)
  useEffect(() => {
    if (!galat) return;
    a.toast(galat, 'warning');
    navigate(`${k.login}?lanjut=${encodeURIComponent(pathname + search)}`, { replace: true });
  }, [galat]); // eslint-disable-line react-hooks/exhaustive-deps

  // Akun guru/siswa yang belum disetujui diarahkan ke halaman status akunnya
  useEffect(() => {
    const tujuan = akun && k.cekStatus?.(akun);
    if (tujuan && tujuan !== pathname) navigate(tujuan, { replace: true });
  }, [akun]); // eslint-disable-line react-hooks/exhaustive-deps

  const notif = useNotifikasiLonceng(peran, !!akun);

  const keluar = async () => {
    const ok = await a.konfirmasi(k.judulKeluar, k.pesanKeluar ?? 'Anda perlu masuk kembali untuk mengakses portal ini.', 'Keluar', true);
    if (!ok) return;
    const r = await a.jalankan('Keluar...', k.keluar);
    if (r) navigate('/masuk', { replace: true });
  };

  const ctx = useMemo(() => ({ akun, peran, muatUlang, keluar, segarkanLonceng: notif.muat, belumDibaca: notif.belum }), [akun, peran, muatUlang, notif.belum]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!akun) {
    return (
      <div className="grid min-h-dvh place-items-center bg-surface">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 shadow-lg">
          <i className="size-6 animate-spin rounded-full border-[3px] border-navy border-r-transparent" />
          <b className="text-sm font-semibold text-ink">Memuat portal {k.label}...</b>
        </div>
      </div>
    );
  }

  const sections = k.menu(a).map((s) => ({
    ...s,
    items: s.items.map((i) => (i.to?.endsWith('/notifikasi') ? { ...i, badge: notif.belum } : i)),
  }));

  return (
    <AkunCtx.Provider value={ctx}>
      <DashboardLayout
        brand={k.brand}
        sections={sections}
        pages={k.pages}
        profile={{ ...k.profil(akun), initials: inisial(akun.nama) }}
        footnote={k.footnote?.(akun)}
        profilePath={k.profilPath}
        onKeluar={keluar}
        notifLive={notif}
      />
    </AkunCtx.Provider>
  );
}

export const inisial = (nama = '') =>
  nama
    .replace(/^(dr|dra|drs|prof|ir|hj|h)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';

export { IoLogOutOutline };
