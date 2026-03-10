import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  // dark / light / auto 等
  const theme = ref<'light' | 'dark' | 'system'>('system')

  // 比如可能用到的动态颜色
  const currentThemeColor = ref<string>('')

  // 是否显示全局登录弹窗
  const showLoginModal = ref(false)

  return {
    theme,
    currentThemeColor,
    showLoginModal
  }
}, {
  persist: true
})
