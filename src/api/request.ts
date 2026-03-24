import axios from 'axios'
import type { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse, AxiosError } from 'axios'
import { useUserStore } from '@/stores/user'
import { refreshToken } from './auth'
import { useAppStore } from '@/stores/app'
import { toast } from 'vue-sonner' // 用于错误提示，这需要你安装了相关的组件

// 1. 创建 axios 实例
const request: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  withCredentials: true, // 允许携带 Cookie
})

// 2. 无感刷新核心变量
let isRefreshing = false
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = []

// 3. 请求拦截器
request.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const userStore = useUserStore()

    // 1. 如果存在 Token，就在每次发请求前塞入 Header
    if (userStore.accessToken) {
      config.headers.Authorization = `Bearer ${userStore.accessToken}`

      // 2. [改进] 检测 Token 是否即将过期（提前 5 分钟刷新）
      const bufferTime = 5 * 60 * 1000 // 5 分钟缓冲
      const now = Date.now()

      if (userStore.tokenExpiresAt && (userStore.tokenExpiresAt - bufferTime < now) && !isRefreshing) {
        console.log('Token nearing expiry, triggering proactive refresh...')
        isRefreshing = true
        try {
          const res = await refreshToken()
          userStore.accessToken = res.data.accessToken
          userStore.tokenExpiresAt = res.data.expiresAt
          config.headers.Authorization = `Bearer ${res.data.accessToken}`
        } catch (err) {
          console.error('Proactive refresh failed:', err)
          // 刷新失败不中断请求，留给响应拦截器 401 统一处理
        } finally {
          isRefreshing = false
        }
      }
    }

    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

// 4. 响应拦截器
request.interceptors.response.use(
  (response: AxiosResponse) => {
    const res = response.data
    // 如果业务 code 不是 200，说明报错了（这里假设正常的 code 是 200，按需调整）
    if (res.code && res.code !== 200) {
      toast.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message || 'Error'))
    }
    // 把外层包装剥离，直接返回数据部分
    return res
  },
  async (error: AxiosError) => {
    // 强制类型断言，拓展 _retry 属性以防止死循环重试
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    const userStore = useUserStore()

    const traceId = error.response?.headers['x-trace-id']

    if (traceId) {
      console.error(`请求失败，Trace ID: ${traceId}`)
    }

    // 核心逻辑：如果后端返回 401（未授权/Token过期），且这个请求还没被重试过
    if (error.response?.status === 401 && !originalRequest._retry) {

      // A. 如果发现已经有别的请求正在去刷新 Token 了
      if (isRefreshing) {
        // 那当前这个请求就“挂起等待”，把自己推入防并发的队列中
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          // 等到别人刷新成功，队列被放行时，拿着新 Token 重新去发请求
          originalRequest.headers.Authorization = `Bearer ${token}`
          return request(originalRequest)
        }).catch((err) => {
          return Promise.reject(err)
        })
      }

      // B. 如果没有人在刷新 Token，那就由我这个请求来触发刷新
      originalRequest._retry = true
      isRefreshing = true

      try {
        // 调用我们（即将/已经写好）在 auth.ts 里的刷新函数
        const res = await refreshToken()
        const newToken = res.data.accessToken
        const newExpiresAt = res.data.expiresAt

        // 把新的 Token 存回 Pinia（顺便就会自动存入 localStorage）
        userStore.accessToken = newToken
        if (newExpiresAt) {
          userStore.tokenExpiresAt = newExpiresAt
        }

        // 把队列里那些苦苦等待的其他请求全部释放，让它们继续走
        failedQueue.forEach(({ resolve }) => resolve(newToken))
        failedQueue = []

        // 也不要忘了我自己这个请求重试
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return request(originalRequest)

      } catch (refreshError) {
        // C. 万一刷新也失败了（说明 Refresh Token 过期了，比如隔了半个月没上线）
        // 通知队列里的所有人都失败吧
        failedQueue.forEach(({ reject }) => reject(refreshError))
        failedQueue = []

        // 抹除本地所有的用户状态
        userStore.logout()
        toast.error('登录状态已失效，请重新登录')

        // 唤起全局登录弹窗
        const appStore = useAppStore()
        appStore.showLoginModal = true

        return Promise.reject(refreshError)

      } finally {
        // 无论成功失败，把标志位复原，给下一次刷新机会
        isRefreshing = false
      }
    }

    // 处理其他非 401 的错误，比如 500 服务器崩了，404 找不到
    toast.error(error.message || '网络或服务器异常')
    return Promise.reject(error)
  }
)

export default request
