<template>
  <button class="avatar-akun" type="button" :aria-label="`Profil ${label}`" @click="bukaProfilAkun(peran)">
    {{ inisial || '•' }}
  </button>
</template>

<script setup lang="ts">
/**
 * Avatar inisial di pojok kanan atas halaman utama (tab) semua peran.
 * Menekan avatar langsung membuka halaman profil. Menu lengkap dibuka lewat tombol ☰ di kiri atas.
 */
import { computed, onMounted } from 'vue';
import { bukaProfilAkun, inisialNama, muatProfilMenu, profilMenu, type PeranMenu } from '../composables/useMenuSamping';

const props = defineProps<{ peran: PeranMenu }>();

const LABEL: Record<PeranMenu, string> = { admin: 'admin', siswa: 'siswa', guru: 'guru', juri: 'juri', pimpinan: 'pimpinan' };
const label = computed(() => LABEL[props.peran]);
const inisial = computed(() => {
  const p = profilMenu(props.peran);
  return p ? inisialNama(p.nama) : '';
});

onMounted(() => muatProfilMenu(props.peran));
</script>

<style scoped>
.avatar-akun {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-left: 4px;
  padding: 0;
  border: 2px solid #dbe6f7;
  border-radius: 50%;
  background: #e8f0fc;
  font-family: inherit;
  font-size: 13px;
  font-weight: 800;
  color: #003178;
  cursor: pointer;
  transition: transform 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}

.avatar-akun:active {
  transform: scale(0.92);
}

.avatar-akun:focus-visible {
  outline: 2px solid #00639a;
  outline-offset: 2px;
}
</style>
