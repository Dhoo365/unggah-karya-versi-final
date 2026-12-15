/*
  Status akun guru: perlu perbaikan berkas (versi mobile: GuruStatusPerbaikan.vue)  —  /daftar/guru/perbaikan
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoAlertCircleOutline, IoCloseOutline, IoCloudUploadOutline, IoCreateOutline, IoDocumentAttachOutline, IoSendOutline, IoTimeOutline } from 'react-icons/io5';
import { Button, Card, Pill } from '../../../components/ui/index.js';
import { cx } from '../../../lib/cx.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import { RUTE } from '../../rute.js';
import { AREA, INPUT, Isian } from '../../ui.jsx';
import { useGuru } from '../aksiGuru.js';
import { kirimKoreksiBerkas, ambilAkunGuru, cekStatusAkun } from '@sikarya/services/guruService';

export default function PerbaikanPage() {
  const a = useGuru();
  const navigate = useNavigate();
  const [tiket, setTiket] = useState({ id: '-', pesan: 'Memuat catatan verifikator...', batasHari: 0, batasTanggal: '-', berkasLama: '-' });
  const [guru, setGuru] = useState({ nama: '', nip: '', sekolah: '' });
  const [nomorSk, setNomorSk] = useState('');
  const [catatan, setCatatan] = useState('');
  const [berkas, setBerkas] = useState(null);
  const [galatBerkas, setGalatBerkas] = useState('');
  const [dicoba, setDicoba] = useState(false);
  const [mengirim, setMengirim] = useState(false);

  useEffect(() => {
    Promise.all([ambilAkunGuru(), cekStatusAkun()])
      .then(([ak, s]) => {
        setGuru({ nama: ak.nama, nip: ak.nip || ak.nuptk, sekolah: ak.sekolah });
        setNomorSk((n) => n || ak.nomorSk || '');
        const batas = s.batasPerbaikan ? new Date(s.batasPerbaikan) : null;
        setTiket({
          id: ak.tiket, pesan: s.catatan || 'Periksa kembali berkas Surat Tugas / SK Anda.', berkasLama: ak.namaSk || 'Belum ada berkas',
          batasHari: batas ? Math.max(0, Math.ceil((batas.getTime() - Date.now()) / 86400000)) : 0,
          batasTanggal: batas ? batas.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-',
        });
      })
      .catch((e) => {
        console.error(e);
        setTiket((t) => ({ ...t, pesan: 'Gagal memuat data akun. Silakan masuk kembali.' }));
      });
  }, []);

  const pilih = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf';
    input.onchange = () => {
      const file = input.files?.[0];
      setGalatBerkas('');
      if (!file) return;
      if (file.type !== 'application/pdf') return setGalatBerkas('Berkas harus berformat PDF.');
      if (file.size > 5 * 1024 * 1024) return setGalatBerkas('Ukuran berkas maksimum 5 MB.');
      setBerkas(file);
    };
    input.click();
  };
  const galat = {
    nomor: dicoba && nomorSk.length < 3 ? 'Nomor SK Pembimbing wajib diisi.' : '',
    berkas: galatBerkas || (dicoba && !berkas ? 'Unggah SK pengganti yang sudah berstempel basah.' : ''),
  };
  const kirim = async () => {
    if (mengirim) return;
    setDicoba(true);
    if (nomorSk.length < 3 || !berkas) return;
    if (!(await a.konfirmasi('Kirim ulang berkas?', `SK pengganti "${berkas.name}" akan dikirim ke Admin Dikda Sulut untuk diperiksa ulang.`, 'Kirim'))) return;
    setMengirim(true);
    const r = await a.jalankan('Mengirim berkas perbaikan...', () => kirimKoreksiBerkas({ nomorSk, catatan: catatan.trim(), file: berkas }), 'Berkas perbaikan berhasil dikirim.');
    setMengirim(false);
    if (r) navigate(RUTE.guru.statusAkun, { replace: true });
  };

  return (
    <HalamanAkun kembali={RUTE.guru.login} label="Perlu Perbaikan Berkas" ikonLabel={IoCreateOutline} nada="amber" judul="Perbaiki Berkas Pendaftaran"
      sub="Verifikator meminta Anda memperbaiki Surat Tugas / SK pembimbing sebelum akun disetujui."
      status={tiket.batasHari > 0 && <Pill tone="amber" icon={IoTimeOutline}>Sisa {tiket.batasHari} hari</Pill>} onBantuan={a.bantuan}>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="flex gap-3 border-amber-200 bg-amber-50/60">
            <IoAlertCircleOutline className="size-6 shrink-0 text-amber-700" />
            <div>
              <strong className="block text-sm text-amber-900">Catatan verifikator</strong>
              <p className="mt-1 text-sm whitespace-pre-line text-amber-900">{tiket.pesan}</p>
              {tiket.batasTanggal !== '-' && <small className="mt-2 block text-xs text-amber-800">Batas perbaikan: {tiket.batasTanggal}</small>}
            </div>
          </Card>
          <Card className="space-y-5">
            <h2 className="font-bold text-ink">Kirim Berkas Pengganti</h2>
            <div className="flex items-center gap-3 rounded-xl bg-surface p-3 text-sm">
              <IoDocumentAttachOutline className="size-6 text-subtle" />
              <span className="min-w-0 flex-1"><b className="block truncate text-ink line-through decoration-red-400">{tiket.berkasLama}</b><small className="text-xs text-red-700">Berkas lama • perlu diperbaiki</small></span>
            </div>
            <Isian label="Nomor SK Pembimbing" wajib galat={galat.nomor}>
              <input className={INPUT} value={nomorSk} placeholder="Mis. 421.3/123/SMAN7/2026" onChange={(e) => setNomorSk(e.target.value)} />
            </Isian>
            <div>
              <span className="text-sm font-semibold text-ink">SK pengganti (PDF) <i className="text-red-600 not-italic">*</i></span>
              {berkas ? (
                <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-line-soft p-3">
                  <IoDocumentAttachOutline className="size-6 text-navy" />
                  <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{berkas.name}</b><small className="text-xs text-muted">{berkas.size >= 1048576 ? (berkas.size / 1048576).toFixed(1) + ' MB' : Math.ceil(berkas.size / 1024) + ' KB'}</small></span>
                  <button type="button" aria-label="Hapus berkas" onClick={() => setBerkas(null)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
                </div>
              ) : (
                <button type="button" onClick={pilih} className={cx('ui-press mt-1.5 flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed p-6 text-center hover:bg-surface', galat.berkas ? 'border-red-300' : 'border-line')}>
                  <IoCloudUploadOutline className="size-8 text-navy" />
                  <b className="text-sm text-ink">Pilih berkas SK</b>
                  <small className="text-xs text-muted">PDF • maks. 5 MB • berstempel basah / BSrE</small>
                </button>
              )}
              {galat.berkas && <small className="mt-1 block text-xs font-medium text-red-600">{galat.berkas}</small>}
            </div>
            <Isian label="Catatan untuk verifikator (opsional)">
              <textarea rows={3} className={AREA} value={catatan} placeholder="Jelaskan perbaikan yang sudah Anda lakukan" onChange={(e) => setCatatan(e.target.value)} />
            </Isian>
            <Button size="lg" className="w-full" icon={IoSendOutline} loading={mengirim} onClick={kirim}>{mengirim ? 'Mengirim...' : 'Kirim Ulang Berkas'}</Button>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            {[['Nomor tiket', tiket.id], ['Nama', guru.nama], ['NIP / NUPTK', guru.nip], ['Sekolah', guru.sekolah]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3"><span className="text-subtle">{k}</span><b className="truncate text-right text-ink">{v || '-'}</b></div>
            ))}
          </Card>
          <Button variant="soft" className="w-full" onClick={a.bantuan}>Hubungi Helpdesk</Button>
          <Button variant="danger" className="w-full" onClick={a.keluar}>Keluar Akun</Button>
        </div>
      </div>
    </HalamanAkun>
  );
}
