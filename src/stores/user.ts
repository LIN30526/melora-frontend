import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { getProfile } from '@/api/auth'
import { useAppStore } from './app'

export const useUserStore = defineStore('user', () => {
  const accessToken = ref<string | null>(null)
  const tokenExpiresAt = ref<number | null>(null)
  const userInfo = ref<any | null>(null)
  const appStore = useAppStore()

  // 监听用户信息变化，自动同步主题和配色
  // 这样登录成功、刷新令牌或手动获取资料后，UI 都会即时响应
  watch(userInfo, (newVal) => {
    if (newVal?.preferences) {
      appStore.syncPreferences(newVal.preferences)
    }
  }, { immediate: true, deep: true })

  // 判断是否即将过期 (比如距离过期 < 5 分钟)
  const isTokenExpiringSoon = computed(() => {
    if (!tokenExpiresAt.value) return false
    const now = Date.now()
    const bufferTime = 5 * 60 * 1000 // 5分钟
    return tokenExpiresAt.value - now < bufferTime
  })

  const fetchUserInfo = async () => {
    try {
      const res = await getProfile()
      if (res.code === 200) {
        userInfo.value = res.data
        // 如果后端传回了偏好设置，则同步到全局主题状态中
        if (res.data.preferences) {
          appStore.syncPreferences(res.data.preferences)
        }
      }
    } catch (err) {
      console.error('Failed to fetch user info:', err)
    }
  }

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
    fetchUserInfo,
    logout
  }
}, {
  // 开启持久化，默认保存到 localStorage
  persist: true
})
