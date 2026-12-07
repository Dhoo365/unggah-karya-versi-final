<template>
  <ion-app>
    <ion-router-outlet />
    <MenuSamping v-if="menuSamping.peran" :key="menuSamping.peran" :peran="menuSamping.peran" />
  </ion-app>
</template>

<script setup>
import { defineAsyncComponent } from 'vue';
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { menuSamping } from './composables/useMenuSamping';

// Menu samping semua peran (dibuka dari avatar di pojok kanan atas), dimuat saat pertama dibuka.
const MenuSamping = defineAsyncComponent(() => import('./components/MenuSamping.vue'));
</script>
