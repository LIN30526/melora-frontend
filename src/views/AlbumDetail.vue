<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Play, MoreHorizontal,
  ChevronLeft, Music, Disc, Crown
} from 'lucide-vue-next'
import { getSongsByAlbum } from '@/api/song'
import { Button } from '@/components/ui/button'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import type { Song } from '@/api/types'
import { toast } from 'vue-sonner'
import EmptyState from '@/components/EmptyState.vue'
import SongContextMenu from '@/components/SongContextMenu.vue'



const router = useRouter()
const playerStore = usePlayerStore()
const { getColorsOnly, setGlobalThemeFromImage, resetTheme } = useDynamicTheme()

const route = useRoute()
const albumName = computed(() => route.params.name as string)
const songs = ref<Song[]>([])
const isLoading = ref(true)
const albumCover = ref('')
const artistName = ref('')

const cardDominantColor = ref('rgba(120, 0, 255, 0.4)')
const cardAccentColor = ref('rgba(0, 120, 255, 0.3)')

const scrollY = ref(0)
const isStickyHeaderVisible = computed(() => scrollY.value > 400)

const handleScroll = () => {
  scrollY.value = window.scrollY
}

const fetchAlbumSongs = async () => {
  try {
    isLoading.value = true
    const res = await getSongsByAlbum(albumName.value)
    if (res.code === 200) {
      songs.value = res.data.records || []
      if (songs.value.length > 0) {
        albumCover.value = songs.value[0]?.coverUrl || ''
        artistName.value = songs.value[0]?.artist || ''
        setGlobalThemeFromImage(albumCover.value)
        try {
          const colors = await getColorsOnly(albumCover.value)
          cardDominantColor.value = colors.dominant || 'rgba(255, 255, 255, 0.05)'
          cardAccentColor.value = colors.accent || 'rgba(255, 255, 255, 0.05)'
        } catch (err) {
          console.warn('Album detail color extraction failed:', err)
        }
      }
    }
    } catch (err) {
      console.error('Failed to fetch album songs:', err)
    toast.error('获取专辑信息失败')
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  window.addEventListener('scroll', handleScroll)
  await fetchAlbumSongs()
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
</script>

<template>
  <div class="relative min-h-screen pb-24 -mt-6 font-sans">
    <!-- Sticky Condensed Header -->
    <div
      class="fixed top-0 left-0 right-0 h-16 bg-[#0E0A14]/80 backdrop-blur-2xl border-b border-white/5 z-50 px-6 flex items-center justify-between transition-all duration-300 pointer-events-none opacity-0 translate-y-[-10px]"
      :class="{ 'opacity-100 translate-y-0 pointer-events-auto': isStickyHeaderVisible }"
    >
      <div class="flex items-center gap-4 min-w-0">
        <img :src="albumCover || defaultCover" @error="onImageError" class="w-10 h-10 rounded-lg object-cover shadow-lg shrink-0" />
        <div class="flex flex-col min-w-0">
          <h2 class="text-sm font-bold text-foreground truncate">{{ albumName }}</h2>
          <span class="text-[10px] text-foreground/40 truncate">{{ artistName }}</span>
        </div>
      </div>

      <div class="flex items-center gap-4">
        <Button @click="handlePlayAll" class="rounded-full bg-brand h-9 px-6 text-xs gap-2">
          <Play class="w-3.5 h-3.5" fill="currentColor" />
          正在播放
        </Button>
      </div>
    </div>
    <!-- 1. 极简动态渐变背景 -->
    <div class="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div
          class="absolute -top-[10%] -left-[5%] w-[70%] h-[70%] rounded-full blur-[120px] opacity-20 transition-colors duration-1000"
          :style="{ backgroundColor: cardDominantColor }"
        ></div>
        <div
          class="absolute bottom-[10%] right-[0%] w-[50%] h-[50%] rounded-full blur-[100px] opacity-10 transition-colors duration-1000"
          :style="{ backgroundColor: 'var(--brand)' }"
        ></div>
    </div>

    <!-- 2. 内容层 -->
    <div class="px-8 pt-12 max-w-[1400px] mx-auto relative z-20">
      <!-- 返回导航 -->
      <button
        @click="goBack"
        class="group/back flex items-center gap-2 mb-12 text-foreground/30 hover:text-brand transition-all w-fit"
      >
         <div class="p-2 rounded-full border border-foreground/10 group-hover/back:border-brand/40 group-hover/back:bg-brand/5">
            <ChevronLeft class="w-4 h-4 transition-transform group-hover/back:-translate-x-0.5" />
         </div>
         <span class="text-xs font-bold tracking-widest uppercase">返回</span>
      </button>

      <!-- Album Text Header (Mini / Elegant) -->
      <div class="flex flex-col gap-10 mb-20 relative animate-in fade-in slide-in-from-left-6 duration-1000">
        <div class="flex flex-col gap-8 flex-1">
          <div class="space-y-6">
            <div class="flex items-center gap-3">
               <span class="px-3 py-1 bg-brand/10 border border-brand/20 rounded-full text-[10px] font-bold text-brand tracking-[0.2em] uppercase">专辑录制</span>
            </div>
            
            <h1 class="text-6xl md:text-8xl font-black text-foreground tracking-tight leading-tight flex flex-wrap items-center gap-x-8 gap-y-4">
              <span>{{ albumName }}</span>
              <div class="hidden md:block w-24 h-[1.5px] bg-brand/30"></div>
            </h1>

            <div class="flex items-center gap-8">
              <!-- Artist & Metadata -->
              <div @click="router.push(`/artist/${encodeURIComponent(artistName || '')}`)" class="flex items-center gap-4 group cursor-pointer">
                 <div class="w-10 h-10 rounded-full flex items-center justify-center bg-foreground/10 border border-foreground/10 group-hover:border-brand/40 transition-all">
                    <Disc class="w-5 h-5 text-foreground/40 group-hover:text-brand" />
                 </div>
                 <div class="flex flex-col">
                   <span class="text-[10px] uppercase font-black tracking-widest text-foreground/20 group-hover:text-brand/40">{{ songs.length }} TRACKS</span>
                   <span class="text-[15px] font-bold text-foreground/70 group-hover:text-brand transition-colors">{{ artistName }}</span>
                 </div>
              </div>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-5 mt-4">
            <Button @click="handlePlayAll" class="rounded-full bg-brand hover:scale-105 active:scale-95 text-primary-foreground px-12 h-14 gap-3 text-sm font-black shadow-2xl shadow-brand/30 transition-all overflow-hidden relative group/play">
              <Play class="w-5 h-5 relative z-10" fill="currentColor" />
              <span class="relative z-10">立即播放专辑</span>
              <div class="absolute inset-0 bg-white/10 translate-y-full group-hover/play:translate-y-0 transition-transform duration-300"></div>
            </Button>
          </div>
        </div>
      </div>

      <!-- Songs List Section -->
      <div v-if="isLoading" class="space-y-4">
        <div v-for="i in 5" :key="i" class="h-20 w-full bg-white/5 rounded-2xl animate-pulse"></div>
      </div>

      <div v-else-if="songs.length > 0" class="animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300">
        <div class="bg-foreground/[0.01] backdrop-blur-3xl rounded-[2.5rem] border border-white/5 p-3 md:p-6 shadow-2xl relative overflow-hidden">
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
              <div class="flex flex-col min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-[15px] font-bold text-foreground/90 truncate group-hover:text-brand transition-colors font-sans">{{ song.title }}</span>
                  <div v-if="song.isVip" class="flex items-center justify-center bg-yellow-400/10 border border-yellow-400/20 rounded-md px-1 py-0.5 shadow-[0_0_10px_rgba(255,215,0,0.1)] shrink-0">
                    <Crown class="w-2.5 h-2.5 text-[#FFD700] fill-[#FFD700] drop-shadow-[0_0_5px_rgba(255,215,0,0.6)]" />
                  </div>
                </div>
                <span @click.stop="router.push(`/artist/${encodeURIComponent(song.artist || '')}`)" class="text-[12px] text-foreground/30 truncate mt-1 font-serif italic hover:text-brand transition-colors cursor-pointer">{{ song.artist }}</span>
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
        title="专辑内容遗失"
        description="或许正在磁带的另一面，或许已经被时间尘封。在虚无中寻找旋律。"
        action-text="返回发现页"
        @action="router.push('/discovery')"
      />
    </div>
  </div>
</template>

<style scoped>
</style>
