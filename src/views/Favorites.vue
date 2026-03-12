<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { 
  Heart, Play, Trash2, MoreHorizontal, Sparkles, 
  Music2, Clock, ListMusic, Share2
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { useFavoritesStore } from '@/stores/favorites'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import { useVirtualList } from '@vueuse/core'
import type { Song } from '@/api/types'

const playerStore = usePlayerStore()
const favoritesStore = useFavoritesStore()
const { currentThemeColor } = useDynamicTheme()

const isLoading = ref(true)

// --- Mock Data for empty state demo ---
const mockFavorites: Song[] = [
  { id: 'fav-1', title: '晴天', artist: '周杰伦', duration: 269, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745' },
  { id: 'fav-2', title: '夜曲', artist: '周杰伦', duration: 226, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1493225255756-d9584f8606e9' },
  { id: 'fav-3', title: '七里香', artist: '周杰伦', duration: 299, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1459749411177-042180ce673c' },
]

onMounted(() => {
  setTimeout(() => {
    isLoading.value = false
    // If store is empty, inject mock for demo
    if (favoritesStore.favoriteSongs.length === 0) {
      mockFavorites.forEach(s => favoritesStore.toggleFavorite(s))
    }
  }, 800)
})

const songs = computed(() => favoritesStore.favoriteSongs)

const { list: virtualSongs, containerProps, wrapperProps } = useVirtualList(
  songs,
  {
    itemHeight: 76, // Approximate height of each song row (includes padding/margin)
    overscan: 10
  }
)

const handlePlayAll = () => {
  if (songs.value.length > 0) {
    playerStore.playlist = [...songs.value]
    playerStore.play(songs.value[0])
  }
}

const handlePlaySong = (song: Song) => {
  playerStore.play(song)
}

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}
</script>

<template>
  <div class="relative min-h-full transition-all duration-1000">
    <!-- Contextual Background Sync (Sanctuary Glow) -->
    <div 
      class="fixed inset-0 pointer-events-none opacity-[0.05] transition-all duration-1000 blur-[150px]"
      :style="{ backgroundColor: currentThemeColor || '#FF0055' }"
    ></div>

    <div class="relative z-10 px-6 py-6 md:px-10 md:py-10 space-y-8">

      <!-- Premium Header Section -->
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-1000">
        <div class="space-y-4">
          <div class="flex items-center gap-2 text-brand font-mono text-[9px] tracking-[0.4em] uppercase">
            <Sparkles :size="12" />
            <span>Personal Sanctuary</span>
          </div>
          <div class="space-y-1">
            <h1 class="text-3xl md:text-5xl font-bold tracking-tight text-foreground font-sans">
              我的收藏 <span class="text-foreground/40 font-serif italic text-2xl md:text-3xl ml-2">Favorites</span>
            </h1>
            <p class="text-foreground/50 font-serif italic text-sm max-w-md">
              每一次心动，在这里都是永恒的旋律。
            </p>
          </div>
        </div>


        <div class="flex items-center gap-4">
          <button 
            @click="handlePlayAll"
            class="flex items-center gap-2.5 px-8 py-3 bg-brand text-primary-foreground rounded-full font-bold shadow-2xl shadow-brand/20 hover:scale-105 active:scale-95 transition-all text-sm"
          >
            <Play :size="18" fill="currentColor" />
            <span>全部播放</span>
          </button>
        </div>
      </div>

      <!-- Stats Bar -->
      <div class="flex items-center gap-8 py-4 border-y border-foreground/5 animate-in fade-in duration-1000 delay-200">
        <div class="space-y-0.5">
          <p class="text-[9px] uppercase tracking-widest text-foreground/40 font-bold">Total Songs / 曲目</p>
          <p class="text-xl font-bold font-mono">{{ songs.length }}</p>
        </div>
        <div class="w-px h-6 bg-foreground/5"></div>
        <div class="space-y-0.5">
          <p class="text-[9px] uppercase tracking-widest text-foreground/40 font-bold">Duration / 时长</p>
          <p class="text-xl font-bold font-mono">14:52</p>
        </div>
      </div>


      <!-- Main List Area -->
      <div v-if="isLoading" class="space-y-4">
        <div v-for="i in 5" :key="i" class="h-20 w-full bg-foreground/5 rounded-2xl animate-pulse"></div>
      </div>

      <div v-else-if="songs.length > 0" class="pb-24 h-[600px] w-full custom-scrollbar" v-bind="containerProps">
        <div v-bind="wrapperProps" class="space-y-1">
          <div 
            v-for="item in virtualSongs" 
            :key="item.data.id"
            class="group flex items-center gap-4 p-3 rounded-2xl hover:bg-foreground/[0.03] transition-all duration-500 relative animate-in fade-in slide-in-from-bottom-8"
            :style="{ animationDelay: `${(item.index % 15) * 60}ms` }"
          >

            <!-- Index / Play -->
            <div class="w-10 text-center text-xs font-mono text-foreground/40 group-hover:text-brand transition-colors">
              <span class="group-hover:hidden">{{ (item.index + 1).toString().padStart(2, '0') }}</span>
              <Play :size="16" class="hidden group-hover:inline-block mx-auto" fill="currentColor" @click="handlePlaySong(item.data)" />
            </div>

            <!-- Cover Art -->
            <div class="w-12 h-12 rounded-xl overflow-hidden shadow-2xl bg-foreground/5 group-hover:scale-105 transition-transform duration-700">
              <img :src="item.data.coverUrl" loading="lazy" class="w-full h-full object-cover" />
            </div>


            <!-- Info (Typo upgrade) -->
            <div class="flex-1 min-w-0">
              <h3 class="text-base font-bold truncate group-hover:text-brand transition-colors">
                {{ item.data.title }}
              </h3>
              <p class="text-xs text-foreground/50 font-serif italic mt-0.5 group-hover:text-foreground/70 transition-colors">
                {{ item.data.artist }}
              </p>
            </div>

            <!-- Album/Genre (Secondary) -->
            <div class="hidden lg:block w-48 truncate text-sm text-foreground/40 font-medium">
               Selected by Melora
            </div>

            <!-- Time -->
            <div class="hidden md:block font-mono text-xs text-foreground/40 group-hover:text-foreground/60 transition-colors">
              {{ formatDuration(item.data.duration) }}
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                @click="favoritesStore.removeFavorite(item.data.id)"
                class="p-2.5 text-brand hover:bg-brand/10 rounded-full transition-all"
                title="取消收藏"
              >
                <Heart :size="18" fill="currentColor" />
              </button>
              <button class="p-2.5 text-foreground/40 hover:text-foreground hover:bg-foreground/10 rounded-full transition-all">
                <ListMusic :size="18" />
              </button>
              <button class="p-2.5 text-foreground/40 hover:text-foreground hover:bg-foreground/10 rounded-full transition-all">
                <MoreHorizontal :size="18" />
              </button>
            </div>


            <!-- Full Card Click -->
            <div class="absolute inset-x-0 inset-y-0 cursor-pointer z-0" @click="handlePlaySong(item.data)"></div>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="flex flex-col items-center justify-center py-32 space-y-8 animate-in zoom-in-95 duration-1000">
        <div class="w-32 h-32 rounded-full bg-foreground/5 border border-foreground/10 flex items-center justify-center relative group">
          <Heart :size="48" class="text-foreground/40 group-hover:text-brand/60 group-hover:scale-125 transition-all duration-700" />
          <div class="absolute inset-0 rounded-full animate-ping bg-brand/5"></div>
        </div>
        <div class="text-center space-y-2">
          <h3 class="text-2xl font-bold text-foreground/80">心之所向，虚位以待</h3>
          <p class="text-foreground/30 max-w-xs mx-auto text-sm leading-relaxed">
            点击歌曲旁的小爱心，将它们保存在这个私人空间里。
          </p>
        </div>
        <button 
          @click="$router.push('/discovery')"
          class="px-8 py-3 rounded-full bg-foreground/5 border border-foreground/10 text-sm font-bold text-foreground/60 hover:text-foreground hover:bg-foreground/10 transition-all"
        >
          前往发现页
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.group:active {
  transform: scale(0.995);
  background-color: rgba(255, 255, 255, 0.08);
}

.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
</style>
