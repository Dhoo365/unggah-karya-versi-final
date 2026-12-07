<template>
  <ion-app>
    <ion-router-outlet />
    <AdminDrawer v-if="drawerAdminSiap" />
  </ion-app>
</template>

<script setup>
import { defineAsyncComponent } from 'vue';
import { IonApp, IonRouterOutlet } from '@ionic/vue';
import { drawerAdminSiap } from './composables/useAdminAksi';

// Menu samping admin: satu untuk semua halaman admin, dimuat saat pertama dibuka.
const AdminDrawer = defineAsyncComponent(() => import('./views/admin/AdminDrawer.vue'));
</script>
