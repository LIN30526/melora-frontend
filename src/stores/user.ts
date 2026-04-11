import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { getProfile, refreshToken } from '@/api/auth'
import { getMyRecords, getActivities } from '@/api/seckill'
import { useAppStore } from './app'

export const useUserStore = defineStore('user', () => {
  const accessToken = ref<string | null>(null)
  const tokenExpiresAt = ref<number | null>(null)
  const userInfo = ref<any | null>(null)
  const hasVipTicket = ref(false)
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

  const isAuthenticated = computed(() => !!accessToken.value)
  const role = computed(() => userInfo.value?.role || 'user')
  const isVip = computed(() => role.value === 'vip' || role.value === 'admin' || hasVipTicket.value)

  const fetchUserInfo = async () => {
    try {
      const res = await getProfile()
      if (res.code === 200) {
        userInfo.value = res.data
        // 如果后端传回了偏好设置，则同步到全局主题状态中
        if (res.data.preferences) {
          appStore.syncPreferences(res.data.preferences)
        }
        
        // 获取个人资料时，顺便核对一下抢购记录中的 VIP 权益
        await checkVipAccess()
      }
    } catch (err) {
      console.error('Failed to fetch user info:', err)
    }
  }

  // 核心逻辑：从抢购记录中“捞出”VIP 权限 (增加重试机制应对 MQ 延迟)
  const checkVipAccess = async (retryCount = 0) => {
    try {
      // 1. 获取所有 VIP 类型的活动 ID，并统一转为字符串 Set 提高查找效率
      const activitiesRes = await getActivities({ type: 'VIP' })
      if (activitiesRes.code !== 200) return
      const vipActivityIds = new Set(activitiesRes.data.records.map(a => String(a.id)))

      // 2. 获取我的抢购记录
      const recordsRes = await getMyRecords({ page: 1, size: 50 })
      if (recordsRes.code !== 200) return
      
      // 3. 强制转换类型并深度匹配
      const found = recordsRes.data.records.some(r => vipActivityIds.has(String(r.activityId)))
      
      if (found) {
        hasVipTicket.value = true
        console.group('[UserStore] VIP Entitlement Verified')
        console.debug('Source: Seckill Records')
        console.debug('Status: Active')
        console.groupEnd()
      } else if (retryCount < 3) {
        // 如果没找到且重试次数未满，则等待 600ms 后再次尝试 (应对异步 MQ 写入延迟)
        console.debug(`[UserStore] VIP record not found, retrying... (${retryCount + 1}/3)`)
        setTimeout(() => checkVipAccess(retryCount + 1), 600)
      }
    } catch (err) {
      console.error('Failed to check VIP access records:', err)
    }
  }

  const isInitializing = ref(false)
  let initPromise: Promise<boolean> | null = null

  const logout = () => {
    accessToken.value = null
    tokenExpiresAt.value = null
    userInfo.value = null
    // 强制清除持久化存储中的残留信息
    localStorage.removeItem('user')
  }

  const initializeAuth = async () => {
    // 如果已经有 Token，直接返回
    if (accessToken.value) return true
    
    // 如果没有用户信息，不需要初始化
    if (!userInfo.value) return false

    // 如果已经在初始化了，复用同一个 Promise
    if (initPromise) return initPromise

    initPromise = (async () => {
      isInitializing.value = true
      try {
        console.debug('[UserStore] Starting session recovery...')
        const res = await refreshToken()
        if (res.code === 200) {
          accessToken.value = res.data.accessToken
          tokenExpiresAt.value = res.data.expiresAt
          console.debug('[UserStore] Session recovered successfully.')
          return true
        }
        console.warn('[UserStore] Refresh token invalid, logging out.')
        logout()
        return false
      } catch (err) {
        console.error('[UserStore] Initial silent refresh failed:', err)
        logout()
        return false
      } finally {
        isInitializing.value = false
        initPromise = null
      }
    })()

    return initPromise
  }

  return {
    accessToken,
    tokenExpiresAt,
    userInfo,
    isAuthenticated,
    isTokenExpiringSoon,
    role,
    isVip,
    fetchUserInfo,
    checkVipAccess,
    logout,
    initializeAuth
  }
}, {
  // 仅持久化用户信息和偏好，Token 仅保存在内存中
  persist: {
    pick: ['userInfo', 'accessToken', 'tokenExpiresAt']
  }
})
