<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useBreakpoints, breakpointsTailwind } from '@vueuse/core'
import { useRouter, useRoute } from 'vue-router'
import {
  Home, Compass, Sparkles, Clock, Heart, Disc, Search, X, Bell, Activity, Zap, Coffee, CloudRain,
  ArrowRight, Moon, Sun, Settings, LogOut, Trash2, Menu, Monitor, TrendingUp, Crown,
  Dna, Milestone, LayoutDashboard
} from 'lucide-vue-next'

import PlayerIsland from './PlayerIsland.vue'
import AIChatOverlay from './AIChatOverlay.vue'
import SimilarSongsDialog from './SimilarSongsDialog.vue'

import { useDynamicTheme } from '@/composables/useDynamicTheme'
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'
import { logoutApi } from '@/api/auth'
import { getHotKeywords } from '@/api/search'
import { usePlayerStore } from '@/stores/player'
import { usePlayer } from '@/composables/usePlayer'
import { Toaster } from '@/components/ui/sonner'
import { toast } from 'vue-sonner'
import {
  Dialog as UIDialog,
  DialogContent as UIDialogContent,
} from '@/components/ui/dialog'

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const userStore = useUserStore()
const playerStore = usePlayerStore()
usePlayer() // Initialize persistent global audio engine
const { currentThemeColor, currentAccentColor } = useDynamicTheme()

const breakpoints = useBreakpoints(breakpointsTailwind)
const isMobile = breakpoints.smaller('md')

// --- State ---
const isSearchOpen = ref(false)
const isHeaderDropdownOpen = ref(false)
const aiPrompt = ref("")
const headerSearchQuery = ref("")
const isUserMenuOpen = ref(false)
const isMobileMenuOpen = ref(false)
const showLogoutConfirm = ref(false)
const searchInputRef = ref<HTMLInputElement | null>(null)
const headerSearchInputRef = ref<HTMLInputElement | null>(null)

const hotKeywords = ref<string[]>([])

// --- Data ---
const baseMenuItems = [
  { name: 'Home', path: '/', label: '首页', icon: Home },
  { name: 'Discovery', path: '/discovery', label: '发现', icon: Compass },
  { name: 'Immersive', path: '/immersive', label: '沉浸', icon: Sparkles },
  { name: 'Recent', path: '/recent', label: '历史', icon: Clock },
  { name: 'Favorites', path: '/favorites', label: '收藏', icon: Heart },
  { name: 'MyPlaylists', path: '/my/playlists', label: '歌单', icon: Disc },
  { name: 'MusicDNA', path: '/dna', label: 'DNA', icon: Dna },
  { name: 'Journey', path: '/journey', label: '旅程', icon: Milestone },
]

const menuItems = computed(() => {
  const items = [...baseMenuItems]
  if (userStore.role === 'admin') {
    items.push({ name: 'AdminSongs', path: '/admin/songs', label: '管理', icon: LayoutDashboard })
  }
  return items
})

const recommendedSearches = [
  { title: "华语流行风暴", icon: Zap },
  { title: "深夜 Lo-Fi 节奏", icon: Coffee },
  { title: "沉浸式古风氛围", icon: CloudRain },
  { title: "治愈系清澈女声", icon: Activity }
]

const searchHistory = computed(() => appStore.searchHistory)

const fetchHotKeywords = async () => {
  try {
    const res = await getHotKeywords(10)
    if (res.code === 200) {
      hotKeywords.value = res.data
    }
  } catch (err) {
    console.error('Failed to fetch hot keywords:', err)
  }
}

// --- Methods ---
const navigateTo = (path: string) => {
  router.push(path)
}

const handleKeyDown = (e: KeyboardEvent) => {
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault()
    headerSearchInputRef.value?.focus()
    isHeaderDropdownOpen.value = true
  }
  if (e.key === 'Escape') {
    isSearchOpen.value = false
    isHeaderDropdownOpen.value = false
  }
}

const handleHeaderBlur = () => {
  setTimeout(() => {
    isHeaderDropdownOpen.value = false
  }, 200)
}

