import { twMerge } from 'tailwind-merge';

// Menggabungkan class Tailwind, mengabaikan nilai kosong/false.
// Class yang bertabrakan diselesaikan oleh tailwind-merge: yang ditulis belakangan menang.
// Contoh: cx('bg-white p-5', isActive && 'bg-navy p-3') -> 'bg-navy p-3'
export function cx(...classes) {
  return twMerge(classes.filter(Boolean).join(' '));
}

// Mencari teks di beberapa field objek (untuk kotak pencarian).
export function matchQuery(item, query, fields) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => String(item[f] ?? '').toLowerCase().includes(q));
}
