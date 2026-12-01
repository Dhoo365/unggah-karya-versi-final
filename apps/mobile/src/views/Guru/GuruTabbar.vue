<template>
  <AppTabBar grup="guru" label="Navigasi guru" :tabs="tabs" aksen="#00639a" pil="#cfe8ff" ikon-aktif="#00426a" />
</template>

<script setup lang="ts">
import {
  homeOutline, home, peopleOutline, people, folderOpenOutline, folderOpen, trophyOutline, trophy, personCircleOutline, personCircle,
} from 'ionicons/icons';
import AppTabBar, { type TabItem } from '../../components/AppTabBar.vue';
import { GURU_ROUTES } from '../../composables/useGuruAksi';

// Prop lama (mis. active="/guru/siswa") diabaikan: tab aktif dibaca dari rute.
defineOptions({ inheritAttrs: false });

const tabs: TabItem[] = [
  { label: 'Beranda', svg: 'beranda', to: GURU_ROUTES.beranda, icon: homeOutline, iconActive: home, juga: [GURU_ROUTES.pengumuman] },
  {
    label: 'Siswa', svg: 'grup', to: GURU_ROUTES.siswa, icon: peopleOutline, iconActive: people,
    juga: [GURU_ROUTES.verifikasiSiswa, '/gurukelolastatus', '/gururiwayatsiswa'],
  },
  { label: 'Karya', svg: 'folder', to: GURU_ROUTES.karya, icon: folderOpenOutline, iconActive: folderOpen, juga: [GURU_ROUTES.unggahKarya] },
  { label: 'Lomba', svg: 'piala', to: GURU_ROUTES.lomba, icon: trophyOutline, iconActive: trophy },
  { label: 'Profil', svg: 'profil', to: GURU_ROUTES.profil, icon: personCircleOutline, iconActive: personCircle, juga: [GURU_ROUTES.keamanan, GURU_ROUTES.kontak, GURU_ROUTES.panduan] },
];
</script>