const handleSearch = (query: string) => {
  if (!query.trim()) return
  appStore.addSearchHistory(query)
  // 如果当前是搜素遮罩开启状态，标记为语义搜索
  const mode = isSearchOpen.value ? 'semantic' : 'standard'
  router.push({ 
    path: '/search', 
    query: { q: query.trim(), mode: mode } 
  })
  isSearchOpen.value = false
  isHeaderDropdownOpen.value = false
}

const handleLogout = async () => {
  showLogoutConfirm.value = false
  try {
    // 登出时彻底停止并清空播放状态，确保安全性
    playerStore.clearPlaylist()
    await logoutApi()
  } catch (err) {
    console.error('Logout API failed:', err)
  } finally {
    userStore.logout()
    appStore.clearSearchHistory()
    appStore.showLoginModal = true
    toast.success('已安全退出账号')
  }
}

const toggleTheme = () => {
  appStore.toggleTheme()
}

const openSearch = () => {
  isSearchOpen.value = true
  nextTick(() => {
    setTimeout(() => {
      searchInputRef.value?.focus()
    }, 100)
  })
}

// --- Lifecycle & Watch ---
onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  appStore.updateDocumentTheme()
  appStore.updateDocumentBrandColor()
  fetchHotKeywords()
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

watch(isHeaderDropdownOpen, (val) => {
  if (val) fetchHotKeywords()
})

// --- Radial Dial Sidebar Helpers ---
const isSidebarHovered = ref(false)

interface RadialMenuItem {
  name: string
  icon: any
  label: string
  path?: string
  action?: () => void
}

const radialItems = computed<RadialMenuItem[]>(() => menuItems.value.map(item => ({ ...item })))

const getRadialPosition = (index: number, total: number) => {
  const radius = isSidebarHovered.value ? 120 : 90
  const startAngle = -85
  const endAngle = 85
  const angleDeg = startAngle + (index / (total - 1)) * (endAngle - startAngle)
  const angleRad = (angleDeg * Math.PI) / 180
  const x = Math.cos(angleRad) * radius
  const y = Math.sin(angleRad) * radius
  return { x, y }
}
</script>

