<script setup lang="ts">
import { Play, Heart } from 'lucide-vue-next'
import { ref, onMounted, computed, watch } from 'vue'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import type { Song } from '@/api/types'

const props = defineProps<{
  song: Song
}>()

const isHovered = ref(false)
const isFavorite = ref(false) // 模拟收藏状态
const cardDominantColor = ref('rgba(255, 255, 255, 0.1)')
const cardAccentColor = ref('rgba(255, 255, 255, 0.1)')
const glowStyle = computed(() => ({
  background: `linear-gradient(135deg, ${cardDominantColor.value} 0%, ${cardAccentColor.value} 100%)`,
  boxShadow: `0 0 40px 10px ${cardDominantColor.value}, 0 0 80px 20px ${cardAccentColor.value}`
}))

const { getColorsOnly } = useDynamicTheme()

const emit = defineEmits(['play', 'toggleFavorite'])

onMounted(() => {
  const url = props.song.coverUrl
  if (url) {
    // 采用随机错峰执行，避免多个卡片同时 mount 时 Canvas 运算阻塞主线程导致卡顿
    const delay = Math.random() * 400 + 100 
    setTimeout(async () => {
      try {
        const colors = await getColorsOnly(url)
        // 增加颜色强度，处理 undefined 情况
        cardDominantColor.value = (colors.dominant || '').replace('0.5)', '0.6)')
        cardAccentColor.value = (colors.accent || '').replace('0.4)', '0.5)')
      } catch (err) {
        console.warn('Could not extract color for card', err)
      }
    }, delay)
  }
})

const handlePlay = (e: Event) => {
  e.stopPropagation()
  emit('play', props.song)
}

const toggleFavorite = (e: Event) => {
  e.stopPropagation()
  isFavorite.value = !isFavorite.value
  emit('toggleFavorite', props.song)
}
</script>

<template>
  <div 
    class="relative group rounded-2xl cursor-pointer isolate"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <!-- 弥散发光底层 (Ambient Glow) -->
    <div 
      class="absolute inset-2 md:inset-4 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-700 -z-10 blur-xl md:blur-2xl"
      :style="glowStyle"
    ></div>

    <!-- 卡片主体 (Glassmorphism) -->
    <div 
      class="glass-card rounded-2xl p-2.5 md:p-3 transition-all duration-300 group-hover:border-foreground/20 group-hover:bg-foreground/5 flex flex-col gap-2.5"
    >
      
      <!-- 封面区域 (降低加载时的阴影浓度，避免视觉污点) -->
      <div class="relative w-full aspect-square rounded-xl overflow-hidden shadow-black/20 shadow-lg group-hover:shadow-black/40 group-hover:shadow-2xl transition-all duration-500">
        <img 
          :src="song.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'" 
          :alt="song.title" 
          loading="lazy"
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        
        <!-- 悬浮播放按钮层 (Glass Blur) -->
        <div 
          class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-[2px]"
          @click="handlePlay"
        >
          <button class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-foreground/10 hover:bg-foreground/20 hover:scale-105 backdrop-blur-md border border-foreground/20 text-foreground flex items-center justify-center transition-all shadow-2xl">
            <Play class="w-4 h-4 md:w-5 md:h-5 ml-0.5" fill="currentColor" />
          </button>
        </div>

        <!-- 右上角收藏按钮 -->
        <button 
          @click="toggleFavorite"
          class="absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-md bg-black/20 hover:bg-black/40 text-foreground transition-all z-10"
        >
          <Heart 
            class="w-3.5 h-3.5 transition-colors" 
            :class="isFavorite ? 'text-brand fill-brand' : 'text-foreground/70 hover:text-foreground'" 
          />
        </button>
      </div>

      <!-- 信息区域 -->
      <div class="flex flex-col gap-0.5 px-0.5">
        <h3 class="text-foreground font-semibold text-xs md:text-sm truncate" :title="song.title">
          {{ song.title }}
        </h3>
        <p class="text-foreground/50 text-[10px] md:text-xs truncate">
          {{ song.artist || 'Unknown Artist' }}
        </p>
      </div>

    </div>
  </div>
</template>
