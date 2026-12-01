<template>
  <AppTabBar grup="admin" label="Navigasi admin" :tabs="tabs" aksen="#003178" pil="#dbe7ff" ikon-aktif="#003178" />
</template>

<script setup lang="ts">
import {
  trophyOutline, trophy, peopleOutline, people, hammerOutline, hammer, clipboardOutline, clipboard, ribbonOutline, ribbon,
} from 'ionicons/icons';
import AppTabBar, { type TabItem } from '../../components/AppTabBar.vue';
import { ADMIN_ROUTES } from '../../composables/useAdminAksi';

// Prop lama (mis. variant="icon") diabaikan.
defineOptions({ inheritAttrs: false });

const tabs: TabItem[] = [
  { label: 'Lomba', svg: 'piala', to: ADMIN_ROUTES.dashboard, icon: trophyOutline, iconActive: trophy, juga: [ADMIN_ROUTES.verifikasi] },
  { label: 'Peserta', svg: 'grup', to: ADMIN_ROUTES.peserta, icon: peopleOutline, iconActive: people },
  { label: 'Juri', svg: 'palu', to: ADMIN_ROUTES.juri, icon: hammerOutline, iconActive: hammer },
  { label: 'Kriteria', svg: 'papan', to: ADMIN_ROUTES.kriteria, icon: clipboardOutline, iconActive: clipboard },
  { label: 'Talenta', svg: 'medali', to: ADMIN_ROUTES.talenta, icon: ribbonOutline, iconActive: ribbon },
];
</script>
