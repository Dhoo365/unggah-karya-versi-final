/*
  Status akun siswa: ditolak (versi mobile: SiswaStatusAkunDitolak.vue)  —  /daftar/siswa/ditolak
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoChatbubblesOutline, IoCloseCircleOutline, IoLogInOutline, IoRefreshOutline } from 'react-icons/io5';
import { Button, Card } from '../../../components/ui/index.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import { RUTE } from '../../rute.js';
import { useSiswa } from '../aksiSiswa.js';
import { ambilAkunSiswa } from '@sikarya/services/siswaService';

export default function DitolakPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const [d, setD] = useState({ tiket: '-', guru: 'Guru pembimbing', sekolah: 'sekolah Anda', waktu: '-', alasan: 'Memuat alasan penolakan...', nama: '', nisn: '', kelas: '-' });

  useEffect(() => {
    ambilAkunSiswa()
      .then((x) =>
        setD({
          tiket: x.tiket,
          guru: x.verifikator ?? 'Guru pembimbing',
          sekolah: x.sekolah || 'sekolah Anda',
          waktu: x.diverifikasiPada ? new Date(x.diverifikasiPada).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA' : '-',
          alasan: x.catatan || 'Tidak ada catatan dari verifikator. Hubungi guru pembimbing untuk informasi lebih lanjut.',
          nama: x.nama,
          nisn: x.nisn,
          kelas: x.kelas || '-',
        })
      )
      .catch(() => setD((s) => ({ ...s, alasan: 'Gagal memuat data akun. Silakan masuk kembali.' })));
  }, []);

  const langkah = [
    ['Konfirmasi ke Bagian Tata Usaha (TU)', `${d.sekolah} untuk memastikan NISN dan status keaktifan Anda sebagai siswa sudah benar.`],
    ['Minta Surat Keterangan Siswa Aktif', 'resmi bertanda tangan Kepala Sekolah jika Anda merupakan siswa mutasi baru yang belum tersinkronisasi.'],
    ['Lakukan Pendaftaran Ulang', 'dengan memasukkan NISN yang valid serta scan kartu pelajar asli setelah data diperbaiki oleh pihak sekolah.'],
  ];
  const daftarUlang = async () => {
    if (await a.konfirmasi('Daftar ulang akun?', 'Pastikan NISN Anda sudah diperbaiki oleh operator sekolah sebelum mendaftar ulang.', 'Daftar Ulang')) navigate(RUTE.siswa.daftar);
  };

  return (
    <HalamanAkun kembali={RUTE.siswa.login} label="Pengajuan Ditolak" ikonLabel={IoCloseCircleOutline} nada="red" judul="Akun Belum Dapat Disetujui"
      sub={`Pengajuan akun Anda ditinjau oleh ${d.guru} pada ${d.waktu}.`} onBantuan={a.bantuan}>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="border-red-200 bg-red-50/50">
            <strong className="text-sm text-red-900">Alasan penolakan</strong>
            <p className="mt-1 text-sm whitespace-pre-line text-red-900">{d.alasan}</p>
          </Card>
          <Card className="space-y-4">
            <h2 className="font-bold text-ink">Langkah yang perlu dilakukan</h2>
            <ol className="space-y-4">
              {langkah.map(([b, t], i) => (
                <li key={b} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-white">{i + 1}</span>
                  <p className="text-sm text-muted"><b className="text-ink">{b}</b> {t}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            {[['Nomor Tiket', d.tiket], ['Nama', d.nama], ['NISN', d.nisn], ['Kelas', d.kelas]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3"><span className="text-subtle">{k}</span><b className="text-right text-ink">{v || '-'}</b></div>
            ))}
          </Card>
          <Button size="lg" className="w-full" icon={IoRefreshOutline} onClick={daftarUlang}>Daftar Ulang</Button>
          <Button variant="soft" className="w-full" icon={IoChatbubblesOutline} onClick={a.hubungiGuru}>Hubungi Guru</Button>
          <Button variant="outline" className="w-full" icon={IoLogInOutline} onClick={() => navigate(RUTE.siswa.login)}>Kembali ke Halaman Masuk</Button>
        </div>
      </div>
    </HalamanAkun>
  );
}
