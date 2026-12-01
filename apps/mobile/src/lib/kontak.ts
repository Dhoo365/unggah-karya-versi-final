/**
 * Kontak resmi Helpdesk SIKARYA — SATU-SATUNYA tempat untuk mengisi nomor/email bantuan.
 * Isi dengan kontak asli. Kolom yang dikosongkan otomatis disembunyikan dari menu bantuan.
 *
 * Contoh:
 *   whatsapp: '6281234567890'          (format internasional, tanpa + / spasi)
 *   email:    'helpdesk@contoh.go.id'
 *   telepon:  '0431123456'
 */
export const KONTAK_HELPDESK = {
  whatsapp: '',
  email: '',
  telepon: '',
};

/** Ubah nomor lokal (08xx / +62 8xx) menjadi format wa.me (628xx). */
export function nomorWa(nomor: string): string {
  const d = (nomor || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('62')) return d;
  if (d.startsWith('0')) return '62' + d.slice(1);
  return d;
}

export const urlWa = (nomor: string, pesan = '') =>
  `https://wa.me/${nomorWa(nomor)}${pesan ? `?text=${encodeURIComponent(pesan)}` : ''}`;

/** Pilihan menu bantuan yang benar-benar tersedia (kolom kosong tidak ditampilkan). */
export function opsiHelpdesk(pesan = 'Halo Helpdesk SIKARYA, saya butuh bantuan.') {
  const o: { text: string; value: string }[] = [];
  if (KONTAK_HELPDESK.whatsapp) o.push({ text: 'Chat WhatsApp Helpdesk', value: urlWa(KONTAK_HELPDESK.whatsapp, pesan) });
  if (KONTAK_HELPDESK.email) o.push({ text: 'Kirim Email', value: `mailto:${KONTAK_HELPDESK.email}` });
  if (KONTAK_HELPDESK.telepon) o.push({ text: 'Telepon Helpdesk', value: `tel:${KONTAK_HELPDESK.telepon.replace(/[^\d+]/g, '')}` });
  return o;
}

export const PESAN_HELPDESK_KOSONG =
  'Kontak helpdesk belum diatur. Untuk sementara, hubungi Admin Dikda Sulut atau guru pembimbing di sekolah Anda.';
