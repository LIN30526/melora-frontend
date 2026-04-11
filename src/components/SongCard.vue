<script setup lang="ts">
import { Play, Heart, MoreHorizontal, Crown } from 'lucide-vue-next'
import { ref, onMounted, computed } from 'vue'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import type { Song } from '@/api/types'
import SongContextMenu from './SongContextMenu.vue'

const props = withDefaults(defineProps<{
  song: Song
  showVipBadge?: boolean
}>(), {
  showVipBadge: true
})

const isHovered = ref(false)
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
  emit('toggleFavorite', props.song)
}
</script>

<template>
  <div class="group/card cursor-pointer flex flex-col gap-3 isolate transition-all" @mouseenter="isHovered = true"
    @mouseleave="isHovered = false" @click="handlePlay">

    <!-- 卡片图像主体 -->
    <div
      class="aspect-square relative rounded-2xl overflow-hidden bg-foreground/5 border border-foreground/10 group-hover/card:border-foreground/20 transition-all duration-500 shadow-sm group-hover/card:shadow-xl group-hover/card:-translate-y-1">
      
      <!-- 背景图像 -->
      <div 
        class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover/card:scale-110" 
        :style="{ backgroundImage: `url('${song.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'}')` }"
      ></div>

      <!-- 悬浮播放按钮层 (带微弱背景压暗) -->
      <div
        class="absolute inset-0 bg-black/0 group-hover/card:bg-black/20 transition-colors duration-300 flex items-center justify-center pointer-events-none group-hover/card:pointer-events-auto">
        <button
          class="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/20 hover:bg-white/30 hover:scale-105 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all shadow-xl opacity-0 group-hover/card:opacity-100 scale-90 group-hover/card:scale-100">
          <Play class="w-4 h-4 md:w-5 md:h-5 ml-0.5" fill="currentColor" />
        </button>
      </div>

      <!-- 右上角更多按钮 (ContextMenu) -->
      <div @click.stop class="absolute top-3 left-3 z-20">
        <SongContextMenu :song="song">
          <button class="p-1.5 rounded-full backdrop-blur-md bg-black/20 hover:bg-black/40 text-white transition-all opacity-0 group-hover/card:opacity-100 shadow-lg">
            <MoreHorizontal class="w-4 h-4" />
          </button>
        </SongContextMenu>
      </div>

      <!-- 右上角收藏按钮 (Hover显示) -->
      <button @click.stop="toggleFavorite"
        class="absolute top-3 right-3 p-1.5 rounded-full backdrop-blur-md bg-black/20 hover:bg-black/40 text-white transition-all z-10"
        :class="song.isFavorited ? 'opacity-100' : 'opacity-0 group-hover/card:opacity-100 shadow-lg'">
        <Heart class="w-4 h-4 transition-colors"
          :class="song.isFavorited ? 'text-brand fill-brand' : 'text-white/90 hover:text-white'" />
      </button>

      <!-- 底部内嵌信息条 -->
      <div class="absolute bottom-0 inset-x-0 p-3 pointer-events-none flex flex-col justify-end text-left transition-all duration-300 z-10">
        <h3 class="text-white font-bold tracking-wide text-sm md:text-[15px] truncate drop-shadow-md group-hover/card:text-brand transition-colors pointer-events-auto flex items-center gap-1.5" :title="song.title">
          <span class="truncate">{{ song.title }}</span>
          <Crown v-if="song.isVip && showVipBadge" class="w-3 h-3 text-amber-400 fill-amber-400 shrink-0 translate-y-[0.5px]" />
        </h3>
        <p class="text-white/70 text-[11px] md:text-xs mt-0.5 truncate drop-shadow-sm pointer-events-auto font-serif italic">
          {{ song.artist || 'Unknown Artist' }}
        </p>
      </div>
    </div>
  </div>
</template>
