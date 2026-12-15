/* Formulir ubah kata sandi dengan syarat real-time (dipakai siswa & guru). */
import { useState } from 'react';
import { IoCheckmarkCircle, IoEllipseOutline, IoKeyOutline, IoShieldCheckmarkOutline } from 'react-icons/io5';
import { Button, Card } from '../../components/ui/index.js';
import { cx } from '../../lib/cx.js';
import { Isian } from '../ui.jsx';
import { Sandi } from '../siswa/akun/DaftarPage.jsx';
import { sedangPemulihanSandi } from '@sikarya/lib/supabase';

/** simpan(lama, baru) → Promise; identitas: [[label, nilai]]; onLupa: () => void */
export default function UbahSandi({ a, simpan, identitas = [], onLupa, onSelesai, onBantuan, catatan }) {
  const [pemulihan] = useState(() => {
    try {
      return sedangPemulihanSandi();
    } catch {
      return false;
    }
  });
  const [f, setF] = useState({ lama: '', baru: '', ulang: '' });
  const [dicoba, setDicoba] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const syarat = [
    ['Minimal 8 karakter', f.baru.length >= 8],
    ['Huruf besar, huruf kecil & angka', /[A-Z]/.test(f.baru) && /[a-z]/.test(f.baru) && /[0-9]/.test(f.baru)],
    ['Simbol khusus (disarankan)', /[^A-Za-z0-9]/.test(f.baru)],
  ];
  const galat = {
    lama: pemulihan || f.lama ? '' : 'Kata sandi saat ini wajib diisi.',
    baru: !syarat[0][1] ? 'Kata sandi baru minimal 8 karakter.' : !syarat[1][1] ? 'Gunakan kombinasi huruf besar, huruf kecil, dan angka.' : f.baru === f.lama ? 'Kata sandi baru harus berbeda dari kata sandi saat ini.' : '',
    ulang: f.ulang && f.ulang === f.baru ? '' : 'Konfirmasi kata sandi tidak cocok dengan kata sandi baru.',
  };
  const tampil = (k) => (dicoba ? galat[k] : '');

  const kirim = async (e) => {
    e.preventDefault();
    if (menyimpan) return;
    setDicoba(true);
    if (Object.values(galat).some(Boolean)) return;
    setMenyimpan(true);
    try {
      // Jangan menulis kata sandi ke console atau log.
      const r = await a.jalankan('Menyimpan kata sandi...', () => simpan(f.lama, f.baru), 'Kata sandi berhasil diperbarui.');
      if (!r) return;
      setF({ lama: '', baru: '', ulang: '' });
      setDicoba(false);
      onSelesai?.();
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_340px]">
      <form noValidate onSubmit={kirim}>
        <Card className="space-y-5 p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-soft text-navy"><IoKeyOutline className="size-6" /></span>
            <div>
              <h2 className="text-xl font-bold text-ink">{pemulihan ? 'Buat Kata Sandi Baru' : 'Ubah Kata Sandi'}</h2>
              <p className="text-sm text-muted">{pemulihan ? 'Anda masuk lewat tautan atur ulang. Buat kata sandi baru untuk akun ini.' : 'Masukkan kata sandi saat ini, lalu kata sandi baru.'}</p>
            </div>
          </div>
          {!pemulihan && (
            <Isian label="Kata sandi saat ini" wajib galat={tampil('lama')}>
              <Sandi value={f.lama} onChange={(v) => set('lama', v)} placeholder="Kata sandi yang dipakai sekarang" />
            </Isian>
          )}
          <Isian label="Kata sandi baru" wajib galat={tampil('baru')}>
            <Sandi value={f.baru} onChange={(v) => set('baru', v)} placeholder="Minimal 8 karakter" />
          </Isian>
          <ul className="grid gap-1.5 sm:grid-cols-3">
            {syarat.map(([l, ok]) => (
              <li key={l} className={cx('flex items-center gap-1.5 text-xs', ok ? 'font-semibold text-emerald-700' : 'text-subtle')}>
                {ok ? <IoCheckmarkCircle className="size-4" /> : <IoEllipseOutline className="size-4" />} {l}
              </li>
            ))}
          </ul>
          <Isian label="Ulangi kata sandi baru" wajib galat={tampil('ulang')}>
            <Sandi value={f.ulang} onChange={(v) => set('ulang', v)} placeholder="Ketik ulang kata sandi baru" />
          </Isian>
          <Button type="submit" size="lg" className="w-full" icon={IoShieldCheckmarkOutline} loading={menyimpan}>{menyimpan ? 'Menyimpan...' : 'Simpan Kata Sandi'}</Button>
          {onLupa && !pemulihan && (
            <p className="text-center text-sm text-muted">Lupa kata sandi saat ini? <button type="button" className="font-bold text-navy hover:underline" onClick={onLupa}>Kirim tautan atur ulang</button></p>
          )}
        </Card>
      </form>
      <aside className="space-y-4">
        {identitas.length > 0 && (
          <Card className="space-y-2 text-sm">
            <strong className="block text-ink">Akun</strong>
            {identitas.filter(Boolean).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3"><span className="text-subtle">{k}</span><b className="truncate text-right text-ink">{v || '-'}</b></div>
            ))}
          </Card>
        )}
        <Card className="space-y-2 bg-amber-50/60 text-sm text-amber-900">
          <strong className="block">Tips keamanan</strong>
          <ul className="list-disc space-y-1 pl-5">
            <li>Jangan memakai tanggal lahir atau NISN/NUPTK sebagai kata sandi.</li>
            <li>Jangan bagikan kata sandi kepada siapa pun, termasuk guru atau operator.</li>
            {catatan && <li>{catatan}</li>}
          </ul>
        </Card>
        {onBantuan && <Button variant="soft" className="w-full" onClick={onBantuan}>Butuh bantuan?</Button>}
      </aside>
    </div>
  );
}
