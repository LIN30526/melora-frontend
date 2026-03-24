<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import { 
  Play, Pause, SkipBack, SkipForward, Volume2, 
  Repeat, Shuffle
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import { useAudioVisualizer } from '@/composables/useAudioVisualizer'
import Visualizer from '@/components/Visualizer.vue'
import { useAppStore } from '@/stores/app'

const appStore = useAppStore()
const router = useRouter()
const playerStore = usePlayerStore()
const { currentThemeColor, currentAccentColor } = useDynamicTheme()
const { frequencyData, initVisualizer, updateData, suspend, resume } = useAudioVisualizer()


const isQueueOpen = ref(false)
const showControls = ref(true)
const isVisible = ref(true)
const beatScale = ref(1) // CD 随鼓点缩�?const currentRotation = ref(0)
let controlsTimer: ReturnType<typeof setTimeout> | null = null
let visualizerId: number | null = null

// 在路由离开前瞬间抹�?DOM，防�?Vue 在层级复杂的组件中卸载冲�?(Ghosting)
onBeforeRouteLeave((to, from, next) => {
  isVisible.value = false
  next()
})

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    router.push('/')
  }
}

const handleMouseMove = () => {
  if (!isVisible.value) return
  showControls.value = true
  if (controlsTimer) clearTimeout(controlsTimer)
  controlsTimer = setTimeout(() => {
    if (playerStore.isPlaying) {
      showControls.value = false
    }
  }, 4000)
}

const runVisualizer = () => {
  updateData()
  visualizerId = requestAnimationFrame(runVisualizer)
}

const onBeat = (power: number) => {
  // 根据能量计算缩放，最�?1.05
  const scale = 1 + power * 0.05
  beatScale.value = scale
}

const handleVisibilityChange = () => {
  if (document.hidden) {
    if (visualizerId) cancelAnimationFrame(visualizerId)
    suspend()
  } else {
    runVisualizer()
    resume()
  }
}


onMounted(() => {
  window.addEventListener('mousemove', handleMouseMove)
  window.addEventListener('keydown', handleKeyDown)
  document.addEventListener('visibilitychange', handleVisibilityChange)
  
  // 初始化并启动可视化渲�?  initVisualizer()
  runVisualizer()
})


onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove)
  window.removeEventListener('keydown', handleKeyDown)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  if (controlsTimer) clearTimeout(controlsTimer)
  if (visualizerId) cancelAnimationFrame(visualizerId)
  suspend() // 离开沉浸模式时挂�?Context
})


const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

const progress = computed(() => {
  if (!playerStore.duration) return 0
  return (playerStore.currentTime / playerStore.duration) * 100
})

const handleProgressChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  const time = (parseFloat(target.value) / 100) * playerStore.duration
  playerStore.seekTo(time)
}
</script>

