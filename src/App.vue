<script setup lang="ts">
import { onMounted, ref, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import LoginModal from '@/components/LoginModal.vue'
import AppLayout from '@/components/AppLayout.vue'
import SeckillOverlay from '@/components/SeckillOverlay.vue'
import { useAppStore } from '@/stores/app'

import { useUserStore } from '@/stores/user'

const appStore = useAppStore()
const userStore = useUserStore()
const route = useRoute()

onMounted(() => {
  appStore.updateDocumentBrandColor()
  appStore.updateDocumentTheme()
  // Ensure we check auth status on load for persistence
  userStore.initializeAuth()
})
</script>
<template>
  <div class="app-root">
    <!-- 将所有组件放回通用侧边栏布局，保留用户的导航图标需求 -->
    <AppLayout>
      <router-view :key="$route.fullPath" />
    </AppLayout>

    <!-- 全局秒杀 VIP 玻璃浮层 -->
    <SeckillOverlay v-if="appStore.showSeckillOverlay" />

    <!-- 全局登录注册弹窗 -->
    <LoginModal v-if="appStore.showLoginModal" />
  </div>
</template>

<style scoped></style>
