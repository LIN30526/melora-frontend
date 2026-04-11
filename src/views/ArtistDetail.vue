<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 
  Play, Heart, MoreHorizontal, 
  ChevronLeft, Share2, Music, User, Mic2, Shuffle,
  X, Activity, Crown
} from 'lucide-vue-next'
import { getSongsByArtist, toggleFavoriteSong } from '@/api/song'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/stores/app'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import type { Song } from '@/api/types'
import { toast } from 'vue-sonner'
import EmptyState from '@/components/EmptyState.vue'
import SongContextMenu from '@/components/SongContextMenu.vue'

const appStore = useAppStore()
const route = useRoute()
const router = useRouter()
const playerStore = usePlayerStore()
const { getColorsOnly, setGlobalThemeFromImage, resetTheme } = useDynamicTheme()

const artistName = computed(() => route.params.name as string)
const songs = ref<Song[]>([])
const isLoading = ref(true)
const artistCover = ref('')

const cardDominantColor = ref('rgba(255, 0, 120, 0.4)')
const cardAccentColor = ref('rgba(120, 0, 255, 0.3)')

const scrollY = ref(0)
const isStickyHeaderVisible = computed(() => scrollY.value > 400)

const handleScroll = () => {
  scrollY.value = window.scrollY
}

const fetchArtistSongs = async () => {
  try {
    isLoading.value = true
    const res = await getSongsByArtist(artistName.value)
    if (res.code === 200) {
      // MyBatis Plus 的 Page 对象数据在 records 字段
      songs.value = res.data.records || []
      
      if (songs.value.length > 0) {
        artistCover.value = songs.value[0]?.coverUrl || ''
        setGlobalThemeFromImage(artistCover.value)
        try {
          const colors = await getColorsOnly(artistCover.value)
          cardDominantColor.value = colors.dominant || 'rgba(255, 0, 120, 0.4)'
          cardAccentColor.value = colors.accent || 'rgba(20, 10, 30, 0.8)'
        } catch (err) {
          console.warn('Artist detail color extraction failed:', err)
        }
      }
    }
  } catch (err) {
    console.error('Failed to fetch artist songs:', err)
    toast.error('获取歌手信息失败')
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  window.addEventListener('scroll', handleScroll)
  await fetchArtistSongs()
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
    playerStore.setPlaylist(songs.value)
    playerStore.play(songs.value[0])
  }
}

const handleShuffle = () => {
  if (songs.value.length > 0) {
    const shuffled = [...songs.value].sort(() => Math.random() - 0.5)
    playerStore.setPlaylist(shuffled)
    playerStore.play(shuffled[0])
  }
}

const handlePlaySong = (song: Song) => {
  playerStore.setPlaylist(songs.value)
  playerStore.play(song)
}

const goBack = () => {
  router.back()
}

const defaultCover = '/default-cover.svg'
const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}

const totalDuration = computed(() => {
  const totalSeconds = songs.value.reduce((acc, song) => acc + song.duration, 0)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  return hours > 0 ? `${hours} 小时 ${minutes} 分钟` : `${minutes} 分钟`
})

</script>

