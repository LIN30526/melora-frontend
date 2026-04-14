<script setup lang="ts">
import { ref, watch } from 'vue'
import { 
  Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, 
  Volume2, VolumeX, ListMusic, Heart 
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { usePlayer } from '@/composables/usePlayer'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import { Sheet, SheetTrigger } from '@/components/ui/sheet'
import PlayQueueSheet from './PlayQueueSheet.vue'
import { toggleFavoriteSong } from '@/api/song'
import { toast } from 'vue-sonner'

const playerStore = usePlayerStore()
const { currentThemeColor } = useDynamicTheme()

const isHovered = ref(false)

// 格式化时间
const formatTime = (seconds: number) => {
  if (!seconds) return '00:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

// 进度条控制
const progressValue = ref([0])
watch(() => playerStore.currentTime, (time) => {
  if (!isDraggingProgress.value) {
    progressValue.value = [time]
  }
})

const isDraggingProgress = ref(false)
const handleProgressChange = (val: number[] | undefined) => {
  const time = val?.[0]
  if (typeof time === 'number') {
    playerStore.seekTo(time)
  }
}

// 音量控制
const volumeValue = ref([playerStore.volume * 100])
const handleVolumeChange = (val: number[] | undefined) => {
  const vol = val?.[0]
  if (typeof vol === 'number') {
    playerStore.setVolume(vol / 100)
  }
}

const handleToggleFavorite = async (e: Event) => {
  e.stopPropagation()
  const song = playerStore.currentSong
  if (!song) return
  
  try {
    const res = await toggleFavoriteSong(song.id)
    if (res.code === 200) {
      // 强制触发响应式更新
      song.isFavorited = !song.isFavorited
      toast.success(song.isFavorited ? '已添加到我喜欢的音乐' : '已从收藏中移除')
      
      // 同步更新播放列表中的同一首歌曲（如果存在）
      playerStore.playlist.forEach(s => {
        if (s.id === song.id) s.isFavorited = song.isFavorited
      })
    } else {
      toast.error(res.message || '收藏操作失败')
    }
  } catch (err) {
    console.error('Toggle favorite failed:', err)
    toast.error('网络请求失败，请稍后重试')
  }
}

const isPlayQueueOpen = ref(false)
</script>

<template>
  <div 
    class="fixed bottom-0 left-1/2 -translate-x-1/2 w-[95%] md:w-[85%] max-w-4xl z-50 h-28 flex flex-col justify-end pb-4 md:pb-6 pointer-events-none group/player-wrapper"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <!-- 隐形触发区域：只在最底部保留 20px 高度的触发带，避免播放器隐藏时遮挡背后页面（如新增歌曲保存按钮）的点击 -->
    <div class="absolute bottom-0 left-0 w-full h-[20px] pointer-events-auto"></div>

    <div 
      class="w-full bg-background/85 backdrop-blur-2xl border border-foreground/5 rounded-2xl p-3 md:p-4 flex items-center justify-between shadow-[0_20px_40px_-5px_rgba(0,0,0,0.6)] relative transition-all duration-500"
      :class="isHovered ? 'translate-y-0 opacity-100 pointer-events-auto' : 'md:translate-y-24 md:opacity-0 md:pointer-events-none translate-y-0 opacity-100 pointer-events-auto'"
    >
      <!-- Mobile Minimalist Progress Bar (顶部单线条) -->
      <div class="absolute top-0 left-4 right-4 h-[2px] md:hidden overflow-hidden rounded-full bg-foreground/5">
        <div 
          class="h-full bg-brand transition-all duration-300"
          :style="{ width: `${(playerStore.currentTime / (playerStore.duration || 1)) * 100}%` }"
        ></div>
      </div>
      <!-- 极简背景光晕 (更柔和) -->
      <div 
        class="absolute inset-0 -z-10 opacity-10 blur-[40px] transition-colors duration-1000"
        :style="{ backgroundColor: currentThemeColor }"
      ></div>

      <!-- Left: Track info -->
      <div class="flex items-center gap-2 md:gap-3 w-auto flex-1 md:w-[28%] pl-1">
        <div class="w-11 h-11 rounded-lg overflow-hidden border border-foreground/10 relative shrink-0 shadow-sm">
          <img 
            v-if="playerStore.currentSong?.coverUrl" 
            :src="playerStore.currentSong.coverUrl" 
            class="w-full h-full object-cover"
          />
          <div v-else class="w-full h-full bg-foreground/5 flex items-center justify-center">
            <span class="text-foreground/20 text-xs font-serif italic">M</span>
          </div>
        </div>

        <div class="flex flex-col min-w-0 pr-1 flex-1">
          <h4 class="font-bold text-[12px] md:text-[13px] text-foreground truncate leading-tight">{{ playerStore.currentSong?.title || '未在播放' }}.</h4>
          <p class="text-[9px] md:text-[10px] text-foreground/40 truncate mt-0.5">{{ playerStore.currentSong?.artist || 'Melora' }}</p>
        </div>
        <button 
          @click="handleToggleFavorite" 
          class="flex items-center justify-center transition-colors shrink-0 ml-2"
          :class="playerStore.currentSong?.isFavorited ? 'text-brand' : 'text-foreground/20 hover:text-brand'"
        >
          <Heart :size="16" :fill="playerStore.currentSong?.isFavorited ? 'currentColor' : 'none'" />
        </button>
      </div>

      <!-- Center: Controls (减小尺寸和间距) -->
      <div class="flex flex-col items-center gap-1.5 w-auto md:flex-1 mx-1 sm:mx-2 shrink-0">
        <div class="flex items-center justify-center gap-2.5 sm:gap-4 md:gap-5">
          <button 
            @click="playerStore.cyclePlayMode"
            class="transition-all p-1.5 rounded-full hover:bg-foreground/5 active:scale-90"
            :class="playerStore.playMode !== 'sequence' ? 'text-brand shadow-[0_0_10px_rgba(255,0,85,0.2)]' : 'text-foreground/30 hover:text-foreground'"
            :title="playerStore.playMode === 'sequence' ? '顺序播放' : (playerStore.playMode === 'random' ? '随机播放' : '单曲循环')"
          >
            <Shuffle v-if="playerStore.playMode === 'random'" :size="15" />
            <Repeat v-else-if="playerStore.playMode === 'sequence'" :size="15" />
            <div v-else class="relative">
              <Repeat :size="15" />
              <span class="absolute -top-1 -right-1 text-[7px] font-black bg-brand text-white rounded-full w-2.5 h-2.5 flex items-center justify-center border border-background scale-75">1</span>
            </div>
          </button>
          
          <button @click="playerStore.prevTrack" class="text-foreground/50 hover:text-foreground transition-all active:scale-95">
            <SkipBack :size="18" fill="currentColor" />
          </button>
          
          <Button
            size="icon"
            @click="playerStore.togglePlay"
            class="w-10 h-10 md:w-11 md:h-11 rounded-full bg-brand hover:bg-brand/90 text-primary-foreground shadow-lg active:scale-90 transition-all shrink-0"
          >
            <Pause v-if="playerStore.isPlaying" fill="currentColor" :size="16" />
            <Play v-else fill="currentColor" :size="16" class="ml-0.5" />
          </Button>
          
          <button @click="playerStore.nextTrack" class="text-foreground/50 hover:text-foreground transition-all active:scale-95">
            <SkipForward :size="18" fill="currentColor" />
          </button>
        </div>

        <!-- Progress Bar -->
        <div class="w-full hidden md:flex items-center gap-2 px-2">
          <span class="text-[9px] font-mono text-foreground/30 w-8 text-right">{{ formatTime(playerStore.currentTime) }}</span>
          <Slider
            v-model="progressValue"
            :max="playerStore.duration || 100"
            :step="0.1"
            class="flex-1 cursor-pointer h-1"
            @value-commit="handleProgressChange"
            @pointerdown="isDraggingProgress = true"
            @pointerup="isDraggingProgress = false"
          />
          <span class="text-[9px] font-mono text-foreground/30 w-8">{{ formatTime(playerStore.duration) }}</span>
        </div>
      </div>

      <!-- Right: Volume & Extra -->
      <div class="flex items-center justify-end gap-2 sm:gap-3 w-auto md:w-[28%] pr-1 md:pr-4">
        <div class="hidden md:flex items-center gap-2 group/volume w-24">
          <button @click="playerStore.toggleMute" class="text-foreground/30 hover:text-foreground transition-colors">
            <VolumeX v-if="playerStore.isMuted || playerStore.volume === 0" :size="15" />
            <Volume2 v-else :size="15" />
          </button>
          <Slider
            v-model="volumeValue"
            :max="100"
            :step="1"
            class="flex-1 h-1"
            @update:model-value="handleVolumeChange"
          />
        </div>
        
        <div class="hidden md:block w-[1px] h-6 bg-foreground/5 mx-1"></div>
        
        <Sheet v-model:open="isPlayQueueOpen">
          <SheetTrigger as-child>
            <button 
              class="transition-all active:scale-90 p-1 rounded-md"
              :class="isPlayQueueOpen ? 'text-brand' : 'text-foreground/30 hover:text-foreground'"
            >
              <ListMusic :size="17" />
            </button>
          </SheetTrigger>
          <PlayQueueSheet />
        </Sheet>
      </div>
    </div>
  </div>
</template>

<style scoped>
:deep(.relative) {
  --slider-thumb-size: 10px;
}

/* 进度条自定义样式 - 更加克制 */
:deep(.bg-primary) {
  background-color: var(--brand-pink, #FF0055);
}

:deep(.bg-secondary) {
  background-color: rgba(255, 255, 255, 0.05);
}

:deep([data-slot="slider-thumb"]) {
  width: 10px !important;
  height: 10px !important;
  opacity: 0;
}

.group\/player-wrapper:hover :deep([data-slot="slider-thumb"]) {
  opacity: 1;
}

:deep(.rounded-full) {
  transition: all 0.2s ease;
}
</style>

