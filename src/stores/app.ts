import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  // dark / light / system
  const theme = ref<'light' | 'dark' | 'system'>('dark')
  
  // Theme brand color (pink, blue, green, orange)
  const brandColor = ref<'pink' | 'blue' | 'green' | 'orange'>('pink')

  // UI runtime generated active color (from useDynamicTheme)
  const currentThemeColor = ref<string>('')

  // 是否显示全局登录弹窗
  const showLoginModal = ref(false)

  // 搜索历史
  const searchHistory = ref<string[]>([])

  const addSearchHistory = (query: string) => {
    if (!query.trim()) return
    const index = searchHistory.value.indexOf(query.trim())
    if (index > -1) {
      searchHistory.value.splice(index, 1)
    }
    searchHistory.value.unshift(query.trim())
    if (searchHistory.value.length > 10) {
      searchHistory.value.pop()
    }
  }

  const removeSearchHistory = (query: string) => {
    const index = searchHistory.value.indexOf(query)
    if (index > -1) {
      searchHistory.value.splice(index, 1)
    }
  }

  const clearSearchHistory = () => {
    searchHistory.value = []
  }
  
  const toggleTheme = () => {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    updateDocumentTheme()
  }

  const setBrandColor = (color: 'pink' | 'blue' | 'green' | 'orange') => {
    brandColor.value = color
    updateDocumentBrandColor()
  }

  const updateDocumentTheme = () => {
    // If we're not running in a browser environment, exit
    if (typeof window === 'undefined') return
    
    // Fallback logic for system settings could go here
    const isDark = theme.value === 'dark'
    
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  const updateDocumentBrandColor = () => {
    if (typeof window === 'undefined') return
    
    // Define the color palette based on OKLCH definitions in globals.css
    // To ensure exact matching, we just override the --brand-pink custom property
    let primary = ''
    let secondary = '' // Used for glow/accent
    
    switch(brandColor.value) {
      case 'blue':
        // Ocean Blue: ~oklch(0.6 0.118 200)
        primary = 'oklch(0.65 0.15 230)'
        secondary = 'oklch(0.65 0.15 230 / 0.5)'
        break
      case 'green':
        // Forest Green
        primary = 'oklch(0.65 0.15 150)'
        secondary = 'oklch(0.65 0.15 150 / 0.5)'
        break
      case 'orange':
        // Sunset Orange
        primary = 'oklch(0.65 0.2 45)'
        secondary = 'oklch(0.65 0.2 45 / 0.5)'
        break
      case 'pink':
      default:
        // Original Brand Pink from globals.css
        primary = 'oklch(0.592 0.249 0.584)'
        secondary = 'oklch(0.592 0.249 0.584 / 0.5)'
        break
    }

    document.documentElement.style.setProperty('--brand-pink', primary)
    document.documentElement.style.setProperty('--brand-glow', secondary)
  }

  return {
    theme,
    brandColor,
    currentThemeColor,
    showLoginModal,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    toggleTheme,
    setBrandColor,
    updateDocumentTheme,
    updateDocumentBrandColor
  }
}, {
  persist: true
})
