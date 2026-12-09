<template>
  <AppTabBar grup="juri" label="Navigasi juri" :tabs="tabs" aksen="#0b3d91" pil="#ffe2a8" ikon-aktif="#7a4f00" />
</template>

<script setup lang="ts">
import {
  clipboardOutline, clipboard, playCircleOutline, playCircle, checkboxOutline, checkbox, personOutline, person,
} from 'ionicons/icons';
import AppTabBar, { type TabItem } from '../../components/AppTabBar.vue';
import { JURI_ROUTES } from '../../composables/useJuriAksi';

// Prop lama (mis. variant="soft") diabaikan.
defineOptions({ inheritAttrs: false });

const tabs: TabItem[] = [
  { label: 'Lomba Tugas', svg: 'papan', to: JURI_ROUTES.beranda, icon: clipboardOutline, iconActive: clipboard, juga: ['/juripengumuman'] },
  { label: 'Antrean', svg: 'antrean', to: JURI_ROUTES.antrean, icon: playCircleOutline, iconActive: playCircle },
  { label: 'Riwayat', svg: 'riwayat', to: JURI_ROUTES.riwayat, icon: checkboxOutline, iconActive: checkbox },
  { label: 'Profil', svg: 'profil', to: JURI_ROUTES.profil, icon: personOutline, iconActive: person },
];
</script>
