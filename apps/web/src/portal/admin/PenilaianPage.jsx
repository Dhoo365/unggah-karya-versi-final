/*
  Admin › Pantau Penilaian (versi mobile: AdminPenilaian.vue)  —  /admin/penilaian/:id
*/
import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  IoAlertCircleOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoChevronDownOutline,
  IoMedalOutline,
  IoMegaphoneOutline,
  IoPersonAddOutline,
  IoTrophyOutline,
} from 'react-icons/io5';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { RUTE } from '../rute.js';
import { Status, useData } from '../ui.jsx';
import {
  ambilLombaAdmin,
  ambilMonitorPenilaian,
  ambilHasilBidang,
  ambilDaftarJuri,
  tugaskanJuri,
  umumkanHasil,
  LABEL_PENUGASAN,
} from '@sikarya/services/adminService';
import { fmtTanggal } from '@sikarya/lib/tanggal';
import { tahapSekarang } from '@sikarya/lib/tahapanLomba';

const TONE_PENUGASAN = { menunggu: 'amber', diterima: 'green', ditolak: 'red' };
const persen = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const juriBersedia = (b) => b.juri.filter((j) => j.status === 'diterima' && j.aktif).length;
function statusBidang(b) {
  if (!juriBersedia(b)) return { label: 'Belum ada juri', tone: 'red' };
  if (!b.karyaValid) return { label: 'Belum ada karya', tone: 'gray' };
  if (b.karyaDinilai >= b.karyaValid) return { label: 'Lengkap', tone: 'green' };
  return { label: `${b.karyaValid - b.karyaDinilai} belum`, tone: 'amber' };
}

function Bar({ nilai, className }) {
  return (
    <i className={cx('block h-2 overflow-hidden rounded-full bg-surface', className)}>
      <i className={cx('block h-full rounded-full transition-[width]', nilai >= 100 ? 'bg-emerald-500' : 'bg-navy')} style={{ width: `${nilai}%` }} />
    </i>
  );
}

