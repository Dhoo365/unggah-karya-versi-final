-- Pengumuman bisa diedit admin setelah terbit.
-- diperbarui_pada diisi saat isi pengumuman diubah, untuk label "Diperbarui" di portal.
-- Trigger notif_pengumuman & email_pengumuman tidak diubah: keduanya hanya berjalan saat status
-- berubah menjadi 'terbit', jadi mengedit pengumuman yang sudah terbit TIDAK mengirim notifikasi/email ulang.

alter table public."Pengumuman" add column if not exists diperbarui_pada timestamptz;
