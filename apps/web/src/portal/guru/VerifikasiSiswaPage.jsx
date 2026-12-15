/*
  Guru › Verifikasi Akun Siswa (versi mobile: GuruVerifikasiSiswa.vue)  —  /guru/verifikasi-siswa
*/
import { useCallback, useEffect, useState } from 'react';
import {
  IoCalendarOutline,
  IoCardOutline,
  IoCheckmarkCircle,
  IoCheckmarkDoneOutline,
  IoCloseCircleOutline,
  IoCreateOutline,
  IoIdCardOutline,
  IoLockClosedOutline,
  IoLogoWhatsapp,
  IoMailOutline,
  IoPeopleOutline,
  IoRefreshOutline,
  IoSchoolOutline,
} from 'react-icons/io5';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { useAkun } from '../Portal.jsx';
import { Kerangka, KotakCari } from '../ui.jsx';
import { useGuru } from './aksiGuru.js';
import { ambilSiswaMenunggu, verifikasiAkunSiswa, ambilUrlKartuPelajar } from '@sikarya/services/guruService';

const fmtTgl = (iso) => (iso ? new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
const inisial = (n) => n.split(' ').filter(Boolean).map((k) => k[0]).slice(0, 2).join('').toUpperCase();

export default function VerifikasiSiswaPage() {
  const a = useGuru();
  const { akun } = useAkun();
  const guruAktif = akun?.status === 'disetujui';
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [sibuk, setSibuk] = useState(false);
  const [cari, setCari] = useState('');

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      setDaftar(guruAktif ? await ambilSiswaMenunggu() : []);
    } catch (e) {
      console.error(e);
      a.toast('Gagal memuat pendaftar. Periksa koneksi internet.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, [guruAktif]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);

  const q = cari.trim().toLowerCase();
  const tampil = daftar.filter((s) => !q || [s.nama, s.nisn, s.kelas, s.jenjang, s.email].some((x) => (x ?? '').toLowerCase().includes(q)));
  const jumlahPerbaikan = daftar.filter((s) => s.pernahDiperbaiki).length;

  const lihatKartu = async (s) => {
    if (!s.kartuPelajar) return;
    const url = await a.jalankan('Membuka kartu pelajar...', () => ambilUrlKartuPelajar(s.kartuPelajar));
    if (url) a.bukaUrl(url);
  };
  const putuskan = async (s, keputusan, catatan, batasHari = 3) => {
    setSibuk(true);
    const pesan = { aktif: 'Akun siswa disetujui.', perbaikan: 'Permintaan perbaikan terkirim ke siswa.', ditolak: 'Pendaftaran ditolak.' };
    const r = await a.jalankan('Menyimpan keputusan...', () => verifikasiAkunSiswa(s.id, keputusan, catatan, batasHari), pesan[keputusan]);
    setSibuk(false);
    if (r) setDaftar((l) => l.filter((x) => x.id !== s.id));
  };
  const setujui = async (s) => {
    if (await a.konfirmasi('Setujui akun siswa?', `${s.nama} (NISN ${s.nisn}) akan bisa mengikuti lomba dan mengunggah karya.`, 'Setujui')) putuskan(s, 'aktif', '');
  };
  const mintaPerbaikan = async (s) => {
    const d = await a.formAlert(
      'Minta Perbaikan Data',
      [
        { name: 'catatan', type: 'textarea', label: 'Apa yang perlu diperbaiki?', placeholder: 'Mis. kartu pelajar buram, kelas salah' },
        { name: 'hari', type: 'number', label: 'Batas waktu (hari)', value: '3', min: 1, max: 14 },
      ],
      'Kirim',
      (v) => ((v.catatan ?? '').trim().length < 5 ? 'Catatan minimal 5 karakter.' : Number(v.hari) >= 1 && Number(v.hari) <= 14 ? '' : 'Batas waktu 1–14 hari.'),
      `${s.nama} akan diminta memperbaiki data dan mengirim ulang.`
    );
    if (d) putuskan(s, 'perbaikan', d.catatan.trim(), Number(d.hari));
  };
  const tolak = async (s) => {
    const d = await a.formAlert(
      'Tolak Pendaftaran',
      [{ name: 'catatan', type: 'textarea', label: 'Alasan penolakan', placeholder: 'Akan dibaca siswa' }],
      'Tolak',
      (v) => ((v.catatan ?? '').trim().length < 5 ? 'Alasan minimal 5 karakter.' : ''),
      `Pendaftaran ${s.nama} akan ditolak. Siswa perlu mendaftar ulang.`
    );
    if (d) putuskan(s, 'ditolak', d.catatan.trim());
  };

  return (
    <div className="space-y-5">
      <Card className="flex flex-wrap items-center gap-4">
        <span className="grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-700"><IoPeopleOutline className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <strong className="block text-lg text-ink">{daftar.length} pendaftar menunggu</strong>
          <p className="text-sm text-muted">Periksa identitas & kartu pelajar sebelum menyetujui • {akun?.sekolah || 'Sekolah Anda'}</p>
        </div>
        {jumlahPerbaikan > 0 && <Pill tone="sky">{jumlahPerbaikan} perbaikan dikirim</Pill>}
        <Button variant="outline" icon={IoRefreshOutline} loading={memuat} onClick={muat}>Muat ulang</Button>
      </Card>

      {!guruAktif && (
        <Card className="flex items-center gap-3 border-amber-200 bg-amber-50/60">
          <IoLockClosedOutline className="size-6 text-amber-700" />
          <div><b className="block text-amber-900">Akun guru Anda belum disetujui</b><p className="text-sm text-amber-900">Verifikasi siswa dapat dilakukan setelah akun Anda disetujui admin.</p></div>
        </Card>
      )}
      {daftar.length > 0 && <KotakCari value={cari} onChange={setCari} placeholder="Cari nama, NISN, atau kelas siswa..." />}

      {memuat ? (
        <Kerangka baris={2} />
      ) : guruAktif && !daftar.length ? (
        <Card className="flex flex-col items-center gap-2 py-14 text-center">
          <IoCheckmarkDoneOutline className="size-12 text-emerald-500" />
          <b className="text-ink">Tidak ada pendaftar yang menunggu verifikasi 🎉</b>
        </Card>
      ) : daftar.length > 0 && !tampil.length ? (
        <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">Tidak ada pendaftar yang cocok dengan “{cari.trim()}”.</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {tampil.map((s) => (
            <Card key={s.id} as="article" className="ui-enter space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Pill tone={s.pernahDiperbaiki ? 'sky' : 'amber'}>{s.pernahDiperbaiki ? 'Perbaikan Dikirim' : 'Pendaftar Baru'}</Pill>
                <small className="inline-flex items-center gap-1 text-xs text-subtle"><IoCalendarOutline /> {fmtTgl(s.pernahDiperbaiki ? s.diperbaruiPada : s.didaftarPada)}</small>
              </div>
              <div className="flex items-center gap-3">
                <Avatar initials={inisial(s.nama)} />
                <h3 className="text-lg font-bold text-ink">{s.nama}</h3>
              </div>
              <ul className="grid gap-2 text-sm text-muted sm:grid-cols-2">
                <li className="flex items-center gap-2"><IoIdCardOutline className="text-navy" /> NISN {s.nisn}</li>
                <li className="flex items-center gap-2"><IoSchoolOutline className="text-navy" /> {[s.jenjang, s.kelas && `Kelas ${s.kelas}`].filter(Boolean).join(' • ') || '-'}</li>
                <li className="flex min-w-0 items-center gap-2"><IoMailOutline className="shrink-0 text-navy" /> <span className="truncate">{s.email || '-'}</span></li>
                {s.wa && <li className="flex items-center gap-2"><IoLogoWhatsapp className="text-navy" /> {s.wa}</li>}
              </ul>
              {s.catatanSiswa && <div className="rounded-xl bg-sky-50 p-3 text-sm text-sky-900"><b>Tanggapan siswa:</b> "{s.catatanSiswa}"</div>}
              <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
                <IoCardOutline className="size-6 text-navy" />
                <span className="min-w-0 flex-1 truncate text-sm text-ink">{s.namaKartuPelajar || 'Kartu pelajar belum diunggah'}</span>
                {s.kartuPelajar && <Button variant="white" size="sm" onClick={() => lihatKartu(s)}>Lihat</Button>}
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-line-soft pt-4">
                <Button variant="danger" size="sm" icon={IoCloseCircleOutline} disabled={sibuk} onClick={() => tolak(s)}>Tolak</Button>
                <Button variant="outline" size="sm" icon={IoCreateOutline} disabled={sibuk} onClick={() => mintaPerbaikan(s)}>Minta Perbaikan</Button>
                <Button size="sm" icon={IoCheckmarkCircle} disabled={sibuk} onClick={() => setujui(s)}>Setujui</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="text-center text-xs text-subtle">Hanya siswa yang mendaftar dengan sekolah yang sama dengan Anda yang tampil di sini. Setiap keputusan tercatat atas nama Anda dan terlihat oleh siswa.</p>
    </div>
  );
}
