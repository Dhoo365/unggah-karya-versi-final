import { createApp } from 'vue';
import { IonicVue } from '@ionic/vue';
import App from './App.vue';
import router from './router';

/* CSS wajib Ionic */
import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';

/* Utilitas CSS Ionic */
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/float-elements.css';
import '@ionic/vue/css/text-alignment.css';
import '@ionic/vue/css/text-transformation.css';
import '@ionic/vue/css/flex-utils.css';
import '@ionic/vue/css/display.css';

/* Mode gelap mengikuti pengaturan HP/laptop */
import '@ionic/vue/css/palettes/dark.system.css';

/* Tema aplikasi */
import './theme/variables.css';

/* Animasi tombol, dialog, toast & kartu sukses untuk semua halaman */
import './theme/sikarya-motion.css';
import { pasangEfekSentuh } from './composables/useAnimasi';
import { transisiHalaman } from './composables/transisiHalaman';
import { pasangNotifikasi } from './composables/useNotifikasi';
import { tutupSplash } from './composables/splash';

// Transisi halaman ringan (geser pendek + pudar) untuk semua perpindahan halaman.
const app = createApp(App).use(IonicVue, { navAnimation: transisiHalaman }).use(router);

pasangEfekSentuh();
pasangNotifikasi();

router.isReady().then(() => {
  app.mount('#app');
  tutupSplash();
});
