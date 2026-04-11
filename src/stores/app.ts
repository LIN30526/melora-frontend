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

  // 是否显示全局秒杀 VIP 浮层
  const showSeckillOverlay = ref(false)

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

  // --- AI 相似歌曲弹窗状态 ---
  const showSimilarSongsDialog = ref(false)
  const currentSimilarSong = ref<any>(null)

  const openSimilarSongsDialog = (song: any) => {
    currentSimilarSong.value = song
    showSimilarSongsDialog.value = true
  }

  const clearSearchHistory = () => {
    searchHistory.value = []
  }
  
  const toggleTheme = () => {
    if (theme.value === 'dark') theme.value = 'light'
    else if (theme.value === 'light') theme.value = 'system'
    else theme.value = 'dark'
    
    updateDocumentTheme()
  }

  const setBrandColor = (color: 'pink' | 'blue' | 'green' | 'orange') => {
    brandColor.value = color
    updateDocumentBrandColor()
  }

  const updateDocumentTheme = () => {
    if (typeof window === 'undefined') return
    
    let isDark = false
    if (theme.value === 'system') {
      isDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    } else {
      isDark = theme.value === 'dark'
    }
    
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }

  // Monitor system theme changes
  if (typeof window !== 'undefined') {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (theme.value === 'system') {
        updateDocumentTheme()
      }
    })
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

    // Convert brand color to RGB for specialized CSS use cases
    let rgb = '255, 0, 120' // Default Pink
    if (brandColor.value === 'blue') rgb = '0, 102, 255'
    else if (brandColor.value === 'green') rgb = '29, 185, 84'
    else if (brandColor.value === 'orange') rgb = '255, 140, 0'

    document.documentElement.style.setProperty('--brand-rgb', rgb)

    document.documentElement.style.setProperty('--brand-pink', primary)
    document.documentElement.style.setProperty('--brand-glow', secondary)
    document.documentElement.style.setProperty('--brand-secondary', secondary)
    
    // 同步主色调，让所有 Shadcn UI / 标准库组件也跟随品牌色
    document.documentElement.style.setProperty('--primary', primary)
    document.documentElement.style.setProperty('--ring', primary)
    document.documentElement.style.setProperty('--sidebar-primary', primary)
  }

  return {
    theme,
    brandColor,
    currentThemeColor,
    showLoginModal,
    showSeckillOverlay,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    showSimilarSongsDialog,
    currentSimilarSong,
    openSimilarSongsDialog,
    toggleTheme,
    setBrandColor,
    updateDocumentTheme,
    updateDocumentBrandColor,
    syncPreferences(prefs: { theme?: string, brandColor?: string }) {
      if (prefs.theme) {
        this.theme = prefs.theme as any
        this.updateDocumentTheme()
      }
      if (prefs.brandColor) {
        this.brandColor = prefs.brandColor as any
        this.updateDocumentBrandColor()
      }
    }
  }
}, {
  persist: true
})

// Listen for system theme changes and apply them if theme is set to 'system'
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    // We can't easily access the store instance here before it's used in a component,
    // so we rely on the component's onMounted or a global observer.
    // However, pinning it to the document element is usually enough if handled in main.ts or App.vue
  })
}
