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
      class="glass-card rounded-2xl p-3 md:p-4 border border-white/5 transition-all duration-300 group-hover:border-white/40 group-hover:bg-white/5 flex flex-col gap-3"
    >
      
      <!-- 封面区域 (降低加载时的阴影浓度，避免视觉污点) -->
      <div class="relative w-full aspect-square rounded-xl overflow-hidden shadow-black/20 shadow-lg group-hover:shadow-black/40 group-hover:shadow-2xl transition-all duration-500">
        <img 
          :src="song.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'" 
          :alt="song.title" 
          class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        
        <!-- 悬浮播放按钮层 (Glass Blur) -->
        <div 
          class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center backdrop-blur-[2px]"
          @click="handlePlay"
        >
          <button class="w-12 h-12 md:w-14 md:h-14 rounded-full bg-white/10 hover:bg-white/20 hover:scale-105 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all shadow-2xl">
            <Play class="w-5 h-5 md:w-6 md:h-6 ml-1" fill="currentColor" />
          </button>
        </div>

        <!-- 右上角收藏按钮 -->
        <button 
          @click="toggleFavorite"
          class="absolute top-2 right-2 p-2 rounded-full backdrop-blur-md bg-black/20 hover:bg-black/40 text-white transition-all z-10"
        >
          <Heart 
            class="w-4 h-4 transition-colors" 
            :class="isFavorite ? 'text-brand fill-brand' : 'text-white/70 hover:text-white'" 
          />
        </button>
      </div>

      <!-- 信息区域 -->
      <div class="flex flex-col gap-1 px-1">
        <h3 class="text-white font-semibold text-sm md:text-base truncate" :title="song.title">
          {{ song.title }}
        </h3>
        <p class="text-white/50 text-xs md:text-sm truncate">
          {{ song.artist || 'Unknown Artist' }}
        </p>
      </div>

    </div>
  </div>
</template>
