<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 
  Wind, SlidersHorizontal, ArrowRight, 
  AlertCircle, Play, Heart, Download, Plus, MoreHorizontal 
} from 'lucide-vue-next'
import FilterTray from '@/components/FilterTray.vue'
import { useAppStore } from '@/stores/app'
import { usePlayerStore } from '@/stores/player'
import { search, advancedSearch } from '@/api/search'
import { toggleFavoriteSong } from '@/api/song'
import PlaylistCard from '@/components/PlaylistCard.vue'
import SongContextMenu from '@/components/SongContextMenu.vue'
import { toast } from 'vue-sonner'
import type { Song } from '@/api/types'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const playerStore = usePlayerStore()

const searchQuery = ref((route.query.q as string) || '周杰伦') 
const isSearching = ref(false)
const showFilters = ref(false)
const activeTab = ref('songs')
const songResults = ref<Song[]>([])
const playlistResults = ref<any[]>([])

const activeFilters = ref<{ genre?: string, bpmMin: number, bpmMax: number }>({
  bpmMin: 60,
  bpmMax: 180
})

const handleFilterChange = (filters: { genre?: string, bpmMin: number, bpmMax: number }) => {
  activeFilters.value = filters
  performSearch(searchQuery.value)
}

const tabs = [
  { id: 'songs', label: '歌曲' },
  { id: 'videos', label: '视频' },
  { id: 'albums', label: '专辑' },
  { id: 'playlists', label: '歌单' },
  { id: 'lyrics', label: '歌词' },
  { id: 'artists', label: '歌手' }
]

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const performSearch = async (query: string) => {
  if (!query.trim() && !showFilters.value) {
    songResults.value = []
    playlistResults.value = []
    return
  }
  
  if (query.trim()) {
    appStore.addSearchHistory(query)
  }
  
  isSearching.value = true
  try {
    let res;
    const isAdvanced = showFilters.value && (
      activeFilters.value.genre || 
      activeFilters.value.bpmMin !== 60 || 
      activeFilters.value.bpmMax !== 180
    );

    if (isAdvanced) {
      res = await advancedSearch({
        genre: activeFilters.value.genre,
        bpmMin: activeFilters.value.bpmMin,
        bpmMax: activeFilters.value.bpmMax,
        page: 1,
        size: 20
      })
    } else {
      let type: 'song' | 'playlist' | 'all' = 'song'
      if (activeTab.value === 'playlists') type = 'playlist'
      if (activeTab.value === 'all') type = 'all'

      res = await search({
        q: query || '周杰伦',
        type: type,
        page: 1,
        limit: 20
      })
    }
    
    if (res.code === 200 && res.data) {
      songResults.value = res.data.songs?.list || []
      playlistResults.value = res.data.playlists?.list || []
    }
  } catch (err: any) {
    console.error('Search failed:', err)
    toast.error('搜索请求失败')
    songResults.value = []
    playlistResults.value = []
  } finally {
    isSearching.value = false
  }
  
  if (query.trim() && route.query.q !== query) {
    router.replace({ path: '/search', query: { q: query } })
  }
}

const handleToggleFavorite = async (song: Song) => {
  try {
    const res = await toggleFavoriteSong(song.id)
    if (res.code === 200) {
      song.isFavorited = !song.isFavorited
      toast.success(song.isFavorited ? '已收藏' : '已取消收藏')
    }
  } catch (err) {
    toast.error('操作失败')
  }
}

const handlePlaySong = (song: Song) => {
  playerStore.playWithContext(song)
}

const vibeBubbles = [
  "Midnight Lofi", "Cyberpunk Techno", "Ethereal Ambient", "Chinese R&B", "Future Bass", "Cinematic Epic"
]

onMounted(() => {
  if (searchQuery.value) {
    performSearch(searchQuery.value)
  }
})

watch(() => activeTab.value, () => {
  performSearch(searchQuery.value)
})

