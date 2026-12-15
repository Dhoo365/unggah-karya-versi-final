/*
  Admin › Detail lomba (modal baca-saja), dibuka dari Verifikasi Data.
  Menampilkan info lomba, jadwal tahapan, bidang (jenis karya & peserta), syarat, juknis & poster,
  supaya admin bisa mencocokkan karya dengan ketentuan lombanya tanpa meninggalkan halaman.
*/
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoCalendarOutline,
  IoCheckmarkCircleOutline,
  IoDocumentTextOutline,
  IoImageOutline,
  IoLayersOutline,
  IoOpenOutline,
  IoPeopleOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Button, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { LihatGambar } from '../ui.jsx';
import { ambilDaftarLombaAdmin, urlJuknis, urlDokumenLomba, JENJANG_LOMBA } from '@sikarya/services/adminService';
import { namaBerkas, PesanError } from '@sikarya/lib/supabase';
import { daftarTahap, tahapSekarang, teksJamBatas } from '@sikarya/lib/tahapanLomba';
import { labelPeserta, ringkasJenis } from '@sikarya/lib/jenisKarya';

const LABEL_JENJANG = Object.fromEntries(JENJANG_LOMBA.map((j) => [j.kode, j.label]));
const STATUS = {
  draf: ['Draf', 'gray'],
  dibuka: ['Pendaftaran Buka', 'green'],
  ditutup: ['Tahap Penjurian', 'amber'],
  selesai: ['Selesai', 'gray'],
};
const KEADAAN = { selesai: ['Selesai', 'gray'], berjalan: ['Berjalan', 'green'], nanti: ['Akan datang', 'blue'], kosong: ['Belum diatur', 'gray'] };

// Daftar lomba disimpan sebentar supaya membuka detail berulang kali tidak memuat ulang.
let cache = { waktu: 0, data: null };
async function ambilLomba(paksa) {
  if (!paksa && cache.data && Date.now() - cache.waktu < 60_000) return cache.data;
  const data = await ambilDaftarLombaAdmin();
  cache = { waktu: Date.now(), data };
  return data;
}

function Bagian({ ikon: Ikon, judul, children }) {
  return (
    <section className="space-y-3">
      <h4 className="flex items-center gap-2 text-sm font-bold text-ink"><Ikon className="size-4 text-navy" /> {judul}</h4>
      {children}
    </section>
  );
}

