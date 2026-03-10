<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { 
  Home, Compass, Sparkles, Clock, Heart, Disc, Play, SkipBack, SkipForward, 
  Repeat, Shuffle, Volume2, Search, X, Bell, Activity, Target, Zap, Coffee, CloudRain, Pause, ListMusic
} from 'lucide-vue-next'

const router = useRouter()
const route = useRoute()

// --- State ---
const isSearchOpen = ref(false)
const aiPrompt = ref("")
const isGenerating = ref(false)
const generationError = ref("")
const isPlaying = ref(true)
const isPlayerHovered = ref(false)
const searchInputRef = ref<HTMLInputElement | null>(null)

// --- Data ---
const menuItems = [
  { name: 'Home', path: '/', label: '首页', icon: Home },
  { name: 'Discovery', path: '/', label: '发现', icon: Compass }, // 对应计划中的发现页是 /
  { name: 'Immersive', path: '/', label: '沉浸', icon: Sparkles }, // 对应特效页面可以暂用 /
  { name: 'Recent', path: '/', label: '历史', icon: Clock },
  { name: 'Favorites', path: '/', label: '收藏', icon: Heart },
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
    isSearchOpen.value = true
  }
  if (e.key === 'Escape') isSearchOpen.value = false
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
</script>

<template>
  <div class="flex h-screen w-screen bg-[#0E0A14] text-white font-sans overflow-hidden relative selection:bg-brand/30">

    <!-- 深色质感背景层 -->
    <div class="pointer-events-none absolute inset-0 z-0 opacity-20 bg-pattern" />
    <div class="pointer-events-none absolute inset-0 z-0 opacity-[0.04] bg-noise" />

    <!-- === 灵动悬浮侧边栏 (Hover to Expand) === -->
    <aside class="group/sidebar fixed left-6 top-8 bottom-8 z-50 w-[76px] hover:w-[220px] transition-all duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] bg-[#16111D]/90 backdrop-blur-2xl border border-white/5 rounded-[2.5rem] flex flex-col py-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
      <!-- 顶部 Logo 模块 -->
      <div class="w-full px-[14px] mb-10 flex items-center shrink-0">
        <div class="w-[48px] h-[48px] shrink-0 bg-brand rounded-2xl flex items-center justify-center shadow-[0_0_20px_rgba(255,0,85,0.4)]">
          <!-- Melora Logo SVG -->
          <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><rect x="2" y="2" width="20" height="20" rx="4" stroke="none" /><path d="M7 16V8l5 4.5L17 8v8" stroke="black" stroke-width="2.5" fill="none" /></svg>
        </div>
        <span class="opacity-0 group-hover/sidebar:opacity-100 whitespace-nowrap ml-4 text-[16px] font-black tracking-[0.2em] transition-opacity duration-300">MELORA</span>
      </div>

      <!-- 导航菜单模块 -->
      <nav class="flex-1 w-full flex flex-col gap-3 items-start px-[14px] shrink-0">
        <button
          v-for="item in menuItems"
          :key="item.name"
          @click="navigateTo(item.path)"
          class="w-full h-[48px] shrink-0 flex items-center rounded-2xl transition-all duration-300 overflow-hidden"
          :class="route.path === item.path && (item.name === 'Home' || item.name === 'MyPlaylists') ? 'bg-brand text-white shadow-[0_0_15px_rgba(255,0,85,0.3)]' : 'text-white/40 hover:bg-white/10 hover:text-white'"
        >
          <div class="w-[48px] h-full shrink-0 flex items-center justify-center">
            <component :is="item.icon" :size="20" />
          </div>
          <span class="opacity-0 group-hover/sidebar:opacity-100 whitespace-nowrap ml-1 text-[13px] font-bold tracking-widest transition-opacity duration-300">
            {{ item.label }}
          </span>
        </button>
      </nav>

      <!-- 底部 搜索 引擎唤醒按钮 -->
      <div class="w-full px-[14px] mt-auto shrink-0">
        <button
          @click="openSearch"
          class="w-full h-[48px] shrink-0 flex items-center rounded-2xl bg-black/40 border border-white/10 group hover:border-brand/50 transition-all overflow-hidden relative"
        >
          <div class="absolute inset-0 bg-brand/10 animate-pulse" />
          <div class="w-[48px] h-full shrink-0 flex items-center justify-center relative z-10">
            <Activity class="text-brand group-hover:scale-110 transition-transform" :size="20" />
          </div>
          <span class="opacity-0 group-hover/sidebar:opacity-100 whitespace-nowrap ml-1 text-[12px] font-bold tracking-widest text-brand transition-opacity duration-300 relative z-10">
            SEARCH ENGINE
          </span>
        </button>
      </div>
    </aside>

    <!-- === 主内容区 === -->
    <main class="flex-1 min-w-0 flex flex-col relative z-10 pl-[120px] h-full">
      <!-- 顶栏：修复通知图标和搜索框 -->
      <header class="h-24 px-10 flex items-center justify-between sticky top-0 z-40 bg-gradient-to-b from-[#0E0A14] via-[#0E0A14]/90 to-[#0E0A14]/0 pointer-events-none">
        <div class="flex-1 pointer-events-auto min-w-0 hidden md:block" />

        <button @click="openSearch" class="pointer-events-auto flex items-center gap-3 bg-[#16111D]/80 backdrop-blur-md border border-white/5 hover:border-white/20 hover:bg-white/5 transition-all duration-300 rounded-full pl-5 pr-2 py-2.5 flex-1 max-w-[450px] mx-4 md:mx-0 group relative shadow-lg">
          <Search class="text-white/30 group-hover:text-brand transition-colors w-4 h-4 shrink-0" />
          <span class="text-[13px] font-medium text-white/30 group-hover:text-white/70 transition-colors flex-1 text-left tracking-wide truncate">搜索音频库或描述您想听到的氛围...</span>
          <div class="hidden sm:flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full text-[10px] font-mono text-white/50 border border-white/5 shrink-0">
            <span>⌘</span><span>K</span>
          </div>
        </button>

        <div class="flex-1 flex justify-end items-center gap-4 sm:gap-6 pointer-events-auto min-w-0">
          <!-- 通知图标带红点 -->
          <button class="relative text-white/40 hover:text-white transition-colors shrink-0">
            <Bell :size="20" />
            <span class="absolute top-0 right-0 w-2 h-2 bg-brand rounded-full border-[1.5px] border-[#0E0A14]"></span>
          </button>
          <!-- 用户头像 -->
          <div class="w-10 h-10 shrink-0 rounded-full overflow-hidden border border-white/10 hover:border-brand transition-colors cursor-pointer shadow-lg opacity-90 hover:opacity-100">
            <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop" alt="User" class="w-full h-full object-cover" />
          </div>
        </div>
      </header>

      <!-- 动态路由内容挂载点 -->
      <div class="flex-1 overflow-x-hidden overflow-y-auto custom-scrollbar relative scroll-smooth -mt-24 pt-24 pb-48 pl-10 pr-10 md:pr-16 w-full min-w-0">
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
            <span class="font-mono tracking-[0.3em] text-[10px] font-bold uppercase">Melora Search & Gen</span>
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
              placeholder="搜索音乐，或描述您想听到的氛围..."
              class="w-full bg-transparent border-none outline-none text-xl md:text-2xl font-bold text-white placeholder:text-white/20"
              :disabled="isGenerating"
              @keydown.enter.prevent="handleGenerate"
            />
            <div v-if="isGenerating" class="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin shrink-0"></div>
          </div>

          <!-- 生成按钮指示 -->
          <div v-if="aiPrompt.trim() && !isGenerating" class="absolute right-6 top-1/2 -translate-y-1/2 text-[10px] font-mono text-white/40 bg-white/5 px-3 py-1.5 rounded-lg border border-white/10 pointer-events-none">
            Press Enter ↵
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
.animate-\[fadeIn_0\.2s_ease-out\] {
  animation: fadeIn 0.2s ease-out;
}
.animate-\[fadeInDown_0\.3s_ease-out\] {
  animation: fadeInDown 0.3s ease-out;
}
</style>
