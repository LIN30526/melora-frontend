<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 
  Play, Heart, MoreHorizontal, Plus, Clock3, Shuffle, 
  ChevronLeft, Share2, Download, ListMusic
} from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import type { Song, Playlist } from '@/api/types'

const route = useRoute()
const router = useRouter()
const playerStore = usePlayerStore()
const { getColorsOnly, setGlobalThemeFromImage, resetTheme } = useDynamicTheme()

const cardDominantColor = ref('rgba(255, 0, 120, 0.4)')
const cardAccentColor = ref('rgba(0, 120, 255, 0.3)')

const playlist = ref<Playlist>({
  id: route.params.id as string,
  name: '周杰伦经典合集',
  description: '收录了周杰伦从《JAY》到《最伟大的作品》的所有精选曲目，华语流行巅峰。这不仅仅是一张歌单，更是属于一代人的青春记忆。',
  coverUrl: 'https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=1000&auto=format&fit=crop',
  songs: []
})

const mockSongs: Song[] = [
  { id: '1', title: '晴天', artist: '周杰伦', duration: 269, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17' },
  { id: '2', title: '青花瓷', artist: '周杰伦', duration: 239, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f' },
  { id: '3', title: '爱你没差', artist: '周杰伦', duration: 280, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe' },
  { id: '4', title: '稻香', artist: '周杰伦', duration: 223, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1534732806146-b3bf32171b48' },
  { id: '5', title: '七里香', artist: '周杰伦', duration: 299, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1459749411177-042180ce673c' },
  { id: '6', title: '搁浅', artist: '周杰伦', duration: 240, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1453090927415-5f45085b65c0' },
  { id: '7', title: '花海', artist: '周杰伦', duration: 264, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1496293455970-f8581aae0e3c' }
]

const songs = ref<Song[]>(mockSongs)
const scrollY = ref(0)
const isStickyHeaderVisible = computed(() => scrollY.value > 400)

const handleScroll = () => {
  scrollY.value = window.scrollY
}

onMounted(async () => {
  window.addEventListener('scroll', handleScroll)
  if (playlist.value.coverUrl) {
    setGlobalThemeFromImage(playlist.value.coverUrl)
    try {
      const colors = await getColorsOnly(playlist.value.coverUrl)
      cardDominantColor.value = colors.dominant || 'rgba(255, 255, 255, 0.05)'
      cardAccentColor.value = colors.accent || 'rgba(255, 255, 255, 0.05)'
    } catch (err) {
      console.warn('Playlist detail color extraction failed:', err)
    }
  }
  // 滚动到顶部
  window.scrollTo(0, 0)
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  resetTheme()
})

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const handlePlayAll = () => {
  if (songs.value.length > 0) {
    playerStore.playlist = [...songs.value]
    playerStore.play(songs.value[0])
  }
}

const handlePlaySong = (song: Song) => {
  // 播放单曲时，也将当前歌单设置为播放队列，以便切歌
  if (playerStore.playlist !== songs.value) {
    playerStore.playlist = [...songs.value]
  }
  playerStore.play(song)
}

const goBack = () => {
  router.back()
}

const isLiked = ref(false)
const handleLike = () => {
  isLiked.value = !isLiked.value
  // 这里未来对接点赞 API
}

const handleShare = () => {
  // 模拟分享逻辑
  alert('分享链接已复制到剪贴板')
}

const handleMore = () => {
  // 模拟更多操作逻辑
  console.log('更多操作：编辑、删除、下载等')
}
</script>

<template>
  <div class="relative min-h-screen pb-24 -mt-6">
    <!-- Sticky Condensed Header -->
    <div 
      class="fixed top-0 left-0 right-0 h-16 bg-[#0E0A14]/80 backdrop-blur-2xl border-b border-foreground/5 z-50 px-6 flex items-center justify-between transition-all duration-300 pointer-events-none opacity-0 translate-y-[-10px]"
      :class="{ 'opacity-100 translate-y-0 pointer-events-auto': isStickyHeaderVisible }"
    >
      <div class="flex items-center gap-4 min-w-0">
        <img :src="playlist.coverUrl" class="w-10 h-10 rounded-lg object-cover shadow-lg" />
        <div class="flex flex-col min-w-0">
          <h2 class="text-sm font-bold text-foreground truncate">{{ playlist.name }}</h2>
          <span class="text-[10px] text-foreground/40 font-bold tracking-widest uppercase">Playlist</span>
        </div>
      </div>
      
      <div class="flex items-center gap-4">
        <Button @click="handlePlayAll" class="rounded-full bg-brand h-9 px-6 text-xs gap-2">
          <Play class="w-3.5 h-3.5" fill="currentColor" />
          播放全部
        </Button>
      </div>
    </div>

    <!-- Main Content Area (Left Aligned) -->
    <div class="px-8 pt-12 max-w-[1400px] relative z-20">
      <!-- Minimal Back Button -->
      <button 
        @click="goBack"
        class="mb-6 flex items-center gap-2 text-foreground/30 hover:text-foreground transition-colors group"
      >
        <ChevronLeft class="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span class="text-[10px] font-black uppercase tracking-[0.3em]">Back</span>
      </button>

      <!-- Clean Header -->
      <div class="flex flex-col md:flex-row gap-10 md:items-end mb-12 relative">
        <!-- Cover Art -->
        <div class="shrink-0">
          <div class="w-52 h-52 md:w-56 md:h-56 rounded-3xl overflow-hidden shadow-2xl">
            <img :src="playlist.coverUrl" :alt="playlist.name" class="w-full h-full object-cover" />
          </div>
        </div>

        <!-- Info -->
        <div class="flex flex-col gap-5 flex-1 pb-2">
          <div class="space-y-3">
            <h1 class="text-3xl md:text-5xl font-black text-foreground tracking-tight leading-tight font-sans">
              {{ playlist.name }}
            </h1>
            <p class="text-foreground/40 text-xs md:text-sm max-w-2xl leading-relaxed font-serif italic">
              {{ playlist.description }}
            </p>

          </div>

          <!-- Actions & Stats -->
          <div class="flex items-center gap-5">
            <Button @click="handlePlayAll" class="rounded-full bg-brand hover:scale-105 active:scale-95 text-primary-foreground px-8 h-12 gap-3 text-sm font-black shadow-lg transition-all">
              <Play class="w-4 h-4" fill="currentColor" />
              播放全部
            </Button>
            
            <div class="flex items-center gap-2">
              <button 
                @click="handleLike"
                class="w-12 h-12 rounded-full flex items-center justify-center hover:bg-foreground/5 transition-all"
                :class="isLiked ? 'text-brand' : 'text-foreground/30 hover:text-foreground'"
              >
                <Heart class="w-5 h-5" :fill="isLiked ? 'currentColor' : 'none'" />
              </button>
              <button 
                @click="handleShare"
                class="w-12 h-12 rounded-full flex items-center justify-center hover:bg-foreground/5 text-foreground/30 hover:text-foreground transition-all"
              >
                <Share2 class="w-5 h-5" />
              </button>
              <button 
                @click="handleMore"
                class="w-12 h-12 rounded-full flex items-center justify-center hover:bg-foreground/5 text-foreground/30 hover:text-brand transition-all"
              >
                <MoreHorizontal class="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Heavy Frosted Glass Content Container -->
      <div class="bg-foreground/[0.05] backdrop-blur-[120px] rounded-[2rem] border border-foreground/10 p-4 md:p-6 mb-20 shadow-[0_32px_128px_rgba(0,0,0,0.8)] relative overflow-hidden group/glass">
        <!-- Shine Effect -->
        <div class="absolute inset-0 bg-gradient-to-tr from-white/[0.02] to-transparent pointer-events-none"></div>
        <!-- Subtle Top Highlight -->
        <div class="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
        
        <div class="flex flex-col gap-1">
          <div 
            v-for="(song, index) in songs" 
            :key="song.id"
            @dblclick="handlePlaySong(song)"
            class="group flex items-center gap-6 px-6 py-4 rounded-2xl hover:bg-foreground/[0.03] transition-all duration-300 cursor-default"
          >
            <!-- Index / Play -->
            <div class="w-8 text-center shrink-0">
              <span class="text-xs font-mono text-foreground/10 group-hover:hidden transition-opacity">{{ (index + 1).toString().padStart(2, '0') }}</span>
              <Play 
                class="w-4 h-4 text-brand hidden group-hover:block mx-auto cursor-pointer" 
                fill="currentColor"
                @click="handlePlaySong(song)"
              />
            </div>

            <!-- Info -->
            <div class="flex items-center gap-5 flex-1 min-w-0">
              <div class="relative w-12 h-12 rounded-xl overflow-hidden shadow-lg bg-foreground/5">
                <img :src="song.coverUrl" loading="lazy" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
              </div>
              <div class="flex flex-col min-w-0">
                <span class="text-[15px] font-bold text-foreground/90 truncate group-hover:text-brand transition-colors font-sans">{{ song.title }}</span>
                <span class="text-[12px] text-foreground/30 truncate mt-0.5 font-serif italic group-hover:text-foreground/50 transition-colors">{{ song.artist }}</span>
              </div>

            </div>

            <!-- Album -->
            <span class="hidden lg:block text-[12px] text-foreground/10 w-48 truncate group-hover:text-foreground/30 transition-colors font-medium">《周杰伦精选集》</span>

            <!-- Time & Tools -->
            <div class="flex items-center gap-8">
              <span class="text-[12px] font-mono text-foreground/10 group-hover:text-foreground/40 transition-colors">{{ formatDuration(song.duration) }}</span>
              <button class="opacity-0 group-hover:opacity-100 p-1 text-foreground/20 hover:text-foreground transition-all">
                <MoreHorizontal :size="16" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
</style>
