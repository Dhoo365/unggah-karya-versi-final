/*
  Guru › Katalog Lomba (versi mobile: GuruKatalogLomba.vue)  —  /guru/lomba
*/
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoAddOutline,
  IoBrushOutline,
  IoBulbOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoColorPaletteOutline,
  IoDocumentTextOutline,
  IoEllipseOutline,
  IoFilmOutline,
  IoFitnessOutline,
  IoMicOutline,
  IoMusicalNotesOutline,
  IoNotificationsOffOutline,
  IoNotificationsOutline,
  IoPeopleOutline,
  IoRadioButtonOnOutline,
  IoSwapVerticalOutline,
  IoTimeOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Dropdown } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { Kerangka, KotakCari } from '../ui.jsx';
import { useGuru } from './aksiGuru.js';
import { ambilUrlJuknis, aturPengingatLomba, ambilLombaGuru, ambilPengingatLomba } from '@sikarya/services/guruService';
import { periodePendaftaran, fmtTanggal } from '@sikarya/lib/tanggal';
import { daftarTahap } from '@sikarya/lib/tahapanLomba';

function ikon(nama) {
  const k = (nama ?? '').toLowerCase();
  if (/tari|seni|kriya|lukis/.test(k)) return IoColorPaletteOutline;
  if (/nyanyi|vokal|musik|kolintang/.test(k)) return IoMicOutline;
  if (/desain|ilustrasi|poster/.test(k)) return IoBrushOutline;
  if (/film|video|sinema/.test(k)) return IoFilmOutline;
  if (/olahraga|atletik|silat|renang/.test(k)) return IoFitnessOutline;
  if (/riset|ilmiah|inovasi|sains|teknologi/.test(k)) return IoBulbOutline;
  if (/budaya|daerah/.test(k)) return IoMusicalNotesOutline;
  return IoTrophyOutline;
}
function sisaHari(iso) {
  if (!iso) return '';
  const hari = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
  return hari > 0 ? `${hari} Hari Lagi` : hari === 0 ? 'Hari Terakhir' : 'Sudah Lewat';
}
const LABEL_URUT = { default: 'Urutan bawaan', batas: 'Batas terdekat', judul: 'Judul A–Z' };

