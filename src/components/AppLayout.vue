<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { 
  Home, Compass, Sparkles, Clock, Heart, Disc, Play, SkipBack, SkipForward, 
  Repeat, Shuffle, Volume2, Search, X, Bell, Activity, Target, Zap, Coffee, CloudRain, 
  Pause, ListMusic, ArrowRight, Moon, Sun, Settings, LogOut 
} from 'lucide-vue-next'

import { useDynamicTheme } from '@/composables/useDynamicTheme'

const router = useRouter()
const route = useRoute()
const { currentThemeColor, currentAccentColor } = useDynamicTheme()

// --- State ---
const isSearchOpen = ref(false)
const isHeaderDropdownOpen = ref(false)
const aiPrompt = ref("")
const headerSearchQuery = ref("")
const isGenerating = ref(false)
const generationError = ref("")
const isPlaying = ref(true)
const isPlayerHovered = ref(false)
const isUserMenuOpen = ref(false)
const isDark = ref(true)
const searchInputRef = ref<HTMLInputElement | null>(null)
const headerSearchInputRef = ref<HTMLInputElement | null>(null)

// --- Data ---
const menuItems = [
  { name: 'Home', path: '/', label: '首页', icon: Home },
  { name: 'Discovery', path: '/discovery', label: '发现', icon: Compass }, 
  { name: 'Immersive', path: '/immersive', label: '沉浸', icon: Sparkles }, 
  { name: 'Recent', path: '/recent', label: '历史', icon: Clock },
  { name: 'Favorites', path: '/favorites', label: '收藏', icon: Heart },
  { name: 'MyPlaylists', path: '/my/playlists', label: '歌单', icon: Disc },
]

const searchHistory = [
  "生成一段中国风R&B节拍",
  "周杰伦 经典纯音乐",
  "带点赛博朋克感的华语说唱",
  "汉斯季默风格的史诗级电影配乐"
]

const recommendedSearches = [
  { title: "华语流行风暴", icon: Zap },
  { title: "深夜 Lo-Fi 节奏", icon: Coffee },
  { title: "沉浸式古风氛围", icon: CloudRain },
  { title: "治愈系清澈女声", icon: Activity }
]

// Keyboard shortcut for Command Palette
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

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})

// Auto focus search input
const openSearch = () => {
  isSearchOpen.value = true
  nextTick(() => {
    setTimeout(() => {
      searchInputRef.value?.focus()
    }, 100)
  })
}

// --- Gemini API Call (Simulated handling for visual feedback) ---
const handleGenerate = async () => {
  if (!aiPrompt.value.trim()) return
  isGenerating.value = true
  generationError.value = ""

  try {
    // 模拟等待
    await new Promise(r => setTimeout(r, 2000))
    isSearchOpen.value = false
    aiPrompt.value = ""
  } catch (error) {
    generationError.value = "音频引擎校准失败，接口频率被拒绝。"
  } finally {
    isGenerating.value = false
  }
}

const navigateTo = (path: string) => {
  router.push(path)
}

const handleHeaderBlur = () => {
  setTimeout(() => {
    isHeaderDropdownOpen.value = false
  }, 200)
}

const handleSearch = (query: string) => {
  if (!query.trim()) return
  
  // 记录搜索历史（简单去重，保留最近4条）
  if (!searchHistory.includes(query.trim())) {
    searchHistory.unshift(query.trim())
    if (searchHistory.length > 4) searchHistory.pop()
  }

  router.push({ path: '/search', query: { q: query.trim() } })
  isSearchOpen.value = false
  isHeaderDropdownOpen.value = false
}

const handleLogout = () => {
  // TODO: 调用 userStore.logout()
  console.log('Logging out...')
}

const toggleTheme = () => {
  isDark.value = !isDark.value
  console.log('Toggling theme:', isDark.value ? 'dark' : 'light')
}

// --- Radial Dial Sidebar Helpers ---
const isSidebarHovered = ref(false)