/** `idLomba` null = tertutup. `idBidang` (opsional) = bidang karya yang sedang diperiksa, ditandai. */
export default function DetailLombaModal({ idLomba, idBidang = null, onClose }) {
  const a = useAksi();
  const navigate = useNavigate();
  const [keadaan, setKeadaan] = useState({ memuat: false, lomba: null, galat: '' });
  const [poster, setPoster] = useState('');

  useEffect(() => {
    if (!idLomba) return;
    let batal = false;
    setKeadaan({ memuat: true, lomba: null, galat: '' });
    (async () => {
      try {
        let daftar = await ambilLomba(false);
        let l = daftar.find((x) => x.id === idLomba);
        if (!l) {
          daftar = await ambilLomba(true);
          l = daftar.find((x) => x.id === idLomba);
        }
        if (!batal) setKeadaan({ memuat: false, lomba: l ?? null, galat: l ? '' : 'Lomba tidak ditemukan (mungkin sudah dihapus).' });
      } catch (e) {
        console.error(e);
        if (!batal) setKeadaan({ memuat: false, lomba: null, galat: e instanceof PesanError ? e.message : 'Gagal memuat detail lomba.' });
      }
    })();
    return () => {
      batal = true;
    };
  }, [idLomba]);

  const l = keadaan.lomba;
  const [stLabel, stTone] = STATUS[l?.status] ?? STATUS.draf;
  const tahap = l ? daftarTahap(l.jadwal) : [];
  const kini = l ? tahapSekarang(l.jadwal) : null;

  return (
    <>
      <Modal
        open={!!idLomba}
        onClose={onClose}
        title={l?.judul ?? 'Detail Lomba'}
        subtitle={l ? [l.kategori, l.jenjang.map((j) => LABEL_JENJANG[j] ?? j).join(', ') || 'Semua jenjang'].filter(Boolean).join(' • ') : ''}
        icon={IoTrophyOutline}
        size="xl"
        footer={
          <>
            <Button variant="ghost" onClick={onClose}>Tutup</Button>
            {l && (
              <Button variant="soft" icon={IoOpenOutline} onClick={() => { onClose(); navigate(RUTE.admin.lomba(l.id)); }}>
                Kelola Lomba
              </Button>
            )}
          </>
        }
      >
        {keadaan.memuat ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <i key={i} className="block h-12 animate-pulse rounded-xl bg-surface" />)}</div>
        ) : !l ? (
          <p className="rounded-xl bg-surface p-6 text-center text-sm text-muted">{keadaan.galat || 'Detail lomba tidak tersedia.'}</p>
        ) : (
          <div className="space-y-6">
            {/* Ringkasan */}
            <div className="flex flex-wrap items-start gap-4">
              {l.poster && (
                <button type="button" onClick={() => setPoster(urlDokumenLomba(l.poster))} className="ui-press shrink-0" aria-label="Lihat poster">
                  <img src={urlDokumenLomba(l.poster)} alt="" className="size-24 rounded-xl object-cover ring-1 ring-line-soft" />
                </button>
              )}
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap gap-2">
                  <Pill tone={stTone}>{stLabel}</Pill>
                  {kini && <Pill tone="blue" icon={IoCalendarOutline}>{kini.teks}</Pill>}
                </div>
                {l.deskripsi ? <p className="text-sm whitespace-pre-line text-muted">{l.deskripsi}</p> : <p className="text-sm text-subtle italic">Tidak ada deskripsi lomba.</p>}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                ['Peserta terdaftar', `${l.terisi}${l.kuotaTotal ? ` / ${l.kuotaTotal}` : ''}`],
                ['Kuota per sekolah', l.kuota ? `${l.kuota} / bidang` : 'Bebas'],
                ['Jumlah bidang', l.bidang.length],
                ['Batas unggah', l.batas ? `${new Date(l.batas).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Makassar' })}, ${teksJamBatas(l.jadwal)}` : '-'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-surface px-3 py-2.5"><dt className="text-xs text-subtle">{k}</dt><dd className="font-bold text-ink">{v}</dd></div>
              ))}
            </dl>

            <div className="grid gap-6 md:grid-cols-2">
              <Bagian ikon={IoCalendarOutline} judul="Jadwal Tahapan">
                <ol className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[6px] before:w-px before:bg-line">
                  {tahap.map((t) => {
                    const [teks, nada] = KEADAAN[t.keadaan];
                    return (
                      <li key={t.kode} className="relative flex items-start gap-3">
                        <i className={cx('relative mt-1 size-[13px] shrink-0 rounded-full ring-[3px] ring-white', t.keadaan === 'berjalan' ? 'bg-emerald-500' : t.keadaan === 'selesai' ? 'bg-navy' : 'bg-line')} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2"><b className="text-sm text-ink">{t.label}</b><Pill tone={nada}>{teks}</Pill></div>
                          <p className={cx('text-sm', t.keadaan === 'kosong' ? 'text-subtle italic' : 'text-muted')}>
                            {t.rentang}{t.kode === 'unggah' && t.selesai ? ` • s.d. ${teksJamBatas(l.jadwal)}` : ''}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Bagian>

              <Bagian ikon={IoLayersOutline} judul={`Bidang Lomba (${l.bidang.length})`}>
                {!l.bidang.length ? (
                  <p className="rounded-xl bg-surface p-4 text-sm text-muted">Belum ada bidang lomba.</p>
                ) : (
                  <ul className="space-y-2">
                    {l.bidang.map((b) => {
                      const aktif = b.id === idBidang;
                      return (
                        <li key={b.id} className={cx('rounded-xl border p-3', aktif ? 'border-navy bg-soft/40' : 'border-line-soft')}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <b className="text-sm text-ink">{b.nama}</b>
                            <span className="flex flex-wrap gap-1.5">
                              {aktif && <Pill tone="blue">Bidang karya ini</Pill>}
                              <Pill tone="gray" icon={IoPeopleOutline}>{b.peserta} peserta</Pill>
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            {ringkasJenis(b.jenisKarya) || 'Jenis karya belum diatur'} • {labelPeserta(b.jenisPeserta, b.minAnggota, b.maksAnggota)}
                          </p>
                          {b.deskripsi && <p className="mt-1 text-xs whitespace-pre-line text-subtle">{b.deskripsi}</p>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Bagian>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Bagian ikon={IoCheckmarkCircleOutline} judul="Syarat & Ketentuan">
                {l.syarat.length ? (
                  <ul className="space-y-1.5 text-sm text-muted">
                    {l.syarat.map((x, i) => (
                      <li key={i} className="flex gap-2"><IoCheckmarkCircleOutline className="mt-0.5 size-4 shrink-0 text-emerald-600" /> <span>{x}</span></li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-xl bg-surface p-4 text-sm text-muted">Belum ada syarat yang ditulis.</p>
                )}
              </Bagian>
              <Bagian ikon={IoDocumentTextOutline} judul="Dokumen Lomba">
                <div className="flex flex-wrap gap-2">
                  {l.juknis ? (
                    <Button variant="soft" size="sm" icon={IoDocumentTextOutline} onClick={() => a.bukaUrl(urlJuknis(l.juknis))}>{namaBerkas(l.juknis) || 'Juknis'}</Button>
                  ) : (
                    <p className="text-sm text-muted">Juknis belum diunggah.</p>
                  )}
                  {l.poster && <Button variant="outline" size="sm" icon={IoImageOutline} onClick={() => setPoster(urlDokumenLomba(l.poster))}>Poster</Button>}
                </div>
              </Bagian>
            </div>
          </div>
        )}
      </Modal>
      <LihatGambar src={poster} judul={l ? `Poster ${l.judul}` : ''} onClose={() => setPoster('')} />
    </>
  );
}
