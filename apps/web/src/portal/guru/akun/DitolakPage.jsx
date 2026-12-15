/*
  Status akun guru: pengajuan ditolak (versi mobile: GuruPengajuanDitolak.vue)  —  /daftar/guru/ditolak
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoCloseCircleOutline, IoHelpBuoyOutline, IoLogInOutline, IoRefreshOutline } from 'react-icons/io5';
import { Button, Card } from '../../../components/ui/index.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import { RUTE } from '../../rute.js';
import { useGuru } from '../aksiGuru.js';
import { ambilAkunGuru, cekStatusAkun } from '@sikarya/services/guruService';

export default function DitolakPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const [k, setK] = useState({ id: '-', verifikator: 'Tim Verifikator SIKARYA', tanggal: '-', alasan: 'Memuat alasan penolakan...' });
  const [p, setP] = useState({ nama: '', nuptk: '', sekolah: 'sekolah Anda', dokumen: '-' });

  useEffect(() => {
    Promise.all([ambilAkunGuru(), cekStatusAkun()])
      .then(([ak, s]) => {
        setP({ nama: ak.nama, nuptk: ak.nuptk, sekolah: ak.sekolah || 'sekolah Anda', dokumen: ak.namaSk || '-' });
        setK({
          id: ak.tiket,
          verifikator: s.verifikator ?? 'Tim Verifikator SIKARYA',
          tanggal: s.diverifikasiPada ? new Date(s.diverifikasiPada).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' }) + ' WITA' : '-',
          alasan: s.catatan || 'Tidak ada catatan dari verifikator. Hubungi helpdesk untuk informasi lebih lanjut.',
        });
      })
      .catch((e) => {
        console.error(e);
        setK((x) => ({ ...x, alasan: 'Gagal memuat data akun. Silakan masuk kembali.' }));
      });
  }, []);

  const langkah = [
    ['Perbarui SK Penugasan Pembimbing Lomba', 'Pastikan SK ditandatangani Kepala Sekolah dengan stempel basah atau sertifikasi elektronik (BSrE) aktif tahun ajaran berjalan.'],
    ['Pastikan NUPTK & Data Kepegawaian Benar', `Hubungi Operator Satuan Pendidikan (${p.sekolah}) untuk memastikan NUPTK dan status kepegawaian Anda sesuai sebelum mengajukan ulang.`],
    ['Klarifikasi Langsung atau Bantuan Helpdesk', 'Apabila terjadi anomali data, lakukan konfirmasi ke Kantor Dikda Sulut atau hubungi saluran resmi SIKARYA.'],
  ];

  return (
    <HalamanAkun kembali={RUTE.guru.login} label="Pengajuan Ditolak" ikonLabel={IoCloseCircleOutline} nada="red" judul="Pengajuan Akun Belum Disetujui"
      sub={`Diperiksa oleh ${k.verifikator} pada ${k.tanggal}.`} onBantuan={a.bantuan}>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="border-red-200 bg-red-50/50">
            <strong className="text-sm text-red-900">Alasan penolakan</strong>
            <p className="mt-1 text-sm whitespace-pre-line text-red-900">{k.alasan}</p>
          </Card>
          <Card className="space-y-4">
            <h2 className="font-bold text-ink">Langkah yang perlu dilakukan</h2>
            <ol className="space-y-4">
              {langkah.map(([j, isi], i) => (
                <li key={j} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-white">{i + 1}</span>
                  <div><b className="block text-sm text-ink">{j}</b><p className="text-sm text-muted">{isi}</p></div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            {[['Nomor tiket', k.id], ['Nama', p.nama], ['NUPTK', p.nuptk], ['Sekolah', p.sekolah], ['Dokumen', p.dokumen]].map(([x, v]) => (
              <div key={x} className="flex justify-between gap-3"><span className="text-subtle">{x}</span><b className="truncate text-right text-ink">{v || '-'}</b></div>
            ))}
          </Card>
          <Button size="lg" className="w-full" icon={IoRefreshOutline} onClick={() => navigate(RUTE.guru.daftar)}>Daftar Ulang</Button>
          <Button variant="soft" className="w-full" icon={IoHelpBuoyOutline} onClick={a.bantuan}>Hubungi Helpdesk</Button>
          <Button variant="outline" className="w-full" icon={IoLogInOutline} onClick={() => navigate(RUTE.guru.login)}>Kembali ke Halaman Masuk</Button>
        </div>
      </div>
    </HalamanAkun>
  );
}
