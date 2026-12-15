/*
  Admin › Profil (versi mobile: AdminProfil.vue)  —  /admin/profil
*/
import { useEffect, useState } from 'react';
import {
  IoBusinessOutline,
  IoCheckmarkCircle,
  IoCloudUploadOutline,
  IoDocumentTextOutline,
  IoHelpCircleOutline,
  IoKeyOutline,
  IoMailOutline,
  IoShieldCheckmarkOutline,
} from 'react-icons/io5';
import { Pill } from '../../components/ui/index.js';
import { useAksi } from '../aksi.js';
import { inisial, useAkun } from '../Portal.jsx';
import { bukaBantuan } from '../peran.jsx';
import { GrupAksi, KartuProfil, TombolKeluar } from '../bersama/profil.jsx';
import { kirimResetSandiAdmin, ubahUnitAdmin, UNIT_KERJA } from '@sikarya/services/adminService';
import { gantiSandiAkun } from '@sikarya/lib/supabase';
import { DOKUMEN_RESMI, statusDokumenResmi, unggahDokumenResmi, urlDokumenResmi, judulDokumen } from '@sikarya/lib/dokumenResmi';
import { fmtTanggal } from '@sikarya/lib/tanggal';

/** Formulir ubah sandi (dipakai semua peran yang masuk dengan email + sandi). */
export async function formUbahSandi(a, simpan = gantiSandiAkun) {
  const d = await a.formAlert(
    'Ubah Kata Sandi',
    [
      { name: 'lama', type: 'password', label: 'Kata sandi saat ini' },
      { name: 'baru', type: 'password', label: 'Kata sandi baru (min. 8 karakter)' },
      { name: 'ulang', type: 'password', label: 'Ulangi kata sandi baru' },
    ],
    'Simpan',
    (v) => {
      if (!v.lama) return 'Isi kata sandi saat ini.';
      if ((v.baru ?? '').length < 8) return 'Kata sandi baru minimal 8 karakter.';
      if (v.baru === v.lama) return 'Kata sandi baru harus berbeda dari yang lama.';
      if (v.baru !== v.ulang) return 'Konfirmasi kata sandi tidak sama.';
      return '';
    }
  );
  if (!d) return null;
  // Jangan menulis kata sandi ke console atau log.
  return a.jalankan('Menyimpan kata sandi...', () => simpan(d.lama, d.baru), 'Kata sandi berhasil diperbarui.');
}

export default function ProfilPage() {
  const a = useAksi();
  const { akun, muatUlang, keluar } = useAkun();
  const [statusDok, setStatusDok] = useState({});

  const muatStatusDokumen = async () => {
    try {
      setStatusDok(await statusDokumenResmi());
    } catch {
      /* daftar tetap tampil sebagai "Belum diunggah" */
    }
  };
  useEffect(() => {
    muatStatusDokumen();
  }, []);

  const kelolaDokumen = async (kode) => {
    const ada = statusDok[kode]?.ada;
    const p = await a.pilihMenu(judulDokumen(kode), [
      ...(ada ? [{ text: 'Lihat dokumen', value: 'lihat' }] : []),
      { text: ada ? 'Ganti dengan PDF baru' : 'Unggah PDF (maks. 10 MB)', value: 'unggah' },
    ]);
    if (p === 'lihat') {
      const url = await a.jalankan('Membuka dokumen...', () => urlDokumenResmi(kode));
      if (url) a.bukaUrl(url);
    } else if (p === 'unggah') {
      const file = await a.pilihBerkas('application/pdf', 10);
      if (!file) return;
      const r = await a.jalankan('Mengunggah dokumen...', () => unggahDokumenResmi(kode, file), 'Dokumen berhasil diunggah.');
      if (r) muatStatusDokumen();
    }
  };

  const lupaSandi = async () => {
    if (!akun?.nomor) return a.toast('Data akun belum dimuat.', 'warning');
    if (!(await a.konfirmasi('Kirim tautan atur ulang?', `Tautan untuk membuat kata sandi baru akan dikirim ke ${akun.email || 'email akun ini'}.`, 'Kirim'))) return;
    await a.jalankan('Mengirim tautan...', () => kirimResetSandiAdmin(akun.nomor), 'Tautan atur ulang sudah dikirim. Periksa kotak masuk email Anda.');
  };
  const ubahUnit = async () => {
    const sekarang = Object.entries(UNIT_KERJA).find(([, v]) => v === akun?.unit)?.[0];
    const p = await a.pilihRadio(
      'Unit Kerja',
      Object.entries(UNIT_KERJA).sort(([x], [y]) => (x === sekarang ? -1 : y === sekarang ? 1 : 0)).map(([value, label]) => ({ label, value })),
      'Simpan'
    );
    if (!p || p === sekarang) return;
    const r = await a.jalankan('Menyimpan unit kerja...', () => ubahUnitAdmin(UNIT_KERJA[p]), 'Unit kerja diperbarui.');
    if (r) muatUlang();
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <KartuProfil
          inisial={inisial(akun?.nama ?? 'A')}
          nama={akun?.nama || 'Administrator'}
          label="Administrator SIKARYA"
          ikonLabel={IoShieldCheckmarkOutline}
          data={[
            ['NIP / ID Petugas', akun?.nomor],
            ['Email', akun?.email],
            ['Unit Kerja', akun?.unit || 'Belum diatur'],
          ]}
        />
        <GrupAksi
          judul="Dokumen Resmi (PDF)"
          sub='Dokumen ini dibuka dari tombol "Unduh / Lihat" di portal guru, siswa, juri, dan pimpinan.'
          items={DOKUMEN_RESMI.map((d) => {
            const s = statusDok[d.kode];
            return {
              label: d.judul,
              icon: IoDocumentTextOutline,
              tone: s?.ada ? 'green' : undefined,
              ket: `${d.untuk} • ${s?.ada ? `Diperbarui ${fmtTanggal(s.diperbarui, true)}` : 'Belum diunggah'}`,
              onClick: () => kelolaDokumen(d.kode),
              akhir: s?.ada ? <Pill tone="green" icon={IoCheckmarkCircle}>Ada</Pill> : <Pill tone="amber" icon={IoCloudUploadOutline}>Unggah</Pill>,
            };
          })}
        />
      </div>
      <aside className="space-y-6">
        <GrupAksi
          judul="Keamanan Akun"
          items={[
            { label: 'Ubah Kata Sandi', ket: 'Ganti kata sandi dengan memasukkan sandi lama', icon: IoKeyOutline, onClick: () => formUbahSandi(a) },
            { label: 'Lupa Kata Sandi?', ket: 'Kirim tautan atur ulang ke email akun ini', icon: IoMailOutline, onClick: lupaSandi },
          ]}
        />
        <GrupAksi
          judul="Pengaturan"
          items={[
            { label: 'Unit Kerja', ket: akun?.unit || 'Pilih unit kerja Anda', icon: IoBusinessOutline, onClick: ubahUnit },
            { label: 'Pusat Bantuan', ket: 'Hubungi tim teknis SIKARYA', icon: IoHelpCircleOutline, onClick: () => bukaBantuan(a) },
          ]}
        />
        <TombolKeluar onClick={keluar} label="Keluar dari Portal Admin" />
        <p className="text-center text-xs text-subtle">Lupa sandi saat belum masuk? Gunakan tautan <b>“Lupa Kata Sandi”</b> di halaman masuk admin.</p>
      </aside>
    </div>
  );
}
