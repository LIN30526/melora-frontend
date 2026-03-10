<script setup lang="ts">
import { onMounted } from 'vue'
import LoginModal from '@/components/LoginModal.vue'
import AppLayout from '@/components/AppLayout.vue'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()

onMounted(() => {
  document.documentElement.classList.add('dark')
})
</script>
<template>
  <div class="app-root">
    <!-- 将路由组件包裹在带有侧边栏和顶栏的全局 AppLayout 布局内 -->
    <AppLayout>
      <router-view />
    </AppLayout>

    <!-- 全局登录注册弹窗 -->
    <LoginModal v-if="appStore.showLoginModal" />
  </div>
</template>

<style scoped></style>
