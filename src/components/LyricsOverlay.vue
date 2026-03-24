<script setup lang="ts">
import { ref, watch, nextTick, computed } from 'vue'
import { X, Music2 } from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { useAppStore } from '@/stores/app'

const playerStore = usePlayerStore()
const appStore = useAppStore()
const lyricsContainer = ref<HTMLElement | null>(null)
const activeLineIndex = ref(-1)

// Find current active lyric line based on player currentTime
const currentLineIndex = computed(() => {
  const time = playerStore.currentTime
  const lyrics = playerStore.currentLyrics
  
  if (!lyrics || !lyrics.length) return -1
  
  // Find the last line whose time is less than or equal to current time
  for (let i = lyrics.length - 1; i >= 0; i--) {
    const line = lyrics[i]
    if (line && time >= line.time) {
      return i
    }
  }

  return 0
})

// Auto-scroll to active line
watch(currentLineIndex, (newIndex) => {
  if (newIndex === -1) return
  activeLineIndex.value = newIndex
  
  nextTick(() => {
    const activeEl = lyricsContainer.value?.querySelector('.lyric-line-active')
    if (activeEl) {
      activeEl.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      })
    }
  })
})

const handleLineClick = (time: number) => {
  playerStore.seekTo(time)
}
</script>

<template>
  <div class="relative h-full w-full overflow-hidden">
    <!-- 移除会导致“黑杠”阴影的渐变遮罩 -->
    <!-- 下方两个 div 原本用于渐变淡出，但在某些配色下会形成生硬的黑杠，故移除 -->


    <div 
      ref="lyricsContainer"
      class="h-full w-full overflow-y-auto custom-scrollbar pt-[35vh] pb-[35vh] px-8 md:px-12 space-y-4 md:space-y-6 text-center md:text-left"
    >
      <div v-if="!playerStore.currentLyrics.length" class="h-full flex items-center justify-center text-foreground/10 font-medium italic tracking-widest text-sm">
        纯音乐，请欣赏
      </div>
      
      <div
        v-for="(line, index) in playerStore.currentLyrics"
        :key="index"
        :class="[
          'lyric-line transition-all duration-1000 cursor-pointer',
          currentLineIndex === index ? 'lyric-line-active' : 'lyric-line-inactive'
        ]"
        @click="handleLineClick(line.time)"
      >
        <span 
          class="inline-block text-xl md:text-3xl font-semibold tracking-tight py-1 transition-all duration-700 font-sans"
          :style="{
            opacity: currentLineIndex === index ? 1 : (Math.abs(currentLineIndex - index) > 4 ? 0.05 : 0.3 - Math.abs(currentLineIndex - index) * 0.05)
          }"
        >
          {{ line.text }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lyric-line {
  will-change: transform, opacity;
}

.lyric-line-active span {
  color: inherit; /* Handled by parent text color */
  text-shadow: 0 0 20px rgba(var(--brand-rgb), 0.4);
  transform: scale(1.02);
}

.lyric-line-inactive span {
  opacity: 0.5;
  filter: blur(0.5px);
}

.lyric-line-inactive:hover span {
  opacity: 1 !important;
  filter: blur(0);
}

.custom-scrollbar::-webkit-scrollbar {
  width: 0;
  display: none;
}

.custom-scrollbar {
  scrollbar-width: none;
  -ms-overflow-style: none;
}
</style>