<template>
  <div 
    v-if="isVisible"
    :class="[
      'fixed inset-0 z-[90] flex flex-col overflow-hidden select-none animate-in fade-in duration-700 transition-colors duration-1000',
      appStore.theme === 'light' ? 'bg-[#fcfcfd] text-[#1A1A1A]' : 'bg-[#0E0A14] text-white'
    ]"
    @mousemove="handleMouseMove"
  >
    <!-- Background Ambient Glow (还原回最初的纯净设计) -->
    <div class="absolute inset-0 pointer-events-none opacity-25">
      <div 
        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100%] h-[100%] rounded-full blur-[160px] mix-blend-plus-lighter transition-colors duration-1000 transform-gpu will-change-transform will-change-[backdrop-filter]"
        :style="{ backgroundColor: currentThemeColor || 'var(--brand-pink)' }"
      ></div>
      <div class="absolute inset-0 bg-noise opacity-5"></div>
    </div>

    <!-- Header Overlay -->
    <header 
      class="relative z-20 h-20 flex items-center justify-center transition-opacity duration-1000"
      :class="showControls ? 'opacity-100' : 'opacity-0'"
    >
      <div class="text-center pt-8">
        <h2 class="text-2xl md:text-3xl font-bold tracking-tight font-sans transition-colors duration-1000"
          :class="appStore.theme === 'light' ? 'text-black/90' : 'text-white/95'">
          {{ playerStore.currentSong?.title || '未在播放' }}
        </h2>
        <p class="text-[12px] mt-1.5 font-serif italic tracking-[0.15em] uppercase antialiased transition-colors duration-1000"
          :class="appStore.theme === 'light' ? 'text-black/30' : 'text-white/40'">
          {{ playerStore.currentSong?.artist }}
        </p>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col md:flex-row items-center justify-center px-12 md:px-32 gap-16 md:gap-32 relative z-10 overflow-hidden">
      <!-- Left: Refined Cover Art & Visualizer -->
      <div class="w-full max-w-[240px] md:max-w-[340px] aspect-square relative flex items-center justify-center">
        <!-- Radial Visualizer (放置在封面后�? -->
        <Visualizer 
          :data="frequencyData" 
          :color="currentThemeColor" 
          :size="340"
          class="absolute z-0"
          @beat="onBeat"
        />

        <div 
          class="w-full h-full rounded-full border-[1.5px] border-white/20 p-3 animate-[spin_30s_linear_infinite] relative z-10 transition-transform duration-100 transform-gpu will-change-transform" 
          :class="{ 'paused': !playerStore.isPlaying }"
          :style="{ transform: `scale(${beatScale})` }"
        >
           <div class="w-full h-full rounded-full border border-white/10 p-1.5 backdrop-blur-sm"
             :class="appStore.theme === 'light' ? 'bg-black/5 border-black/5' : 'bg-black/40 border-white/10'">
             <div class="w-full h-full rounded-full overflow-hidden shadow-2xl relative">
               <img 
                 :src="playerStore.currentSong?.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'" 
                 class="w-full h-full object-cover transition-opacity duration-1000"
               />
               <!-- Center Hole Refinement -->
               <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-[#0E0A14] border-[1.5px] border-white/10 flex items-center justify-center shadow-inner">
                 <div class="w-2.5 h-2.5 rounded-full bg-white/10"></div>
               </div>
             </div>
           </div>
        </div>
      </div>

      <!-- Right: Refined Lyrics -->
      <div class="flex-1 h-[50vh] md:h-full w-full max-w-xl">
        <LyricsOverlay />
      </div>
    </main>

    <!-- Footer Controls -->
    <footer 
      class="relative z-20 px-12 py-12 transition-opacity duration-1000"
      :class="showControls ? 'opacity-100' : 'opacity-0'"
    >
      <div class="max-w-3xl mx-auto space-y-6">
        <!-- Minimal Progress -->
        <div class="space-y-3">
          <div class="relative h-[2px] w-full bg-foreground/10 rounded-full group/progress cursor-pointer overflow-visible">
            <input 
              type="range"
              :value="progress"
              @input="handleProgressChange"
              class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div 
              class="absolute inset-y-0 left-0 bg-brand/80 transition-all duration-100 rounded-full"
              :style="{ width: `${progress}%` }"
            ></div>
            <!-- Progress Knob -->
            <div 
              class="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-brand rounded-full shadow-brand translate-x-[-50%] opacity-0 group-hover/progress:opacity-100 transition-opacity"
              :style="{ left: `${progress}%` }"
            ></div>
          </div>
          <div class="flex justify-between text-[9px] font-mono font-bold tracking-[0.2em]"
            :class="appStore.theme === 'light' ? 'text-black/20' : 'text-white/20'">
            <span>{{ formatTime(playerStore.currentTime) }}</span>
            <span>{{ formatTime(playerStore.duration) }}</span>
          </div>
        </div>

        <!-- Compact Controls -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-6">
            <button class="transition-colors" :class="appStore.theme === 'light' ? 'text-black/20 hover:text-black/60' : 'text-white/20 hover:text-white/60'">
              <Shuffle :size="16" />
            </button>
            <button class="transition-colors" :class="appStore.theme === 'light' ? 'text-black/20 hover:text-black/60' : 'text-white/20 hover:text-white/60'">
              <Repeat :size="16" />
            </button>
          </div>

          <div class="flex items-center gap-10">
            <button @click="playerStore.prevTrack" class="transition-all transform active:scale-90" :class="appStore.theme === 'light' ? 'text-black/40 hover:text-black' : 'text-white/40 hover:text-white'">
              <SkipBack :size="24" fill="currentColor" />
            </button>
            <button 
              @click="playerStore.togglePlay" 
              class="w-14 h-14 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xl"
              :class="appStore.theme === 'light' ? 'bg-black text-white' : 'bg-white text-black'"
            >
              <component :is="playerStore.isPlaying ? Pause : Play" :size="24" fill="currentColor" />
            </button>
            <button @click="playerStore.nextTrack" class="transition-all transform active:scale-90" :class="appStore.theme === 'light' ? 'text-black/40 hover:text-black' : 'text-white/40 hover:text-white'">
              <SkipForward :size="24" fill="currentColor" />
            </button>
          </div>

          <div class="flex items-center gap-3 group/vol w-24 justify-end">
            <Volume2 :size="16" class="transition-colors" :class="appStore.theme === 'light' ? 'text-black/20 group-hover/vol:text-black/40' : 'text-white/20 group-hover/vol:text-white/40'" />
            <div class="flex-1 h-[2px] bg-foreground/10 rounded-full overflow-hidden relative">
               <div class="absolute inset-y-0 left-0 bg-brand/50" :style="{ width: `${playerStore.volume * 100}%` }"></div>
            </div>
          </div>
        </div>
      </div>
    </footer>

    <PlayQueueSheet v-model:open="isQueueOpen" />
  </div>
</template>

<style scoped>
.paused {
  animation-play-state: paused !important;
}

input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: white;
  cursor: pointer;
}

.bg-noise {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
}
</style>
