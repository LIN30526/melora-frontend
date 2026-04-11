import axios from 'axios'
import type { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse, AxiosError } from 'axios'
import { useUserStore } from '@/stores/user'
import { useAppStore } from '@/stores/app'
import { toast } from 'vue-sonner'

/**
 * 极简、鲁棒的请求拦截器
 * 适配后端“业务 Code 为准”的传统模式，剔除所有过度设计的加固逻辑。
 */
const request: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
  withCredentials: true,
})

// 请求拦截器：仅负责携带 Token
request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const userStore = useUserStore()
    
    // 如果存在 Token，则放入 Header
    if (userStore.accessToken) {
      config.headers.Authorization = `Bearer ${userStore.accessToken}`
    }
    
    return config
  },
  (error: AxiosError) => Promise.reject(error)
)

// 响应拦截器：核心修复点——处理业务级 401 与报错
request.interceptors.response.use(
  (response: AxiosResponse) => {
    const res = response.data
    const userStore = useUserStore()
    const appStore = useAppStore()

    // 1. 核心修复：后端在 Token 失效时返回的是 200 OK + code 401
    // 我们必须在这里捕捉它，并触发清理逻辑
    if (res.code === 401) {
      console.warn('[Request] Detected business 401, performing logout...')
      userStore.logout()
      
      // 如果不是正在尝试登录/注册，则弹出登录框
      if (!response.config.url?.includes('/auth/login')) {
        appStore.showLoginModal = true
        toast.error(res.message || '登录状态已失效，请重新登录')
      }
      return Promise.reject(new Error(res.message || 'Unauthorized'))
    }

    // 2. 处理其他业务报错
    if (res.code && res.code !== 200) {
      toast.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message || 'Error'))
    }

    // 3. 返回正常报文
    return res
  },
  (error: AxiosError) => {
    // 处理网络/系统级错误 (HTTP 500, 404 等)
    const status = error.response?.status
    const userStore = useUserStore()
    const appStore = useAppStore()

    if (status === 401) {
      userStore.logout()
      appStore.showLoginModal = true
    }

    toast.error(error.message || '网络繁忙，请稍后再试')
    return Promise.reject(error)
  }
)

export default request
