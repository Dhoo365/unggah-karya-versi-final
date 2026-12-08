<template>
  <AppTabBar grup="admin" label="Navigasi admin" :tabs="tabs" aksen="#003178" pil="#dbe7ff" ikon-aktif="#003178" />
</template>

<script setup lang="ts">
import {
  trophyOutline, trophy, peopleOutline, people, hammerOutline, hammer, addCircleOutline, addCircle, shieldCheckmarkOutline, shieldCheckmark, ribbonOutline, ribbon,
} from 'ionicons/icons';
import AppTabBar, { type TabItem } from '../../components/AppTabBar.vue';
import { ADMIN_ROUTES } from '../../composables/useAdminAksi';

// Prop lama (mis. variant="icon") diabaikan.
defineOptions({ inheritAttrs: false });

const tabs: TabItem[] = [
  { label: 'Lomba', svg: 'piala', to: ADMIN_ROUTES.dashboard, icon: trophyOutline, iconActive: trophy },
  { label: 'Peserta', svg: 'grup', to: ADMIN_ROUTES.peserta, icon: peopleOutline, iconActive: people },
  { label: 'Juri', svg: 'palu', to: ADMIN_ROUTES.juri, icon: hammerOutline, iconActive: hammer },
  { label: 'Verifikasi', svg: 'perisai', to: ADMIN_ROUTES.verifikasi, icon: shieldCheckmarkOutline, iconActive: shieldCheckmark },
  { label: 'Buat Lomba', svg: 'tambah', to: ADMIN_ROUTES.lombaBaru, icon: addCircleOutline, iconActive: addCircle },
  { label: 'Talenta', svg: 'medali', to: ADMIN_ROUTES.talenta, icon: ribbonOutline, iconActive: ribbon },
];
</script>
