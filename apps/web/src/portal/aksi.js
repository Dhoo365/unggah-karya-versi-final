/*
  useAksi(): versi web dari composable aksi di mobile (useGuruAksi / useAdminAksi ...).
  Nama & urutan parameternya sama dengan mobile supaya logika halaman bisa dipindah apa adanya:

    const a = useAksi();
    a.toast('Tersimpan', 'success');
    if (await a.konfirmasi('Hapus?', 'Data akan hilang', 'Hapus', true)) ...
    const d = await a.formAlert('Judul', [{ name: 'alasan', type: 'textarea' }], 'Kirim', (v) => v.alasan ? '' : 'Wajib diisi');
    const hasil = await a.jalankan('Menyimpan...', () => simpanSesuatu(), 'Berhasil disimpan');
*/
import { useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { IoAlertCircleOutline, IoInformationCircleOutline } from 'react-icons/io5';
import { useUi } from '../components/feedback/index.js';
import { PesanError } from '@sikarya/lib/supabase';
import { keWeb } from './rute.js';

const NADA = { success: 'success', danger: 'error', warning: 'warning', medium: 'info', primary: 'info' };

export function useAksi() {
  const ui = useUi();
  const navigate = useNavigate();

  const toast = useCallback((pesan, warna = 'medium') => ui.toast({ title: pesan, tone: NADA[warna] ?? 'info' }), [ui]);

  const konfirmasi = useCallback(
    (judul, pesan, ok = 'Ya', bahaya = false) =>
      ui.confirm({ title: judul, message: pesan, confirmLabel: ok, tone: bahaya ? 'danger' : undefined, delay: 0 }),
    [ui]
  );

  const info = useCallback(
    (judul, pesan) => ui.form({ title: judul, message: pesan, inputs: [], ok: 'Mengerti', cancel: 'Tutup', icon: IoInformationCircleOutline }),
    [ui]
  );

  /** inputs: [{ name, type, placeholder, label, value }] — sama seperti AlertInput Ionic */
  const formAlert = useCallback(
    (judul, inputs, ok = 'Simpan', validasi, pesan) => ui.form({ title: judul, message: pesan, inputs, ok, validasi }),
    [ui]
  );

  const pilihRadio = useCallback(
    async (judul, opsi, ok = 'Pilih') => {
      const d = await ui.form({ title: judul, ok, inputs: [{ name: 'v', type: 'radio', label: ' ', options: opsi }] });
      return d ? d.v : null;
    },
    [ui]
  );

  const pilihCentang = useCallback(
    async (judul, opsi, ok = 'Simpan') => {
      const d = await ui.form({ title: judul, ok, inputs: [{ name: 'v', type: 'checkbox', label: ' ', options: opsi }] });
      return d ? d.v : null;
    },
    [ui]
  );

  /** Menu pilihan: opsi [{ text, value, danger }] → value atau null */
  const pilihMenu = useCallback(
    async (judul, opsi) => {
      const d = await ui.form({ title: judul, ok: 'Pilih', inputs: [{ name: 'v', type: 'radio', label: ' ', options: opsi.map((o) => ({ label: o.text, value: o.value })) }] });
      return d ? d.v : null;
    },
    [ui]
  );

  /** Jalankan proses async dengan layar loading + pesan sukses/gagal. Mengembalikan hasil atau null. */
  const jalankan = useCallback(
    async (pesan, fn, sukses) => {
      ui.muat(pesan);
      try {
        const r = await fn();
        if (sukses) ui.toast({ title: sukses, tone: 'success' });
        return r ?? true;
      } catch (e) {
        console.error(e);
        ui.toast({
          title: e instanceof PesanError ? e.message : 'Terjadi kesalahan. Silakan coba lagi.',
          tone: 'error',
          durasi: 5000,
        });
        return null;
      } finally {
        ui.muat(null);
      }
    },
    [ui]
  );

  /** Pindah halaman; alamat versi mobile otomatis diterjemahkan ke alamat web. */
  const buka = useCallback((path) => navigate(keWeb(path)), [navigate]);
  const kembali = useCallback((fallback) => (window.history.length > 1 ? navigate(-1) : navigate(keWeb(fallback ?? '/'))), [navigate]);
  const bukaUrl = useCallback((url) => window.open(url, '_blank', 'noopener'), []);

  /** Pilih berkas dari komputer (accept mis. 'application/pdf'), batas ukuran dalam MB. */
  const pilihBerkas = useCallback(
    (accept, maksMB) =>
      new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = accept;
        input.onchange = () => {
          const f = input.files?.[0] ?? null;
          if (f && f.size > maksMB * 1024 * 1024) {
            toast(`Ukuran berkas maksimal ${maksMB} MB.`, 'danger');
            resolve(null);
            return;
          }
          resolve(f);
        };
        input.addEventListener('cancel', () => resolve(null));
        input.click();
      }),
    [toast]
  );

  const bagikan = useCallback(
    async (title, text, url = window.location.href) => {
      try {
        if (navigator.share) return void (await navigator.share({ title, text, url }));
        await navigator.clipboard.writeText(`${title}\n${text}\n${url}`);
        toast('Tautan disalin ke papan klip.', 'success');
      } catch {
        /* dibatalkan */
      }
    },
    [toast]
  );

  /** Pesan galat dari service (PesanError) → teks untuk ditampilkan. */
  const pesanGalat = (e, cadangan = 'Gagal memuat data.') => (e instanceof PesanError ? e.message : cadangan);

  return useMemo(
    () => ({ ui, toast, konfirmasi, info, formAlert, pilihRadio, pilihCentang, pilihMenu, jalankan, buka, kembali, bukaUrl, pilihBerkas, bagikan, pesanGalat, navigate, ikonPeringatan: IoAlertCircleOutline }),
    [ui, toast, konfirmasi, info, formAlert, pilihRadio, pilihCentang, pilihMenu, jalankan, buka, kembali, bukaUrl, pilihBerkas, bagikan, navigate]
  );
}
