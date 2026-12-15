/*
  Popup detail lomba untuk siswa (dipakai Beranda & katalog Lomba):
  poster, jadwal, bidang + tombol Daftar, persyaratan, juknis.
*/
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoCalendarOutline, IoCheckmarkCircle, IoDocumentTextOutline, IoEllipseOutline, IoLayersOutline, IoPeopleOutline, IoRadioButtonOnOutline } from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Button } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { LihatGambar } from '../ui.jsx';
import { ambilUrlJuknis } from '@sikarya/services/siswaService';
import { labelPeserta, ringkasJenis } from '@sikarya/lib/jenisKarya';
import { fmtTanggal, periodePendaftaran, belumDibuka } from '@sikarya/lib/tanggal';
import { daftarTahap, hariIniWita, teksJamBatas } from '@sikarya/lib/tahapanLomba';

export function keadaanLomba(l, akun, karya) {
  const belumBuka = belumDibuka(l.mulai);
  const ditutup = !!l.jadwal.batasUnggah && l.jadwal.batasUnggah < hariIniWita();
  const j = akun?.jenjang;
  const cocok = !j || !l.jenjang.length || l.jenjang.includes(j);
  const sudahKirim = (idBidang) => (karya ?? []).some((k) => k.idBidang === idBidang);
  const ikut = l.bidang.some((b) => sudahKirim(b.id));
  return { belumBuka, ditutup, cocok, ikut, sudahKirim };
}

function syaratLomba(d) {
  return [
    `Siswa aktif jenjang ${d.jenjang.length ? d.jenjang.join(', ') : 'SMA/SMK/SLB/MA'} di Kota Manado.`,
    'Akun SIKARYA sudah diverifikasi guru (status aktif) dan NISN terdaftar di Dapodik.',
    'Didampingi guru pembimbing dari sekolah asal.',
    d.kuotaMaks ? `Maksimal ${d.kuotaMaks} peserta per sekolah untuk setiap bidang.` : 'Tidak ada batas jumlah peserta per sekolah.',
    'Satu siswa hanya dapat mengirim satu karya pada setiap bidang.',
    ...d.bidang.map((b) => `Bidang ${b.nama}: karya berupa ${ringkasJenis(b.jenisKarya).toLowerCase()}, ${labelPeserta(b.jenisPeserta, b.minAnggota, b.maksAnggota).toLowerCase()}.`),
    ...(d.kuotaTotal ? [`Kuota total lomba ${d.kuotaTotal} peserta (siapa cepat dia dapat).`] : []),
    ...d.syarat,
    `Pendaftaran paling lambat ${fmtTanggal(d.jadwal.batasDaftar) || fmtTanggal(d.batas)}; unggah karya paling lambat ${fmtTanggal(d.jadwal.batasUnggah || d.batas)} pukul ${teksJamBatas(d.jadwal)}.`,
  ];
}