watch(() => route.query.q, (newQ) => {
  if (newQ !== searchQuery.value) {
    searchQuery.value = (newQ as string) || ''
    performSearch(searchQuery.value)
  }
})
</script>

<template>
  <div class="w-full flex flex-col gap-6 pb-20 font-sans">
    <!-- Header Area -->
    <div class="flex flex-col gap-8 pt-4">
      <!-- Artist Profile & Banner (Contextual) -->
      <div v-if="searchQuery === '周杰伦' && songResults.length > 0" class="flex items-center justify-between gap-8 animate-in fade-in slide-in-from-top-4 duration-1000">
        <div class="flex items-center gap-6">
          <div class="w-20 h-20 rounded-full overflow-hidden border-2 border-foreground/10 shadow-2xl hover:scale-105 transition-transform duration-500">
            <img src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200" alt="Artist" class="w-full h-full object-cover" />
          </div>
          <div class="flex flex-col gap-1">
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-black text-foreground">歌手：周杰伦</h1>
              <ArrowRight class="w-4 h-4 text-brand" />
            </div>
            <div class="flex items-center gap-4 text-[12px] text-foreground/40 font-medium">
              <span>单曲：998+</span>
              <span>专辑：43</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tabs Navigation -->
      <div class="flex items-center justify-between border-b border-foreground/5">
        <div class="flex items-center gap-10">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            @click="activeTab = tab.id"
            class="pb-4 text-[13px] font-bold transition-all relative"
            :class="activeTab === tab.id ? 'text-foreground' : 'text-foreground/40 hover:text-foreground/70'"
          >
            {{ tab.label }}
            <div v-if="activeTab === tab.id" class="absolute bottom-0 left-0 right-0 h-0.5 bg-brand animate-in fade-in zoom-in-y-0 duration-300"></div>
          </button>
        </div>
      </div>

      <!-- Action Buttons -->
      <div v-if="songResults.length > 0 || playlistResults.length > 0 || isSearching" class="flex items-center gap-4">
        <button 
          v-if="songResults.length > 0"
          @click="playerStore.setPlaylist(songResults); playerStore.play(songResults[0])"
          class="flex items-center gap-2 px-8 py-2.5 rounded-full bg-brand text-primary-foreground text-[13px] font-black hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand/20"
        >
          <Play class="w-4 h-4" fill="currentColor" />
          <span>随心播放</span>
        </button>
        <button 
          @click="showFilters = !showFilters"
          class="flex items-center gap-2 px-6 py-2.5 rounded-full transition-all text-[12px] font-bold border border-foreground/5 hover:bg-foreground/5"
          :class="showFilters ? 'bg-brand/10 text-brand border-brand/20' : 'bg-transparent text-foreground/60'"
        >
          <SlidersHorizontal class="w-3.5 h-3.5" />
          <span>深度筛选</span>
        </button>
      </div>

      <!-- Advanced Filter Tray -->
      <div v-if="showFilters" class="w-full animate-in slide-in-from-top-4 duration-1000">
        <FilterTray @change="handleFilterChange" />
      </div>

      <!-- Welcome / Suggestions Area -->
      <div v-if="songResults.length === 0 && playlistResults.length === 0 && !isSearching && !searchQuery" class="flex flex-col items-center text-center gap-12 py-[15vh]">
        <div class="space-y-4">
          <h1 class="text-4xl font-black text-foreground tracking-tight">探索与发现</h1>
          <p class="text-foreground/40 max-w-sm text-sm leading-relaxed font-serif italic">
            每一次搜索，都是与灵魂旋律的一次重逢。
          </p>
        </div>

        <div class="flex flex-wrap justify-center gap-3 max-w-xl px-4">
          <button
            v-for="vibe in vibeBubbles"
            :key="vibe"
            @click="searchQuery = vibe; performSearch(vibe)"
            class="px-6 py-3 rounded-2xl bg-foreground/[0.03] border border-foreground/5 hover:border-brand/30 hover:bg-brand/5 text-[12px] font-bold text-foreground/50 hover:text-brand transition-all hover:scale-105"
          >
            # {{ vibe }}
          </button>
        </div>
      </div>
    </div>

    <!-- Results Area -->
    <div v-if="isSearching" class="w-full space-y-4 pt-4">
      <div v-for="i in 8" :key="i" class="h-16 w-full animate-pulse bg-foreground/5 rounded-2xl"></div>
    </div>

    <!-- Song Results List -->
    <div v-else-if="activeTab === 'songs' && songResults.length > 0" class="w-full flex flex-col pt-4">
      <div class="flex flex-col gap-1">
        <div 
          v-for="song in songResults" 
          :key="song.id"
          @dblclick="handlePlaySong(song)"
          class="group grid grid-cols-[2.5fr_1fr_1.5fr_140px] gap-6 items-center px-6 py-4 rounded-2xl hover:bg-foreground/[0.03] transition-all duration-300 cursor-default animate-in fade-in"
        >
          <!-- Song Info -->
          <div class="flex items-center gap-4 min-w-0">
            <div @click.stop="handlePlaySong(song)" class="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-foreground/5 shadow-lg cursor-pointer">
              <img :src="song.coverUrl" :alt="song.title" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" loading="lazy" />
              <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                 <Play class="w-5 h-5 text-white" fill="currentColor" />
              </div>
            </div>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-[15px] font-black text-foreground/90 truncate group-hover:text-brand transition-colors font-sans">{{ song.title }}</span>
              </div>
               <span class="text-[12px] text-foreground/30 truncate mt-0.5 font-serif italic group-hover:text-foreground/50 transition-colors">{{ song.artist }}</span>
            </div>
          </div>

          <!-- Interaction -->
          <div class="flex justify-center">
            <button @click.stop="handleToggleFavorite(song)" class="text-foreground/10 hover:text-brand transition-colors">
              <Heart :size="18" :fill="song.isFavorited ? 'currentColor' : 'none'" :class="song.isFavorited ? 'text-brand' : ''" />
            </button>
          </div>

          <!-- Album -->
          <div class="min-w-0">
            <span class="text-[12px] text-foreground/30 truncate group-hover:text-foreground/60 transition-colors font-serif italic">{{ song.album }}</span>
          </div>

          <!-- Duration & Actions -->
          <div class="flex items-center justify-end gap-5 text-right">
            <span class="text-[12px] font-mono text-foreground/20 group-hover:text-foreground/40 transition-colors">{{ formatDuration(song.duration) }}</span>
            <div class="flex items-center opacity-0 group-hover:opacity-100 transition-all">
               <SongContextMenu :song="song">
                <button class="p-2 text-foreground/20 hover:text-foreground transition-all">
                  <MoreHorizontal :size="18" />
                </button>
               </SongContextMenu>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Playlist Results Grid -->
    <div v-else-if="activeTab === 'playlists' && playlistResults.length > 0" class="w-full pt-4">
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-8">
        <PlaylistCard 
          v-for="playlist in playlistResults" 
          :key="playlist.id" 
          :playlist="playlist" 
        />
      </div>
    </div>

    <!-- Empty State -->
    <div 
      v-else-if="searchQuery && !isSearching" 
      class="w-full flex-1 flex flex-col items-center justify-center py-20"
    >
      <EmptyState 
        :icon="Wind" 
        title="未找到匹配的结果" 
        description="尝试调整搜索词，或使用 AI 引擎生成一段新的氛围。" 
        action-text="清除搜索"
        @action="searchQuery = ''; songResults = []; playlistResults = []"
      />
    </div>
  </div>
</template>

<style scoped>
.glass-card {
  background: rgba(18, 12, 26, 0.7);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
}

/* Performance optimization */
.group {
  will-change: background-color;
  contain: layout style paint;
}

img {
  content-visibility: auto;
  transform: translateZ(0);
}
</style>
