import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    // @ionic/vue-router ter-hoist ke node_modules root tapi vue-router ada di apps/mobile.
    dedupe: ['vue', 'vue-router'],
  },
  server: {
    port: 8100,
    proxy: { '/api': 'http://localhost:3000' },
  },
});
