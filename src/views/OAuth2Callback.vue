<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

onMounted(() => {
  const accessToken = route.query.accessToken as string
  const expiresAt = Number(route.query.expiresAt)

  // 1. 如果是在弹窗里被打开的（正常的弹窗 OAuth2 流程）
  if (window.opener && window.opener !== window) {
    window.opener.postMessage({
      type: 'OAUTH_SUCCESS',
      accessToken,
      expiresAt
    }, window.location.origin)
    window.close()
    return
  }

  // 2. 如果因为某些原因意外在当前页面被直接覆盖打开了（兜底流程）
  if (accessToken) {
    userStore.accessToken = accessToken
    userStore.tokenExpiresAt = expiresAt
    
    // 如果之前在 sessionStorage 记了返回地址，就回去
    const redirectUrl = sessionStorage.getItem('oauth_redirect_url')
    if (redirectUrl) {
      sessionStorage.removeItem('oauth_redirect_url')
      router.push(redirectUrl)
    } else {
      router.push('/')
    }
  } else {
    router.push('/')
  }
})
</script>

<template>
  <div class="flex items-center justify-center w-full h-screen bg-[#12091a] text-zinc-300">
    <div class="flex flex-col items-center">
      <div class="w-8 h-8 rounded-full border-4 border-zinc-700 border-t-brand-pink animate-spin mb-4"></div>
      <p class="text-sm tracking-widest text-brand-pink uppercase">安全验证中...</p>
    </div>
  </div>
</template>
