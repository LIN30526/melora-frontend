<script setup lang="ts">
import { onMounted } from 'vue'

onMounted(() => {
  document.documentElement.classList.add('dark')
})

</script>
<template>
  <div class="app-root">
<router-view></router-view>
  </div>
</template>

<style scoped></style>
