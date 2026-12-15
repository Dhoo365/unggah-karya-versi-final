/*
  Status akun guru: menunggu verifikasi admin (versi mobile: GuruStatusAkun.vue)  —  /daftar/guru/status
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoDocumentAttachOutline, IoEyeOutline, IoHelpBuoyOutline, IoHourglassOutline, IoLogOutOutline, IoPeopleOutline, IoRefreshOutline, IoTimeOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../../components/ui/index.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import { RUTE } from '../../rute.js';
import { TUJUAN_STATUS_GURU, useGuru } from '../aksiGuru.js';
import { cekStatusAkun, ambilUrlBerkasPengajuan, ambilAkunGuru } from '@sikarya/services/guruService';
import { PesanError } from '@sikarya/lib/supabase';

export default function StatusPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const [p, setP] = useState({ noReg: '-', tahap: 'Verifikator Admin SIKARYA', antrean: 0, nama: '', nip: '', sekolah: '', berkas: '-' });
  const [memuat, setMemuat] = useState(false);
  const [masuk, setMasuk] = useState(false);

  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem('sikarya_daftar_guru') ?? 'null');
      if (d) setP((x) => ({ ...x, noReg: d.noReg ?? '-', nama: d.nama, nip: d.nuptk, sekolah: d.sekolah }));
    } catch {
      /* abaikan */
    }
    Promise.all([ambilAkunGuru(), cekStatusAkun()])
      .then(([ak, s]) => {
        setMasuk(true);
        setP({ noReg: ak.tiket, nama: ak.nama, nip: ak.nuptk, sekolah: ak.sekolah, antrean: s.antrean, tahap: s.tahap, berkas: ak.namaSk || 'Belum ada berkas' });
      })
      .catch(() => {
        /* belum login / email belum dikonfirmasi */
      });
  }, []);

  const cek = async () => {
    if (memuat) return;
    setMemuat(true);
    try {
      const r = await cekStatusAkun();
      setP((x) => ({ ...x, antrean: r.antrean, tahap: r.tahap }));
      if (r.status === 'disetujui') a.toast('Akun Anda sudah disetujui. Selamat datang!', 'success');
      else if (r.status === 'perbaikan') a.toast('Verifikator meminta perbaikan berkas.', 'warning');
      else if (r.status === 'menunggu') return a.toast(`Masih dalam antrean #${r.antrean}. Silakan cek kembali nanti.`);
      navigate(TUJUAN_STATUS_GURU[r.status], { replace: true });
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal memeriksa status. Masuk terlebih dahulu, lalu coba lagi.', 'danger');
    } finally {
      setMemuat(false);
    }
  };
  const lihatBerkas = async () => {
    const url = await a.jalankan('Membuka dokumen...', ambilUrlBerkasPengajuan);
    if (url) a.bukaUrl(url);
  };

  return (
    <HalamanAkun kembali={RUTE.guru.login} label="Sedang Diverifikasi" ikonLabel={IoHourglassOutline} nada="amber" judul="Pendaftaran Guru Terkirim"
      sub="Data dan Surat Tugas / SK Anda sedang diperiksa Admin Dikda Sulut. Estimasi 1–2 hari kerja."
      status={<Pill tone="amber" icon={IoTimeOutline}>Menunggu Verifikasi</Pill>} onBantuan={a.bantuan}>
      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <Card className="grid gap-4 sm:grid-cols-3">
            <div><small className="text-xs text-subtle">Nomor registrasi</small><b className="block font-mono text-ink">{p.noReg}</b></div>
            <div><small className="text-xs text-subtle">Tahap</small><b className="block text-ink">{p.tahap}</b></div>
            <div><small className="text-xs text-subtle">Posisi antrean</small><b className="flex items-center gap-1 text-ink"><IoPeopleOutline /> {p.antrean ? `#${p.antrean}` : '-'}</b></div>
          </Card>
          <Card className="space-y-3">
            <h2 className="font-bold text-ink">Ringkasan Pengajuan</h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              {[['Nama', p.nama], ['NUPTK', p.nip], ['Sekolah', p.sekolah]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-surface px-4 py-3"><dt className="text-xs text-subtle">{k}</dt><dd className="font-semibold text-ink">{v || '-'}</dd></div>
              ))}
              <div className="flex items-center gap-3 rounded-xl bg-surface px-4 py-3">
                <IoDocumentAttachOutline className="size-6 text-navy" />
                <div className="min-w-0 flex-1"><dt className="text-xs text-subtle">Surat Tugas / SK</dt><dd className="truncate font-semibold text-ink">{p.berkas}</dd></div>
                {masuk && <Button variant="ghost" size="sm" icon={IoEyeOutline} onClick={lihatBerkas}>Lihat</Button>}
              </div>
            </dl>
          </Card>
        </div>
        <div className="space-y-3">
          <Button size="lg" className="w-full" icon={IoRefreshOutline} loading={memuat} onClick={cek}>Cek Status Terbaru</Button>
          <Button variant="soft" className="w-full" icon={IoHelpBuoyOutline} onClick={a.bantuan}>Hubungi Helpdesk</Button>
          {masuk ? <Button variant="danger" className="w-full" icon={IoLogOutOutline} onClick={a.keluar}>Keluar Akun</Button> : <Button variant="outline" className="w-full" onClick={() => navigate(RUTE.guru.login)}>Masuk untuk cek status</Button>}
        </div>
      </div>
    </HalamanAkun>
  );
}
