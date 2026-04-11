<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  Play, MoreHorizontal, ChevronRight, ListMusic, Plus, Music, Shuffle, Sparkles, Wand2, Loader2
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import SongCardSkeleton from '@/components/SongCardSkeleton.vue'
import { getRecommendedPlaylists, getMyPlaylists, getPlaylistDetail } from '@/api/playlist'
import { getRecommendedSongs, getSongs } from '@/api/song'
import { getMoodTypes, getSongsByMood } from '@/api/mood'
import type { Playlist, Song } from '@/api/types'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'
import SongContextMenu from '@/components/SongContextMenu.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useAppStore } from '@/stores/app'

const playerStore = usePlayerStore()
const appStore = useAppStore()
const { currentThemeColor } = useDynamicTheme()

const isLoading = ref(true)
const activeMood = ref<{ label: string, value: string }>({ label: '全部', value: 'all' })
const moods = ref<Array<{ label: string, value: string }>>([])
const hoverColor = ref('')

// --- AI 智能发现逻辑 ---
const aiSearchQuery = ref('')
const aiDetectedMood = ref<{ mood: string, color: string, reason: string } | null>(null)
const aiSearching = ref(false)
const aiSongs = ref<Song[]>([])

const discoveryPlaylists = ref<any[]>([])
const recommendedSongs = ref<Song[]>([])

const fetchDiscoveryData = async (moodValue: string = 'all') => {
  try {
    isLoading.value = true
    
    // 如果是“全部”，拉取推荐；如果是特定流派，拉取特定流派歌曲
    const [playlistRes, songRes] = await Promise.all([
      getRecommendedPlaylists(10),
      moodValue === 'all' ? getRecommendedSongs(6) : getSongsByMood(moodValue, 1, 12)
    ])
    
    if (playlistRes.code === 200) {
      discoveryPlaylists.value = playlistRes.data.map((p: any) => ({
        id: p.id,
        title: p.name,
        desc: p.description,
        img: p.coverUrl,
        color: 'var(--brand-pink)',
        tags: (p.tags || []).filter((tag: string) => !tag.toUpperCase().includes('TRACKS'))
      }))
    }
    
    if (songRes.code === 200 && songRes.data) {
      // getSongs 返回的是 { records, total }，getRecommendedSongs 直接返回 List
      const rawData = songRes.data as any
      recommendedSongs.value = (Array.isArray(rawData) ? rawData : (rawData.records || [])) as Song[]
    }
  } catch (err) {
    console.error('Failed to fetch discovery data:', err)
    toast.error('加载发现页数据失败')
  } finally {
    isLoading.value = false
  }
}

/**
 * 核心：AI 情绪感知 + 智能推荐 (SSE 流式)
 */
const handleAISearch = async () => {
  if (!aiSearchQuery.value.trim() || aiSearching.value) return
  
  const prompt = aiSearchQuery.value.trim()
  aiSearching.value = true
  aiDetectedMood.value = null
  aiSongs.value = []
  
  try {
    const url = `/api/v1/ai/chat/stream?prompt=${encodeURIComponent(`分析这段话的情绪，并以JSON回复: {"mood": "...", "reason": "...", "color": "..."}。内容是: ${prompt}`)}&chatId=discovery_mood`
    const response = await fetch(url)
    if (!response.body) throw new Error('No stream')
    
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      
      const chunk = decoder.decode(value, { stream: true })
      buffer += chunk
      
      // 尝试增量解析 reason 字段用于实时展示
      try {
        // 简单的正则表达式提取当前 buffer 中的 reason 内容
        const reasonMatch = buffer.match(/"reason"\s*:\s*"([^"]*)/)
        if (reasonMatch && reasonMatch[1]) {
          // 初始化一个临时对象用于展示
          if (!aiDetectedMood.value) {
            aiDetectedMood.value = { mood: '分析中...', color: '#888888', reason: '' }
          }
          aiDetectedMood.value.reason = reasonMatch[1]
        }

        // 尝试解析完整的 mood
        const moodMatch = buffer.match(/"mood"\s*:\s*"([^"]*)/)
        if (moodMatch && moodMatch[1]) {
           aiDetectedMood.value = aiDetectedMood.value || { mood: '', color: '', reason: '' }
           aiDetectedMood.value.mood = moodMatch[1]
        }
        
        // 尝试解析完整的 color
        const colorMatch = buffer.match(/"color"\s*:\s*"([^"]*)/)
        if (colorMatch && colorMatch[1]) {
           aiDetectedMood.value = aiDetectedMood.value || { mood: '', color: '', reason: '' }
           aiDetectedMood.value.color = colorMatch[1]
        }
      } catch (e) {
        // 忽略解析错误
      }
    }
    
    // 流结束后进行最终解析以确保准确性
    const finalJsonMatch = buffer.match(/\{.*\}/s)
    if (finalJsonMatch) {
      try {
        const data = JSON.parse(finalJsonMatch[0])
        aiDetectedMood.value = data
        
        // 联动搜索歌曲
        const songRes = await getSongs({ genre: data.mood, limit: 8 })
        if (songRes.code === 200 && songRes.data) {
          const rawData = songRes.data as any
          aiSongs.value = (Array.isArray(rawData) ? rawData : (rawData.records || [])) as Song[]
        }
      } catch (e) {
        console.error('Final JSON parse failed', e)
      }
    }
  } catch (err) {
    console.error('AI Recognition failed:', err)
  } finally {
    aiSearching.value = false
  }
}