interface RadialMenuItem {
  name: string
  icon: any
  label: string
  path?: string
  action?: () => void
}

const radialItems = computed<RadialMenuItem[]>(() => [
  ...menuItems.map(item => ({ ...item }))
])

const getRadialPosition = (index: number, total: number) => {
  // 更加开阔的半径
  const radius = isSidebarHovered.value ? 120 : 90
  
  // 映射到 -85 到 85 度的圆弧，避免最边缘切断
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
  <div class="h-screen w-full bg-[#0E0A14] text-white overflow-hidden relative font-sans selection:bg-brand/30 selection:text-white">
    
    <!-- 动态流体渐变背景 (Mesh Gradient Aurora) -->
    <div class="absolute inset-0 z-0 overflow-hidden pointer-events-none transition-colors duration-1000">
      <!-- 主色光晕 -->
      <div 
        class="absolute top-[-10%] left-[-10%] w-[70%] h-[70%] rounded-full bg-brand/30 mix-blend-plus-lighter filter blur-[120px] animate-blob"
        :style="{ backgroundColor: currentThemeColor }"
      ></div>
      <!-- 辅色光晕 -->
      <div 
        class="absolute bottom-[10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-purple-600/20 mix-blend-plus-lighter filter blur-[140px] animate-blob animation-delay-2000"
        :style="{ backgroundColor: currentAccentColor }"
      ></div>
      <!-- 噪点纹理增加质感 -->
      <div class="absolute inset-0 opacity-[0.05] mix-blend-overlay pointer-events-none" style="background-image: url('data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E');"></div>
    </div>

    <!-- 顶层遮罩：减弱遮挡感，增强沉浸度 -->
    <div class="absolute inset-0 bg-gradient-to-tr from-[#0E0A14] via-[#0E0A14]/40 to-transparent z-0 pointer-events-none"></div>

    <!-- 侧边栏 (Sidebar) 保持在内容之上 -->
    <div class="pointer-events-none absolute inset-0 z-0 opacity-20 bg-pattern" />
    <div class="pointer-events-none absolute inset-0 z-0 opacity-[0.04] bg-noise" />

    <!-- 侧边栏舞台感应区 (Sensory Stage) -->
    <!-- 侧边栏背景渲染 (仅保留淡淡的渐变以支撑漂浮 Logo) -->
    <div 
      class="fixed inset-y-0 left-0 w-[300px] bg-gradient-to-r from-black/40 via-transparent to-transparent z-10 pointer-events-none transition-opacity duration-1000"
      :class="isSidebarHovered ? 'opacity-100' : 'opacity-20'"
    ></div>

    <!-- 顶层品牌标识 (绝对定位：固定在屏幕最左上角，与 Logo 轴线平行) -->
    <div class="fixed left-8 top-8 z-[60] pointer-events-none hidden md:flex items-center gap-4 cursor-default group transition-all duration-700 hover:scale-105 origin-left">
      <span class="text-[46px] font-serif italic font-light tracking-tight text-white/95 leading-none bg-clip-text text-transparent bg-gradient-to-r from-brand via-white to-brand/40 bg-[length:200%_auto] animate-[gradientFlow_4s_linear_infinite] drop-shadow-[0_8px_20px_rgba(255,0,85,0.3)]">
        Melora
      </span>
      <div class="w-2 h-2 rounded-full bg-brand shadow-[0_0_20px_rgba(255,0,85,1)] animate-pulse mb-[-24px]"></div>
    </div>

    <!-- === 幻影径向拨盘 (Melora Radial Dial) === -->
    <aside 
      class="fixed left-0 top-1/2 -translate-y-1/2 z-50 w-[240px] h-[480px] flex items-center justify-start pointer-events-none group/sidebar-container"
      @mouseleave="isSidebarHovered = false"
    >
      <!-- 动态感应层 (Bridge Sensory Layer): 防止图标间空隙导致菜单收缩 -->
      <div 
        class="absolute -inset-10 rounded-r-full group-hover/sidebar-container:pointer-events-auto transition-all"
        :class="isSidebarHovered ? 'pointer-events-auto z-0' : 'pointer-events-none'"
        @mouseenter="isSidebarHovered = true"
      ></div>
      <!-- 中心节点：Melora Logo (改为圆形更契合拨盘) -->
      <div 
        class="absolute left-6 z-20 pointer-events-auto group/logo"
        @mouseenter="isSidebarHovered = true"
      >
        <!-- 引导发光外环 -->
        <div class="absolute inset-[-6px] rounded-full border border-brand/20 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite] opacity-50"></div>
        <div class="absolute inset-[-2px] rounded-full border border-brand/40 opacity-20"></div>

        <div class="w-[68px] h-[68px] bg-brand rounded-full flex items-center justify-center shadow-[0_0_60px_rgba(255,0,85,0.8)] border border-white/30 transition-all duration-700 group-hover/logo:scale-110 group-hover/logo:shadow-[0_0_80px_rgba(255,0,85,0.9)] relative z-10">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="white"><rect x="2" y="2" width="20" height="20" rx="4" stroke="none" /><path d="M7 16V8l5 4.5L17 8v8" stroke="black" stroke-width="2.5" fill="none" /></svg>
        </div>
        
        <!-- 呼吸感氛围光晕 (增强) -->
        <div class="absolute inset-[-120%] rounded-full bg-brand/10 blur-[90px] -z-10 animate-[pulse_4s_infinite] opacity-60"></div>
        <div class="absolute inset-[-60%] rounded-full bg-brand/20 blur-[40px] -z-10 animate-pulse opacity-40"></div>
      </div>

      <!-- 轨道图标 -->
      <div 
        v-for="(item, index) in radialItems" 
        :key="item.name"
        class="absolute left-10 pointer-events-auto transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)] group/item"
        :style="{ 
          transform: `translate(${getRadialPosition(index, radialItems.length).x}px, ${getRadialPosition(index, radialItems.length).y}px)`,
          opacity: isSidebarHovered ? 1 : 0,
          pointerEvents: isSidebarHovered ? 'auto' : 'none'
        }"
      >
        <button
          @click="item.action ? item.action() : (item.path && navigateTo(item.path))"
          class="w-[52px] h-[52px] rounded-full bg-[#16111D]/60 backdrop-blur-xl border border-white/10 flex items-center justify-center transition-all duration-300 hover:bg-brand hover:scale-125 hover:shadow-[0_0_35px_rgba(255,0,85,0.6)] overflow-hidden relative"
          :class="item.path && (route.path === item.path || (item.path !== '/' && route.path.startsWith(item.path))) ? 'bg-brand shadow-[0_0_25px_rgba(255,0,85,0.5)] border-transparent text-white' : 'text-white/40 hover:text-white'"
        >
          <component :is="item.icon" :size="22" />
        </button>
        
        <!-- 悬浮标签 (增加间距防止与大圆球重叠) -->
        <div class="absolute left-full ml-8 top-1/2 -translate-y-1/2 opacity-0 group-hover/item:opacity-100 px-3 py-1 bg-black/80 backdrop-blur-md rounded-lg text-[12px] font-bold text-white whitespace-nowrap transition-all pointer-events-none tracking-widest border border-white/5 shadow-xl">
          {{ item.label }}
        </div>
      </div>

      <!-- 渐变背景晕染 -->
      <div class="absolute left-0 inset-y-0 w-[200px] bg-gradient-to-r from-[#0E0A14] via-[#0E0A14]/20 to-transparent pointer-events-none z-0"></div>
    </aside>

    <!-- === 主内容区 === -->
    <main class="flex-1 min-w-0 flex flex-col relative z-10 pl-[120px] h-full">
      <!-- 顶栏：修复通知图标和搜索框 -->
      <header class="h-24 px-10 flex items-center justify-between sticky top-0 z-40 bg-gradient-to-b from-[#0E0A14] via-[#0E0A14]/90 to-[#0E0A14]/0 pointer-events-none">
        <!-- 移除旧的 Header 内部品牌标识 -->
        <div class="flex-1 pointer-events-auto min-w-0" />

        <div class="relative flex-1 max-w-[450px] mx-4 md:mx-0 pointer-events-auto">
          <div class="flex items-center gap-3 bg-[#16111D]/80 backdrop-blur-md border border-white/5 hover:border-white/10 focus-within:border-brand/40 focus-within:bg-white/5 transition-all duration-300 rounded-full px-5 py-2.5 group relative shadow-lg">
            <Search class="text-white/30 group-focus-within:text-brand transition-colors w-4 h-4 shrink-0" />
            <input
              ref="headerSearchInputRef"
              v-model="headerSearchQuery"
              @focus="isHeaderDropdownOpen = true"
              @blur="handleHeaderBlur"
              @keydown.enter="handleSearch(headerSearchQuery)"
              placeholder="搜索音频库..."
              class="bg-transparent border-none outline-none text-[13px] font-medium text-white/70 placeholder:text-white/30 flex-1 tracking-wide"
            />
            
            <!-- 氛围 Vibe 图标 -->
            <button @click="openSearch" class="group/vibe-h p-1 shrink-0">
              <Activity class="text-white/30 group-hover/vibe-h:text-brand transition-colors w-4 h-4" />
            </button>

            <!-- 搜索跳转按钮 (由原本的回车指示器改为按钮) -->
            <button 
              @click="handleSearch(headerSearchQuery)"
              class="hidden sm:flex items-center justify-center bg-white/5 w-7 h-7 rounded-full text-white/50 border border-white/5 shrink-0 transition-all hover:bg-white/10 hover:border-brand/40 hover:text-brand group-focus-within:border-brand/40 group-focus-within:text-brand"
            >
              <ArrowRight class="w-3.5 h-3.5" />
            </button>
          </div>
          
          <!-- 搜索历史下拉框 -->
          <div v-if="isHeaderDropdownOpen" class="absolute top-[calc(100%+8px)] left-0 right-0 bg-[#16111D]/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-4 z-50 animate-[fadeInDown_0.2s_ease-out]">
             <div class="flex items-center gap-2 mb-3 px-1">
               <Clock class="w-3 h-3 text-white/30" />
               <span class="text-[10px] font-mono tracking-widest uppercase text-white/40">Recent / 搜索历史</span>
             </div>
             <div class="flex flex-col gap-1">
               <button
                 v-for="(prompt, idx) in searchHistory.slice(0, 3)"
                 :key="idx"
                 @click="headerSearchQuery = prompt; isHeaderDropdownOpen = false"
                 class="flex items-center gap-3 text-left p-2.5 rounded-xl hover:bg-white/5 transition-all group border border-transparent hover:border-white/5"
               >
                 <span class="text-[12px] text-white/60 group-hover:text-white/90 truncate">{{ prompt }}</span>
               </button>
             </div>
          </div>
        </div>

        <div class="flex-1 flex justify-end items-center gap-4 sm:gap-6 pointer-events-auto min-w-0">
          <!-- User Actions -->
          <div class="flex items-center gap-4 relative">
            <button class="p-2 text-white/40 hover:text-white transition-colors relative">
              <Bell class="w-5 h-5" />
              <span class="absolute top-2 right-2 w-2 h-2 bg-brand rounded-full border-2 border-[#0E0A14]"></span>
            </button>
            <div 
              class="relative"
              @mouseenter="isUserMenuOpen = true"
              @mouseleave="isUserMenuOpen = false"
            >
              <button class="w-12 h-12 rounded-full border-2 border-white/10 hover:border-brand/50 transition-all overflow-hidden bg-white/5 shadow-lg">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="Avatar" class="w-full h-full object-cover" />
              </button>

              <!-- User Hover Menu (纯图标平滑滑出设计) -->
              <transition
                enter-active-class="transition duration-300 ease-out"
                enter-from-class="transform opacity-0 -translate-y-2 scale-90"
                enter-to-class="transform opacity-100 translate-y-0 scale-100"
                leave-active-class="transition duration-200 ease-in"
                leave-from-class="transform opacity-100 translate-y-0 scale-100"
                leave-to-class="transform opacity-0 -translate-y-2 scale-90"
              >
                <div 
                  v-if="isUserMenuOpen"
                  class="absolute top-full right-1/2 translate-x-1/2 mt-4 p-1.5 flex flex-col gap-1.5 glass-card rounded-2xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] z-50 overflow-hidden"
                >
                  <!-- 设置 -->
                  <button 
                    @click="router.push('/settings')"
                    class="w-10 h-10 flex items-center justify-center rounded-xl text-white/40 hover:text-brand hover:bg-brand/10 transition-all hover:scale-110 active:scale-95 group"
                    title="设置"
                  >
                    <Settings class="w-4.5 h-4.5 group-hover:rotate-45 transition-transform" />
                  </button>
                  
                  <!-- 主题切换 -->
                  <button 
                    @click="toggleTheme"
                    class="w-10 h-10 flex items-center justify-center rounded-xl text-white/40 hover:text-brand hover:bg-brand/10 transition-all hover:scale-110 active:scale-95"
                    :title="isDark ? '夜间模式' : '白天模式'"
                  >
                    <component :is="isDark ? Moon : Sun" class="w-4.5 h-4.5" />
                  </button>

                  <div class="h-px bg-white/5 mx-2"></div>

                  <!-- 退出登录 -->
                  <button 
                    @click="handleLogout"
                    class="w-10 h-10 flex items-center justify-center rounded-xl text-red-500/40 hover:text-red-500 hover:bg-red-500/10 transition-all hover:scale-110 active:scale-95 group"
                    title="退出登录"
                  >
                    <LogOut class="w-4.5 h-4.5 group-hover:-translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </transition>
            </div>
          </div>
        </div>
      </header>

      <!-- 动态路由内容挂载点 (微调间距，平衡极简与紧凑感) -->
      <div class="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar relative scroll-smooth -mt-24 pt-24 pb-48 pl-20 md:pl-32 pr-10 md:pr-16 w-full min-w-0">
        <div class="max-w-[1700px] w-full mx-auto">
          <slot></slot>
        </div>
      </div>
    </main>

    <!-- === 悬浮中岛播放器 (Floating Player Island) === -->
    <div 
      class="fixed bottom-0 left-[calc(90px+50%)] -translate-x-1/2 w-[85%] max-w-4xl z-50 h-32 flex flex-col justify-end pb-8"
      @mouseenter="isPlayerHovered = true"
      @mouseleave="isPlayerHovered = false"
    >
      <div 
        class="w-full bg-[#16111D]/90 backdrop-blur-3xl border border-white/10 rounded-3xl p-3 flex items-center justify-between shadow-[0_30px_60px_-10px_rgba(0,0,0,0.8),0_0_30px_rgba(255,0,85,0.1)] relative transition-all duration-500 transform"
        :class="isPlayerHovered ? 'translate-y-0 opacity-100' : 'translate-y-[120%] opacity-0 pointer-events-none'"
      >
        <div class="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-[1px] bg-gradient-to-r from-transparent via-[var(--brand-pink)]/50 to-transparent"></div>

        <!-- Left: Track info -->
        <div class="flex items-center gap-4 w-[35%] pl-2">
          <div :class="['w-14 h-14 rounded-2xl overflow-hidden border border-white/10 relative shrink-0', isPlaying ? 'animate-[spin_10s_linear_infinite]' : '']">
            <div class="w-full h-full bg-cover" style="background-image: url('https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=200&auto=format&fit=crop')"></div>
            <div class="absolute inset-0 border-[3px] border-[#16111D]/80 rounded-2xl"></div>
            <div class="absolute inset-0 flex items-center justify-center"><div class="w-3 h-3 bg-[#16111D] rounded-full border border-white/20"></div></div>
          </div>

          <div class="flex flex-col overflow-hidden pr-2">
            <h4 class="font-bold text-[14px] text-white truncate">星晴 (Starry Mood)</h4>
            <p class="text-[11px] font-mono text-brand truncate mt-1">周杰伦</p>
          </div>
          <button class="ml-2 text-white/30 hover:text-brand transition-colors shrink-0"><Heart :size="20" /></button>
        </div>

        <!-- Center: Controls -->
        <div class="flex items-center justify-center gap-6 w-[30%]">
          <button class="text-white/30 hover:text-white transition-colors"><Shuffle :size="18" /></button>
          <button class="text-white/60 hover:text-white transition-colors"><SkipBack :size="20" fill="currentColor" /></button>
          <button
            @click="isPlaying = !isPlaying"
            class="w-16 h-16 shrink-0 rounded-full bg-brand flex items-center justify-center text-white shadow-[0_0_20px_rgba(255,0,85,0.4)] hover:scale-105 transition-transform"
          >
            <Pause v-if="isPlaying" fill="currentColor" :size="24" />
            <Play v-else fill="currentColor" :size="24" class="ml-1" />
          </button>
          <button class="text-white/60 hover:text-white transition-colors"><SkipForward :size="20" fill="currentColor" /></button>
          <button class="text-white/30 hover:text-white transition-colors"><Repeat :size="18" /></button>
        </div>

        <!-- Right: Progress -->
        <div class="flex items-center justify-end gap-4 w-[35%] pr-6">
          <span class="text-[10px] font-mono text-white/40">01:45</span>
          <div class="flex-1 h-[4px] bg-white/10 rounded-full overflow-hidden cursor-pointer group/prog relative min-w-[80px]">
            <div class="absolute inset-y-0 left-0 bg-brand w-[45%] transition-all relative">
              <div class="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-white rounded-full opacity-0 group-hover/prog:opacity-100 shadow-[0_0_5px_white]"></div>
            </div>
          </div>
          <span class="text-[10px] font-mono text-white/40">04:19</span>
          <div class="w-px h-5 bg-white/10 mx-2 shrink-0"></div>
          <button class="text-white/40 hover:text-white transition-colors shrink-0"><ListMusic :size="18" /></button>
          <button class="text-white/40 hover:text-white transition-colors shrink-0"><Volume2 :size="18" /></button>
        </div>
      </div>
    </div>

    <!-- === 极简 AI 搜索/生成终端 === -->
    <div v-if="isSearchOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-[#05030A]/95 backdrop-blur-3xl animate-[fadeIn_0.2s_ease-out]" @click="!isGenerating && (isSearchOpen = false)">
        <div class="pointer-events-none absolute inset-0 z-0 opacity-10 bg-grid-pattern" />
      </div>

      <div class="relative w-full max-w-3xl h-[85vh] flex flex-col items-center z-10 animate-[fadeInDown_0.3s_ease-out]">
        <!-- Close Button -->
        <button @click="!isGenerating && (isSearchOpen = false)" class="absolute top-0 right-0 text-white/40 hover:text-brand transition-colors p-2">
          <X :size="24" />
        </button>

        <!-- 顶栏 Header -->
        <div class="flex flex-col items-center mb-10 mt-8">
          <div class="flex items-center gap-2 text-brand mb-3">
            <Sparkles :size="20" />
            <span class="font-mono tracking-[0.3em] text-[10px] font-bold uppercase">Melora AI Engine / 氛围挖掘机</span>
          </div>
        </div>

        <!-- 核心搜索/输入框 -->
        <div class="w-full relative mb-12 group">
          <div class="absolute -inset-1 bg-gradient-to-r from-brand/30 to-[#8A2BE2]/30 rounded-[2rem] blur opacity-0 group-focus-within:opacity-100 transition duration-500"></div>
          <div class="relative bg-[#120C1A] border border-white/10 rounded-[2rem] flex items-center px-6 py-4 shadow-2xl">
            <Search class="text-white/40 w-6 h-6 mr-4 shrink-0" :size="24" />
            <input
              ref="searchInputRef"
              v-model="aiPrompt"
              placeholder="描述您想听到的氛围..."
              class="w-full bg-transparent border-none outline-none text-xl md:text-2xl font-bold text-white placeholder:text-white/20"
              :disabled="isGenerating"
              @keydown.enter.prevent="handleSearch(aiPrompt)"
            />
            
            <!-- 搜索跳转按钮 -->
            <button 
              v-if="!isGenerating"
              @click="handleSearch(aiPrompt)"
              class="ml-3 w-12 h-12 shrink-0 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand/40 transition-all flex items-center justify-center group/search-jump relative overflow-hidden"
            >
              <ArrowRight class="text-white/40 group-hover/search-jump:text-brand transition-all relative z-10" :size="20" />
            </button>

            <div v-if="isGenerating" class="w-12 h-12 shrink-0 flex items-center justify-center ml-4">
              <div class="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin"></div>
            </div>
          </div>

        </div>

        <div class="w-full flex-1 overflow-y-auto custom-scrollbar pr-2 flex flex-col gap-10">
          <!-- 推荐探索 -->
          <div class="w-full">
            <h3 class="text-[11px] font-mono tracking-widest uppercase text-white/40 mb-4 px-2 border-b border-white/5 pb-2">Explore / 推荐探索</h3>
            <div class="grid grid-cols-2 gap-3">
              <button
                v-for="(item, idx) in recommendedSearches"
                :key="idx"
                @click="aiPrompt = item.title"
                class="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/5 hover:border-brand/40 hover:bg-brand/5 transition-all text-left group"
              >
                <div class="w-10 h-10 rounded-lg bg-black/50 flex items-center justify-center text-white/50 group-hover:text-brand transition-colors shrink-0">
                  <component :is="item.icon" :size="20" />
                </div>
                <span class="text-sm font-medium text-white/80 group-hover:text-white">{{ item.title }}</span>
              </button>
            </div>
          </div>

          <!-- 搜索/生成历史 -->
          <div class="w-full">
            <h3 class="text-[11px] font-mono tracking-widest uppercase text-white/40 mb-4 px-2 border-b border-white/5 pb-2">Recent / 搜索历史</h3>
            <div class="flex flex-col gap-2">
              <button
                v-for="(prompt, idx) in searchHistory"
                :key="idx"
                @click="aiPrompt = prompt"
                class="flex items-center gap-4 text-left p-3 rounded-lg hover:bg-white/5 transition-all group border border-transparent hover:border-white/10"
              >
                <Clock class="w-4 h-4 text-white/30 group-hover:text-brand shrink-0" :size="16" />
                <span class="text-[13px] text-white/60 group-hover:text-white/90 truncate">{{ prompt }}</span>
                <Target class="w-3 h-3 text-white/20 ml-auto opacity-0 group-hover:opacity-100 shrink-0" :size="12" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px;}
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,0,85,0.5); }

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
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes fadeInDown {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes gradientFlow {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
@keyframes slideDown {
  0% { transform: translateY(-100%); opacity: 0; }
  20% { opacity: 1; }
  80% { opacity: 1; }
  100% { transform: translateY(500%); opacity: 0; }
}
.animate-\[fadeIn_0\.2s_ease-out\] {
  animation: fadeIn 0.2s ease-out;
}
.animate-\[fadeInDown_0\.3s_ease-out\] {
  animation: fadeInDown 0.3s ease-out;
}
</style>
