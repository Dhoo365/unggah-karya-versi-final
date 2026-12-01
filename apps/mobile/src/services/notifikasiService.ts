/**
 * Notifikasi untuk semua peran (tabel `Notifikasi`, migrasi 13).
 * Baris dibuat otomatis oleh trigger database; klien hanya membaca, menandai dibaca & menghapus.
 */
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, PesanError } from '../lib/supabase';

export type JenisNotifikasi = 'info' | 'sukses' | 'peringatan' | 'bahaya';

export interface Notifikasi {
  id: number;
  judul: string;
  pesan: string;
  jenis: JenisNotifikasi;
  tautan: string | null;
  dibaca: boolean;
  waktu: string; // ISO
}

type Baris = {
  id: number; judul: string; pesan: string | null; jenis: string; tautan: string | null;
  dibaca_pada: string | null; dibuat_pada: string;
};

const keNotifikasi = (b: Baris): Notifikasi => ({
  id: b.id,
  judul: b.judul,
  pesan: b.pesan ?? '',
  jenis: (['info', 'sukses', 'peringatan', 'bahaya'].includes(b.jenis) ? b.jenis : 'info') as JenisNotifikasi,
  tautan: b.tautan,
  dibaca: !!b.dibaca_pada,
  waktu: b.dibuat_pada,
});

/** Tabel belum dibuat (migrasi 13 belum dijalankan). */
const tabelBelumAda = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|could not find the table/i.test(e.message ?? ''));

export class FiturBelumAktif extends PesanError {}

export async function ambilNotifikasi(batas = 60): Promise<Notifikasi[]> {
  const { data, error } = await supabase
    .from('Notifikasi')
    .select('id, judul, pesan, jenis, tautan, dibaca_pada, dibuat_pada')
    .order('dibuat_pada', { ascending: false })
    .limit(batas);
  if (error) {
    if (tabelBelumAda(error)) throw new FiturBelumAktif('Fitur notifikasi belum diaktifkan di database.');
    console.error(error);
    throw new PesanError('Gagal memuat notifikasi.');
  }
  return (data as Baris[]).map(keNotifikasi);
}

export async function hitungBelumDibaca(): Promise<number> {
  const { count, error } = await supabase
    .from('Notifikasi')
    .select('id', { count: 'exact', head: true })
    .is('dibaca_pada', null);
  if (error) return 0; // diam saja: titik notifikasi cukup tidak tampil
  return count ?? 0;
}

/** Tandai satu notifikasi (id) atau semuanya (tanpa id) sebagai dibaca. */
export async function tandaiDibaca(id?: number): Promise<number> {
  const { data, error } = await supabase.rpc('tandai_notifikasi_dibaca', { p_id: id ?? null });
  if (error) {
    console.error(error);
    throw new PesanError('Gagal menandai notifikasi.');
  }
  return (data as number) ?? 0;
}

export async function hapusNotifikasi(id: number) {
  const { error } = await supabase.from('Notifikasi').delete().eq('id', id);
  if (error) {
    console.error(error);
    throw new PesanError('Gagal menghapus notifikasi.');
  }
}

/** Dengarkan notifikasi baru secara realtime (RLS membatasi ke milik sendiri). */
export function dengarkanNotifikasi(saatBaru: (n: Notifikasi) => void, saatBerubah: () => void): RealtimeChannel {
  return supabase
    .channel('notifikasi-saya')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'Notifikasi' }, (p) =>
      saatBaru(keNotifikasi(p.new as Baris)),
    )
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'Notifikasi' }, saatBerubah)
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'Notifikasi' }, saatBerubah)
    .subscribe();
}
