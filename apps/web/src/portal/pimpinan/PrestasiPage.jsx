/*
  Pimpinan › Bank Talenta & Prestasi (versi mobile: PrestasiPage.vue)  —  /pimpinan/prestasi
*/
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  IoArrowForwardOutline,
  IoBarChartOutline,
  IoCheckmarkCircleOutline,
  IoCloseCircleOutline,
  IoColorPaletteOutline,
  IoDownloadOutline,
  IoFlaskOutline,
  IoLocationOutline,
  IoLockClosedOutline,
  IoMedalOutline,
  IoRibbonOutline,
  IoStarOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Modal } from '../../components/feedback/index.js';
import { Avatar, Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { Kerangka, KotakCari, Status, useData } from '../ui.jsx';
import { ambilDasbor, ambilTalentaPimpinan, ambilDetailTalenta, buatCsv, unduhBerkas, inisialNama, fmtTanggal } from '@sikarya/services/pimpinanService';
import { PesanError } from '@sikarya/lib/supabase';

const SAINS = /riset|inovasi|ilmiah|sains|teknologi|kir|robot|osn/i;
const STATUS = {
  direkomendasikan: ['Direkomendasikan ke Seleksi Tingkat Provinsi', 'green', IoArrowForwardOutline],
  kandidat: ['Kandidat Kurasi Talenta Daerah', 'blue', IoCheckmarkCircleOutline],
  tidak_direkomendasikan: ['Tidak Direkomendasikan Tahun Ini', 'gray', IoCloseCircleOutline],
};
const LABEL_KARYA = { valid: 'Lolos validasi', menunggu: 'Menunggu validasi', revisi: 'Perlu revisi', ditolak: 'Ditolak' };
const tahunAjaran = (() => {
  const d = new Date();
  const awal = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${awal}/${awal + 1}`;
})();
function hasilLomba(l) {
  if (l.diumumkan && l.peringkat !== null && l.peringkat <= 3) return [`Juara ${l.peringkat}`, 'green'];
  if (l.diumumkan && l.peringkat !== null && l.peringkat <= 6) return [`Harapan ${l.peringkat - 3}`, 'blue'];
  if (l.diumumkan) return ['Peserta', 'blue'];
  if (l.nilai !== null) return ['Belum diumumkan', 'amber'];
  return [l.statusLomba === 'selesai' ? 'Tidak dinilai' : 'Belum dinilai', 'gray'];
}

export default function PrestasiPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const { data, memuat, galat, muatUlang } = useData(async () => {
    const [dasbor, talenta] = await Promise.all([ambilDasbor(), ambilTalentaPimpinan()]);
    return { dasbor, talenta };
  }, []);
  const [aktif, setAktif] = useState('semua');
  const [cari, setCari] = useState('');
  const [pilihan, setPilihan] = useState(null);
  const [detail, setDetail] = useState(null);
  const [galatDetail, setGalatDetail] = useState('');
  const idAktif = useRef(0);

  const talenta = data?.talenta ?? [];
  const dasbor = data?.dasbor;
  const kategori = [...new Set(talenta.map((t) => t.kategori).filter(Boolean))].slice(0, 5);
  const filters = [
    { key: 'semua', label: `Semua • TA ${tahunAjaran}`, icon: IoLocationOutline },
    { key: 'rekomendasi', label: 'Direkomendasikan', icon: IoCheckmarkCircleOutline },
    ...kategori.map((k) => ({ key: `k:${k}`, label: k, icon: SAINS.test(k) ? IoFlaskOutline : IoColorPaletteOutline })),
  ];
  const q = cari.trim().toLowerCase();
  const tersaring = talenta
    .filter((t) => !q || [t.nama, t.sekolah, t.lomba, t.bidang].some((x) => (x ?? '').toLowerCase().includes(q)))
    .filter((t) => (aktif === 'semua' ? true : aktif === 'rekomendasi' ? t.status === 'direkomendasikan' : t.kategori === aktif.slice(2)));
  const m = dasbor?.medali ?? { emas: 0, perak: 0, perunggu: 0, harapan: 0 };
  const rekom = talenta.filter((t) => t.status === 'direkomendasikan');

  const bukaDossier = async (t) => {
    idAktif.current = t.idSiswa;
    setPilihan(t);
    setDetail(null);
    setGalatDetail('');
    try {
      const d = await ambilDetailTalenta(t.idSiswa);
      // Abaikan jawaban lama bila pengguna sudah membuka siswa lain.
      if (idAktif.current === t.idSiswa) setDetail(d);
    } catch (e) {
      setGalatDetail(e instanceof PesanError ? e.message : 'Gagal memuat detail prestasi.');
    }
  };
  const ekspor = () => {
    if (!talenta.length) return a.toast('Belum ada data talenta untuk diunduh.', 'warning');
    const LABEL = { kandidat: 'Kandidat', direkomendasikan: 'Direkomendasikan', tidak_direkomendasikan: 'Tidak direkomendasikan' };
    unduhBerkas(
      buatCsv([
        ['No', 'Nama', 'Sekolah', 'Skor Tertinggi', 'Peringkat', 'Lomba', 'Bidang', 'Jumlah Juara', 'Sertifikat Valid', 'Status Kurasi', 'Final'],
        ...tersaring.map((t, i) => [i + 1, t.nama, t.sekolah, t.skor ?? '', t.peringkat ?? '', t.lomba, t.bidang, t.jumlahJuara, t.sertifikatValid, LABEL[t.status] ?? t.status, t.final ? 'Ya' : 'Tidak']),
      ]),
      `Bank-Talenta-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };
  const k = detail?.kurasi;
  const kurasi = !k
    ? ['Belum dikurasi', 'gray', 'Admin belum memberi keputusan kurasi untuk siswa ini.']
    : [
        k.status === 'direkomendasikan' ? 'Direkomendasikan ke Provinsi' : k.status === 'tidak_direkomendasikan' ? 'Tidak direkomendasikan' : 'Kandidat talenta',
        k.status === 'direkomendasikan' ? 'green' : k.status === 'tidak_direkomendasikan' ? 'gray' : 'blue',
        k.finalPada ? `Keputusan final sejak ${fmtTanggal(k.finalPada)}.` : k.sistem ? 'Diusulkan otomatis oleh sistem, menunggu finalisasi admin.' : 'Keputusan admin, belum difinalisasi.',
      ];
  const nilaiDetail = (detail?.lomba ?? []).map((x) => x.nilai).filter((x) => x !== null);

  return (
    <div className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="space-y-3">
          <div className="flex items-center justify-between"><h3 className="font-bold text-ink">Perolehan Juara Kota Manado</h3><Button variant="ghost" size="sm" icon={IoBarChartOutline} onClick={() => navigate(RUTE.pimpinan.laporan)}>Laporan</Button></div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[[m.emas, 'Juara 1', IoRibbonOutline, 'bg-amber-100 text-amber-800'], [m.perak, 'Juara 2', IoRibbonOutline, 'bg-slate-100 text-slate-700'], [m.perunggu, 'Juara 3', IoMedalOutline, 'bg-orange-100 text-orange-800'], [m.harapan, 'Harapan', IoStarOutline, 'bg-sky-100 text-sky-800']].map(([v, l, I, c]) => (
              <div key={l} className={cx('rounded-2xl p-3', c)}><I className="mx-auto size-5" /><b className="block text-2xl">{v}</b><small className="text-[11px] font-semibold">{l}</small></div>
            ))}
          </div>
          <small className="block text-xs text-muted">{(dasbor?.sertifikatValid ?? 0) + (dasbor?.sertifikatPemenang ?? 0)} sertifikat terbit (pemenang & prestasi tervalidasi)</small>
        </Card>
        <Card className="space-y-3 bg-navy text-white">
          <h3 className="font-bold">Kurasi Talenta Daerah</h3>
          <div className="grid grid-cols-2 gap-3">
            {[[rekom.length, 'Direkomendasikan'], [rekom.filter((t) => t.final).length, 'Final ke Provinsi'], [talenta.filter((t) => t.jumlahJuara > 0).length, 'Siswa juara'], [new Set(rekom.map((t) => t.kategori).filter(Boolean)).size, 'Kategori']].map(([v, l]) => (
              <div key={l} className="rounded-xl bg-white/10 p-3"><b className="block text-2xl">{v}</b><small className="text-xs text-white/70">{l}</small></div>
            ))}
          </div>
          <Button variant="gold" size="sm" onClick={() => setAktif('rekomendasi')}>Lihat yang direkomendasikan</Button>
        </Card>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <KotakCari value={cari} onChange={setCari} placeholder="Cari nama siswa, sekolah, atau lomba..." className="min-w-64 flex-1" />
        <Button variant="outline" icon={IoDownloadOutline} onClick={ekspor}>Unduh (Excel)</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button key={f.key} type="button" onClick={() => setAktif(f.key)} className={cx('ui-press inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold', aktif === f.key ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft')}><f.icon /> {f.label}</button>
        ))}
      </div>

      <Status memuat={memuat} galat={galat} kosong={!data} ulang={muatUlang}>
        {!tersaring.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">Belum ada talenta pada filter ini.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
            {tersaring.map((t) => {
              const [label, tone, Ikon] = STATUS[t.status] ?? STATUS.kandidat;
              return (
                <button key={t.idSiswa} type="button" onClick={() => bukaDossier(t)} className="ui-press flex flex-col gap-3 rounded-2xl border border-line-soft bg-white p-5 text-left shadow-sm hover:border-navy/30 hover:shadow-md">
                  <div className="flex items-start gap-3">
                    <Avatar initials={inisialNama(t.nama)} tone="sky" />
                    <div className="min-w-0 flex-1"><b className="block text-ink">{t.nama}</b><small className="text-sm text-muted">{t.sekolah}</small></div>
                    <span className="rounded-xl bg-navy px-2.5 py-1 text-center text-white"><b className="block text-lg leading-tight">{t.skor !== null ? t.skor.toFixed(1) : '-'}</b><small className="text-[10px] text-white/70">skor</small></span>
                  </div>
                  <p className="flex gap-2 text-sm text-muted"><IoTrophyOutline className="mt-0.5 shrink-0 text-amber-600" />{t.lomba ? `${t.peringkat ? `Peringkat ${t.peringkat} ` : ''}${t.lomba}${t.bidang ? ` — ${t.bidang}` : ''}` : `${t.sertifikatValid} Sertifikat Prestasi Valid`}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3">
                    <Pill tone={tone} icon={t.final ? IoLockClosedOutline : Ikon}>{t.final && t.status === 'direkomendasikan' ? 'Rekomendasi Final ke Provinsi' : label}</Pill>
                    <small className="text-xs text-subtle">{t.jumlahJuara} juara • {t.sertifikatValid} sertifikat</small>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Status>

      <Modal open={!!pilihan} onClose={() => setPilihan(null)} title={pilihan?.nama ?? ''} subtitle={pilihan?.sekolah} icon={IoTrophyOutline} tone="amber" size="xl" footer={<Button variant="ghost" onClick={() => setPilihan(null)}>Tutup</Button>}>
        {galatDetail ? (
          <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{galatDetail}</p>
        ) : !detail ? (
          <Kerangka baris={2} />
        ) : (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-4">
              {[['NISN', detail.nisn || '-'], ['Kelas / Jenjang', [detail.kelas, detail.jenjang].filter(Boolean).join(' • ') || '-'], ['Juara 1–3', detail.lomba.filter((x) => x.diumumkan && x.peringkat !== null && x.peringkat <= 3).length], ['Nilai tertinggi', nilaiDetail.length ? Math.max(...nilaiDetail).toFixed(1) : '-']].map(([k2, v]) => (
                <div key={k2} className="rounded-xl bg-surface px-4 py-3"><small className="text-xs text-subtle">{k2}</small><b className="block text-ink">{v}</b></div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line-soft p-3"><Pill tone={kurasi[1]}>{kurasi[0]}</Pill><small className="text-sm text-muted">{kurasi[2]}</small>{k?.catatan && <small className="w-full text-sm text-ink">Catatan: {k.catatan}</small>}</div>
            <section>
              <h4 className="mb-2 text-sm font-bold text-ink">Riwayat Lomba SIKARYA</h4>
              {!detail.lomba.length ? <p className="text-sm text-muted">Belum mengikuti lomba di SIKARYA.</p> : (
                <ul className="space-y-2">
                  {detail.lomba.map((l, i) => {
                    const [h, tone] = hasilLomba(l);
                    return (
                      <li key={i} className="rounded-xl border border-line-soft p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-ink">{l.lomba}{l.bidang && ` — ${l.bidang}`}</b><Pill tone={tone}>{h}</Pill></div>
                        <small className="block text-xs text-muted">"{l.judul}" • {LABEL_KARYA[l.statusKarya] ?? l.statusKarya}{l.tim && ` • Tim ${l.tim}`}{l.pembimbing && ` • Pembimbing ${l.pembimbing}`}</small>
                        {(l.nilai !== null || l.nomorSertifikat) && <small className="block text-xs text-subtle">{l.nilai !== null && `Nilai ${l.nilai.toFixed(2)}`}{l.nomorSertifikat && ` • Sertifikat ${l.nomorSertifikat}`}{l.tanggalUmum && ` • diumumkan ${fmtTanggal(l.tanggalUmum)}`}</small>}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
            {detail.sertifikat.length > 0 && (
              <section>
                <h4 className="mb-2 text-sm font-bold text-ink">Sertifikat Prestasi Luar SIKARYA</h4>
                <ul className="space-y-2">
                  {detail.sertifikat.map((s, i) => (
                    <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface p-3 text-sm">
                      <span><b className="text-ink">{s.peringkat && `${s.peringkat} • `}{s.lomba || s.judul}</b><small className="block text-xs text-muted">{[s.tingkat, s.penyelenggara, s.tanggal && fmtTanggal(s.tanggal)].filter(Boolean).join(' • ')}</small></span>
                      <Pill tone={s.status === 'valid' ? 'green' : 'amber'}>{s.status === 'valid' ? 'Tervalidasi' : s.status}</Pill>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