<template>
  <div
    class="h-screen w-full bg-background text-foreground overflow-hidden relative font-sans selection:bg-brand/30 selection:text-foreground transition-colors duration-500">

    <!-- 动态流体渐变背景 (Mesh Gradient Aurora) -->
    <div class="absolute inset-0 z-0 overflow-hidden pointer-events-none transition-colors duration-1000">
      <!-- 主色光晕 -->
      <div
        class="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] rounded-full bg-brand/30 mix-blend-plus-lighter filter blur-[80px] animate-blob transform-gpu"
        :style="{ backgroundColor: currentThemeColor }"></div>
      <!-- 辅色光晕 -->
      <div
        class="absolute bottom-[10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-purple-600/20 mix-blend-plus-lighter filter blur-[100px] animate-blob animation-delay-2000 transform-gpu"
        :style="{ backgroundColor: currentAccentColor }"></div>
      <!-- 噪点纹理增加质感 -->
      <div class="absolute inset-0 opacity-[0.05] mix-blend-overlay pointer-events-none"
        style="background-image: url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E');">
      </div>
    </div>



    <div class="pointer-events-none absolute inset-0 z-0 opacity-20 bg-pattern" />
    <div class="pointer-events-none absolute inset-0 z-0 opacity-[0.04] bg-noise" />


    <!-- 顶层品牌标识 (绝对定位：固定在屏幕最左上角，与 Logo 轴线平行) -->
    <div v-if="!$route.path.startsWith('/immersive')"
      class="fixed left-8 top-8 z-[60] pointer-events-none hidden md:flex items-center gap-4 cursor-default group transition-all duration-700 hover:scale-105 origin-left">
      <span
        class="text-[46px] font-serif italic font-light tracking-tight text-foreground/95 leading-none bg-clip-text text-transparent bg-gradient-to-r from-brand via-foreground to-brand/40 bg-[length:200%_auto] animate-[gradientFlow_4s_linear_infinite] drop-shadow-[0_8px_20px_var(--brand-glow)]">
        Melora
      </span>
      <div class="w-2 h-2 rounded-full bg-brand shadow-brand animate-pulse mb-[-24px]"></div>
    </div>

    <!-- === 幻影径向拨盘 (Melora Radial Dial) === -->
    <aside
      class="fixed left-0 top-1/2 -translate-y-1/2 z-[100] w-[240px] h-[480px] hidden md:flex items-center justify-start pointer-events-none group/sidebar-container"
      @mouseleave="isSidebarHovered = false">

      <!-- 动态感应层 (Bridge Sensory Layer): 防止图标间空隙导致菜单收缩 -->
      <div class="absolute -inset-10 rounded-r-full group-hover/sidebar-container:pointer-events-auto transition-all"
        :class="isSidebarHovered ? 'pointer-events-auto z-0' : 'pointer-events-none'"
        @mouseenter="isSidebarHovered = true"></div>
      <!-- 中心节点：Melora Logo (改为圆形更契合拨盘) -->
      <div class="absolute left-6 z-20 pointer-events-auto group/logo" @mouseenter="isSidebarHovered = true">
        <!-- 引导发光外环 -->
        <div
          class="absolute inset-[-6px] rounded-full border border-brand/20 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite] opacity-50">
        </div>
        <div class="absolute inset-[-2px] rounded-full border border-brand/40 opacity-20"></div>

        <div
          class="w-[68px] h-[68px] bg-brand rounded-full flex items-center justify-center shadow-brand border border-foreground/30 transition-all duration-700 group-hover/logo:scale-110 group-hover/logo:shadow-brand relative z-10"
          :style="{ 
            boxShadow: isSidebarHovered ? '0 0 60px var(--brand-glow)' : '0 0 40px var(--brand-glow)',
            '--brand-glow-opacity': '0.8'
          }">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="white">
            <rect x="2" y="2" width="20" height="20" rx="4" stroke="none" />
            <path d="M7 16V8l5 4.5L17 8v8" stroke="black" stroke-width="2.5" fill="none" />
          </svg>
        </div>

        <!-- 呼吸感氛围光晕 (增强) -->
        <div
          class="absolute inset-[-120%] rounded-full bg-brand/10 blur-[90px] -z-10 animate-[pulse_4s_infinite] opacity-60">
        </div>
        <div class="absolute inset-[-60%] rounded-full bg-brand/20 blur-[40px] -z-10 animate-pulse opacity-40"></div>
      </div>

      <!-- 轨道图标 -->
      <div v-for="(item, index) in radialItems" :key="item.name"
        class="absolute left-10 pointer-events-auto transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] group/item"
        :style="{
          transform: `translate(${getRadialPosition(index, radialItems.length).x}px, ${getRadialPosition(index, radialItems.length).y}px)`,
          opacity: isSidebarHovered ? 1 : 0,
          pointerEvents: isSidebarHovered ? 'auto' : 'none'
        }">
        <button @click="item.action ? item.action() : (item.path && navigateTo(item.path))"
          class="w-[52px] h-[52px] rounded-full bg-background/60 backdrop-blur-xl border border-foreground/10 flex items-center justify-center transition-all duration-300 hover:bg-brand hover:scale-125 hover:shadow-brand overflow-hidden relative"
          :class="item.path && (route.path === item.path || (item.path !== '/' && route.path.startsWith(item.path))) ? 'bg-brand shadow-brand border-transparent text-primary-foreground' : 'text-foreground/70 hover:text-foreground'"
          :style="item.path && (route.path === item.path || (item.path !== '/' && route.path.startsWith(item.path))) ? { boxShadow: '0 0 25px var(--brand-glow)' } : {}">
          <component :is="item.icon" :size="22" />
        </button>

        <!-- 悬浮标签 (增加间距防止与大圆球重叠) -->
        <div
          class="absolute left-full ml-8 top-1/2 -translate-y-1/2 opacity-0 group-hover/item:opacity-100 px-3 py-1 bg-foreground text-background backdrop-blur-md rounded-lg text-[12px] font-bold whitespace-nowrap transition-all pointer-events-none tracking-widest border border-foreground/5 shadow-xl">
          {{ item.label }}
        </div>
      </div>

    </aside>

    <!-- === Mobile Sidebar Sheet (移动端抽屉) === -->
    <transition enter-active-class="transition-opacity duration-300"
      leave-active-class="transition-opacity duration-300">
      <div v-if="isMobileMenuOpen" class="fixed inset-0 z-[110] bg-black/60 backdrop-blur-md md:hidden"
        @click="isMobileMenuOpen = false"></div>
    </transition>

    <transition enter-active-class="transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
      enter-from-class="-translate-x-full" enter-to-class="translate-x-0"
      leave-active-class="transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
      leave-from-class="translate-x-0" leave-to-class="-translate-x-full">
      <aside v-if="isMobileMenuOpen"
        class="fixed left-0 top-0 bottom-0 w-[280px] bg-background border-r border-border z-[120] p-8 flex flex-col md:hidden">
        <div class="flex items-center justify-between mb-12">
          <h1 class="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            发现
          </h1>
          <button @click="isMobileMenuOpen = false" class="p-2 text-foreground/40">
            <X :size="20" />
          </button>
        </div>

        <nav class="flex-1 space-y-6">
          <button v-for="item in menuItems" :key="item.path" @click="navigateTo(item.path); isMobileMenuOpen = false"
            class="flex items-center gap-4 w-full p-4 rounded-2xl transition-all"
            :class="route.path === item.path ? 'bg-brand text-primary-foreground shadow-lg' : 'text-foreground/70 hover:bg-foreground/5 hover:text-foreground'">
            <component :is="item.icon" :size="20" />
            <span class="font-bold tracking-widest text-sm uppercase">{{ item.label }}</span>
          </button>
        </nav>

        <div class="pt-8 border-t border-foreground/5">
        </div>
      </aside>
    </transition>


    <!-- === 主内容区 === -->
    <main class="flex-1 min-w-0 flex flex-col relative z-10 h-full transition-all duration-500"
      :class="$route.path.startsWith('/immersive') ? 'pl-0' : 'md:pl-[120px] pl-0'">
      <!-- 顶栏：隐藏在沉浸模式下 -->
      <header v-if="!$route.path.startsWith('/immersive')"
        class="h-24 px-4 md:px-10 flex items-center justify-between sticky top-0 z-40 bg-gradient-to-b from-background via-background/90 to-background/0 transition-opacity duration-500">
        <!-- Mobile Menu Toggle -->
        <button
          class="md:hidden p-2 text-foreground/40 hover:text-foreground hover:bg-foreground/5 rounded-xl transition-all pointer-events-auto mr-1"
          @click="isMobileMenuOpen = true">
          <Menu :size="20" />
        </button>

        <!-- 移除旧的 Header 内部品牌标识 -->
        <div class="flex-1 pointer-events-auto min-w-0" />


        <div class="relative flex-1 max-w-[450px] mx-4 md:mx-0 pointer-events-auto">
          <div
            class="flex items-center gap-3 bg-card/80 backdrop-blur-md border border-foreground/5 hover:border-foreground/10 focus-within:border-brand/40 focus-within:bg-foreground/5 transition-all duration-300 rounded-full px-5 py-2.5 group relative shadow-lg">
            <Search class="text-foreground/30 group-focus-within:text-brand transition-colors w-4 h-4 shrink-0" />
            <input ref="headerSearchInputRef" v-model="headerSearchQuery" @focus="isHeaderDropdownOpen = true"
              @blur="handleHeaderBlur" @keydown.enter.prevent="handleSearch(headerSearchQuery)" 
              :placeholder="isMobile ? '搜索...' : '搜索音频库...'"
              class="bg-transparent border-none outline-none text-[13px] font-medium text-foreground/80 placeholder:text-foreground/30 flex-1 tracking-wide" />

            <!-- Clear Search Button (To the left of Activity/Vibe icon) -->
            <button v-if="headerSearchQuery" @click="headerSearchQuery = ''"
              class="p-1 shrink-0 text-foreground/30 hover:text-brand transition-colors mr-1">
              <X :size="14" />
            </button>

            <!-- 氛围 Vibe 图标 (Mobile 隐藏以释放空间) -->
            <button @click="openSearch" class="hidden sm:block group/vibe-h p-1 shrink-0">
              <Activity class="text-foreground/30 group-hover/vibe-h:text-brand transition-colors w-4 h-4" />
            </button>

            <!-- 搜索跳转按钮 (由原本的回车指示器改为按钮) -->
            <button @click="handleSearch(headerSearchQuery)"
              class="hidden sm:flex items-center justify-center bg-foreground/5 w-7 h-7 rounded-full text-foreground/50 border border-foreground/5 shrink-0 transition-all hover:bg-foreground/10 hover:border-brand/40 hover:text-brand group-focus-within:border-brand/40 group-focus-within:text-brand">
              <ArrowRight class="w-3.5 h-3.5" />
            </button>
          </div>

          <!-- 搜索历史下拉框 (双栏布局：热搜 + 历史) -->
          <div v-if="isHeaderDropdownOpen && (hotKeywords.length > 0 || searchHistory.length > 0)"
            class="absolute top-[calc(100%+8px)] left-2 right-2 bg-card/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_25px_70px_rgba(0,0,0,0.4)] p-3 z-50 animate-[fadeInDown_0.3s_cubic-bezier(0.34,1.56,0.64,1)]">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- 左侧：热门搜索 (接入后端真实数据) -->
              <div class="flex flex-col gap-3">
                <div class="px-3 flex items-center justify-between mb-1">
                  <span class="text-[11px] font-black uppercase tracking-[0.2em] text-brand/60">热门关键词</span>
                  <div class="flex gap-1">
                    <div class="w-1 h-1 rounded-full bg-brand"></div>
                    <div class="w-1 h-1 rounded-full bg-brand/40"></div>
                  </div>
                </div>
                <div class="flex flex-col gap-0">
                  <button v-for="(keyword, idx) in hotKeywords" :key="idx"
                    @click="headerSearchQuery = keyword; isHeaderDropdownOpen = false; handleSearch(keyword)"
                    class="flex items-center gap-3 text-left px-2 py-1 rounded-xl hover:bg-brand/5 transition-all group cursor-pointer">
                    <div class="w-5 text-[11px] font-black italic transition-colors"
                      :class="idx < 3 ? 'text-brand' : 'text-foreground/20 group-hover:text-foreground/40'">
                      {{ idx + 1 }}
                    </div>
                    <span class="text-[13px] font-semibold text-foreground/70 group-hover:text-foreground truncate flex-1">{{ keyword }}</span>
                    <TrendingUp v-if="idx < 3" :size="12" class="text-brand/40 group-hover:text-brand" />
                  </button>
                  <div v-if="hotKeywords.length === 0" class="py-4 text-center text-foreground/10 text-[11px] font-medium italic">加载热搜中...</div>
                </div>
              </div>

              <!-- 右侧：搜索历史 -->
              <div class="flex flex-col gap-3 border-l border-white/5 md:pl-6">
                <div class="px-3 flex items-center justify-between mb-1">
                  <span class="text-[11px] font-black uppercase tracking-[0.2em] text-foreground/30">我的最近搜索</span>
                  <button v-if="searchHistory.length > 0" @click="appStore.clearSearchHistory()" class="text-[10px] text-foreground/20 hover:text-brand transition-colors font-bold uppercase tracking-wider">清空</button>
                </div>
                <div class="flex flex-col gap-0">
                  <div v-if="searchHistory.length === 0" class="py-4 text-center text-foreground/10 text-[11px] font-medium italic">空空如也</div>
                  <div v-for="(prompt, idx) in searchHistory.slice(0, 8)" :key="idx"
                    @click="headerSearchQuery = prompt; isHeaderDropdownOpen = false; handleSearch(prompt)"
                    class="flex items-center gap-3 text-left px-2 py-1 rounded-xl hover:bg-foreground/5 transition-all group border border-transparent hover:border-foreground/5 cursor-pointer"
                    role="button">
                    <Clock class="w-3.5 h-3.5 text-foreground/20 group-hover:text-brand transition-colors" />
                    <span class="text-[13px] font-medium text-foreground/50 group-hover:text-foreground truncate flex-1">{{ prompt }}</span>
                    <button @click.stop="appStore.removeSearchHistory(prompt)"
                      class="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-red-500/10 hover:text-red-500 transition-all text-foreground/20">
                      <Trash2 :size="12" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="flex-1 flex justify-end items-center gap-4 sm:gap-6 pointer-events-auto min-w-0">
          <!-- User Actions -->
          <div class="flex items-center gap-4 relative">
            <!-- VIP / Seckill Trigger Button -->
            <button 
              @click="appStore.showSeckillOverlay = true"
              class="relative bg-brand/10 hover:bg-brand text-brand hover:text-white border border-brand/30 hover:border-brand px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all shadow-brand group"
              title="会员中心与抢购"
            >
              <Crown class="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:scale-110 transition-transform" />
              <span class="text-[10px] sm:text-[11px] font-bold tracking-widest hidden sm:inline-block">VIP</span>
              <!-- Glowing Dot -->
              <span class="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand"></span>
              </span>
            </button>

            <button class="p-1.5 sm:p-2 text-foreground/40 hover:text-foreground transition-colors relative">
              <Bell class="w-4.5 h-4.5 sm:w-5 sm:h-5" />
              <span class="absolute top-1.5 sm:top-2 right-1.5 sm:right-2 w-1.5 h-1.5 sm:w-2 sm:h-2 bg-brand rounded-full border-2 border-background"></span>
            </button>
            <div class="relative" @mouseenter="isUserMenuOpen = true" @mouseleave="isUserMenuOpen = false">
              <button
                class="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-2 border-foreground/10 hover:border-brand/50 transition-all overflow-hidden bg-foreground/5 shadow-lg">
                <img :src="userStore.userInfo?.avatarUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix'" alt="Avatar"
                  class="w-full h-full object-cover" />
              </button>

              <!-- User Hover Menu (纯图标平滑滑出设计) -->
              <transition enter-active-class="transition duration-300 ease-out"
                enter-from-class="transform opacity-0 -translate-y-2 scale-90"
                enter-to-class="transform opacity-100 translate-y-0 scale-100"
                leave-active-class="transition duration-200 ease-in"
                leave-from-class="transform opacity-100 translate-y-0 scale-100"
                leave-to-class="transform opacity-0 -translate-y-2 scale-90">
                <div v-if="isUserMenuOpen"
                  class="absolute top-full right-1/2 translate-x-1/2 mt-4 p-1.5 flex flex-col gap-1.5 bg-background/80 backdrop-blur-xl rounded-2xl border border-foreground/10 shadow-2xl z-50 overflow-hidden">
                  <!-- 设置 -->
                  <button @click="router.push('/settings')"
                    class="w-10 h-10 flex items-center justify-center rounded-xl text-foreground/50 hover:text-brand hover:bg-brand/10 transition-all hover:scale-110 active:scale-95 group"
                    title="设置">
                    <Settings class="w-4.5 h-4.5 group-hover:rotate-45 transition-transform" />
                  </button>

                  <!-- 主题切换 (三段式：黑 -> 白 -> 系统) -->
                  <button @click="toggleTheme"
                    class="w-10 h-10 flex items-center justify-center rounded-xl text-foreground/50 hover:text-brand hover:bg-brand/10 transition-all hover:scale-110 active:scale-95"
                    :title="appStore.theme === 'dark' ? '夜间模式' : (appStore.theme === 'light' ? '白天模式' : '跟随系统')">
                    <component :is="appStore.theme === 'dark' ? Moon : (appStore.theme === 'light' ? Sun : Monitor)" class="w-4.5 h-4.5" />
                  </button>

                  <div class="h-px bg-foreground/5 mx-2"></div>

                  <!-- 退出登录 -->
                  <button @click="showLogoutConfirm = true"
                    class="w-10 h-10 flex items-center justify-center rounded-xl text-red-500/40 hover:text-red-500 hover:bg-red-500/10 transition-all hover:scale-110 active:scale-95 group"
                    title="退出登录">
                    <LogOut class="w-4.5 h-4.5 group-hover:-translate-x-0.5 transition-transform" />
                  </button>

                </div>
              </transition>
            </div>
          </div>
        </div>
      </header>

      <!-- 动态路由内容挂载点 (微调间距，平衡极简与紧凑感) -->
      <!-- 沉浸模式下彻底清除间距限制 -->
      <div class="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar relative scroll-smooth w-full min-w-0"
        :class="[
          $route.path.startsWith('/immersive')
            ? 'p-0 m-0'
            : '-mt-24 pt-24 pb-48 px-4 md:pl-32 md:pr-16'
        ]">
        <div class="w-full mx-auto" :class="$route.path.startsWith('/immersive') ? 'max-w-none' : 'max-w-[1700px]'">
          <slot></slot>
        </div>
      </div>
    </main>

    <PlayerIsland v-if="!$route.path.startsWith('/immersive')" />

    <!-- === 极简 AI 搜索/生成终端 === -->
    <div v-if="isSearchOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-background/95 backdrop-blur-3xl animate-[fadeIn_0.2s_ease-out]"
        @click="isSearchOpen = false">
        <div class="pointer-events-none absolute inset-0 z-0 opacity-10 bg-grid-pattern dark:opacity-10 opacity-5" />
      </div>

      <div
        class="relative w-full max-w-3xl h-[85vh] flex flex-col items-center z-10 animate-[fadeInDown_0.3s_ease-out]">
        <!-- Close Button -->
        <button @click="isSearchOpen = false"
          class="absolute top-0 right-0 text-foreground/40 hover:text-brand transition-colors p-2">
          <X :size="24" />
        </button>

        <!-- 顶栏 Header -->
        <div class="flex flex-col items-center mb-10 mt-8">
        </div>

        <!-- 核心搜索/输入框 -->
        <div class="w-full relative mb-12 group">
          <div
            class="absolute -inset-1 bg-gradient-to-r from-brand/30 to-[#8A2BE2]/30 rounded-[2rem] blur opacity-0 group-focus-within:opacity-100 transition duration-500">
          </div>
          <div
            class="relative bg-card border border-foreground/10 rounded-[2rem] flex items-center px-6 py-4 shadow-2xl">
            <Search class="text-foreground/40 w-6 h-6 mr-4 shrink-0" :size="24" />
            <input ref="searchInputRef" v-model="aiPrompt" placeholder="描述您想听到的氛围..."
              class="w-full bg-transparent border-none outline-none text-xl md:text-2xl font-bold text-foreground placeholder:text-foreground/20"
              @keydown.enter.prevent="handleSearch(aiPrompt)" />

            <!-- Clear AI Prompt Button (To the left of ArrowRight icon) -->
            <button v-if="aiPrompt" @click="aiPrompt = ''"
              class="ml-2 p-2 shrink-0 text-foreground/20 hover:text-brand transition-colors">
              <X :size="18" />
            </button>

            <!-- 搜索跳转按钮 -->
            <button @click="handleSearch(aiPrompt)"
              class="ml-3 w-12 h-12 shrink-0 rounded-2xl bg-foreground/5 hover:bg-foreground/10 border border-foreground/10 hover:border-brand/40 transition-all flex items-center justify-center group/search-jump relative overflow-hidden">
              <ArrowRight class="text-foreground/40 group-hover/search-jump:text-brand transition-all relative z-10"
                :size="20" />
            </button>
          </div>

        </div>

        <div class="w-full flex-1 overflow-y-auto custom-scrollbar pr-2 flex flex-col gap-10">
          <!-- 推荐探索 -->
          <div class="w-full">
            <div class="grid grid-cols-2 gap-3">
              <button v-for="(item, idx) in recommendedSearches" :key="idx" @click="aiPrompt = item.title"
                class="flex items-center gap-4 p-4 rounded-xl bg-foreground/5 border border-foreground/5 hover:border-brand/40 hover:bg-brand/5 transition-all text-left group">
                <div class="w-10 h-10 rounded-lg bg-black/50 flex items-center justify-center text-foreground/50 group-hover:text-brand transition-colors shrink-0">
                  <component :is="item.icon" :size="20" />
                </div>
                <span class="text-sm font-medium text-foreground/90 group-hover:text-foreground">{{ item.title }}</span>
              </button>
            </div>
          </div>

          <!-- 搜索/生成历史 -->
          <div class="w-full">
            <div class="flex flex-col gap-2">
              <div v-for="(prompt, idx) in searchHistory" :key="idx" @click="aiPrompt = prompt"
                class="flex items-center gap-4 text-left p-3 rounded-lg hover:bg-foreground/5 transition-all group border border-transparent hover:border-foreground/10 cursor-pointer"
                role="button">
                <Clock class="w-4 h-4 text-foreground/30 group-hover:text-brand shrink-0" :size="16" />
                <span class="text-[13px] text-foreground/60 group-hover:text-foreground/90 truncate flex-1">{{ prompt
                }}</span>
                <button @click.stop="appStore.removeSearchHistory(prompt)"
                  class="opacity-0 group-hover:opacity-100 p-2 rounded-lg hover:bg-brand/20 hover:text-brand transition-all text-primary-foreground/20">
                  <Trash2 :size="14" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Logout Confirmation Dialog -->
    <UIDialog v-model:open="showLogoutConfirm">
      <UIDialogContent :class="[
          'border-border text-foreground rounded-3xl max-w-[400px] p-8 shadow-brand z-[200] overflow-hidden transition-all duration-300',
          appStore.theme === 'light' ? 'bg-white' : 'bg-background/95 backdrop-blur-3xl'
        ]">
        <!-- 装饰背景光 (在白天模式下显著降低亮度) -->
        <div class="absolute -top-20 -right-20 w-40 h-40 bg-brand/10 dark:bg-brand/20 rounded-full blur-[50px] pointer-events-none transition-all"></div>
        <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-purple-600/5 dark:bg-purple-600/20 rounded-full blur-[50px] pointer-events-none transition-all"></div>

        <div class="flex flex-col items-center text-center space-y-6 font-sans relative z-10">
          <div class="w-16 h-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center relative shadow-brand">
            <LogOut class="w-8 h-8 text-brand relative z-10 drop-shadow-[0_0_8px_var(--brand-glow)]" />
            <!-- 光晕 -->
            <div class="absolute inset-0 rounded-full bg-brand/20 blur-xl animate-pulse"></div>
          </div>
          
          <div class="space-y-3">
            <h2 class="text-2xl font-bold tracking-tight text-foreground">确认退出吗？</h2>
            <p class="text-[13px] text-foreground/50 leading-relaxed px-2 font-medium">
              退出后将中断当前的高保真沉浸体验，且无法使用云端同步功能。
            </p>
          </div>
          
          <div class="flex w-full gap-4 pt-4">
            <button 
              @click="showLogoutConfirm = false"
              class="flex-1 h-12 rounded-full border border-border bg-transparent hover:bg-foreground/5 transition-all font-bold text-[13px] text-foreground/70 hover:text-foreground tracking-widest uppercase"
            >
              再听一会儿
            </button>
            <button 
              @click="handleLogout"
              class="flex-1 h-12 rounded-full bg-brand hover:brightness-110 text-primary-foreground transition-all font-bold text-[13px] tracking-widest uppercase shadow-brand hover:scale-[1.03] active:scale-[0.97]"
            >
              确定退出
            </button>
          </div>
        </div>
      </UIDialogContent>
    </UIDialog>

    <!-- Global AI Components -->
    <AIChatOverlay />
    <SimilarSongsDialog 
      v-model:open="appStore.showSimilarSongsDialog" 
      :song="appStore.currentSimilarSong" 
    />
    
    <!-- Premium Toast Notifications -->
    <Toaster position="top-center" :expand="true" :richColors="true" />
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 0, 85, 0.5);
}

