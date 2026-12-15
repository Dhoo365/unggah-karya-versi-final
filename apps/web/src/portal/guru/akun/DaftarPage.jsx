/*
  Pendaftaran akun guru pembimbing (versi mobile: GuruPendaftaran.vue)  —  /daftar/guru
*/
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IoCloseOutline, IoCloudUploadOutline, IoDocumentAttachOutline, IoSchoolOutline, IoSendOutline, IoShieldCheckmarkOutline } from 'react-icons/io5';
import { Button, Card } from '../../../components/ui/index.js';
import { cx } from '../../../lib/cx.js';
import { useAksi } from '../../aksi.js';
import HalamanAkun from '../../akun/HalamanAkun.jsx';
import { bukaBantuan } from '../../peran.jsx';
import { RUTE } from '../../rute.js';
import { INPUT, Isian } from '../../ui.jsx';
import { Sandi } from '../../siswa/akun/DaftarPage.jsx';
import { daftarAkunGuru } from '@sikarya/services/guruService';
import { ambilDaftarSekolah, CABDIN_DEFAULT } from '@sikarya/services/sekolahService';

const angka = (v, maks) => v.replace(/\D/g, '').slice(0, maks);

export default function DaftarPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const [f, setF] = useState({ nuptk: '', nik: '', nama: '', idSekolah: 0, mapel: '', wa: '', email: '', sandi: '', konfirmasi: '', setuju: false });
  const [sekolahList, setSekolahList] = useState([]);
  const [berkas, setBerkas] = useState(null);
  const [galatBerkas, setGalatBerkas] = useState('');
  const [seret, setSeret] = useState(false);
  const [dicoba, setDicoba] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    ambilDaftarSekolah().then(setSekolahList).catch(() => a.toast('Gagal memuat daftar sekolah. Periksa koneksi internet.', 'danger'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const terima = (file) => {
    setGalatBerkas('');
    if (!file) return;
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      setBerkas(null);
      return setGalatBerkas('Format berkas harus PDF, JPG, atau PNG.');
    }
    if (file.size > 2 * 1024 * 1024) {
      setBerkas(null);
      return setGalatBerkas('Ukuran berkas maksimum 2 MB.');
    }
    setBerkas(file);
  };
  const pilih = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf,image/jpeg,image/png';
    input.onchange = () => terima(input.files?.[0]);
    input.click();
  };

  const galat = {
    nuptk: /^\d{16}$/.test(f.nuptk) ? '' : 'NUPTK / PegID harus 16 digit angka.',
    nik: /^\d{16}$/.test(f.nik) ? '' : 'NIK harus 16 digit angka.',
    nama: f.nama.length >= 3 ? '' : 'Nama lengkap & gelar wajib diisi.',
    sekolah: f.idSekolah ? '' : 'Pilih satuan pendidikan dari daftar.',
    mapel: f.mapel.length >= 2 ? '' : 'Mata pelajaran / bidang binaan wajib diisi.',
    wa: /^8\d{8,11}$/.test(f.wa) ? '' : 'Masukkan nomor tanpa 0 di depan, contoh: 812 3456 7890.',
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) ? '' : 'Format email belum benar.',
    sandi: f.sandi.length >= 8 && /[A-Za-z]/.test(f.sandi) && /\d/.test(f.sandi) ? '' : 'Minimal 8 karakter, kombinasi huruf dan angka.',
    konfirmasi: f.konfirmasi && f.konfirmasi === f.sandi ? '' : 'Konfirmasi belum sama dengan kata sandi.',
    berkas: berkas ? '' : galatBerkas || 'Surat Tugas / SK wajib diunggah.',
    setuju: f.setuju ? '' : 'Pernyataan harus disetujui untuk melanjutkan.',
  };
  const t = (k) => (dicoba || (k === 'berkas' && galatBerkas) ? galat[k] : '');

  const kirim = async (e) => {
    e.preventDefault();
    setDicoba(true);
    if (Object.values(galat).some(Boolean)) return a.toast('Periksa kembali isian yang ditandai merah.', 'warning');
    if (mengirim) return;
    if (!(await a.konfirmasi('Kirim pendaftaran?', `Data ${f.nama} akan dikirim ke Admin Dikda Sulut untuk diperiksa (estimasi 1–2 hari kerja).`, 'Kirim'))) return;
    setMengirim(true);
    // Jangan menulis kata sandi ke console atau log.
    const r = await a.jalankan(
      'Mengirim pendaftaran...',
      () => daftarAkunGuru({ nuptk: f.nuptk, nik: f.nik, nama: f.nama, cabang: CABDIN_DEFAULT, idSekolah: f.idSekolah, mapel: f.mapel, wa: '+62' + f.wa, email: f.email, sandi: f.sandi, berkas }),
      'Pendaftaran berhasil dikirim.'
    );
    setMengirim(false);
    if (!r) return;
    setF((p) => ({ ...p, sandi: '', konfirmasi: '' }));
    try {
      sessionStorage.setItem('sikarya_daftar_guru', JSON.stringify({ noReg: r.noReg, nama: f.nama, email: f.email, nuptk: f.nuptk, sekolah: sekolahList.find((s) => s.id === f.idSekolah)?.nama ?? '' }));
    } catch {
      /* abaikan */
    }
    if (!r.berkasTersimpan) a.toast('Akun terdaftar, tetapi SK gagal diunggah. Unggah ulang setelah masuk.', 'warning');
    navigate(RUTE.guru.statusAkun, { replace: true });
  };

  return (
    <HalamanAkun kembali={RUTE.daftar} label="Registrasi Guru Pembimbing" ikonLabel={IoSchoolOutline} judul="Daftar Akun Guru Pembimbing"
      sub="Guru pembimbing memverifikasi akun siswa, mendampingi, dan mengunggah karya siswa di sekolahnya." onBantuan={() => bukaBantuan(a)}>
      <p className="flex gap-3 rounded-2xl border border-navy/15 bg-soft/50 p-4 text-sm text-muted">
        <IoShieldCheckmarkOutline className="size-6 shrink-0 text-navy" />
        <span><b className="block text-ink">Diverifikasi Admin Dikda Sulut</b>Data dan Surat Tugas / SK pembimbing Anda diperiksa admin dinas (1–2 hari kerja). Setelah disetujui, Anda bisa masuk menggunakan NUPTK.</span>
      </p>
      <form noValidate onSubmit={kirim}>
        <Card className="space-y-8 p-6 sm:p-8">
          <section className="space-y-4">
            <h2 className="text-sm font-bold tracking-wide text-subtle uppercase">Identitas Guru</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Isian label="NUPTK / PegID" wajib galat={t('nuptk')} bantuan={`${f.nuptk.length}/16 digit`}>
                <input inputMode="numeric" className={INPUT} value={f.nuptk} placeholder="16 digit" onChange={(e) => set('nuptk', angka(e.target.value, 16))} />
              </Isian>
              <Isian label="NIK" wajib galat={t('nik')} bantuan={`${f.nik.length}/16 digit`}>
                <input inputMode="numeric" className={INPUT} value={f.nik} placeholder="16 digit sesuai KTP" onChange={(e) => set('nik', angka(e.target.value, 16))} />
              </Isian>
            </div>
            <Isian label="Nama Lengkap & Gelar" wajib galat={t('nama')}>
              <input className={INPUT} value={f.nama} placeholder="Mis. Dra. Maria Lumenta, M.Pd." onChange={(e) => set('nama', e.target.value)} />
            </Isian>
          </section>
          <section className="space-y-4">
            <h2 className="text-sm font-bold tracking-wide text-subtle uppercase">Satuan Pendidikan</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Isian label="Sekolah (Kota Manado)" wajib galat={t('sekolah')}>
                <select className={INPUT} value={f.idSekolah} onChange={(e) => set('idSekolah', Number(e.target.value))}>
                  <option value={0} disabled>{sekolahList.length ? 'Pilih sekolah' : 'Memuat daftar sekolah...'}</option>
                  {sekolahList.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
                </select>
              </Isian>
              <Isian label="Mata Pelajaran / Bidang Binaan" wajib galat={t('mapel')}>
                <input className={INPUT} value={f.mapel} placeholder="Mis. Seni Budaya" onChange={(e) => set('mapel', e.target.value)} />
              </Isian>
            </div>
          </section>
          <section className="space-y-4">
            <h2 className="text-sm font-bold tracking-wide text-subtle uppercase">Kontak & Keamanan</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Isian label="Nomor WhatsApp" wajib galat={t('wa')}>
                <div className="flex">
                  <span className="grid place-items-center rounded-l-xl border border-r-0 border-line bg-surface px-3 text-sm font-semibold text-muted">+62</span>
                  <input inputMode="tel" className={cx(INPUT, 'rounded-l-none')} value={f.wa} placeholder="812 3456 7890" onChange={(e) => set('wa', angka(e.target.value, 13))} />
                </div>
              </Isian>
              <Isian label="Email Aktif" wajib galat={t('email')}>
                <input type="email" className={INPUT} value={f.email} placeholder="nama@gmail.com" autoComplete="email" onChange={(e) => set('email', e.target.value.trim())} />
              </Isian>
              <Isian label="Kata Sandi" wajib galat={t('sandi')}>
                <Sandi value={f.sandi} onChange={(v) => set('sandi', v)} placeholder="Min. 8 karakter, huruf & angka" />
              </Isian>
              <Isian label="Konfirmasi Kata Sandi" wajib galat={t('konfirmasi')}>
                <Sandi value={f.konfirmasi} onChange={(v) => set('konfirmasi', v)} placeholder="Ulangi kata sandi" />
              </Isian>
            </div>
          </section>
          <section className="space-y-2">
            <h2 className="text-sm font-bold tracking-wide text-subtle uppercase">Surat Tugas / SK Pembimbing <i className="text-red-600 not-italic">*</i></h2>
            {berkas ? (
              <div className="flex items-center gap-3 rounded-xl border border-line-soft p-3">
                <IoDocumentAttachOutline className="size-6 text-navy" />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{berkas.name}</b><small className="text-xs text-muted">{berkas.size >= 1048576 ? (berkas.size / 1048576).toFixed(1) + ' MB' : Math.ceil(berkas.size / 1024) + ' KB'}</small></span>
                <button type="button" aria-label="Hapus berkas" onClick={() => setBerkas(null)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
              </div>
            ) : (
              <button type="button" onClick={pilih}
                onDragOver={(e) => { e.preventDefault(); setSeret(true); }} onDragLeave={() => setSeret(false)} onDrop={(e) => { e.preventDefault(); setSeret(false); terima(e.dataTransfer.files?.[0]); }}
                className={cx('ui-press flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed p-8 text-center', seret ? 'border-navy bg-soft/40' : t('berkas') ? 'border-red-300' : 'border-line hover:bg-surface')}>
                <IoCloudUploadOutline className="size-10 text-navy" />
                <b className="text-sm text-ink">Klik atau seret berkas ke sini</b>
                <small className="text-xs text-muted">PDF, JPG, atau PNG • maks. 2 MB</small>
              </button>
            )}
            {t('berkas') && <small className="block text-xs font-medium text-red-600">{t('berkas')}</small>}
          </section>
          <label className={cx('flex cursor-pointer gap-3 rounded-xl p-4 text-sm', t('setuju') ? 'bg-red-50 text-red-800' : 'bg-surface text-muted')}>
            <input type="checkbox" checked={f.setuju} onChange={(e) => set('setuju', e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-navy" />
            <span>Saya menyatakan data yang diisikan benar dan bersedia menjadi guru pembimbing yang bertanggung jawab atas verifikasi siswa di sekolah saya.</span>
          </label>
          <div className="space-y-3">
            <Button type="submit" size="lg" className="w-full" icon={IoSendOutline} loading={mengirim}>{mengirim ? 'Mengirim...' : 'Kirim Pendaftaran'}</Button>
            <p className="text-center text-sm text-muted">Sudah punya akun? <Link to={RUTE.guru.login} className="font-bold text-navy hover:underline">Masuk di sini</Link></p>
          </div>
        </Card>
      </form>
    </HalamanAkun>
  );
}
