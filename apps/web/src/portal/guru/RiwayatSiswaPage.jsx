/*
  Guru › Riwayat Lomba Siswa (versi mobile: GuruRiwayatSiswa.vue)  —  /guru/siswa/riwayat?nisn=
*/
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  IoBulbOutline,
  IoCloudUploadOutline,
  IoColorPaletteOutline,
  IoInformationCircleOutline,
  IoPrintOutline,
  IoRibbonOutline,
  IoShareSocialOutline,
  IoSwapHorizontalOutline,
  IoTimeOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAkun } from '../Portal.jsx';
import { RUTE } from '../rute.js';
import { Kerangka } from '../ui.jsx';
import { LABEL_STATUS, TONE_STATUS, Timeline, teksRiwayat } from './DataSiswaPage.jsx';
import { useGuru } from './aksiGuru.js';
import { ambilSiswaByNisn, ambilPortofolioSiswa, ambilRiwayatStatus } from '@sikarya/services/guruService';
import { PesanError } from '@sikarya/lib/supabase';
import { bukaSertifikat } from '@sikarya/lib/sertifikat';
import { cetakPortofolio } from '@sikarya/lib/portofolio';

const NADA = { proses: 'amber', juara: 'green', peserta: 'blue' };

export default function RiwayatSiswaPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const { akun } = useAkun();
  const nisn = useSearchParams()[0].get('nisn') ?? '';
  const [siswa, setSiswa] = useState(null);
  const [lomba, setLomba] = useState([]);
  const [log, setLog] = useState([]);
  const [tab, setTab] = useState('karya');

  useEffect(() => {
    if (!nisn) return navigate(RUTE.guru.siswa, { replace: true });
    (async () => {
      try {
        const s = await ambilSiswaByNisn(nisn);
        setSiswa(s);
        const [porto, riwayat] = await Promise.all([ambilPortofolioSiswa(s.nisn), ambilRiwayatStatus(s.id)]);
        setLomba(porto);
        setLog(riwayat.map(teksRiwayat));
      } catch (e) {
        console.error(e);
        a.toast(e instanceof PesanError ? e.message : 'Gagal memuat riwayat siswa.', 'danger');
      }
    })();
  }, [nisn]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!siswa) return <Kerangka baris={3} />;
  const stat = { diikuti: lomba.length, penjurian: lomba.filter((l) => l.tipe === 'proses').length, juara: lomba.filter((l) => l.tipe === 'juara').length };

  const unduhSertifikat = async (l) => {
    try {
      await bukaSertifikat(l.idSertifikat);
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal membuka sertifikat.', 'danger');
    }
  };
  const cetakRekap = () => {
    try {
      cetakPortofolio(
        { nama: siswa.nama, nisn: siswa.nisn, sekolah: akun?.sekolah || '-', kelas: siswa.kelas && siswa.kelas !== '-' ? siswa.kelas : '' },
        lomba.map((l) => ({ judulKarya: l.judul, lomba: l.kompetisi, bidang: '', tahun: l.tanggal, status: l.tipe === 'proses' ? 'penjurian' : 'diumumkan', nilai: null, peringkat: null, hasilTeks: l.skor !== '-' && l.tipe !== 'proses' ? `${l.label} (nilai ${l.skor})` : l.label }))
      );
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal menyiapkan rekap.', 'danger');
    }
  };

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center gap-4">
        <Avatar initials={siswa.nama.split(' ').map((k) => k[0]).slice(0, 2).join('').toUpperCase()} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-bold text-ink">{siswa.nama}</h2><Pill tone={TONE_STATUS[siswa.status] ?? 'gray'}>{LABEL_STATUS[siswa.status] ?? siswa.status}</Pill></div>
          <p className="text-sm text-muted">NISN {siswa.nisn} • Kelas {siswa.kelas || '-'} • {[siswa.jenjang, siswa.sekolah].filter(Boolean).join(' • ')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" icon={IoSwapHorizontalOutline} onClick={() => navigate(RUTE.guru.kelolaStatus(siswa.nisn))}>Kelola Status</Button>
          <Button variant="outline" size="sm" icon={IoCloudUploadOutline} onClick={() => navigate(`${RUTE.guru.unggah}?nisn=${siswa.nisn}`)}>Unggah Karya</Button>
          <Button variant="soft" size="sm" icon={IoPrintOutline} onClick={cetakRekap}>Cetak Rekap</Button>
          <Button variant="ghost" size="sm" icon={IoShareSocialOutline} onClick={() => a.bagikan(`Portofolio ${siswa.nama}`, `${siswa.nama} (Kelas ${siswa.kelas}) • ${stat.diikuti} lomba diikuti, ${stat.juara} juara.`)}>Bagikan</Button>
        </div>
      </Card>

      <section className="grid grid-cols-3 gap-4">
        {[[stat.diikuti, 'Lomba Diikuti', IoRibbonOutline], [stat.penjurian, 'Dalam Penjurian', IoTimeOutline], [stat.juara, 'Juara', IoTrophyOutline]].map(([n, l, I]) => (
          <Card key={l} className="flex items-center gap-3"><I className="size-7 text-navy" /><div><b className="block text-2xl text-ink">{n}</b><small className="text-xs text-muted">{l}</small></div></Card>
        ))}
      </section>

      <div className="flex gap-2">
        {[['karya', 'Riwayat Lomba & Karya'], ['audit', 'Log Audit Status']].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={cx('ui-press rounded-full px-4 py-2 text-sm font-semibold', tab === k ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft')}>{l}</button>
        ))}
      </div>

      {tab === 'karya' ? (
        !lomba.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Siswa ini belum mengikuti lomba.</p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {lomba.map((l) => {
              const Ikon = /riset|inovasi|ilmiah|sains|teknologi/i.test(l.kompetisi) ? IoBulbOutline : IoColorPaletteOutline;
              return (
                <Card key={l.id} as="article" className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold text-subtle uppercase"><Ikon className="size-4 text-navy" /> {l.kompetisi}</span>
                    <Pill tone={NADA[l.tipe]}>{l.label}</Pill>
                  </div>
                  <h3 className="font-bold text-ink">{l.judul}</h3>
                  <p className="text-sm text-muted">Tanggal Submisi: <b className="text-ink">{l.tanggal}</b></p>
                  <p className="rounded-xl bg-surface px-3 py-2 text-sm">
                    <b>{l.tipe === 'proses' ? 'Skor Sementara' : 'Skor Akhir'}: {l.skor}</b>{l.catatan && <span className="text-muted"> • Catatan: {l.catatan}</span>}
                  </p>
                  <div className="flex items-center justify-between gap-2 border-t border-line-soft pt-3">
                    <small className="font-mono text-xs text-subtle">No. Reg: SIK-{String(l.id).padStart(5, '0')}</small>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" icon={IoInformationCircleOutline} onClick={() => a.info('Detail Submisi', `${l.judul} • ${l.kompetisi}. Status: ${l.label}. Tanggal submisi: ${l.tanggal}. Skor: ${l.skor}/100.${l.catatan ? ` Catatan: ${l.catatan}` : ''}`)}>Detail</Button>
                      {l.idSertifikat && <Button variant="soft" size="sm" icon={IoRibbonOutline} onClick={() => unduhSertifikat(l)}>Sertifikat</Button>}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        <Card><Timeline riwayat={log} /></Card>
      )}
    </div>
  );
}