/* Performance Optimization: Use will-change for heavy animations */
.animate-blob,
.radial-dial,
.radial-item {
  will-change: transform, opacity;
}

.bg-pattern,
.bg-noise {
  will-change: opacity;
}

.bg-pattern {
  background-image: radial-gradient(circle at 15% 50%, rgba(255, 0, 85, 0.08), transparent 25%), radial-gradient(circle at 85% 30%, rgba(138, 43, 226, 0.08), transparent 25%);
}

.bg-noise {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
}

.bg-grid-pattern {
  background-image: linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px);
  background-size: 40px 40px;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes gradientFlow {
  0% {
    background-position: 0% 50%;
  }

  50% {
    background-position: 100% 50%;
  }

  100% {
    background-position: 0% 50%;
  }
}

@keyframes slideDown {
  0% {
    transform: translateY(-100%);
    opacity: 0;
  }

  20% {
    opacity: 1;
  }

  80% {
    opacity: 1;
  }

  100% {
    transform: translateY(500%);
    opacity: 0;
  }
}

.animate-\[fadeIn_0\.2s_ease-out\] {
  animation: fadeIn 0.2s ease-out;
}

.animate-\[fadeInDown_0\.3s_ease-out\] {
  animation: fadeInDown 0.3s ease-out;
}
</style>
