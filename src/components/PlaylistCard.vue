<script setup lang="ts">
import { Play, ListMusic } from 'lucide-vue-next'
import { ref, onMounted, computed } from 'vue'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import type { Playlist } from '@/api/types'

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

    <!-- 卡片主体 (Glassmorphism) -->
    <div 
      class="glass-card rounded-2xl p-2.5 md:p-3.5 border transition-all duration-300 group-hover:border-foreground/20 group-hover:bg-foreground/5 flex flex-col gap-3 h-full shadow-xl"
      :style="{
        transform: `translateZ(20px)`
      }"
    >
      
      <!-- 封面区域 -->
      <div class="relative w-full aspect-square rounded-xl overflow-hidden shadow-black/40 shadow-2xl group-hover:shadow-black/60 transition-all duration-500">
        <img 
          :src="playlist.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'" 
          :alt="playlist.name" 
          loading="lazy"
          class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        
        <!-- 悬浮播放按钮层 -->
        <div 
          class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-[2px]"
          @click="handlePlay"
        >
          <button class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-brand/80 hover:bg-brand hover:scale-110 backdrop-blur-md border border-foreground/20 text-primary-foreground flex items-center justify-center transition-all shadow-2xl">
            <Play class="w-4 h-4 md:w-5 md:h-5 ml-0.5" fill="currentColor" />
          </button>
        </div>

        <!-- 左上角曲目数标识 -->
        <div class="absolute top-2 left-2 px-1.5 py-0.5 rounded-md bg-black/40 backdrop-blur-md border border-foreground/10 text-[9px] font-mono font-bold text-foreground/90">
          {{ playlist.songs?.length || 0 }} TRKS
        </div>
      </div>

      <!-- 信息区域 -->
      <div class="flex flex-col gap-1 px-0.5 pb-0.5">
        <h3 class="text-foreground font-bold text-sm md:text-base truncate group-hover:text-brand transition-colors" :title="playlist.name">
          {{ playlist.name }}
        </h3>
        <p class="text-foreground/50 text-[10px] md:text-xs line-clamp-2 leading-relaxed group-hover:text-foreground/70 transition-colors font-serif italic">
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
