/*
  Admin › Data Sekolah (versi mobile: AdminSekolah.vue)  —  /admin/sekolah
  Data induk sekolah (dipakai siswa & guru saat mendaftar) + email otomatis ke sekolah.
*/
import { useCallback, useEffect, useState } from 'react';
import {
  IoAddOutline,
  IoBusinessOutline,
  IoCreateOutline,
  IoEllipsisVertical,
  IoLayersOutline,
  IoMailOutline,
  IoPaperPlaneOutline,
  IoRefreshOutline,
  IoSendOutline,
  IoTimeOutline,
  IoTrashOutline,
} from 'react-icons/io5';
import { Dropdown, Modal } from '../../components/feedback/index.js';
import { Button, Card, Pill } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { useAksi } from '../aksi.js';
import { Kerangka, KotakCari } from '../ui.jsx';
import {
  ambilSekolahAdmin,
  simpanSekolah,
  hapusSekolah,
  simpanEmailSekolah,
  ambilStatusEmail,
  kirimEmailSekarang,
  ulangiEmailGagal,
  ujiEmailSekolah,
  POLA_EMAIL,
} from '@sikarya/services/adminService';
import { PesanError } from '@sikarya/lib/supabase';

const JENJANG = ['SMA', 'SMK', 'SLB'];
const TONE_JENJANG = { SMA: 'blue', SMK: 'amber', SLB: 'purple' };
const LABEL_EMAIL = { menunggu: ['Menunggu', 'amber'], proses: ['Diproses', 'sky'], terkirim: ['Terkirim', 'green'], gagal: ['Gagal', 'red'] };
const fmtWaktu = (iso) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Makassar' });