export default function KatalogLombaPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const [lomba, setLomba] = useState([]);
  const [pengingat, setPengingat] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [jenjang, setJenjang] = useState('sekolah');
  const [cari, setCari] = useState('');
  const [urut, setUrut] = useState('default');

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      setPengingat(ambilPengingatLomba());
      setLomba(await ambilLombaGuru());
    } catch (e) {
      console.error(e);
      a.toast('Gagal memuat daftar lomba.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const js = akun?.jenjangSekolah;
  const q = cari.trim().toLowerCase();
  let tampil = lomba.filter((l) => (jenjang === 'semua' || !l.jenjang.length || !js || l.jenjang.includes(js)) && (!q || [l.judul, l.deskripsi, ...l.bidang.map((b) => b.nama)].join(' ').toLowerCase().includes(q)));
  if (urut === 'judul') tampil = [...tampil].sort((x, y) => x.judul.localeCompare(y.judul));
  if (urut === 'batas') tampil = [...tampil].sort((x, y) => (x.batas ?? '9999').localeCompare(y.batas ?? '9999'));

  const daftar = async (l) => {
    if (!l.bidang.length) return a.toast('Lomba ini belum memiliki cabang/bidang. Hubungi admin.', 'warning');
    let idBidang = l.bidang[0].id;
    if (l.bidang.length > 1) {
      const p = await a.pilihRadio('Pilih Bidang Lomba', l.bidang.map((b) => ({ label: b.nama, value: String(b.id) })), 'Lanjut');
      if (!p) return;
      idBidang = Number(p);
    }
    navigate(`${RUTE.guru.unggah}?id=${l.id}&bidang=${idBidang}`);
  };
  const unduh = async (l) => {
    const url = await a.jalankan('Menyiapkan juknis...', () => ambilUrlJuknis(l.id));
    if (url) a.bukaUrl(url);
  };
  const ingatkan = async (l) => {
    const aktif = !pengingat.includes(l.id);
    const r = await a.jalankan(aktif ? 'Menyimpan pengingat...' : 'Menghapus pengingat...', () => aturPengingatLomba(l.id, aktif), aktif ? 'Anda akan diberi tahu saat pendaftaran dibuka.' : 'Pengingat dihapus.');
    if (r) setPengingat((p) => (aktif ? [...p, l.id] : p.filter((x) => x !== l.id)));
  };

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center gap-4 bg-navy text-white">
        <IoTrophyOutline className="size-10 text-gold" />
        <div className="min-w-0 flex-1">
          <small className="text-xs font-bold tracking-wide text-white/60 uppercase">Informasi Wilayah Kota Manado</small>
          <p className="text-sm text-white/85">Menampilkan <b className="text-white">{tampil.length}</b> lomba resmi Dinas Pendidikan Daerah Prov. Sulut periode {new Date().getFullYear()} {jenjang === 'sekolah' ? `untuk jenjang ${js || 'sekolah Anda'}` : 'untuk semua jenjang'}.</p>
        </div>
        <Pill tone="green">{akun?.sekolah || 'Sekolah Anda'} • Aktif</Pill>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={cari} onChange={setCari} placeholder="Cari judul, cabang, atau bidang lomba" className="min-w-64 flex-1" />
        <div className="flex gap-1 rounded-xl bg-white p-1 ring-1 ring-line-soft">
          {[['sekolah', `Jenjang ${js || 'Sekolah'}`], ['semua', 'Semua Jenjang']].map(([k, l]) => (
            <button key={k} type="button" onClick={() => setJenjang(k)} className={cx('rounded-lg px-3 py-2 text-sm font-semibold', jenjang === k ? 'bg-navy text-white' : 'text-muted')}>{l}</button>
          ))}
        </div>
        <Dropdown
          trigger={({ toggle }) => <Button variant="outline" icon={IoSwapVerticalOutline} onClick={toggle}>{LABEL_URUT[urut]}</Button>}
          items={Object.keys(LABEL_URUT).map((k) => ({ label: LABEL_URUT[k], onClick: () => setUrut(k) }))}
        />
      </div>

      {memuat && !lomba.length ? (
        <Kerangka />
      ) : !tampil.length ? (
        <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Belum ada lomba yang cocok.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tampil.map((l) => {
            const buka = l.status === 'dibuka';
            const KatIkon = ikon(l.kategori);
            const diingat = pengingat.includes(l.id);
            return (
              <Card key={l.id} as="article" className={cx('flex flex-col gap-4', !buka && 'border-dashed')}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {buka ? <Pill tone="green" icon={IoCheckmarkCircle}>Pendaftaran Dibuka</Pill> : <Pill tone="gray" icon={IoTimeOutline}>Segera Dibuka</Pill>}
                  {l.kategori && <Pill tone="amber" icon={KatIkon}>{l.kategori}</Pill>}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-ink">{l.judul}</h3>
                  {buka ? l.deskripsi && <p className="mt-1 line-clamp-3 text-sm text-muted">{l.deskripsi}</p> : <p className="mt-1 text-sm text-muted">Pendaftaran dibuka {fmtTanggal(l.jadwal.mulaiDaftar)}. {l.deskripsi}</p>}
                </div>
                {l.bidang.length > 0 && (
                  <div>
                    <p className="mb-1.5 text-xs font-bold tracking-wide text-subtle uppercase">Cabang yang dilombakan</p>
                    <div className="flex flex-wrap gap-1.5">{l.bidang.map((b) => { const I = ikon(b.nama); return <Pill key={b.id} tone="blue" icon={I}>{b.nama}</Pill>; })}</div>
                  </div>
                )}
                {buka && (
                  <div className="grid gap-2 rounded-xl bg-surface p-3 text-sm sm:grid-cols-2">
                    <span className="flex items-center gap-2 text-muted"><IoCalendarOutline className="text-navy" /> Pendaftaran: <b className="text-ink">{l.mulai || l.batas ? periodePendaftaran(l.mulai, l.batas) : 'Ditentukan panitia'}</b></span>
                    <span className="flex items-center gap-2 text-muted"><IoTimeOutline className="text-navy" /> <b className="text-ink">{sisaHari(l.batas) || '-'}</b> • Kuota: {l.kuota || 'Terbuka'}</span>
                    {l.terdaftar.length > 0 && <span className="flex items-center gap-2 text-emerald-700 sm:col-span-2"><IoPeopleOutline /> Sudah didaftarkan: <b>{l.terdaftar.length} siswa</b></span>}
                  </div>
                )}
                <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
                  {daftarTahap(l.jadwal).map((t) => {
                    const I = t.keadaan === 'selesai' ? IoCheckmarkCircle : t.keadaan === 'berjalan' ? IoRadioButtonOnOutline : IoEllipseOutline;
                    return <li key={t.kode} className="flex items-center gap-1.5"><I className={t.keadaan === 'selesai' || t.keadaan === 'berjalan' ? 'text-emerald-600' : 'text-subtle'} /><span className="text-muted">{t.label}</span><b className="ml-auto text-ink">{t.rentang}</b></li>;
                  })}
                </ul>
                <div className="mt-auto flex flex-wrap gap-2 border-t border-line-soft pt-3">
                  {buka ? (
                    <>
                      <Button size="sm" icon={IoAddOutline} onClick={() => daftar(l)}>Daftarkan Siswa</Button>
                      <Button variant="outline" size="sm" icon={IoDocumentTextOutline} onClick={() => unduh(l)}>Unduh Juknis PDF</Button>
                    </>
                  ) : (
                    <>
                      <Button variant={diingat ? 'soft' : 'outline'} size="sm" icon={diingat ? IoNotificationsOffOutline : IoNotificationsOutline} onClick={() => ingatkan(l)}>{diingat ? 'Hapus Pengingat' : 'Ingatkan Saya'}</Button>
                      {l.adaJuknis && <Button variant="ghost" size="sm" icon={IoDocumentTextOutline} onClick={() => unduh(l)}>Juknis</Button>}
                      <small className="self-center text-xs text-subtle">{l.adaJuknis ? 'Juknis sudah tersedia.' : 'Juknis sedang disiapkan panitia.'}</small>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
