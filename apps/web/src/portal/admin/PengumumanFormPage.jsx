/*
  Admin › Buat / Ubah Pengumuman (versi mobile: AdminPengumumanBaru.vue)
  /admin/pengumuman/baru  atau  /admin/pengumuman/:id
*/
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  IoBriefcaseOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoCloseOutline,
  IoCloudUploadOutline,
  IoDocumentAttachOutline,
  IoEyeOutline,
  IoHammerOutline,
  IoInformationCircleOutline,
  IoLinkOutline,
  IoMegaphoneOutline,
  IoPersonOutline,
  IoSaveOutline,
  IoSchoolOutline,
  IoSendOutline,
  IoVideocamOutline,
} from 'react-icons/io5';
import { Button, Card } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { AREA, BagianForm, INPUT, Isian, Kerangka } from '../ui.jsx';
import { rilisPengumuman, ambilPengumumanSatu, ubahPengumuman, terbitkanPengumuman, labelPenerima } from '@sikarya/services/adminService';
import { hariIniWita, tambahHari } from '@sikarya/lib/tahapanLomba';
import { fmtTanggal } from '@sikarya/lib/tanggal';

const hariIni = hariIniWita();
const DURASI = [
  { label: '7 hari', hari: 7 },
  { label: '14 hari', hari: 14 },
  { label: '30 hari', hari: 30 },
  { label: '60 hari', hari: 60 },
  { label: 'Tanpa batas', hari: 0 },
];
const OPSI_PENERIMA = [
  { key: 'siswa', label: 'Siswa', ket: 'Peserta lomba', icon: IoPersonOutline },
  { key: 'guru', label: 'Guru', ket: 'Guru pembimbing', icon: IoSchoolOutline },
  { key: 'juri', label: 'Juri', ket: 'Dewan juri aktif', icon: IoHammerOutline },
  { key: 'pimpinan', label: 'Pimpinan', ket: 'Pimpinan Dikda', icon: IoBriefcaseOutline },
];
const kosong = () => ({ judul: '', ringkasan: '', tautan: '', sampai: tambahHari(hariIni, 30), penerima: ['siswa', 'guru'] });
const urutPenerima = (p) => OPSI_PENERIMA.map((o) => o.key).filter((k) => p.includes(k));
const ukuran = (b) => (b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function PengumumanFormPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const { id } = useParams();
  const idUbah = /^\d+$/.test(id ?? '') ? Number(id) : 0;

  const [f, setF] = useState(kosong);
  const [galat, setGalat] = useState({});
  const [lampiran, setLampiran] = useState(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [asal, setAsal] = useState(null);
  const [memuatData, setMemuatData] = useState(!!idUbah);
  const [hapusLampiranLama, setHapusLampiranLama] = useState(false);

  useEffect(() => {
    if (!idUbah) {
      setAsal(null);
      setF(kosong());
      return;
    }
    let batal = false;
    (async () => {
      setMemuatData(true);
      try {
        const p = await ambilPengumumanSatu(idUbah);
        if (batal) return;
        if (!p) {
          a.toast('Pengumuman tidak ditemukan.', 'danger');
          return navigate(RUTE.admin.pengumuman);
        }
        setAsal(p);
        setF({ judul: p.judul, ringkasan: p.ringkasan, tautan: p.tautanRapat, sampai: p.tampilSampai, penerima: [...p.penerima] });
        setGalat({});
        setLampiran(null);
        setHapusLampiranLama(false);
      } catch (e) {
        a.toast(a.pesanGalat(e, 'Gagal memuat pengumuman.'), 'danger');
      } finally {
        if (!batal) setMemuatData(false);
      }
    })();
    return () => {
      batal = true;
    };
  }, [idUbah]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => {
    setF((p) => ({ ...p, [k]: v }));
    setGalat((g) => ({ ...g, [k]: '' }));
  };
  const terkunci = !!idUbah && asal?.status === 'terbit';
  const semuaDipilih = f.penerima.length === OPSI_PENERIMA.length;
  const lp = labelPenerima(f.penerima);
  const teksPenerima = lp === 'Semua peran' ? 'semua peran (siswa, guru, juri & pimpinan)' : lp.toLowerCase().replace(/ · /g, ', ');
  const kirimEmailSekolah = f.penerima.includes('siswa') || f.penerima.includes('guru');
  const lampiranLama = !!asal?.lampiranPath;
  const adaLampiran = !!lampiran || (lampiranLama && !hapusLampiranLama);
  const sisaHari = f.sampai ? Math.round((Date.parse(f.sampai) - Date.parse(hariIni)) / 86_400_000) : 0;
  const durasiAktif = f.sampai ? sisaHari : 0;

  const togglePenerima = (k) => {
    if (terkunci) return;
    set('penerima', urutPenerima(f.penerima.includes(k) ? f.penerima.filter((x) => x !== k) : [...f.penerima, k]));
  };
  const pilihLampiran = async () => {
    const berkas = await a.pilihBerkas('application/pdf', 10);
    if (berkas) setLampiran(berkas);
  };

  const periksa = () => {
    const t = f.tautan.trim();
    const g = {
      judul: f.judul.trim().length >= 5 ? '' : 'Judul minimal 5 karakter.',
      tautan: !t || /^https?:\/\/\S+$/i.test(t) ? '' : 'Tautan rapat harus diawali https://',
      sampai: !f.sampai || f.sampai >= hariIni || (idUbah && f.sampai === asal?.tampilSampai) ? '' : 'Tanggal tampil tidak boleh sebelum hari ini.',
      penerima: f.penerima.length ? '' : 'Pilih minimal satu penerima.',
    };
    setGalat(g);
    return !Object.values(g).some(Boolean);
  };
  const pesanTerbit = () => `"${f.judul.trim()}" dikirim ke ${teksPenerima}${kirimEmailSekolah ? ' dan ke email sekolah' : ''}. Penerima tidak bisa diubah setelah terbit.`;
  const keDetail = (idP) => navigate(`${RUTE.admin.pengumuman}?id=${idP}`, { replace: true });

  const simpan = async (draf) => {
    if (menyimpan) return;
    if (!periksa()) return a.toast('Periksa kembali isian yang ditandai merah.', 'warning');
    if (idUbah) return simpanUbah(draf);
    if (!draf && !(await a.konfirmasi('Terbitkan pengumuman?', pesanTerbit(), 'Terbitkan'))) return;
    setMenyimpan(true);
    try {
      const r = await a.jalankan(
        draf ? 'Menyimpan draf...' : 'Menerbitkan pengumuman...',
        () => rilisPengumuman({ judul: f.judul.trim(), ringkasan: f.ringkasan.trim(), draf, tautanRapat: f.tautan, lampiran, tampilSampai: f.sampai, penerima: f.penerima }),
        draf ? 'Draf pengumuman disimpan.' : 'Pengumuman berhasil diterbitkan.'
      );
      if (r) keDetail(r.id);
    } finally {
      setMenyimpan(false);
    }
  };
  /** Simpan perubahan; untuk draf, `draf=false` sekaligus menerbitkan. */
  const simpanUbah = async (draf) => {
    const p = asal;
    if (!p) return;
    const terbitkan = p.status === 'draf' && !draf;
    if (terbitkan && !(await a.konfirmasi('Terbitkan pengumuman?', pesanTerbit(), 'Terbitkan'))) return;
    setMenyimpan(true);
    try {
      const r = await a.jalankan(
        terbitkan ? 'Menerbitkan pengumuman...' : 'Menyimpan perubahan...',
        async () => {
          await ubahPengumuman(p.id, {
            judul: f.judul.trim(), ringkasan: f.ringkasan.trim(), tautanRapat: f.tautan, tampilSampai: f.sampai,
            lampiran: lampiran ? lampiran : hapusLampiranLama ? null : undefined,
            penerima: terkunci ? undefined : f.penerima,
          });
          if (terbitkan) await terbitkanPengumuman(p.id);
          return { ok: true };
        },
        terbitkan ? 'Pengumuman berhasil diterbitkan.' : 'Perubahan pengumuman disimpan.'
      );
      if (r) keDetail(p.id);
    } finally {
      setMenyimpan(false);
    }
  };

  const adaIsian = !!(f.judul.trim() || f.ringkasan.trim() || f.tautan.trim() || lampiran);
  const adaPerubahan =
    !!asal &&
    (f.judul.trim() !== asal.judul || f.ringkasan.trim() !== asal.ringkasan || f.tautan.trim() !== asal.tautanRapat || f.sampai !== asal.tampilSampai || !!lampiran || hapusLampiranLama || f.penerima.join() !== asal.penerima.join());
  const tutup = async () => {
    if (idUbah) {
      if (adaPerubahan && !(await a.konfirmasi('Buang perubahan?', 'Perubahan yang belum disimpan akan hilang.', 'Buang', true))) return;
      return navigate(RUTE.admin.pengumuman);
    }
    if (adaIsian && !(await a.konfirmasi('Batalkan pengumuman?', 'Isian yang sudah diketik tidak disimpan. Pilih "Simpan Draf" bila ingin melanjutkan nanti.', 'Batalkan', true))) return;
    navigate(-1);
  };

  if (memuatData) return <Kerangka baris={3} />;

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); simpan(false); }} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-6">
        <p className="flex gap-3 rounded-2xl border border-navy/15 bg-soft/40 p-4 text-sm text-muted">
          <IoInformationCircleOutline className="size-5 shrink-0 text-navy" />
          {terkunci ? (
            <span>Pengumuman ini <b className="text-ink">sudah terbit</b>. Perubahan langsung tampil di portal dengan label <b className="text-ink">"Diperbarui"</b>, tanpa mengirim notifikasi atau email ulang.</span>
          ) : (
            <span>
              Pengumuman yang diterbitkan langsung tampil dan dikirim sebagai notifikasi ke <b className="text-ink">{teksPenerima || '…'}</b>.
              {kirimEmailSekolah && <> Salinannya juga dikirim lewat <b className="text-ink">email</b> ke sekolah yang emailnya sudah terdaftar.</>}
            </span>
          )}
        </p>

        <BagianForm no={1} judul="Kirim ke" sub={terkunci ? 'Penerima pengumuman yang sudah terbit tidak bisa diubah. Tarik ke draf terlebih dahulu bila ingin mengganti.' : 'Pilih satu atau lebih peran. Hanya peran yang dipilih yang menerima notifikasi dan bisa membaca pengumuman ini.'}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {OPSI_PENERIMA.map((o) => {
              const on = f.penerima.includes(o.key);
              return (
                <button key={o.key} type="button" disabled={terkunci} aria-pressed={on} onClick={() => togglePenerima(o.key)}
                  className={cx('ui-press relative flex items-center gap-3 rounded-2xl border-2 p-3 text-left disabled:cursor-not-allowed disabled:opacity-70', on ? 'border-navy bg-soft/60' : 'border-line-soft hover:border-line')}>
                  <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', on ? 'bg-navy text-white' : 'bg-surface text-navy')}><o.icon className="size-5" /></span>
                  <span><b className="block text-sm font-bold text-ink">{o.label}</b><small className="text-xs text-muted">{o.ket}</small></span>
                  {on && <IoCheckmarkCircle className="absolute top-2 right-2 size-4 text-navy" />}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between">
            {!terkunci && <button type="button" className="text-sm font-bold text-navy hover:underline" onClick={() => set('penerima', semuaDipilih ? [] : OPSI_PENERIMA.map((o) => o.key))}>{semuaDipilih ? 'Kosongkan pilihan' : 'Pilih semua peran'}</button>}
            {galat.penerima && <small className="text-xs font-medium text-red-600">{galat.penerima}</small>}
          </div>
        </BagianForm>

        <BagianForm no={2} judul="Isi Pengumuman">
          <Isian label="Judul" wajib galat={galat.judul} bantuan={`${f.judul.trim().length}/150 karakter`}>
            <input className={INPUT} value={f.judul} maxLength={150} placeholder="Mis. Technical Meeting FLS2N Kota Manado" onChange={(e) => set('judul', e.target.value)} />
          </Isian>
          <Isian label="Isi pengumuman" bantuan={`${f.ringkasan.length}/2000 karakter`}>
            <textarea rows={7} maxLength={2000} className={AREA} value={f.ringkasan} placeholder="Tulis informasi lengkap: waktu, tempat, siapa yang wajib hadir, berkas yang dibawa, dll." onChange={(e) => set('ringkasan', e.target.value)} />
          </Isian>
        </BagianForm>

        <BagianForm no={3} judul="Masa Tampil" sub="Setelah tanggal ini pengumuman otomatis pindah ke arsip, tetapi tetap bisa dibuka.">
          <div className="flex flex-wrap gap-2">
            {DURASI.map((o) => (
              <button key={o.label} type="button" onClick={() => set('sampai', o.hari ? tambahHari(hariIni, o.hari) : '')}
                className={cx('ui-press rounded-full px-4 py-1.5 text-sm font-semibold', durasiAktif === o.hari ? 'bg-navy text-white' : 'bg-surface text-muted hover:text-navy')}>
                {o.label}
              </button>
            ))}
          </div>
          {f.sampai ? (
            <Isian label="Tampil sampai" galat={galat.sampai} bantuan={`Tampil hingga ${fmtTanggal(f.sampai)} (${sisaHari} hari lagi).`} className="max-w-xs">
              <input type="date" className={INPUT} value={f.sampai} min={hariIni} onChange={(e) => e.target.value && set('sampai', e.target.value)} />
            </Isian>
          ) : (
            <p className="text-sm text-muted">Pengumuman tampil terus sampai diarsipkan manual.</p>
          )}
        </BagianForm>

        <BagianForm no={4} judul="Tautan & Lampiran" opsional>
          <Isian label="Tautan rapat daring" galat={galat.tautan}>
            <div className="relative">
              <IoLinkOutline className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle" />
              <input type="url" className={cx(INPUT, 'pl-10')} value={f.tautan} placeholder="https://meet.google.com/..." onChange={(e) => set('tautan', e.target.value)} />
            </div>
          </Isian>
          <div>
            <span className="text-sm font-semibold text-ink">Lampiran PDF (surat edaran, jadwal, daftar pemenang)</span>
            {lampiran ? (
              <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-line-soft p-3">
                <IoDocumentAttachOutline className="size-6 text-navy" />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{lampiran.name}</b><small className="text-xs text-muted">{ukuran(lampiran.size)}</small></span>
                <button type="button" aria-label="Hapus lampiran" onClick={() => setLampiran(null)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
              </div>
            ) : lampiranLama && !hapusLampiranLama ? (
              <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-line-soft p-3">
                <IoDocumentAttachOutline className="size-6 text-navy" />
                <span className="min-w-0 flex-1"><b className="block truncate text-sm text-ink">{asal?.namaLampiran || 'Lampiran PDF'}</b><small className="text-xs text-muted">Lampiran saat ini</small></span>
                <Button variant="outline" size="sm" onClick={pilihLampiran}>Ganti</Button>
                <button type="button" aria-label="Hapus lampiran" onClick={() => setHapusLampiranLama(true)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-600"><IoCloseOutline className="size-5" /></button>
              </div>
            ) : (
              <button type="button" onClick={pilihLampiran} className="ui-press mt-1.5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line p-5 text-sm font-semibold text-navy hover:bg-surface">
                <IoCloudUploadOutline className="size-5" /> Pilih berkas PDF <small className="font-normal text-subtle">maks. 10 MB</small>
              </button>
            )}
          </div>
        </BagianForm>
      </div>

      {/* Pratinjau & aksi */}
      <aside className="space-y-4 xl:sticky xl:top-24 xl:h-fit">
        <Card className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-bold text-ink"><IoEyeOutline /> Pratinjau di portal {teksPenerima || 'penerima'}</h3>
          <article className="flex gap-3 rounded-xl border border-line-soft p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-soft text-navy"><IoMegaphoneOutline className="size-5" /></span>
            <div className="min-w-0">
              <b className="block text-sm text-ink">{f.judul.trim() || 'Judul pengumuman'}</b>
              <p className="line-clamp-4 text-xs whitespace-pre-line text-muted">{f.ringkasan.trim() || 'Isi pengumuman akan tampil di sini.'}</p>
              <div className="mt-1 flex flex-wrap gap-x-2 text-[11px] text-subtle">
                <span className="inline-flex items-center gap-1"><IoCalendarOutline /> {fmtTanggal(asal?.diterbitkan?.slice(0, 10) || hariIni)}</span>
                {terkunci && <span>• Diperbarui</span>}
                {f.sampai && <span>• Berlaku s.d. {fmtTanggal(f.sampai)}</span>}
              </div>
              {(f.tautan.trim() || adaLampiran) && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {f.tautan.trim() && <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-navy"><IoVideocamOutline /> Gabung rapat</span>}
                  {adaLampiran && <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5 text-[11px] font-semibold text-navy"><IoDocumentAttachOutline /> Lampiran PDF</span>}
                </div>
              )}
            </div>
          </article>
        </Card>
        {terkunci ? (
          <Button size="lg" className="w-full" icon={IoSaveOutline} loading={menyimpan} onClick={() => simpan(false)}>{menyimpan ? 'Menyimpan...' : 'Simpan Perubahan'}</Button>
        ) : (
          <>
            <Button type="submit" size="lg" className="w-full" icon={IoSendOutline} loading={menyimpan}>{menyimpan ? 'Menyimpan...' : 'Terbitkan'}</Button>
            <Button variant="soft" className="w-full" icon={IoSaveOutline} disabled={menyimpan} onClick={() => simpan(true)}>Simpan Draf</Button>
          </>
        )}
        <Button variant="ghost" className="w-full" onClick={tutup}>Batal</Button>
      </aside>
    </form>
  );
}
