<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import { 
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX,
  Repeat, Shuffle, ListMusic, ChevronDown
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import { useAudioVisualizer } from '@/composables/useAudioVisualizer'
import Visualizer from '@/components/Visualizer.vue'
import LyricsOverlay from '@/components/LyricsOverlay.vue'
import { useAppStore } from '@/stores/app'
import PlayQueueSheet from '@/components/PlayQueueSheet.vue'
import { Slider } from '@/components/ui/slider'
import { toast } from 'vue-sonner'

const appStore = useAppStore()
const router = useRouter()
const playerStore = usePlayerStore()
const { currentThemeColor, currentAccentColor } = useDynamicTheme()
const { frequencyData, initVisualizer, updateData, suspend, resume } = useAudioVisualizer()

const isQueueOpen = ref(false)
const showControls = ref(true)
const isVisible = ref(true)
const beatScale = ref(1) // CD 随鼓点缩放
const volumeValue = ref([playerStore.volume * 100])
const progressValue = ref([0])
const isDraggingProgress = ref(false)
let controlsTimer: ReturnType<typeof setTimeout> | null = null
let visualizerId: number | null = null

// 在路由离开前瞬间抹除 DOM，防止 Vue 在层级复杂的组件中卸载冲突 (Ghosting)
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
  // 根据能量计算缩放，最大 1.05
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
  
  // 初始化并启动可视化渲染
  initVisualizer()
  runVisualizer()

  // 确保进入沉浸模式时加载歌词
  if (playerStore.currentSong) {
    playerStore.fetchLyrics()
  }
})

onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove)
  window.removeEventListener('keydown', handleKeyDown)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  if (controlsTimer) clearTimeout(controlsTimer)
  if (visualizerId) cancelAnimationFrame(visualizerId)
  // Removed suspend() here to prevent global audio stopping on navigation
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

watch(() => playerStore.currentTime, (time) => {
  if (!isDraggingProgress.value) {
    progressValue.value = [time]
  }
})

const handleProgressCommit = (val: number[] | undefined) => {
  const time = val?.[0]
  if (typeof time === 'number') {
    playerStore.seekTo(time)
  }
}

const handleVolumeChange = (val: number[] | undefined) => {
  const vol = val?.[0]
  if (typeof vol === 'number') {
    playerStore.setVolume(vol / 100)
    volumeValue.value = [vol]
  }
}

watch(() => playerStore.volume, (val) => {
  volumeValue.value = [val * 100]
})

const handleMuteToggle = () => {
  if (playerStore.volume > 0) {
    playerStore.setVolume(0)
    playerStore.isMuted = true
  } else {
    playerStore.setVolume(0.5) // Restore to 50% if unmuting from zero
    playerStore.isMuted = false
  }
}

