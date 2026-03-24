<script setup lang="ts">
import { Play, Plus } from 'lucide-vue-next'
import { ref, onMounted, computed } from 'vue'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import type { Playlist } from '@/api/types'
import { usePlayerStore } from '@/stores/player'
import { toast } from 'vue-sonner'

const props = defineProps<{
  playlist: Playlist
}>()

const isHovered = ref(false)
const cardDominantColor = ref('rgba(255, 255, 255, 0.1)')
const cardAccentColor = ref('rgba(255, 255, 255, 0.1)')
const glowStyle = computed(() => ({
  background: `linear-gradient(135deg, ${cardDominantColor.value} 0%, ${cardAccentColor.value} 100%)`,
  boxShadow: `0 0 40px 10px ${cardDominantColor.value}, 0 0 80px 20px ${cardAccentColor.value}`
}))

const tiltX = ref(0)
const tiltY = ref(0)
const cardRef = ref<HTMLElement | null>(null)

const handleMouseMove = (e: MouseEvent) => {
  if (!cardRef.value) return
  isHovered.value = true
  
  const rect = cardRef.value.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const centerX = rect.width / 2
  const centerY = rect.height / 2
  
  // 计算旋转角度 (最大 10 度)
  tiltX.value = -((y - centerY) / centerY) * 10
  tiltY.value = ((x - centerX) / centerX) * 10
}

const handleMouseLeave = () => {
  isHovered.value = false
  tiltX.value = 0
  tiltY.value = 0
}

const { getColorsOnly } = useDynamicTheme()

const emit = defineEmits(['play', 'click'])

onMounted(() => {
  const url = props.playlist.coverUrl
  if (url) {
    const delay = Math.random() * 400 + 100 
    setTimeout(async () => {
      try {
        const colors = await getColorsOnly(url)
        cardDominantColor.value = (colors.dominant || '').replace('0.5)', '0.6)')
        cardAccentColor.value = (colors.accent || '').replace('0.4)', '0.5)')
      } catch (err) {
        console.warn('Could not extract color for playlist card', err)
      }
    }, delay)
  }
})

const handlePlay = (e: Event) => {
  e.stopPropagation()
  emit('play', props.playlist)
}

const handleClick = () => {
  emit('click', props.playlist)
}

const defaultCover = 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=1000&auto=format&fit=crop'
const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}
</script>

<template>
  <div 
    ref="cardRef"
    class="relative group rounded-2xl cursor-pointer isolate transition-all duration-500 perspective-1000"
    @mouseenter="isHovered = true"
    @mousemove="handleMouseMove"
    @mouseleave="handleMouseLeave"
    @click="handleClick"
    :style="{
      transform: isHovered 
        ? `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale3d(1.02, 1.02, 1.02)` 
        : `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`
    }"
  >
    <!-- 弥散发光底层 (Ambient Glow) -->
    <div 
      class="absolute inset-2 md:inset-4 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 -z-10 blur-xl md:blur-2xl"
      :style="glowStyle"
    ></div>

    <!-- 卡片主体 (变为边到边的大图片设计) -->
    <div 
      class="aspect-square relative rounded-2xl overflow-hidden bg-foreground/5 transition-all duration-500 shadow-md group-hover:shadow-2xl border border-foreground/5 group-hover:border-foreground/20"
      :style="{
        transform: `translateZ(20px)`,
        isolation: 'isolate',
        WebkitMaskImage: '-webkit-radial-gradient(white, black)',
        maskImage: 'radial-gradient(white, black)'
      }"
    >
      
      <!-- 背景图像 -->
      <div 
        class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110" 
        :style="{ backgroundImage: `url('${playlist.coverUrl || defaultCover}')` }"
      ></div>
        
      <!-- 悬浮播放按钮层和变暗遮罩 -->
      <div class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 pointer-events-none"></div>

      <div 
        class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none group-hover:pointer-events-auto"
        @click="handlePlay"
      >
        <button class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/20 hover:bg-white/30 hover:scale-105 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all shadow-xl opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100">
          <Play class="w-4 h-4 md:w-5 md:h-5 ml-0.5" fill="currentColor" />
        </button>
      </div>

      <!-- 左上角曲目数标识 -->
      <div class="absolute top-3 left-3 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-md border border-white/10 group-hover:border-white/30 transition-colors z-10">
        <span class="text-[10px] font-mono font-bold text-white shadow-sm">{{ playlist.songs?.length || 0 }} TRACKS</span>
      </div>

      <!-- 右上角添加歌单按钮 -->
      <button @click.stop="toast.info('收藏歌单功能即将上线')"
        class="absolute top-3 right-3 p-1.5 rounded-full backdrop-blur-md bg-black/20 hover:bg-black/40 text-white transition-all z-20 opacity-0 group-hover:opacity-100 hover:scale-110 active:scale-95"
        title="添加到我的歌单"
      >
        <Plus class="w-4 h-4 transition-colors" stroke-width="2.5" />
      </button>

      <!-- 底部内嵌信息条 -->
      <div class="absolute bottom-0 inset-x-0 p-3 pointer-events-none flex flex-col justify-end text-left transition-all duration-300 z-10">
        <h3 class="text-white font-bold tracking-wide text-sm md:text-[15px] truncate drop-shadow-md group-hover:text-brand transition-colors pointer-events-auto" :title="playlist.name">
          {{ playlist.name }}
        </h3>
        <p class="text-white/70 text-[11px] md:text-xs mt-0.5 truncate drop-shadow-sm pointer-events-auto font-serif italic">
          {{ playlist.description || 'No description available' }}
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.glass-card {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
  transform-style: preserve-3d;
}

.perspective-1000 {
  perspective: 1000px;
}
</style>