export default function PenilaianPage() {
  const a = useAksi();
  const navigate = useNavigate();
  const idLomba = Number(useParams().id);
  const [hasil, setHasil] = useState({});
  const hasilRef = useRef(hasil);
  hasilRef.current = hasil;

  const { data, memuat, galat, muatUlang } = useData(async () => {
    const [lomba, bidang] = await Promise.all([ambilLombaAdmin(idLomba), ambilMonitorPenilaian(idLomba)]);
    // Segarkan tabel hasil yang sedang terbuka.
    const buka = Object.keys(hasilRef.current).map(Number).filter((id) => hasilRef.current[id]);
    if (buka.length) {
      const baru = {};
      for (const id of buka) baru[id] = await ambilHasilBidang(id);
      setHasil(baru);
    }
    return { lomba, bidang };
  }, [idLomba]);

  const lomba = data?.lomba;
  const bidang = data?.bidang ?? [];
  const total = {
    valid: bidang.reduce((n, b) => n + b.karyaValid, 0),
    dinilai: bidang.reduce((n, b) => n + b.karyaDinilai, 0),
    validasi: bidang.reduce((n, b) => n + b.karyaMenungguValidasi, 0),
    menunggu: bidang.reduce((n, b) => n + b.juri.filter((j) => j.status === 'menunggu').length, 0),
  };
  const j = lomba?.jadwal;
  const jadwalPenjurian = !j?.mulaiPenjurian
    ? 'belum dijadwalkan'
    : j.selesaiPenjurian && j.selesaiPenjurian !== j.mulaiPenjurian
      ? `${fmtTanggal(j.mulaiPenjurian, true)} – ${fmtTanggal(j.selesaiPenjurian, true)}`
      : fmtTanggal(j.mulaiPenjurian);

  const penghambat = [];
  if (!bidang.length) penghambat.push('Lomba belum memiliki bidang.');
  for (const b of bidang) {
    const menunggu = b.juri.filter((x) => x.status === 'menunggu').length;
    if (!juriBersedia(b)) penghambat.push(`${b.bidang}: belum ada juri yang bersedia.`);
    if (menunggu) penghambat.push(`${b.bidang}: ${menunggu} permintaan juri belum dijawab.`);
    if (b.karyaValid > b.karyaDinilai) penghambat.push(`${b.bidang}: ${b.karyaValid - b.karyaDinilai} karya belum selesai dinilai semua juri.`);
  }
  if (bidang.length && !total.valid) penghambat.push('Belum ada karya valid yang dinilai.');

  const toggleHasil = async (id) => {
    if (hasil[id]) return setHasil((h) => ({ ...h, [id]: undefined }));
    const r = await a.jalankan('Memuat hasil...', () => ambilHasilBidang(id));
    if (r) setHasil((h) => ({ ...h, [id]: r }));
  };

  /** Pilih juri aktif; yang keahliannya cocok dengan nama bidang ditaruh paling atas. */
  const mintaJuri = async (b) => {
    const semua = await a.jalankan('Memuat daftar juri...', ambilDaftarJuri);
    if (!semua) return;
    const sudah = new Set(b.juri.filter((x) => x.status !== 'ditolak').map((x) => x.idJuri));
    const kata = b.bidang.toLowerCase().split(/[^a-z0-9]+/).filter((k) => k.length > 2);
    const cocok = (keahlian) => kata.some((k) => keahlian.toLowerCase().includes(k));
    const opsi = semua
      .filter((x) => x.status === 'aktif' && !sudah.has(x.id))
      .sort((x, y) => Number(cocok(y.bidangKeahlian)) - Number(cocok(x.bidangKeahlian)) || x.nama.localeCompare(y.nama))
      .map((x) => ({ label: `${cocok(x.bidangKeahlian) ? '★ ' : ''}${x.nama} — ${x.bidangKeahlian || 'keahlian belum diisi'}`, value: String(x.id) }));
    if (!opsi.length) return a.info('Minta Juri', 'Semua juri aktif sudah diminta untuk bidang ini. Tambahkan juri baru di menu Dewan Juri.');
    const id = await a.pilihRadio(`Juri untuk ${b.bidang}`, opsi, 'Kirim Permintaan');
    if (!id) return;
    const r = await a.jalankan('Mengirim permintaan...', () => tugaskanJuri(Number(id), b.idBidang), 'Permintaan dikirim. Juri menerima notifikasi untuk menyatakan kesediaan.');
    if (r) muatUlang();
  };

  const umumkan = async () => {
    const ok = await a.konfirmasi(
      'Umumkan hasil lomba?',
      'Peringkat semua bidang akan tampil ke siswa & guru, e-sertifikat terbit otomatis, dan status lomba menjadi "Selesai". Tindakan ini tidak bisa dibatalkan.',
      'Umumkan'
    );
    if (!ok) return;
    const r = await a.jalankan('Mengumumkan hasil...', () => umumkanHasil(idLomba));
    if (!r) return;
    a.toast(`${r.jumlah} hasil diumumkan.`, 'success');
    muatUlang();
  };

  return (
    <Status memuat={memuat} galat={galat} kosong={!data} ulang={muatUlang}>
      {lomba && (
        <div className="space-y-6">
          {/* Ringkasan */}
          <section className="rounded-3xl bg-navy p-6 text-white">
            <p className="text-xs font-bold tracking-wide text-white/60 uppercase">{tahapSekarang(lomba.jadwal).teks}</p>
            <h2 className="mt-1 text-2xl font-bold">{lomba.judul}</h2>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/80">
              <span className="inline-flex items-center gap-1.5"><IoCalendarOutline /> Penjurian: <b className="text-white">{jadwalPenjurian}</b></span>
              <span>Pengumuman: <b className="text-white">{fmtTanggal(lomba.jadwal.pengumuman) || 'belum ditentukan'}</b></span>
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                [total.valid, 'Karya valid'],
                [total.dinilai, 'Nilai akhir lengkap'],
                [total.validasi, 'Belum diverifikasi'],
                [total.menunggu, 'Juri belum menjawab'],
              ].map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-white/10 p-4">
                  <b className="block text-2xl font-bold">{n}</b>
                  <span className="text-xs text-white/70">{l}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-3">
              <i className="block h-2 flex-1 overflow-hidden rounded-full bg-white/15"><i className="block h-full rounded-full bg-gold" style={{ width: `${persen(total.dinilai, total.valid)}%` }} /></i>
              <small className="text-xs text-white/80">{persen(total.dinilai, total.valid)}% karya sudah dinilai semua juri</small>
            </div>
          </section>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 space-y-4">
              {!bidang.length && <Card className="text-center text-sm text-muted">Lomba ini belum memiliki bidang.</Card>}
              {bidang.map((b) => {
                const s = statusBidang(b);
                const h = hasil[b.idBidang];
                return (
                  <Card key={b.idBidang} as="article" className="space-y-4">
                    <header className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-ink">{b.bidang}</h3>
                        <small className="text-sm text-muted">{b.karyaDinilai} / {b.karyaValid} karya selesai dinilai</small>
                      </div>
                      <Pill tone={s.tone}>{s.label}</Pill>
                    </header>
                    <Bar nilai={persen(b.karyaDinilai, b.karyaValid)} />
                    {!b.rubrikTerkunci && (
                      <p className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                        <IoAlertCircleOutline className="size-4" /> Rubrik belum dikunci — juri belum bisa menilai.
                        <button type="button" className="font-bold underline" onClick={() => navigate(RUTE.admin.lomba(idLomba))}>Atur kriteria</button>
                      </p>
                    )}
                    {b.karyaMenungguValidasi > 0 && (
                      <p className="flex flex-wrap items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-900">
                        {b.karyaMenungguValidasi} karya belum diverifikasi admin.
                        <button type="button" className="font-bold underline" onClick={() => navigate(RUTE.admin.verifikasi)}>Verifikasi</button>
                      </p>
                    )}

                    <div>
                      <span className="text-xs font-bold tracking-wide text-subtle uppercase">Dewan juri</span>
                      {!b.juri.length ? (
                        <p className="mt-2 text-sm text-muted">Belum ada juri untuk bidang ini.</p>
                      ) : (
                        <ul className="mt-2 grid gap-2 md:grid-cols-2">
                          {b.juri.map((x) => (
                            <li key={x.idPenugasan} className="flex items-start justify-between gap-3 rounded-xl border border-line-soft p-3">
                              <div className="min-w-0">
                                <b className="block text-sm font-semibold text-ink">{x.nama}</b>
                                <small className="block text-xs text-muted">{x.keahlian || 'Keahlian belum diisi'}</small>
                                {x.status === 'ditolak' && <small className="mt-1 block text-xs text-red-700">Alasan: “{x.alasan || '-'}”</small>}
                              </div>
                              <div className="shrink-0 text-right">
                                <Pill tone={TONE_PENUGASAN[x.status]}>{LABEL_PENUGASAN[x.status]}</Pill>
                                {x.status === 'diterima' && (
                                  <small className="mt-1 block text-xs text-muted">{x.final}/{b.karyaValid} dikunci{x.draf ? ` • ${x.draf} draf` : ''}</small>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button variant="soft" size="sm" icon={IoPersonAddOutline} onClick={() => mintaJuri(b)}>Minta juri untuk bidang ini</Button>
                      <Button variant="outline" size="sm" icon={h ? IoChevronDownOutline : IoTrophyOutline} onClick={() => toggleHasil(b.idBidang)}>
                        {h ? 'Sembunyikan hasil' : 'Lihat hasil & peringkat'}
                      </Button>
                    </div>

                    {h && (
                      <div className="ui-enter overflow-x-auto rounded-xl border border-line-soft">
                        <table className="w-full text-sm">
                          <thead className="bg-surface text-left text-xs font-bold tracking-wide text-subtle uppercase">
                            <tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Karya & peserta</th><th className="px-3 py-2 text-right">Nilai</th></tr>
                          </thead>
                          <tbody className="divide-y divide-line-soft">
                            {h.map((r) => (
                              <tr key={r.idKarya}>
                                <td className="px-3 py-2.5 font-bold text-navy">{r.peringkat ?? '–'}</td>
                                <td className="px-3 py-2.5">
                                  <b className="block font-semibold text-ink">{r.judul}</b>
                                  <small className="text-xs text-muted">{r.tim ? `Tim ${r.tim} • ` : ''}{r.siswa} — {r.sekolah}</small>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                  {r.nilai !== null ? <b className="text-ink">{r.nilai.toFixed(2)}</b> : <small className="text-xs text-muted">{r.juriFinal}/{juriBersedia(b)} juri</small>}
                                </td>
                              </tr>
                            ))}
                            {!h.length && <tr><td colSpan={3} className="px-3 py-6 text-center text-muted">Belum ada karya valid.</td></tr>}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>

            {/* Umumkan */}
            <aside className="xl:sticky xl:top-24 xl:h-fit">
              <Card className="space-y-4">
                <h3 className="flex items-center gap-2 text-lg font-bold text-ink"><IoMegaphoneOutline className="size-5 text-navy" /> Pengumuman Hasil</h3>
                {lomba.status === 'selesai' ? (
                  <p className="flex gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900"><IoCheckmarkCircle className="mt-0.5 size-5 shrink-0" /> Hasil lomba sudah diumumkan. E-sertifikat terbit otomatis.</p>
                ) : (
                  <>
                    {penghambat.length ? (
                      <ul className="space-y-2 text-sm text-amber-900">
                        {penghambat.map((p) => <li key={p} className="flex gap-2 rounded-lg bg-amber-50 px-3 py-2"><IoAlertCircleOutline className="mt-0.5 size-4 shrink-0" />{p}</li>)}
                      </ul>
                    ) : (
                      <p className="flex gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900"><IoCheckmarkCircle className="mt-0.5 size-5 shrink-0" /> Semua karya sudah dinilai semua juri. Periksa peringkat, lalu umumkan.</p>
                    )}
                    <Button className="w-full" size="lg" icon={IoMegaphoneOutline} disabled={penghambat.length > 0} onClick={umumkan}>Umumkan Hasil Lomba</Button>
                  </>
                )}
                <Button variant="outline" className="w-full" icon={IoMedalOutline} onClick={() => navigate(`${RUTE.admin.sertifikat}?lomba=${idLomba}`)}>Atur sertifikat</Button>
              </Card>
            </aside>
          </div>
        </div>
      )}
    </Status>
  );
}