const defaultCover = 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=1000&auto=format&fit=crop'
const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}

const fetchMoodTypes = async () => {
  try {
    const res = await getMoodTypes()
    if (res.code === 200) {
      moods.value = res.data
      // 默认选中第一个或匹配当前 activeMood 的项
      if (moods.value.length > 0) {
        const found = moods.value.find(m => m.label === activeMood.value.label)
        if (found) activeMood.value = found
      }
    }
  } catch (err) {
    console.error('Failed to fetch mood types:', err)
  }
}

onMounted(async () => {
  await fetchMoodTypes()
  fetchDiscoveryData(activeMood.value.value)
})

const handlePlay = async (playlist: any) => {
  try {
    const res = await getPlaylistDetail(playlist.id)
    if (res.code === 200 && res.data.songs && res.data.songs.length > 0) {
      playerStore.setPlaylist(res.data.songs)
      playerStore.play(res.data.songs[0])
      toast.success(`正在播放歌单：${res.data.name}`)
    } else {
      toast.error('该歌单暂无歌曲')
    }
  } catch (e) {
    toast.error('播放歌单失败')
  }
}

const handleHover = (color: string) => {
  hoverColor.value = color
}

const handleLeave = () => {
  hoverColor.value = ''
}
const handlePlaySong = (song: Song) => {
  playerStore.playWithContext(song)
}

const handleShufflePlay = () => {
  if (recommendedSongs.value.length > 0) {
    const shuffled = [...recommendedSongs.value].sort(() => Math.random() - 0.5)
    playerStore.setPlaylist(shuffled)
    playerStore.play(shuffled[0])
    toast.success(`正在随机播放：${activeMood.value.label}风格精选`)
  }
}

const handlePlayAll = () => {
  if (recommendedSongs.value.length > 0) {
    playerStore.setPlaylist(recommendedSongs.value)
    playerStore.play(recommendedSongs.value[0])
    toast.success(`正在播放：${activeMood.value.label}风格精选`)
  }
}
</script>

