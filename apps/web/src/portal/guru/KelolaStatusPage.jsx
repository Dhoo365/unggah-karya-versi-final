/*
  Guru › Kelola Status Siswa (versi mobile: GuruKelolaStatus.vue)  —  /guru/siswa/status?nisn=
*/
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { IoAlertCircleOutline, IoCheckmarkCircle, IoInformationCircleOutline, IoSaveOutline, IoTimeOutline } from 'react-icons/io5';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { RUTE } from '../rute.js';
import { AREA, Isian, Kerangka } from '../ui.jsx';
import { LABEL_STATUS, TONE_STATUS, Timeline, teksRiwayat } from './DataSiswaPage.jsx';
import { useGuru } from './aksiGuru.js';
import { ubahStatusSiswa, ambilSiswaByNisn, ambilRiwayatStatus } from '@sikarya/services/guruService';
import { PesanError } from '@sikarya/lib/supabase';

const OPSI = [
  { value: 'aktif', label: 'Aktif', desc: 'Dapat didaftarkan lomba, mengunggah karya, dan diverifikasi tim juri.' },
  { value: 'lulus', label: 'Lulus', desc: 'Telah menyelesaikan masa pendidikan resmi di sekolah ini (Alumni).' },
  { value: 'nonaktif', label: 'Pindah / Non-Aktif', desc: 'Mutasi ke satuan pendidikan lain di luar/dalam wilayah atau data non-aktif.' },
  { value: 'ditangguhkan', label: 'Ditangguhkan', peringatan: true, desc: 'Sementara tidak dapat diikutsertakan lomba atau submisi karya baru.' },
];
const label = (s) => OPSI.find((o) => o.value === s)?.label ?? s;

export default function KelolaStatusPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const nisn = useSearchParams()[0].get('nisn') ?? '';
  const [siswa, setSiswa] = useState(null);
  const [sekarang, setSekarang] = useState('aktif');
  const [baru, setBaru] = useState('aktif');
  const [catatan, setCatatan] = useState('');
  const [log, setLog] = useState([]);
  const [dicoba, setDicoba] = useState(false);
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    if (!nisn) {
      a.toast('Siswa tidak dipilih.', 'warning');
      return navigate(RUTE.guru.siswa, { replace: true });
    }
    (async () => {
      try {
        const s = await ambilSiswaByNisn(nisn);
        setSiswa(s);
        setSekarang(s.status);
        setBaru(s.status);
        setLog((await ambilRiwayatStatus(s.id)).map(teksRiwayat));
      } catch (e) {
        console.error(e);
        a.toast(e instanceof PesanError ? e.message : 'Gagal memuat data siswa.', 'danger');
      }
    })();
  }, [nisn]); // eslint-disable-line react-hooks/exhaustive-deps

  const adaPerubahan = baru !== sekarang || catatan.trim() !== '';
  const galat = {
    status: dicoba && baru === sekarang ? 'Pilih status yang berbeda dari status saat ini.' : '',
    catatan: dicoba && catatan.trim().length < 5 ? 'Alasan perubahan wajib diisi (minimal 5 karakter) untuk audit.' : '',
  };
  const batal = async () => {
    if (adaPerubahan && !mengirim && !(await a.konfirmasi('Buang perubahan?', 'Perubahan yang belum disimpan akan hilang.', 'Buang', true))) return;
    navigate(RUTE.guru.siswa);
  };
  const simpan = async () => {
    if (mengirim) return;
    setDicoba(true);
    if (baru === sekarang || catatan.trim().length < 5) return a.toast(baru === sekarang ? 'Pilih status yang berbeda dari status sekarang.' : 'Isi alasan perubahan minimal 5 karakter.', 'warning');
    const pilihan = OPSI.find((o) => o.value === baru);
    const ok = await a.konfirmasi(
      pilihan?.peringatan ? 'Tangguhkan siswa ini?' : 'Simpan perubahan status?',
      `${siswa.nama}: ${label(sekarang)} → ${label(baru)}. Perubahan akan tercatat di log audit dan tidak dapat dihapus.`,
      'Simpan',
      !!pilihan?.peringatan
    );
    if (!ok) return;
    setMengirim(true);
    const r = await a.jalankan('Menyimpan status...', () => ubahStatusSiswa(siswa.nisn, baru, catatan.trim()), 'Status siswa berhasil diperbarui.');
    setMengirim(false);
    if (r) navigate(RUTE.guru.siswa);
  };

  if (!siswa) return <Kerangka baris={3} />;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-5">
        <Card className="flex flex-wrap items-center gap-4">
          <Avatar initials={siswa.nama.split(' ').map((k) => k[0]).slice(0, 2).join('').toUpperCase()} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold text-ink">{siswa.nama}</h2>
            <p className="text-sm text-muted">NISN {siswa.nisn} • Kelas {siswa.kelas || '-'} • {siswa.sekolah}</p>
          </div>
          <div className="text-right"><small className="block text-xs text-subtle">Status saat ini</small><Pill tone={TONE_STATUS[sekarang]}>{LABEL_STATUS[sekarang]}</Pill></div>
        </Card>
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-ink">Pilih status baru</h3>
            <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-navy hover:underline"
              onClick={() => a.info('Tentang Status Siswa', 'Aktif: bisa didaftarkan lomba dan mengunggah karya. Lulus: menjadi alumni, riwayat karya tetap tersimpan. Pindah/Non-Aktif: mutasi atau data dinonaktifkan. Ditangguhkan: sementara tidak bisa ikut lomba. Setiap perubahan wajib disertai catatan dan tercatat di audit trail.')}>
              <IoInformationCircleOutline /> Tentang status
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {OPSI.map((o) => {
              const on = baru === o.value;
              return (
                <button key={o.value} type="button" onClick={() => setBaru(o.value)} aria-pressed={on}
                  className={cx('ui-press relative rounded-2xl border-2 p-4 text-left', on ? (o.peringatan ? 'border-red-400 bg-red-50/60' : 'border-navy bg-soft/50') : 'border-line-soft hover:border-line')}>
                  {o.value === sekarang && <span className="absolute top-3 right-3 text-[10px] font-bold text-subtle uppercase">Saat ini</span>}
                  <b className={cx('flex items-center gap-2', o.peringatan ? 'text-red-700' : 'text-ink')}>{on ? <IoCheckmarkCircle /> : o.peringatan ? <IoAlertCircleOutline /> : null} {o.label}</b>
                  <small className="mt-1 block text-xs text-muted">{o.desc}</small>
                </button>
              );
            })}
          </div>
          {galat.status && <p className="text-xs font-medium text-red-600">{galat.status}</p>}
          <Isian label="Alasan perubahan (wajib untuk audit)" wajib galat={galat.catatan}>
            <textarea rows={4} className={AREA} value={catatan} placeholder="Mis. Lulus TA 2025/2026 sesuai SK kelulusan No. ..." onChange={(e) => setCatatan(e.target.value)} />
          </Isian>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={batal}>Batal</Button>
            <Button icon={IoSaveOutline} loading={mengirim} onClick={simpan}>Simpan Perubahan</Button>
          </div>
        </Card>
      </div>
      <Card className="h-fit space-y-3">
        <b className="flex items-center gap-2 text-ink"><IoTimeOutline className="text-navy" /> Log Audit Status</b>
        <div className="pt-1"><Timeline riwayat={log} /></div>
      </Card>
    </div>
  );
}
