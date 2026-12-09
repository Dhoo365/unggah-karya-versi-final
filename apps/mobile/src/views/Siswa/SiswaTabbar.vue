<template>
  <AppTabBar grup="siswa" label="Navigasi siswa" :tabs="tabs" aksen="#003178" pil="#38a3f1" ikon-aktif="#ffffff" />
</template>

<script setup lang="ts">
import { homeOutline, home, clipboardOutline, clipboard, folderOutline, folder, ribbonOutline, ribbon, personOutline, person } from 'ionicons/icons';
import AppTabBar, { type TabItem } from '../../components/AppTabBar.vue';
import { SISWA_ROUTES } from '../../composables/useSiswaAksi';

defineOptions({ inheritAttrs: false });

const tabs: TabItem[] = [
  { label: 'Beranda', svg: 'beranda', to: SISWA_ROUTES.beranda, icon: homeOutline, iconActive: home, juga: ['/siswapengumuman'] },
  { label: 'Daftar', svg: 'papan', to: SISWA_ROUTES.unggah, icon: clipboardOutline, iconActive: clipboard },
  { label: 'Karya Saya', svg: 'folder', to: SISWA_ROUTES.hasil, icon: folderOutline, iconActive: folder },
  { label: 'Prestasi', svg: 'medali', to: SISWA_ROUTES.validasi, icon: ribbonOutline, iconActive: ribbon, juga: ['/validasisertifikat'] },
  { label: 'Profil', svg: 'profil', to: SISWA_ROUTES.profil, icon: personOutline, iconActive: person, juga: [SISWA_ROUTES.ubahSandi] },
];
</script>