<template>
  <div class="relative min-h-full transition-all duration-1000">
    <!-- Contextual Background Sync (环境感应背景) -->
    <div 
      class="fixed inset-0 pointer-events-none opacity-[0.08] transition-all duration-1000 blur-[120px]"
      :style="{ backgroundColor: hoverColor || currentThemeColor || 'var(--brand-pink)' }"
    ></div>

    <div class="relative z-10 px-6 py-6 md:px-10 md:py-10 space-y-8">

      <!-- Welcome Header -->
      <div class="space-y-4 animate-in fade-in slide-in-from-top-4 duration-1000">
        <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
          发现
        </h1>
        <p class="text-foreground/50 font-serif italic text-sm max-w-lg">探索未知频率，遇见下一次心动。Melora AI 已准备好捕捉你的每一个情绪波动。</p>
        

      </div>

      <!-- AI Detected Mood Result -->
      <transition enter-active-class="transition-all duration-500" enter-from-class="opacity-0 -translate-y-4" enter-to-class="opacity-100 translate-y-0">
        <div v-if="aiDetectedMood" class="bg-card/30 backdrop-blur-3xl border border-white/5 rounded-[2rem] p-8 relative overflow-hidden group">
           <div class="absolute -right-20 -top-20 w-64 h-64 rounded-full blur-[100px] opacity-20 transition-all duration-1000 group-hover:scale-110" :style="{ backgroundColor: aiDetectedMood.color }"></div>
           <div class="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-8">
              <div class="w-20 h-20 rounded-3xl flex items-center justify-center shadow-2xl border border-white/10 group-hover:rotate-12 transition-transform duration-500" :style="{ backgroundColor: aiDetectedMood.color + '20' }">
                <Sparkles class="w-10 h-10" :style="{ color: aiDetectedMood.color }" />
              </div>
              <div class="flex-1">
                <div class="flex items-center gap-3 mb-2">
                  <span class="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] text-white border border-white/20" :style="{ backgroundColor: aiDetectedMood.color }">
                    {{ aiDetectedMood.mood }}
                  </span>
                  <span class="text-xs text-foreground/40 font-bold uppercase tracking-widest">AI 感知情绪</span>
                </div>
                <p class="text-lg font-bold text-foreground/90 leading-snug">{{ aiDetectedMood.reason }}</p>
              </div>
           </div>
           
           <!-- Smart Picked Songs -->
           <div v-if="aiSongs.length > 0" class="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
              <div v-for="song in aiSongs" :key="song.id" class="flex items-center gap-3 p-3 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 transition-all group/aisong">
                <div @click="handlePlaySong(song)" class="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 cursor-pointer">
                  <img :src="song.coverUrl || defaultCover" class="w-full h-full object-cover" />
                  <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover/aisong:opacity-100 bg-black/20 transition-opacity">
                    <Play :size="12" fill="white" />
                  </div>
                </div>
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-bold truncate group-hover/aisong:text-brand transition-colors">{{ song.title }}</p>
                  <p class="text-[10px] text-foreground/40 truncate font-serif italic">{{ song.artist }}</p>
                </div>
              </div>
           </div>
        </div>
      </transition>

      <!-- Mood Selector (奶油感滑动) -->
      <div class="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar animate-in fade-in slide-in-from-top-4 duration-1000 delay-100">
        <button 
          v-for="mood in moods" 
          :key="mood.value"
          @click="() => { activeMood = mood; fetchDiscoveryData(mood.value); }"
          :class="[
            'px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-500 whitespace-nowrap',
            activeMood.value === mood.value 
              ? 'bg-brand text-white shadow-md scale-105' 
              : 'bg-foreground/5 text-foreground/40 hover:bg-foreground/10 hover:text-foreground'
          ]"
        >
          {{ mood.label }}
        </button>
      </div>


      <!-- Main Content Matrix (级联入场) -->
      <div v-if="isLoading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 md:gap-x-6 gap-y-8 md:gap-y-10">
        <SongCardSkeleton v-for="i in 10" :key="i" />
      </div>

      <div v-else-if="discoveryPlaylists.length === 0" class="py-10">
        <EmptyState 
          :icon="Music" 
          title="没有找到歌单" 
          description="当前氛围下暂无推荐歌单，换个心情试试吧？" 
          action-text="返回全部"
          @action="() => { activeMood = { label: '全部', value: 'all' }; fetchDiscoveryData('all'); }"
        />
      </div>

      <div 
        v-else 
        class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 md:gap-x-6 gap-y-8 md:gap-y-10"
      >

        <div 
          v-for="(item, index) in discoveryPlaylists" 
          :key="item.id"
          class="group relative space-y-3 animate-in fade-in slide-in-from-bottom-8 duration-700"
          :style="{ animationDelay: `${index * 80}ms` }"
          @mouseenter="handleHover(item.color)"
          @mouseleave="handleLeave"
        >

          <!-- Playlist Card -->
          <div class="relative aspect-square rounded-2xl overflow-hidden shadow-2xl transition-all duration-700 group-hover:-translate-y-1 group-hover:shadow-[0_20px_40px_rgba(0,0,0,0.4)] border border-foreground/5 group-hover:border-foreground/20"
               style="isolation: isolate; -webkit-mask-image: -webkit-radial-gradient(white, black); mask-image: radial-gradient(white, black);">
            <img 
              :src="item.img || defaultCover" 
              :alt="item.title"
              loading="lazy"
              @error="onImageError"
              class="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
            />

            <!-- 变暗遮罩 and 悬浮播放按钮 -->
            <div class="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 pointer-events-none"></div>

            <!-- Overlay for Play Button -->
            <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-6 pointer-events-none group-hover:pointer-events-auto">
              <button 
                @click="handlePlay(item)"
                class="w-12 h-12 md:w-14 md:h-14 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/20 text-white flex items-center justify-center shadow-2xl transform scale-90 group-hover:scale-100 transition-all duration-300 hover:scale-110 active:scale-95"
              >
                <Play :size="24" fill="currentColor" class="ml-1" />
              </button>
            </div>

            <!-- Tags -->
            <div class="absolute top-3 left-3 flex gap-2 z-10">
               <span 
                 v-for="tag in item.tags" 
                 :key="tag"
                 class="px-2 py-0.5 bg-black/40 backdrop-blur-md rounded-md text-[10px] font-mono font-bold text-white border border-white/10"
               >
                 {{ tag }}
               </span>
            </div>

            <!-- 底部内嵌信息条 -->
            <div class="absolute bottom-0 inset-x-0 p-3 pt-8 pointer-events-none flex flex-col justify-end text-left transition-all duration-300 z-10">
              <h3 class="text-white font-bold tracking-wide text-sm md:text-[15px] truncate drop-shadow-md group-hover:text-brand transition-colors pointer-events-auto" :title="item.title">
                {{ item.title }}
              </h3>
              <p class="text-white/70 text-[11px] md:text-xs mt-0.5 line-clamp-1 drop-shadow-sm pointer-events-auto font-serif italic">
                {{ item.desc }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Secondary Row: Recently Added (精简列表) -->
      <div class="space-y-8 pt-8 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-500">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold flex items-center gap-2 font-sans">
            {{ activeMood.value === 'all' ? '新曲直击' : `${activeMood.label}风格精选` }}
          </h2>
          <div class="flex items-center gap-3">
            <Button 
                v-if="recommendedSongs.length > 0"
                variant="ghost"
                size="sm"
                @click="handleShufflePlay"
                class="rounded-full h-8 px-4 text-[10px] font-black uppercase tracking-widest gap-2 text-foreground/40 hover:text-brand hover:bg-brand/5 border-transparent hover:border-brand/20 transition-all"
            >
                <Shuffle :size="12" />
                随机播放
            </Button>
            <Button 
                v-if="recommendedSongs.length > 0"
                size="sm"
                @click="handlePlayAll"
                class="rounded-full h-8 px-5 text-[10px] font-black bg-brand hover:bg-brand/90 text-white uppercase tracking-widest gap-2 shadow-lg shadow-brand/10 hover:scale-105 transition-all"
            >
                <Play :size="12" fill="currentColor" />
                播放全部
            </Button>
          </div>
        </div>

        <div v-if="!isLoading && recommendedSongs.length === 0">
           <EmptyState 
            title="暂无推荐新曲" 
            description="你可以尝试切换其他风格，或者稍后再来。" 
          />
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div 
            v-for="song in recommendedSongs" 
            :key="song.id"
            class="flex items-center gap-4 p-3 rounded-xl hover:bg-foreground/5 transition-all duration-300 group border border-transparent hover:border-foreground/5"
          >
            <div @click="handlePlaySong(song)" class="w-16 h-16 rounded-lg overflow-hidden bg-foreground/5 relative flex-shrink-0 cursor-pointer">
              <img :src="song.coverUrl || defaultCover" @error="onImageError" loading="lazy" class="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
              <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/20 transition-opacity">
                <Play :size="16" fill="white" />
              </div>
            </div>
             <div class="flex-1 min-w-0">
               <p class="font-bold text-base truncate group-hover:text-brand transition-colors">{{ song.title }}</p>
               <p class="text-xs text-foreground/60 mt-0.5 font-serif italic">{{ song.artist }}</p>
             </div>
            
            <SongContextMenu :song="song">
              <button class="opacity-0 group-hover:opacity-100 p-2 text-foreground/50 hover:text-foreground transition-opacity">
                <MoreHorizontal :size="18" />
              </button>
            </SongContextMenu>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
