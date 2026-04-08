<script setup lang="ts">
import { onMounted, ref, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import LoginModal from '@/components/LoginModal.vue'
import AppLayout from '@/components/AppLayout.vue'
import SeckillOverlay from '@/components/SeckillOverlay.vue'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
const route = useRoute()
const isAppReady = ref(true)

// 虚拟硬刷新逻辑：当从沉浸模式切换回普通模式时，物理级重启全局布局
// 这能彻底清除沉浸模式残留的 DOM 幽灵，效果等同于用户手动 F5 刷新页面
watch(() => route.path, (newPath, oldPath) => {
  if (oldPath?.startsWith('/immersive') && !newPath.startsWith('/immersive')) {
    console.log('[App] Virtual Hard Refresh triggered to clean up immersive remains')
    isAppReady.value = false
    nextTick(() => {
      isAppReady.value = true
    })
  }
})

onMounted(() => {
  appStore.updateDocumentBrandColor()
  appStore.updateDocumentTheme()
})
</script>
<template>
  <div class="app-root">
    <!-- 将所有组件放回通用侧边栏布局，保留用户的导航图标需求 -->
    <!-- 使用 isAppReady 进行物理级开关，实现“虚拟刷新”效果 -->
    <AppLayout v-if="isAppReady">
      <router-view :key="$route.fullPath" />
    </AppLayout>

    <!-- 全局秒杀 VIP 玻璃浮层 -->
    <SeckillOverlay v-if="appStore.showSeckillOverlay" />

    <!-- 全局登录注册弹窗 -->
    <LoginModal v-if="appStore.showLoginModal" />
  </div>
</template>

<style scoped></style>