/** lomba: LombaSiswa | null. pesertaBidang: { [idBidang]: jumlah } (opsional). */
export default function DetailLomba({ lomba, akun, karya, pesertaBidang, onClose }) {
  const a = useAksi();
  const navigate = useNavigate();
  const [poster, setPoster] = useState('');
  const k = lomba ? keadaanLomba(lomba, akun, karya) : null;

  const tombol = (idBidang) => {
    if (k.sudahKirim(idBidang)) return { teks: 'Lihat Karya', variant: 'soft', nonaktif: false };
    if (k.belumBuka) return { teks: 'Segera', variant: 'gray', nonaktif: true };
    if (k.ditutup) return { teks: 'Ditutup', variant: 'gray', nonaktif: true };
    if (!k.cocok) return { teks: 'Bukan jenjang Anda', variant: 'gray', nonaktif: true };
    return { teks: 'Daftar', variant: 'primary', nonaktif: false };
  };
  const daftar = (idBidang) => {
    onClose();
    if (k.sudahKirim(idBidang)) return navigate(RUTE.siswa.karya);
    if (k.belumBuka) return a.info('Pendaftaran Belum Dibuka', `Pendaftaran lomba ini dibuka mulai ${fmtTanggal(lomba.mulai)}.`);
    navigate(`${RUTE.siswa.unggah}?id=${lomba.id}&bidang=${idBidang}`);
  };
  const unduhJuknis = async () => {
    const url = await a.jalankan('Membuka juknis...', () => ambilUrlJuknis(lomba.id));
    if (url) a.bukaUrl(url);
  };
  const jumlahPeserta = (b) => pesertaBidang?.[b.id];

  return (
    <>
      <Modal open={!!lomba} onClose={onClose} title={lomba?.nama ?? ''} subtitle={lomba ? `${lomba.kategori || 'Lomba'} • Jenjang ${lomba.jenjang.length ? lomba.jenjang.join(' / ') : 'semua'}` : ''} icon={IoLayersOutline} size="xl"
        footer={lomba?.adaJuknis && <Button variant="outline" icon={IoDocumentTextOutline} onClick={unduhJuknis}>Unduh Petunjuk Teknis (Juknis)</Button>}>
        {lomba && (
          <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
            <div className="space-y-4">
              {lomba.poster ? (
                <button type="button" onClick={() => setPoster(lomba.poster)} className="block w-full overflow-hidden rounded-2xl ring-1 ring-line-soft">
                  <img src={lomba.poster} alt={`Poster ${lomba.nama}`} className="aspect-[3/4] w-full object-cover transition hover:scale-[1.02]" />
                </button>
              ) : (
                <div className="grid aspect-[3/4] place-items-center rounded-2xl bg-gradient-to-br from-navy to-primary text-white"><IoLayersOutline className="size-14 opacity-60" /></div>
              )}
              <div className="grid grid-cols-2 gap-2 text-center lg:grid-cols-1">
                <div className="rounded-xl bg-surface p-3"><small className="block text-xs text-subtle">Pendaftaran</small><b className="text-sm text-ink">{periodePendaftaran(lomba.mulai, lomba.jadwal.batasDaftar || lomba.batas)}</b></div>
                <div className="rounded-xl bg-surface p-3"><small className="block text-xs text-subtle">Batas unggah</small><b className="text-sm text-ink">{fmtTanggal(lomba.jadwal.batasUnggah || lomba.batas) || '-'}, {teksJamBatas(lomba.jadwal)}</b></div>
              </div>
            </div>
            <div className="min-w-0 space-y-5">
              {lomba.deskripsi && <p className="text-sm whitespace-pre-line text-muted">{lomba.deskripsi}</p>}
              <section>
                <h3 className="mb-2 inline-flex items-center gap-2 text-sm font-bold text-ink"><IoCalendarOutline className="text-navy" /> Jadwal</h3>
                <ol className="grid gap-2 sm:grid-cols-2">
                  {daftarTahap(lomba.jadwal).map((t) => {
                    const keadaan = t.keadaan === 'kosong' ? 'nanti' : t.keadaan;
                    const Ikon = keadaan === 'selesai' ? IoCheckmarkCircle : keadaan === 'berjalan' ? IoRadioButtonOnOutline : IoEllipseOutline;
                    return (
                      <li key={t.label} className={cx('flex items-start gap-2 rounded-xl border p-3', keadaan === 'berjalan' ? 'border-emerald-300 bg-emerald-50/60' : 'border-line-soft')}>
                        <Ikon className={cx('mt-0.5 size-4 shrink-0', keadaan === 'selesai' ? 'text-emerald-600' : keadaan === 'berjalan' ? 'text-emerald-600' : 'text-subtle')} />
                        <span><small className="block text-xs text-subtle">{t.label}</small><b className="text-sm text-ink">{t.kode === 'unggah' && t.selesai ? `${t.rentang}, batas ${teksJamBatas(lomba.jadwal)}` : t.rentang}</b></span>
                      </li>
                    );
                  })}
                </ol>
              </section>
              <section>
                <h3 className="mb-2 inline-flex items-center gap-2 text-sm font-bold text-ink"><IoLayersOutline className="text-navy" /> Pilih Bidang Lomba</h3>
                {!lomba.bidang.length && <p className="rounded-xl bg-surface p-4 text-sm text-muted">Bidang lomba belum ditentukan admin.</p>}
                <div className="space-y-2">
                  {lomba.bidang.map((b, i) => {
                    const t = tombol(b.id);
                    return (
                      <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line-soft p-3">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-soft text-sm font-bold text-navy">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <b className="block text-sm text-ink">{b.nama}</b>
                          <small className="block text-xs text-muted">{ringkasJenis(b.jenisKarya)} • {labelPeserta(b.jenisPeserta, b.minAnggota, b.maksAnggota)}{jumlahPeserta(b) != null && <> • <IoPeopleOutline className="inline" /> {jumlahPeserta(b)} peserta</>}</small>
                          {b.deskripsi && <small className="mt-1 block text-xs text-subtle">{b.deskripsi}</small>}
                        </div>
                        <Button size="sm" variant={t.variant} disabled={t.nonaktif} onClick={() => daftar(b.id)}>{t.teks}</Button>
                      </div>
                    );
                  })}
                </div>
              </section>
              <section>
                <h3 className="mb-2 text-sm font-bold text-ink">Persyaratan</h3>
                <ul className="space-y-1.5">
                  {syaratLomba(lomba).map((s) => (
                    <li key={s} className="flex gap-2 text-sm text-muted"><IoCheckmarkCircle className="mt-0.5 size-4 shrink-0 text-emerald-600" /> {s}</li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        )}
      </Modal>
      <LihatGambar src={poster} judul={lomba ? `Poster ${lomba.nama}` : ''} onClose={() => setPoster('')} />
    </>
  );
}