const goBack = () => {
  router.back()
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
    <!-- Dynamic Mesh Background (Ambient Flow) -->
    <div class="absolute inset-0 pointer-events-none overflow-hidden">
      <div 
        class="absolute -top-[20%] -left-[10%] w-[80%] h-[80%] rounded-full blur-[120px] opacity-40 animate-pulse transition-colors duration-[3000ms]"
        :style="{ backgroundColor: currentThemeColor || 'var(--brand-pink)' }"
      ></div>
      <div 
        class="absolute -bottom-[20%] -right-[10%] w-[70%] h-[70%] rounded-full blur-[140px] opacity-30 transition-colors duration-[4000ms]"
        :style="{ backgroundColor: currentAccentColor || '#4F46E5' }"
      ></div>
      <div 
        class="absolute top-[30%] left-[40%] w-[50%] h-[50%] rounded-full blur-[100px] opacity-20 animate-bounce transition-colors duration-[5000ms]"
        :style="{ backgroundColor: currentThemeColor || '#EC4899' }"
      ></div>
      <div class="absolute inset-0 bg-noise opacity-[0.03]"></div>
    </div>

    <!-- Header Overlay -->
    <header 
      class="relative z-40 h-24 flex items-center justify-between px-10 transition-opacity duration-1000"
      :class="showControls ? 'opacity-100' : 'opacity-0'"
    >
      <!-- Top Background Overlay for Icon Visibility -->
      <div v-if="appStore.theme === 'light'" class="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/[0.03] to-transparent -z-10 pointer-events-none"></div>

      <div class="flex-1 flex flex-col items-center justify-center text-center">
        <h2 class="text-4xl font-black italic tracking-tighter" :class="appStore.theme === 'light' ? 'text-black' : 'text-white'">
          {{ playerStore.currentSong?.title || 'Unknown' }}
        </h2>
        <p class="text-sm font-bold opacity-30 uppercase tracking-[0.4em] mt-2 ml-2" :class="appStore.theme === 'light' ? 'text-black' : 'text-white'">
          {{ playerStore.currentSong?.artist || 'Unknown' }}
        </p>
      </div>
    </header>

    <!-- Main Content -->
    <main class="flex-1 flex flex-col md:flex-row items-center justify-center px-12 md:px-32 gap-16 md:gap-40 relative z-10 overflow-hidden">
      <!-- Left: Vinyl Disc & Visualizer -->
      <div class="w-full max-w-[280px] md:max-w-[420px] aspect-square relative flex items-center justify-center">
        <!-- Radial Visualizer -->
        <Visualizer 
          :data="frequencyData" 
          :color="currentThemeColor" 
          :size="500"
          class="absolute z-0 opacity-60 scale-75 md:scale-100"
          @beat="onBeat"
        />

        <!-- Vinyl Disc -->
        <div 
          class="w-full h-full rounded-full p-1.5 relative z-10 transition-transform duration-100 transform-gpu will-change-transform vinyl-shadow" 
          :style="{ transform: `scale(${beatScale})` }"
        >
           <div class="w-full h-full rounded-full bg-[#050505] p-[5%] relative flex items-center justify-center overflow-hidden border border-white/5">
             <!-- Grooves Effect -->
             <div class="absolute inset-0 rounded-full opacity-40 bg-[radial-gradient(circle,transparent_40%,rgba(255,255,255,0.05)_45%,transparent_50%,rgba(255,255,255,0.05)_55%,transparent_60%)]"></div>
             
             <!-- Spinning Cover -->
             <div 
               class="w-[75%] h-[75%] rounded-full overflow-hidden shadow-2xl relative animate-[spin_20s_linear_infinite]"
               :class="{ 'paused': !playerStore.isPlaying }"
             >
               <img 
                 :src="playerStore.currentSong?.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'" 
                 class="w-full h-full object-cover"
               />
               <!-- Center Hole -->
               <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-[#0E0A14] border-[1.5px] border-white/10 flex items-center justify-center shadow-inner z-20">
                 <div class="w-2 h-2 rounded-full bg-white/20"></div>
               </div>
             </div>
           </div>
        </div>
      </div>

      <!-- Right: Lyrics -->
      <div class="flex-1 h-[40vh] md:h-[60vh] w-full max-w-lg overflow-hidden flex flex-col justify-center">
        <LyricsOverlay />
      </div>
    </main>

    <!-- Footer Controls -->
    <footer 
      class="relative z-30 px-12 py-12 transition-opacity duration-1000"
      :class="showControls ? 'opacity-100' : 'opacity-0'"
    >
      <!-- Footer Background Overlay for Light Mode Visibility -->
      <div v-if="appStore.theme === 'light'" class="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent -z-10 pointer-events-none"></div>
      <div class="max-w-3xl mx-auto space-y-6">
        <!-- Minimal Progress -->
        <div class="space-y-3">
          <div class="px-2">
            <Slider
              v-model="progressValue"
              :max="playerStore.duration || 100"
              :step="0.1"
              class="w-full cursor-pointer h-1"
              @value-commit="handleProgressCommit"
              @pointerdown="isDraggingProgress = true"
              @pointerup="isDraggingProgress = false"
            />
          </div>
          <div class="flex justify-between text-[9px] font-mono font-bold tracking-[0.2em]"
            :class="appStore.theme === 'light' ? 'text-black/40' : 'text-white/20'">
            <span>{{ formatTime(playerStore.currentTime) }}</span>
            <span>{{ formatTime(playerStore.duration) }}</span>
          </div>
        </div>

        <!-- Compact Controls -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-6">
            <button 
              @click="playerStore.cyclePlayMode" 
              class="transition-all hover:scale-110 active:scale-95 flex items-center justify-center p-2 rounded-full hover:bg-foreground/5" 
              :class="playerStore.playMode !== 'sequence' ? 'text-brand' : (appStore.theme === 'light' ? 'text-black/20 hover:text-black/60' : 'text-white/20 hover:text-white/60')"
              :title="playerStore.playMode === 'sequence' ? '顺序播放' : (playerStore.playMode === 'random' ? '随机播放' : '单曲循环')"
            >
              <Shuffle v-if="playerStore.playMode === 'random'" :size="18" />
              <Repeat v-else-if="playerStore.playMode === 'sequence'" :size="18" />
              <div v-else class="relative">
                <Repeat :size="18" />
                <span class="absolute -top-1 -right-1 text-[8px] font-black bg-brand text-white rounded-full w-4 h-4 flex items-center justify-center border border-background scale-75">1</span>
              </div>
            </button>
            <button 
              @click="isQueueOpen = !isQueueOpen" 
              class="transition-all hover:scale-110 active:scale-95 flex items-center justify-center p-2 rounded-full hover:bg-foreground/5"
              :class="isQueueOpen ? 'text-brand' : (appStore.theme === 'light' ? 'text-black/20 hover:text-black/60' : 'text-white/20 hover:text-white/60')"
            >
              <ListMusic :size="18" />
            </button>
          </div>

          <div class="flex items-center gap-10">
            <button @click="playerStore.prevTrack" class="transition-all transform hover:scale-110 active:scale-90" :class="appStore.theme === 'light' ? 'text-black/40 hover:text-black' : 'text-white/50 hover:text-white'">
              <SkipBack :size="28" fill="currentColor" />
            </button>
            <button 
              @click="playerStore.togglePlay" 
              class="w-16 h-16 rounded-full flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-2xl"
              :class="appStore.theme === 'light' ? 'bg-black text-white' : 'bg-white text-black'"
            >
              <Pause v-if="playerStore.isPlaying" :size="28" fill="currentColor" />
              <Play v-else :size="28" fill="currentColor" class="ml-1" />
            </button>
            <button @click="playerStore.nextTrack" class="transition-all transform hover:scale-110 active:scale-90" :class="appStore.theme === 'light' ? 'text-black/40 hover:text-black' : 'text-white/50 hover:text-white'">
              <SkipForward :size="28" fill="currentColor" />
            </button>
          </div>

          <div class="flex items-center gap-3 group/vol w-32 justify-end pointer-events-auto">
            <button @click="handleMuteToggle" class="p-1 hover:text-brand transition-colors">
              <VolumeX v-if="playerStore.isMuted || playerStore.volume === 0" :size="18" class="text-red-500" />
              <Volume2 v-else :size="18" :class="appStore.theme === 'light' ? 'text-black/30' : 'text-white/30'" />
            </button>
            <div class="flex-1 px-1">
              <Slider
                v-model="volumeValue"
                :max="100"
                :step="1"
                class="w-full h-1"
                @update:model-value="handleVolumeChange"
              />
            </div>
          </div>
        </div>
      </div>
    </footer>

    <!-- Right Sidebar Playlist (Immersive Style) -->
    <transition
      enter-active-class="transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <div 
        v-if="isQueueOpen"
        class="absolute top-0 bottom-0 right-0 w-[350px] md:w-[450px] z-[100] backdrop-blur-3xl border-l shadow-2xl flex flex-col pt-4"
        :class="appStore.theme === 'light' ? 'bg-white/80 border-black/5' : 'bg-black/60 border-white/5'"
      >
        <div class="flex-1 overflow-hidden">
          <PlayQueueSheet is-inline /> 
        </div>
      </div>
    </transition>

  </div>
</template>

<style scoped>
.paused {
  animation-play-state: paused !important;
}

.vinyl-shadow {
  box-shadow: 
    0 0 0 1px rgba(255, 255, 255, 0.05),
    0 30px 60px -12px rgba(0, 0, 0, 0.5),
    0 18px 36px -18px rgba(0, 0, 0, 0.5);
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
