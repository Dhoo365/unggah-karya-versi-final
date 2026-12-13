<template>
  <AppTabBar grup="pimpinan" label="Navigasi pimpinan" :tabs="tabs" aksen="#0b2a5b" pil="#0b2a5b" ikon-aktif="#f5c242" />
</template>

<script setup lang="ts">
import { gridOutline, grid, barChartOutline, barChart, ribbonOutline, ribbon, personCircleOutline, personCircle } from 'ionicons/icons';
import AppTabBar, { type TabItem } from '../../components/AppTabBar.vue';
import { PIMPINAN_ROUTES } from '../../composables/usePimpinanAksi';

defineOptions({ inheritAttrs: false });

const tabs: TabItem[] = [
  { label: 'Ringkasan', svg: 'dasbor', to: PIMPINAN_ROUTES.eksekutif, icon: gridOutline, iconActive: grid, juga: ['/pimpinanpengumuman'] },
  { label: 'Pantau Lomba', svg: 'grafik', to: PIMPINAN_ROUTES.lomba, icon: barChartOutline, iconActive: barChart },
  { label: 'Prestasi', svg: 'medali', to: PIMPINAN_ROUTES.prestasi, icon: ribbonOutline, iconActive: ribbon },
  { label: 'Profil', svg: 'profil', to: PIMPINAN_ROUTES.profil, icon: personCircleOutline, iconActive: personCircle },
];
</script>
