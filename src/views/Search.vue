<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { 
  Search as SearchIcon, Sparkles, Wind, SlidersHorizontal, ArrowRight, Music2, 
  AlertCircle, Play, Heart, Download, Plus, MoreHorizontal, Clock3 
} from 'lucide-vue-next'
import FilterTray from '@/components/FilterTray.vue'
import { useAppStore } from '@/stores/app'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()

const searchQuery = ref((route.query.q as string) || '周杰伦') // Default for demo if none
const isSearching = ref(false)
const showFilters = ref(false)
const activeTab = ref('songs')
const results = ref<any[]>([])

const tabs = [
  { id: 'songs', label: '歌曲' },
  { id: 'videos', label: '视频' },
  { id: 'albums', label: '专辑' },
  { id: 'playlists', label: '歌单' },
  { id: 'lyrics', label: '歌词' },
  { id: 'artists', label: '歌手' }
]

// 模拟数据生成 (基于用户提供的图二：周杰伦)
const mockSongs = [
  { id: 1, title: '晴天', artist: '周杰伦', album: '叶惠美', coverUrl: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17', duration: 269, isVip: true, isHq: true, musicUrl: '' },
  { id: 2, title: '青花瓷', artist: '周杰伦', album: '我很忙', coverUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f', duration: 239, isVip: true, isHq: true, musicUrl: '' },
  { id: 3, title: '爱你没差', artist: '周杰伦', album: '十二新作', coverUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe', duration: 280, isVip: true, isHq: true, musicUrl: '' },
  { id: 4, title: '稻香', artist: '周杰伦', album: '魔杰座', coverUrl: 'https://images.unsplash.com/photo-1534732806146-b3bf32171b48', duration: 223, isVip: true, isHq: true, musicUrl: '' },
  { id: 5, title: '七里香', artist: '周杰伦', album: '七里香', coverUrl: 'https://images.unsplash.com/photo-1459749411177-042180ce673c', duration: 299, isVip: true, isHq: true, musicUrl: '' },
  { id: 6, title: '雨下一整晚', artist: '周杰伦', album: '跨时代', coverUrl: 'https://images.unsplash.com/photo-1493225255756-d9584f8606e9', duration: 256, isVip: true, isHq: true, musicUrl: '' },
  { id: 7, title: '枫', artist: '周杰伦', album: '十一月的萧邦', coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745', duration: 275, isVip: true, isHq: true, musicUrl: '' },
  { id: 8, title: '明明就', artist: '周杰伦', album: '十二新作', coverUrl: 'https://images.unsplash.com/photo-1514525253344-99a312f5a09c', duration: 260, isVip: true, isHq: true, musicUrl: '' },
  { id: 9, title: '搁浅', artist: '周杰伦', album: '七里香', coverUrl: 'https://images.unsplash.com/photo-1453090927415-5f45085b65c0', duration: 240, isVip: true, isHq: true, musicUrl: '' },
  { id: 10, title: '花海', artist: '周杰伦', album: '魔杰座', coverUrl: 'https://images.unsplash.com/photo-1496293455970-f8581aae0e3c', duration: 264, isVip: true, isHq: true, musicUrl: '' }
]


const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

const performSearch = async (query: string) => {
  if (!query.trim()) {
    results.value = []
    return
  }
  
  // 保存到搜索历史
  appStore.addSearchHistory(query)
  
  isSearching.value = true
  // 模拟搜索延迟
  await new Promise(r => setTimeout(r, 1200))
  
  // 模拟结果
  results.value = [...mockSongs].sort(() => Math.random() - 0.5)
  isSearching.value = false
  
  // 更新 URL 且不刷新页面
  if (route.query.q !== query) {
    router.replace({ path: '/search', query: { q: query } })
  }
}

const handleInputSearch = () => {
  performSearch(searchQuery.value)
}

const vibeBubbles = [
  "Midnight Lofi", "Cyberpunk Techno", "Ethereal Ambient", "Chinese R&B", "Future Bass", "Cinematic Epic"
]

onMounted(() => {
  if (searchQuery.value) {
    performSearch(searchQuery.value)
  }
})

watch(() => route.query.q, (newQ) => {
  if (newQ !== searchQuery.value) {
    searchQuery.value = (newQ as string) || ''
    performSearch(searchQuery.value)
  }
})
</script>

<template>
  <div class="w-full flex flex-col gap-6 pb-20">
    <!-- Header Area (Redesigned based on Fig 2) -->
    <div class="flex flex-col gap-8 pt-4">
      <!-- Artist Profile & Banner -->
      <div v-if="searchQuery === '周杰伦' || results.length > 0" class="flex items-center justify-between gap-8 animate-in fade-in duration-500">
        <div class="flex items-center gap-6">
          <div class="w-20 h-20 rounded-full overflow-hidden border-2 border-foreground/10 shadow-2xl">
            <img src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=200" alt="Artist" class="w-full h-full object-cover" />
          </div>
          <div class="flex flex-col gap-2">
            <div class="flex items-center gap-3">
              <h1 class="text-2xl font-bold text-foreground">歌手：周杰伦</h1>
              <ArrowRight class="w-4 h-4 text-foreground/30" />
            </div>
            <div class="flex items-center gap-4 text-[12px] text-foreground/40 font-medium">
              <span>单曲：998</span>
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
            class="pb-4 text-[13px] font-medium transition-all relative"
            :class="activeTab === tab.id ? 'text-foreground' : 'text-foreground/40 hover:text-foreground/70'"
          >
            {{ tab.label }}
            <div v-if="activeTab === tab.id" class="absolute bottom-0 left-0 right-0 h-0.5 bg-brand animate-in fade-in zoom-in-y-0 duration-300"></div>
          </button>
        </div>
        <div class="text-[11px] text-foreground/20 font-medium tracking-tight flex items-center gap-4 pb-4">
          <span>找到1001首歌曲</span>
          <div class="flex items-center gap-2">
            <span class="hover:text-brand cursor-pointer transition-colors">满意</span>
            <span class="hover:text-brand cursor-pointer transition-colors">不满意</span>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div v-if="results.length > 0 || isSearching" class="flex items-center gap-4">
        <button class="flex items-center gap-2 px-6 py-2 rounded-full bg-brand text-primary-foreground text-[12px] font-bold hover:scale-105 transition-all shadow-lg shadow-brand/20">
          <Play class="w-3.5 h-3.5" fill="currentColor" />
          <span>播放</span>
        </button>
        <button 
          @click="showFilters = !showFilters"
          class="flex items-center gap-2 px-6 py-2 rounded-full transition-all text-[12px] font-bold"
          :class="showFilters ? 'bg-brand/20 text-brand border border-brand/30 shadow-[0_0_20px_rgba(255,0,85,0.2)]' : 'bg-foreground/5 border border-foreground/10 text-foreground/80 hover:bg-foreground/10'"
        >
          <SlidersHorizontal class="w-3.5 h-3.5" />
          <span>筛选</span>
        </button>
        <button class="flex items-center gap-2 px-6 py-2 rounded-full bg-foreground/5 border border-foreground/10 text-foreground/80 text-[12px] font-bold hover:bg-foreground/10 transition-all">
          <Download class="w-3.5 h-3.5" />
          <span>下载</span>
        </button>
      </div>

      <!-- Advanced Filter Tray -->
      <div v-if="showFilters" class="w-full animate-in slide-in-from-top-4 duration-500">
        <FilterTray />
      </div>

      <!-- Welcome / Suggestions Area -->
      <div v-if="results.length === 0 && !isSearching && !searchQuery" class="flex flex-col items-center text-center gap-8 py-[10vh]">
        <div class="w-20 h-20 rounded-3xl bg-brand/10 border border-brand/20 flex items-center justify-center shadow-[0_0_50px_rgba(255,0,85,0.2)]">
          <Sparkles class="w-10 h-10 text-brand" />
        </div>
        <div class="space-y-3">
          <h1 class="text-4xl font-serif italic text-foreground/90">探索与发现 <span class="text-foreground/10 not-italic text-2xl ml-2 tracking-widest font-sans">Discovery</span></h1>
          <p class="text-foreground/40 max-w-md text-sm leading-relaxed tracking-wide font-sans font-medium">
            使用顶部搜索框或唤出 AI 助手来开始您的音乐之旅。
          </p>
        </div>

        <div class="flex flex-wrap justify-center gap-3 max-w-xl px-4">
          <button
            v-for="vibe in vibeBubbles"
            :key="vibe"
            @click="searchQuery = vibe; performSearch(vibe)"
            class="px-5 py-2.5 rounded-full bg-foreground/5 border border-foreground/5 hover:border-brand/30 hover:bg-brand/5 text-[11px] text-foreground/40 hover:text-foreground transition-all hover:scale-105 backdrop-blur-sm"
          >
            # {{ vibe }}
          </button>
        </div>
      </div>
    </div>

    <!-- Results Area (Refined List Style based on Fig 2) -->
    <div v-if="isSearching" class="w-full space-y-4 pt-4">
      <div v-for="i in 8" :key="i" class="h-12 w-full animate-pulse bg-foreground/5 rounded-xl"></div>
    </div>

    <div v-else-if="results.length > 0" class="w-full flex flex-col pt-4">
      <!-- Table Header -->
      <div class="grid grid-cols-[2.5fr_1fr_1.5fr_120px] gap-6 px-4 py-3 text-[11px] font-bold text-foreground/20 uppercase tracking-widest border-b border-foreground/5 mb-2">
        <div>歌名 / 歌手</div>
        <div class="text-center"></div> <!-- Heart Column -->
        <div>专辑</div>
        <div class="text-right pr-4">时长</div>
      </div>

      <div class="flex flex-col gap-0.5">
        <div 
          v-for="(song, index) in results" 
          :key="song.id"
          class="group grid grid-cols-[2.5fr_1fr_1.5fr_120px] gap-6 items-center px-4 py-3 rounded-xl hover:bg-foreground/[0.03] transition-colors duration-150 cursor-default transform-gpu"
        >
          <!-- Song Info -->
          <div class="flex items-center gap-4 min-w-0">
            <div class="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-foreground/5 shadow-sm">
              <img :src="song.coverUrl" :alt="song.title" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" loading="lazy" />
              <div class="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                 <Play class="w-4 h-4 text-foreground" fill="white" />
              </div>
            </div>
            <div class="flex flex-col min-w-0">
              <div class="flex items-center gap-2">
                <span class="text-[14px] font-bold text-foreground/90 truncate group-hover:text-brand transition-colors font-sans">{{ song.title }}</span>
                <div class="flex items-center gap-1 shrink-0">
                  <span v-if="song.isVip" class="text-[8px] px-1 py-0.5 rounded-sm bg-brand/20 text-brand border border-brand/30 font-bold">VIP</span>
                  <span v-if="song.isHq" class="text-[8px] px-1 py-0.5 rounded-sm bg-brand/10 text-brand/60 border border-foreground/10 font-bold">臻品母带</span>
                </div>
              </div>
              <span class="text-[12px] text-foreground/40 truncate mt-0.5 font-serif italic">{{ song.artist }}</span>

            </div>
          </div>

          <!-- Interaction -->
          <div class="flex justify-center">
            <button class="text-foreground/20 hover:text-brand transition-colors">
              <Heart :size="16" :fill="song.id % 3 === 0 ? 'currentColor' : 'none'" :class="song.id % 3 === 0 ? 'text-brand' : ''" />
            </button>
          </div>

          <!-- Album -->
          <div class="min-w-0">
            <span class="text-[12px] text-foreground/40 truncate hover:text-foreground/60 transition-colors">{{ song.album }}</span>
          </div>

          <!-- Duration & More -->
          <div class="flex items-center justify-end gap-3 text-right">
            <span class="text-[12px] font-mono text-foreground/30">{{ formatDuration(song.duration) }}</span>
            <div class="flex items-center opacity-0 group-hover:opacity-100 transition-all gap-1">
               <button class="p-1.5 text-foreground/30 hover:text-foreground"><Plus :size="14" /></button>
               <button class="p-1.5 text-foreground/30 hover:text-foreground"><MoreHorizontal :size="14" /></button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div 
      v-else-if="searchQuery && !isSearching" 
      class="w-full flex flex-col items-center justify-center py-20 animate-in zoom-in-95 duration-500"
    >
      <div class="w-24 h-24 rounded-full bg-foreground/5 flex items-center justify-center mb-6 border border-foreground/10">
        <AlertCircle class="w-10 h-10 text-foreground/20" />
      </div>
      <h3 class="text-xl font-medium text-foreground/80 mb-2">未找到匹配的结果</h3>
      <p class="text-sm text-foreground/40 mb-8">尝试调整搜索词，或使用 AI 引擎生成一段新的氛围。</p>
      
      <button 
        @click="searchQuery = ''; results = []"
        class="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-foreground/5 hover:bg-foreground/10 border border-foreground/10 text-sm text-foreground/60 transition-all hover:text-foreground"
      >
        <Wind class="w-4 h-4" />
        <span>清除搜索重播</span>
      </button>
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
