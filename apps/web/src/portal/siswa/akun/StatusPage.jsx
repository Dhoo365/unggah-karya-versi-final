/*
  Status akun siswa: menunggu verifikasi guru (versi mobile: SiswaVerifikasiStatus.vue)  —  /daftar/siswa/status
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoChatbubblesOutline, IoHourglassOutline, IoLockClosedOutline, IoLogOutOutline, IoPersonOutline, IoRefreshOutline, IoTimeOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../../components/ui/index.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import { RUTE } from '../../rute.js';
import { TUJUAN_STATUS, useSiswa } from '../aksiSiswa.js';
import { cekStatusAkunSiswa, ambilAkunSiswa } from '@sikarya/services/siswaService';
import { PesanError } from '@sikarya/lib/supabase';

export default function StatusPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const [siswa, setSiswa] = useState({ tiket: '-', nama: '', nisn: '', sekolah: 'sekolah Anda', guru: 'Guru pembimbing sekolah' });
  const [memuat, setMemuat] = useState(false);

  useEffect(() => {
    try {
      const d = JSON.parse(sessionStorage.getItem('sikarya_daftar') ?? 'null');
      if (d) setSiswa((s) => ({ ...s, tiket: d.tiket ?? s.tiket, nama: d.nama, nisn: d.nisn, sekolah: d.sekolah }));
    } catch {
      /* abaikan */
    }
    ambilAkunSiswa()
      .then((x) => setSiswa((s) => ({ ...s, tiket: x.tiket, nama: x.nama, nisn: x.nisn, sekolah: x.sekolah || s.sekolah, guru: x.verifikator || s.guru })))
      .catch(() => {
        /* belum login: tetap pakai data pendaftaran */
      });
  }, []);

  const perbarui = async () => {
    if (memuat) return;
    setMemuat(true);
    try {
      const status = await cekStatusAkunSiswa();
      if (status === 'menunggu') return a.toast('Akun masih menunggu verifikasi guru pembimbing.');
      if (status === 'aktif') a.toast('Akun disetujui! Selamat datang di SIKARYA.', 'success');
      else if (status === 'perbaikan') a.toast('Guru pembimbing meminta perbaikan data.', 'warning');
      else a.toast('Pengajuan akun tidak disetujui.', 'danger');
      navigate(TUJUAN_STATUS[status], { replace: true });
    } catch (e) {
      a.toast(e instanceof PesanError ? e.message : 'Gagal memeriksa status. Periksa koneksi Anda.', 'danger');
    } finally {
      setMemuat(false);
    }
  };

  return (
    <HalamanAkun kembali={RUTE.siswa.login} label="Sedang Ditinjau" ikonLabel={IoHourglassOutline} nada="amber" judul="Pendaftaran Berhasil Diajukan"
      sub={<>Akun Anda sedang diverifikasi oleh Guru Pembimbing di <b className="text-ink">{siswa.sekolah}</b>. Proses biasanya membutuhkan waktu 1×24 jam kerja.</>}
      status={<Pill tone="amber" icon={IoTimeOutline}>Menunggu Verifikasi</Pill>} onBantuan={a.bantuan}>
      <div className="grid gap-6 md:grid-cols-[1fr_300px]">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-bold text-ink"><IoPersonOutline className="text-navy" /> Ringkasan Data Siswa</h2>
            <Pill tone="gray" icon={IoLockClosedOutline}>Terkunci</Pill>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[['Nomor Tiket', <code key="t" className="font-mono">{siswa.tiket}</code>], ['Nama Siswa', siswa.nama], ['NISN', siswa.nisn], ['Sekolah', siswa.sekolah], ['Guru Verifikator', siswa.guru]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-surface px-4 py-3"><dt className="text-xs text-subtle">{k}</dt><dd className="font-semibold text-ink">{v || '-'}</dd></div>
            ))}
          </dl>
        </Card>
        <div className="space-y-4">
          <Card className="flex gap-3 bg-sky-50/60">
            <IoTimeOutline className="size-6 shrink-0 text-sky-700" />
            <div><strong className="block text-sm text-ink">Estimasi Selesai 1×24 Jam</strong><p className="text-xs text-muted">Notifikasi WhatsApp atau pesan di portal dikirim segera setelah berkas disetujui guru pembimbing Anda.</p></div>
          </Card>
          <Button size="lg" className="w-full" icon={IoRefreshOutline} loading={memuat} onClick={perbarui}>Perbarui Status</Button>
          <Button variant="soft" className="w-full" icon={IoChatbubblesOutline} onClick={a.hubungiGuru}>Hubungi Guru</Button>
          <Button variant="danger" className="w-full" icon={IoLogOutOutline} onClick={a.keluar}>Keluar Akun</Button>
        </div>
      </div>
    </HalamanAkun>
  );
}