<template>
  <div class="relative min-h-screen pb-24 -mt-6 font-sans">
    <!-- Sticky Condensed Header -->
    <div 
      class="fixed top-0 left-0 right-0 h-16 bg-[#0E0A14]/80 backdrop-blur-2xl border-b border-white/5 z-50 px-6 flex items-center justify-between transition-all duration-300 pointer-events-none opacity-0 translate-y-[-10px]"
      :class="{ 'opacity-100 translate-y-0 pointer-events-auto': isStickyHeaderVisible }"
    >
      <div class="flex items-center gap-4 min-w-0">
        <div class="flex flex-col min-w-0">
          <h2 class="text-sm font-black text-foreground tracking-tight flex items-center gap-3">
            <span class="w-1 h-1 rounded-full bg-brand animate-pulse"></span>
            {{ artistName }}
          </h2>
        </div>
      </div>
      
      <div class="flex items-center gap-4">
        <Button @click="handlePlayAll" class="rounded-full bg-brand h-9 px-6 text-xs gap-2 font-black">
          <Play class="w-3.5 h-3.5" fill="currentColor" />
          歌手精选
        </Button>
      </div>
    </div>

    <!-- 1. 动态朦胧背景 (Atmospheric Background) -->
    <div class="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      <div 
        class="absolute inset-0 bg-cover bg-center bg-no-repeat transition-all duration-1000 scale-110 blur-[80px] opacity-40 group-hover/detail:scale-100"
        :style="{ backgroundImage: `url(${artistCover || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=1000'})` }"
      ></div>
      <div class="absolute inset-0 bg-gradient-to-b from-background via-background/80 to-background"></div>
    </div>

    <!-- 2. 内容层 (Content Layer) -->
    <div class="relative z-10 w-full flex flex-col px-8 pt-12 max-w-[1400px] mx-auto">
      <!-- 导航返回 -->
      <button 
        @click="router.back()" 
        class="group/back flex items-center gap-2 mb-8 text-foreground/30 hover:text-brand transition-all w-fit pt-4"
      >
         <div class="p-2 rounded-full border border-foreground/10 group-hover/back:border-brand/40 group-hover/back:bg-brand/5">
            <X class="w-4 h-4" />
         </div>
         <span class="text-xs font-bold tracking-widest uppercase">返回</span>
      </button>

      <!-- Artist Profile Header (Text Only - Modern Layout) -->
      <div class="flex flex-col gap-6 mb-16 relative animate-in fade-in slide-in-from-left-6 duration-1000">
        <!-- Artist Info -->
        <div class="flex flex-col gap-8 flex-1 pb-4 pt-12">
          <div class="space-y-6">
            <div class="flex items-center gap-3">
               <span class="px-3 py-1 bg-brand/10 border border-brand/20 rounded-full text-[10px] font-bold text-brand tracking-[0.2em] uppercase">歌手档案</span>
            </div>
            <h1 class="text-6xl md:text-8xl font-black text-foreground tracking-tight leading-tight drop-shadow-sm flex flex-wrap items-center gap-x-8 gap-y-4">
              <span>{{ artistName }}</span>
              <div class="hidden md:block w-32 h-[2px] bg-brand/30"></div>
            </h1>
            <div class="flex items-center gap-8 text-foreground/50 text-sm font-bold">
                <div class="flex items-center gap-2">
                  <Music class="w-4 h-4 text-brand" />
                  <span>{{ songs.length }} 首精选曲目</span>
                </div>
                <div class="flex items-center gap-2">
                  <Activity class="w-4 h-4 text-brand" />
                  <span>约 {{ totalDuration }} 播放时长</span>
                </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-5 mt-4">
            <Button @click="handlePlayAll" class="rounded-full bg-brand hover:scale-105 active:scale-95 text-primary-foreground px-10 h-14 gap-3 text-sm font-black shadow-2xl shadow-brand/30 transition-all">
              <Play class="w-5 h-5" fill="currentColor" />
              播放精选
            </Button>
          </div>
        </div>
      </div>

      <!-- Songs List Section -->
      <div v-if="isLoading" class="space-y-4">
        <div v-for="i in 6" :key="i" class="h-20 w-full bg-white/5 rounded-2xl animate-pulse"></div>
      </div>

      <div v-else-if="songs.length > 0" class="animate-in fade-in slide-in-from-top-4 duration-1000 delay-300">
        <div class="flex items-center justify-between mb-8 px-4">
          <h2 class="text-xl font-black text-foreground tracking-tight flex items-center gap-3">
             精选作品
             <span class="w-12 h-[1px] bg-brand/30"></span>
          </h2>
        </div>

        <div class="flex flex-col gap-1 bg-foreground/[0.01] backdrop-blur-3xl rounded-[2.5rem] border border-white/5 p-3 md:p-6 shadow-2xl">
           <div 
            v-for="(song, index) in songs" 
            :key="song.id"
            @dblclick="handlePlaySong(song)"
            class="group flex items-center gap-6 px-6 py-5 rounded-2xl hover:bg-white/5 transition-all duration-300 cursor-default"
          >
            <!-- Index / Play -->
            <div class="w-8 text-center shrink-0">
              <span class="text-xs font-mono text-foreground/20 group-hover:hidden transition-opacity">{{ (index + 1).toString().padStart(2, '0') }}</span>
              <Play 
                class="w-4 h-4 text-brand hidden group-hover:block mx-auto cursor-pointer" 
                fill="currentColor"
                @click="handlePlaySong(song)"
              />
            </div>

            <!-- Info -->
            <div class="flex items-center gap-5 flex-1 min-w-0">
              <div @click.stop="handlePlaySong(song)" class="relative w-12 h-12 rounded-xl overflow-hidden shadow-lg bg-foreground/5 cursor-pointer group-hover:scale-105 transition-transform duration-500">
                <img :src="song.coverUrl || defaultCover" @error="onImageError" loading="lazy" class="w-full h-full object-cover" />
                <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                   <Play class="w-4 h-4 text-white" fill="currentColor" />
                </div>
              </div>
              <div class="flex flex-col min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-[15px] font-bold text-foreground/90 truncate group-hover:text-brand transition-colors font-sans">{{ song.title }}</span>
                  <div v-if="song.isVip" class="flex items-center justify-center bg-yellow-400/10 border border-yellow-400/20 rounded-md px-1 py-0.5 shadow-[0_0_10px_rgba(255,215,0,0.1)] shrink-0">
                    <Crown class="w-2.5 h-2.5 text-[#FFD700] fill-[#FFD700] drop-shadow-[0_0_5px_rgba(255,215,0,0.6)]" />
                  </div>
                </div>
                <span class="text-[12px] text-foreground/30 truncate mt-1 font-serif italic">{{ song.album }}</span>
              </div>
            </div>

            <!-- Time & Tools -->
            <div class="flex items-center gap-8">
              <span class="text-[12px] font-mono text-foreground/20 group-hover:text-foreground/40 transition-colors">{{ formatDuration(song.duration) }}</span>
              
              <SongContextMenu :song="song">
                <button class="opacity-0 group-hover:opacity-100 p-2 text-foreground/20 hover:text-foreground transition-all">
                  <MoreHorizontal :size="18" />
                </button>
              </SongContextMenu>
            </div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <EmptyState 
        v-else 
        :icon="Music" 
        title="资料库暂无该歌手作品" 
        description="或许这又是一个被埋没的灵魂，等待着我们的发现。保持好奇，音符无处不在。" 
        action-text="返回发现页"
        @action="router.push('/discovery')"
      />
    </div>
  </div>
</template>

<style scoped>
.shadow-brand {
  box-shadow: 0 0 40px -10px var(--brand-glow, rgba(255, 0, 120, 0.4));
}
</style>
