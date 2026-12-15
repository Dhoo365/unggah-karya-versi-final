import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

/*
  Web memakai BACKEND YANG SAMA dengan aplikasi mobile (Supabase):
  - service & lib diambil langsung dari apps/mobile/src lewat alias "@sikarya"
    (tidak diduplikasi, jadi perubahan backend di mobile otomatis ikut di web)
  - variabel VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY dibaca dari apps/mobile/.env
*/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  envDir: fileURLToPath(new URL('../mobile', import.meta.url)),
  resolve: {
    alias: { '@sikarya': fileURLToPath(new URL('../mobile/src', import.meta.url)) },
  },
  server: {
    port: 5173,
    fs: { allow: ['..', '../..'] },
    proxy: { '/api': 'http://localhost:3000' },
  },
});
