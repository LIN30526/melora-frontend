import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useUserStore = defineStore('user', () => {
  const accessToken = ref<string | null>(null)
  const tokenExpiresAt = ref<number | null>(null)
  const userInfo = ref<any | null>(null)

  // 判断是否即将过期 (比如距离过期 < 5 分钟)
  const isTokenExpiringSoon = computed(() => {
    if (!tokenExpiresAt.value) return false
    const now = Date.now()
    const bufferTime = 5 * 60 * 1000 // 5分钟
    return tokenExpiresAt.value - now < bufferTime
  })

  const logout = () => {
    accessToken.value = null
    tokenExpiresAt.value = null
    userInfo.value = null
  }

  return {
    accessToken,
    tokenExpiresAt,
    userInfo,
    isTokenExpiringSoon,
    logout
  }
}, {
  // 开启持久化，默认保存到 localStorage
  persist: true
})
