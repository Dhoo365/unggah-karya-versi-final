/*
  Status akun siswa: perlu perbaikan (versi mobile: SiswaStatusPerbaikan.vue)  —  /daftar/siswa/perbaikan
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoAlertCircleOutline, IoChatbubblesOutline, IoCloseOutline, IoCloudUploadOutline, IoCreateOutline, IoDocumentAttachOutline, IoSendOutline, IoTimeOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../../components/ui/index.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import { RUTE } from '../../rute.js';
import { AREA, INPUT, Isian } from '../../ui.jsx';
import { useSiswa } from '../aksiSiswa.js';
import { kirimPerbaikanAkun, ambilAkunSiswa } from '@sikarya/services/siswaService';

const ROMBEL_UMUM = ['X', 'XI', 'XII'].flatMap((t) => [`${t} MIPA`, `${t} IPS`, `${t} Bahasa`, `${t} Kejuruan`]);
const TIPE_OK = ['image/jpeg', 'image/png', 'application/pdf'];
const MAKS = 2 * 1024 * 1024;
const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();
function sisaWaktu(iso) {
  if (!iso) return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return 'waktu habis';
  const jam = Math.floor(ms / 3600000);
  return jam >= 24 ? `${Math.floor(jam / 24)} hari ${jam % 24} jam` : `${jam} jam`;
}
const ukuran = (b) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

export default function PerbaikanPage() {
  const a = useSiswa();
  const navigate = useNavigate();
  const [data, setData] = useState({ tiket: '-', sisa: '', guru: 'Guru pembimbing', catatan: 'Memuat catatan verifikator...', nama: '', nisn: '', sekolah: '', fileLama: '' });
  const [rombelList, setRombelList] = useState(ROMBEL_UMUM);
  const [rombel, setRombel] = useState('');
  const [catatan, setCatatan] = useState('');
  const [berkas, setBerkas] = useState(null);
  const [galatBerkas, setGalatBerkas] = useState('');
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    ambilAkunSiswa()
      .then((x) => {
        setData({ tiket: x.tiket, sisa: sisaWaktu(x.batasPerbaikan), guru: x.verifikator ?? 'Guru pembimbing', catatan: x.catatan || 'Periksa kembali data kelas dan kartu pelajar Anda.', nama: x.nama, nisn: x.nisn, sekolah: x.sekolah, fileLama: x.kartuPelajar });
        if (x.kelas && !ROMBEL_UMUM.includes(x.kelas)) setRombelList([x.kelas, ...ROMBEL_UMUM]);
        setRombel(x.kelas || ROMBEL_UMUM[0]);
      })
      .catch((e) => {
        console.error(e);
        setData((d) => ({ ...d, catatan: 'Gagal memuat data akun. Silakan masuk kembali.' }));
      });
  }, []);

  const pilihBerkas = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = TIPE_OK.join(',');
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return;
      if (!TIPE_OK.includes(f.type)) return setGalatBerkas('Format berkas harus JPG, PNG, atau PDF.');
      if (f.size > MAKS) return setGalatBerkas('Ukuran file melebihi 2 MB. Pilih file yang lebih kecil.');
      setGalatBerkas('');
      setBerkas(f);
    };
    input.click();
  };

  const kirim = async () => {
    if (mengirim || galatBerkas) return;
    if (!(await a.konfirmasi('Kirim ulang perbaikan?', `Rombel: ${rombel}. Berkas: ${berkas?.name || 'tidak diganti'}. Data akan diperiksa ulang oleh verifikator.`, 'Kirim'))) return;
    setMengirim(true);
    try {
      const r = await a.jalankan('Mengirim perbaikan...', () => kirimPerbaikanAkun({ rombel, berkas, catatan: catatan.trim() }), 'Perbaikan terkirim. Menunggu verifikasi ulang.');
      if (r) navigate(RUTE.siswa.statusAkun, { replace: true });
    } finally {
      setMengirim(false);
    }
  };
  const bantuan = async () => {
    const p = await a.pilihMenu('Bantuan', [
      { text: `Chat WhatsApp ${data.guru}`, value: 'guru' },
      { text: 'Hubungi Operator Sekolah', value: 'operator' },
    ]);
    if (p === 'guru') a.hubungiGuru();
    else if (p === 'operator') a.hubungiOperator();
  };

  return (
    <HalamanAkun kembali={RUTE.siswa.login} label="Perlu Perbaikan Data" ikonLabel={IoCreateOutline} nada="amber" judul="Lengkapi Perbaikan Akun"
      sub="Guru pembimbing meminta Anda memperbaiki data pendaftaran sebelum akun bisa disetujui."
      status={data.sisa && <Pill tone="amber" icon={IoTimeOutline}>Sisa {data.sisa}</Pill>} onBantuan={a.bantuan}>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="flex gap-3 border-amber-200 bg-amber-50/60">
            <IoAlertCircleOutline className="size-6 shrink-0 text-amber-700" />
            <div>
              <strong className="block text-sm text-amber-900">Catatan dari {data.guru}</strong>
              <p className="mt-1 text-sm whitespace-pre-line text-amber-900">{data.catatan}</p>
            </div>
          </Card>
          <Card className="space-y-5">
            <h2 className="font-bold text-ink">Formulir Perbaikan</h2>
            <Isian label={`Rombongan belajar (rombel) TA ${tahunAjaran}`} wajib>
              <select className={INPUT} value={rombel} onChange={(e) => setRombel(e.target.value)}>
                {rombelList.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </Isian>
            <div>
              <span className="text-sm font-semibold text-ink">Kartu pelajar / surat keterangan siswa aktif</span>
              {berkas ? (
                <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-line-soft p-3">
                  <IoDocumentAttachOutline className="size-6 text-navy" />
                  <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{berkas.name}</b><small className="text-xs text-muted">{ukuran(berkas.size)} • akan diunggah</small></span>
                  <button type="button" aria-label="Hapus berkas" onClick={() => setBerkas(null)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
                </div>
              ) : (
                <button type="button" onClick={pilihBerkas} className="ui-press mt-1.5 flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line p-6 text-center hover:bg-surface">
                  <IoCloudUploadOutline className="size-8 text-navy" />
                  <b className="text-sm text-ink">Pilih berkas baru</b>
                  <small className="text-xs text-muted">JPG, PNG, atau PDF • maks. 2 MB{data.fileLama ? ' • kosongkan bila tidak diganti' : ''}</small>
                </button>
              )}
              {galatBerkas && <small className="mt-1 block text-xs font-medium text-red-600">{galatBerkas}</small>}
            </div>
            <Isian label="Catatan untuk verifikator (opsional)">
              <textarea rows={3} className={AREA} value={catatan} placeholder="Jelaskan apa yang sudah Anda perbaiki" onChange={(e) => setCatatan(e.target.value)} />
            </Isian>
            <Button size="lg" className="w-full" icon={IoSendOutline} loading={mengirim} onClick={kirim}>{mengirim ? 'Mengirim...' : 'Kirim Perbaikan'}</Button>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="font-bold text-ink">Data Pendaftaran</h2>
            <dl className="space-y-2 text-sm">
              {[['Nomor Tiket', data.tiket], ['Nama', data.nama], ['NISN', data.nisn], ['Sekolah', data.sekolah]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><dt className="text-subtle">{k}</dt><dd className="text-right font-semibold text-ink">{v || '-'}</dd></div>
              ))}
            </dl>
          </Card>
          <Button variant="soft" className="w-full" icon={IoChatbubblesOutline} onClick={bantuan}>Hubungi Guru / Operator</Button>
          <Button variant="danger" className="w-full" onClick={a.keluar}>Keluar Akun</Button>
        </div>
      </div>
    </HalamanAkun>
  );
}