export default function SekolahPage() {
  const a = useAksi();
  const [memuat, setMemuat] = useState(true);
  const [sekolah, setSekolah] = useState([]);
  const [cari, setCari] = useState('');
  const [filterJenjang, setFilterJenjang] = useState('Semua');
  const [statusEmail, setStatusEmail] = useState({ menunggu: 0, terkirim: 0, gagal: 0, terbaru: [], siap: true });
  const [riwayat, setRiwayat] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    try {
      const [s, e] = await Promise.all([ambilSekolahAdmin(), ambilStatusEmail()]);
      setSekolah(s);
      setStatusEmail(e);
    } catch (e) {
      console.error(e);
      a.toast(e instanceof PesanError ? e.message : 'Gagal memuat data sekolah.', 'danger');
    } finally {
      setMemuat(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    muat();
  }, [muat]);
  const segarkan = async () => setSekolah(await ambilSekolahAdmin());
  const segarkanEmail = async () => setStatusEmail(await ambilStatusEmail().catch(() => statusEmail));

  const jumlahBerEmail = sekolah.filter((s) => s.email).length;
  const q = cari.trim().toLowerCase();
  const tampil = sekolah.filter((s) => (filterJenjang === 'Semua' || s.jenjang === filterJenjang) && (!q || s.nama.toLowerCase().includes(q)));

  const formSekolah = async (s) => {
    let jenjang = s?.jenjang;
    if (!s) {
      jenjang = await a.pilihRadio('Jenjang Sekolah', JENJANG.map((j) => ({ label: j, value: j })), 'Lanjut');
      if (!jenjang) return;
    }
    const d = await a.formAlert(
      s ? 'Ubah Sekolah' : `Tambah Sekolah ${jenjang}`,
      [
        { name: 'nama', type: 'text', label: 'Nama sekolah', placeholder: 'Mis. SMA Negeri 1 Manado', value: s?.nama ?? '' },
        { name: 'alamat', type: 'textarea', label: 'Alamat (opsional)', placeholder: 'Alamat sekolah', value: s?.alamat ?? '' },
        { name: 'email', type: 'email', label: 'Email resmi sekolah', placeholder: 'Untuk info lomba otomatis', value: s?.email ?? '' },
      ],
      'Simpan',
      (v) => {
        if ((v.nama ?? '').trim().length < 5) return 'Nama sekolah minimal 5 karakter.';
        const e = (v.email ?? '').trim();
        return e && !POLA_EMAIL.test(e) ? 'Format email sekolah tidak valid.' : '';
      }
    );
    if (!d) return;
    const emailBaru = (d.email ?? '').trim();
    const r = await a.jalankan(
      'Menyimpan sekolah...',
      () => simpanSekolah({ id: s?.id, nama: d.nama.trim(), jenjang: jenjang ?? '', alamat: (d.alamat ?? '').trim(), email: emailBaru !== (s?.email ?? '') ? emailBaru : undefined }),
      s ? 'Data sekolah diperbarui.' : 'Sekolah ditambahkan.'
    );
    if (r) segarkan();
  };
  const ubahJenjang = async (s) => {
    const j = await a.pilihRadio('Jenjang Sekolah', [...JENJANG].sort((x, y) => (x === s.jenjang ? -1 : y === s.jenjang ? 1 : 0)).map((x) => ({ label: x, value: x })), 'Simpan');
    if (!j || j === s.jenjang) return;
    const r = await a.jalankan('Menyimpan...', () => simpanSekolah({ id: s.id, nama: s.nama, alamat: s.alamat, jenjang: j }), 'Jenjang sekolah diperbarui.');
    if (r) segarkan();
  };
  const aturEmail = async (s) => {
    const d = await a.formAlert(
      'Email Resmi Sekolah',
      [{ name: 'email', type: 'email', label: 'Email', placeholder: 'mis. smansa.manado@gmail.com', value: s.email }],
      'Simpan',
      (v) => {
        const e = (v.email ?? '').trim();
        return e && !POLA_EMAIL.test(e) ? 'Format email tidak valid.' : '';
      },
      `${s.nama}. Kosongkan untuk berhenti mengirim email ke sekolah ini.`
    );
    if (!d) return;
    const r = await a.jalankan('Menyimpan email...', () => simpanEmailSekolah(s.id, d.email ?? ''), 'Email sekolah disimpan.');
    if (r) segarkan();
  };
  const uji = async (s) => {
    const r = await a.jalankan('Mengirim email uji...', () => ujiEmailSekolah(s.id));
    if (r) a.toast(r.terkirim ? `Email uji terkirim ke ${s.email}.` : 'Email uji masuk antrean, tetapi belum terkirim. Periksa riwayat.', r.terkirim ? 'success' : 'warning');
    segarkanEmail();
  };
  const hapus = async (s) => {
    if (!(await a.konfirmasi('Hapus sekolah?', `"${s.nama}" akan dihapus dari daftar pendaftaran.`, 'Hapus', true))) return;
    const r = await a.jalankan('Menghapus sekolah...', () => hapusSekolah(s.id), 'Sekolah dihapus.');
    if (r) setSekolah((l) => l.filter((x) => x.id !== s.id));
  };
  const kirimSekarang = async () => {
    const r = await a.jalankan('Mengirim email antrean...', kirimEmailSekarang);
    if (r) a.toast(`${r.terkirim} email terkirim${r.gagal ? `, ${r.gagal} gagal` : ''}${r.sisa ? `, ${r.sisa} masih antre` : ''}.`, r.gagal ? 'warning' : 'success');
    segarkanEmail();
  };
  const ulangiGagal = async () => {
    const r = await a.jalankan('Mengulang email gagal...', ulangiEmailGagal);
    if (r) a.toast(`${r.terkirim} email terkirim${r.gagal ? `, ${r.gagal} masih gagal` : ''}.`, r.gagal ? 'warning' : 'success');
    segarkanEmail();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <KotakCari value={cari} onChange={setCari} placeholder="Cari nama sekolah..." className="min-w-64 flex-1" />
          <Button icon={IoAddOutline} onClick={() => formSekolah()}>Tambah Sekolah</Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {['Semua', ...JENJANG].map((j) => (
              <button key={j} type="button" onClick={() => setFilterJenjang(j)}
                className={cx('ui-press rounded-full px-4 py-1.5 text-sm font-semibold', filterJenjang === j ? 'bg-navy text-white' : 'bg-white text-muted ring-1 ring-line-soft hover:text-navy')}>
                {j}{j !== 'Semua' && ` (${sekolah.filter((s) => s.jenjang === j).length})`}
              </button>
            ))}
          </div>
          <small className="text-xs text-subtle">Daftar ini dipakai siswa & guru saat mendaftar (wilayah Kota Manado).</small>
        </div>

        {memuat && !sekolah.length ? (
          <Kerangka />
        ) : !tampil.length ? (
          <p className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">{sekolah.length ? 'Tidak ada sekolah yang cocok.' : 'Belum ada sekolah. Tambahkan sekolah pertama.'}</p>
        ) : (
          <Card className="overflow-hidden p-0">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs font-bold tracking-wide text-subtle uppercase">
                <tr>
                  <th className="px-4 py-3">Jenjang</th>
                  <th className="px-4 py-3">Sekolah</th>
                  <th className="hidden px-4 py-3 md:table-cell">Email resmi</th>
                  <th className="w-12 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {tampil.map((s) => (
                  <tr key={s.id} className="hover:bg-surface/60">
                    <td className="px-4 py-3"><Pill tone={TONE_JENJANG[s.jenjang] ?? 'gray'}>{s.jenjang || '-'}</Pill></td>
                    <td className="px-4 py-3">
                      <b className="block font-semibold text-ink">{s.nama}</b>
                      <small className="text-xs text-muted">{s.alamat || 'Alamat belum diisi'}</small>
                      <small className={cx('block text-xs md:hidden', s.email ? 'text-navy' : 'text-amber-700')}>{s.email || 'Email sekolah belum diisi'}</small>
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      {s.email ? <span className="text-navy">{s.email}</span> : <button type="button" className="text-xs font-semibold text-amber-700 hover:underline" onClick={() => aturEmail(s)}>Isi email sekolah</button>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Dropdown
                        trigger={({ toggle }) => <button type="button" aria-label={`Menu ${s.nama}`} onClick={toggle} className="ui-press grid size-9 place-items-center rounded-lg text-muted hover:bg-white"><IoEllipsisVertical className="size-5" /></button>}
                        items={[
                          { label: 'Ubah nama, alamat & email', icon: IoCreateOutline, onClick: () => formSekolah(s) },
                          { label: s.email ? 'Ubah email sekolah' : 'Isi email sekolah', icon: IoMailOutline, onClick: () => aturEmail(s) },
                          ...(s.email ? [{ label: 'Kirim email uji', icon: IoPaperPlaneOutline, onClick: () => uji(s) }] : []),
                          { label: 'Ubah jenjang', icon: IoLayersOutline, onClick: () => ubahJenjang(s) },
                          { divider: true },
                          { label: 'Hapus sekolah', icon: IoTrashOutline, tone: 'danger', onClick: () => hapus(s) },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      </div>

      {/* Email otomatis */}
      <aside className="xl:sticky xl:top-24 xl:h-fit">
        <Card className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-soft text-navy"><IoMailOutline className="size-6" /></span>
            <div>
              <b className="block font-bold text-ink">Email otomatis ke sekolah</b>
              <small className="text-xs text-muted">{jumlahBerEmail} dari {sekolah.length} sekolah sudah punya email resmi</small>
            </div>
          </div>
          <p className="text-sm text-muted">Sekolah menerima email saat lomba dibuka, jadwal lomba berubah, hasil diumumkan (berisi juara dari sekolah tsb.), dan pengumuman resmi diterbitkan — tanpa surat fisik.</p>
          {!statusEmail.siap ? (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Jalankan migrasi 20261206000021 agar fitur email aktif.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[[statusEmail.terkirim, 'terkirim', 'text-emerald-700'], [statusEmail.menunggu, 'menunggu', 'text-amber-700'], [statusEmail.gagal, 'gagal', 'text-red-700']].map(([n, l, c]) => (
                  <div key={l} className="rounded-xl bg-surface p-3"><b className={cx('block text-xl', c)}>{n}</b><small className="text-xs text-muted">{l}</small></div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" icon={IoSendOutline} onClick={kirimSekarang}>Kirim sekarang</Button>
                <Button variant="outline" size="sm" icon={IoTimeOutline} onClick={() => setRiwayat(true)}>Riwayat</Button>
                {statusEmail.gagal > 0 && <Button variant="danger" size="sm" icon={IoRefreshOutline} onClick={ulangiGagal}>Ulangi gagal</Button>}
              </div>
            </>
          )}
        </Card>
        <Card className="mt-4 flex items-center gap-3 text-sm text-muted">
          <IoBusinessOutline className="size-6 shrink-0 text-navy" />
          <span><b className="text-ink">{sekolah.length}</b> sekolah terdaftar • SMA {sekolah.filter((s) => s.jenjang === 'SMA').length} • SMK {sekolah.filter((s) => s.jenjang === 'SMK').length} • SLB {sekolah.filter((s) => s.jenjang === 'SLB').length}</span>
        </Card>
      </aside>

      <Modal open={riwayat} onClose={() => setRiwayat(false)} title="Riwayat Email" subtitle="15 email terakhir" icon={IoTimeOutline} size="lg"
        footer={<Button variant="ghost" onClick={() => setRiwayat(false)}>Tutup</Button>}>
        {!statusEmail.terbaru.length ? (
          <p className="py-6 text-center text-sm text-muted">Belum ada email yang dikirim.</p>
        ) : (
          <ul className="divide-y divide-line-soft">
            {statusEmail.terbaru.map((e, i) => {
              const [label, tone] = LABEL_EMAIL[e.status] ?? [e.status, 'gray'];
              return (
                <li key={i} className="flex items-start gap-3 py-3 text-sm">
                  <Pill tone={tone}>{label}</Pill>
                  <div className="min-w-0 flex-1">
                    <b className="block text-ink">{e.subjek}</b>
                    <small className="block text-xs text-muted">→ {e.ke} • {fmtWaktu(e.waktu)}</small>
                    {e.galat && <small className="block text-xs text-red-700">{e.galat.slice(0, 160)}</small>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Modal>
    </div>
  );
}
