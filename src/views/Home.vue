<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { Heart, Play, Activity, Flame, TrendingUp, TrendingDown, Minus, Plus, Shuffle, Crown } from 'lucide-vue-next'
import SongCard from '@/components/SongCard.vue'
import SongCardSkeleton from '@/components/SongCardSkeleton.vue'
import type { Song, Playlist } from '@/api/types'
import { usePlayerStore } from '@/stores/player'
import { getRecommendedSongs, toggleFavoriteSong, getSongs } from '@/api/song'
import { getLeaderboard } from '@/api/leaderboard'
import { getRecommendedPlaylists, getPlaylistDetail } from '@/api/playlist'
import { toast } from 'vue-sonner'
import { Button } from '@/components/ui/button'

const playerStore = usePlayerStore()
const currentSlide = ref(0)
const isLoading = ref(true)
let timer: ReturnType<typeof setInterval> | null = null

// --- Data ---
const carouselSongs = ref<Song[]>([])
const carouselSlides = ref([
  {
    tag: "本周主打推荐",
    title: "华语流行风暴",
    description: "无损音质体验，重新发现你最爱的华语金曲。沉浸于高保真流媒体的深海，体验与声音同频呼吸的视觉引擎。",
    image: "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=2564&auto=format&fit=crop"
  },
  {
    tag: "首发数字专辑",
    title: "最伟大的作品",
    description: "穿越时空的音符，带你开启属于世代的音乐盛宴。华语乐坛的极致展现。",
    image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=2564&auto=format&fit=crop"
  },
  {
    tag: "编辑精选集",
    title: "独立之声",
    description: "告五人、草东没有派对的现场录音精选。年轻世代的态度，戴上耳机，坠入狂欢。",
    image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=2564&auto=format&fit=crop"
  }
])

const recommendedPlaylists = ref<Playlist[]>([])
const topCharts = ref<Song[]>([])
const recommendedSongs = ref<Song[]>([])

const fetchHomeData = async () => {
  isLoading.value = true
  try {
    const [songsRes, playlistsRes, chartsRes] = await Promise.all([
      getRecommendedSongs(10),
      getRecommendedPlaylists(5),
      getLeaderboard(20)
    ])

    if (songsRes.code === 200 && songsRes.data) {
      const rawData = songsRes.data as any
      const songList = (Array.isArray(rawData) ? rawData : (rawData.records || [])) as Song[]
      recommendedSongs.value = songList.slice(0, 10)
      
      // Use some recommended songs for the carousel background if available
      if (songList.length > 0) {
        carouselSongs.value = songList.slice(0, 3)
      }
    }
    if (playlistsRes.code === 200) {
      // Filter out any tags containing "TRACKS" (usually "0 TRACKS" placeholders)
      recommendedPlaylists.value = (playlistsRes.data || []).map((p: any) => ({
        ...p,
        tags: (p.tags || []).filter((tag: string) => !tag.toUpperCase().includes('TRACKS'))
      }))
    }
    if (chartsRes.code === 200) {
      topCharts.value = chartsRes.data.songs || []
    }
  } catch (err) {
    console.error('Failed to fetch home data:', err)
    toast.error('获取首页推荐失败')
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  fetchHomeData()

  timer = setInterval(() => {
    currentSlide.value = (currentSlide.value + 1) % carouselSlides.value.length
  }, 6000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const handlePlaySong = (song: Song) => {
  playerStore.playWithContext(song)
}

const handlePlayAllSongs = (songs: Song[], title: string) => {
  if (songs.length > 0) {
    playerStore.setPlaylist(songs)
    playerStore.play(songs[0])
    toast.success(`正在播放：${title}`)
  }
}

const handlePlayPlaylist = async (playlist: Playlist) => {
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

const handlePlayChartTrack = (song: Song) => {
  // 播放全榜单，从当前选中的歌曲开始
  const startIndex = topCharts.value.findIndex(s => s.id === song.id)
  if (startIndex !== -1) {
    playerStore.setPlaylist(topCharts.value)
    playerStore.play(topCharts.value[startIndex])
  } else {
    playerStore.play(song)
  }
}

const handleToggleFavorite = async (song: Song) => {
  try {
    const res = await toggleFavoriteSong(song.id)
    if (res.code === 200) {
      song.isFavorited = !song.isFavorited
      if (song.isFavorited) {
        toast.success(`已将《${song.title}》添加到我喜欢的音乐`)
      } else {
        toast.success(`已取消收藏《${song.title}》`)
      }
    }
  } catch (e) {
    toast.error('操作失败，请重试')
  }
}
const handleShufflePlay = (songs: Song[], title: string) => {
  if (songs.length > 0) {
    const shuffled = [...songs].sort(() => Math.random() - 0.5)
    playerStore.setPlaylist(shuffled)
    playerStore.play(shuffled[0])
    toast.success(`正在随机播放：${title}`)
  }
}
const formatPlayCount = (num: number | undefined) => {
  if (!num) return '0'
  if (num >= 10000) return (num / 10000).toFixed(1) + 'w+' // Use Chinese standard 'w' or just 'k'
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k'
  return num.toString()
}
</script>

<template>
  <div class="h-full">
    <!-- ================= 顶部区块 ================= -->
    <section class="flex flex-col lg:flex-row gap-6 lg:gap-8 mb-8 md:mb-12 h-auto lg:h-[340px] xl:h-[420px]">
      <!-- 左侧：音乐/专辑轮播图 (Carousel) - 弹性伸缩 -->
      <div class="flex-1 min-w-full lg:min-w-[300px] relative h-[280px] sm:h-[320px] lg:h-full rounded-[1.5rem] md:rounded-[2rem] overflow-hidden group shadow-[0_20px_40px_rgba(0,0,0,0.6)] bg-foreground/5 transition-shadow duration-500 hover:shadow-[0_20px_60px_rgba(255,0,85,0.15)]">
        <div
          v-for="(slide, index) in carouselSlides"
          :key="index"
          class="absolute inset-0 transition-opacity duration-1000 ease-in-out"
          :class="index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'"
        >
          <!-- 背景图蒙版 (带视差放大动画) - 使用推荐歌曲封面作为备选 -->
          <div class="absolute inset-0 bg-cover bg-center mix-blend-screen opacity-[0.45] group-hover:opacity-60 transform scale-100 group-hover:scale-105 transition-all duration-[4s]" 
               :style="{ backgroundImage: `url('${(carouselSongs[index] && carouselSongs[index].coverUrl) || slide.image}')` }"></div>
          <div class="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/80 to-transparent flex flex-col justify-end pointer-events-none z-0"></div>

          <!-- 内容区 -->
          <div class="absolute inset-0 p-6 md:p-12 flex flex-col justify-center z-10 pointer-events-none">
            <div class="flex items-center gap-3 mb-4">
              <div class="w-1.5 h-1.5 rounded-full bg-brand animate-[pulse-fast_2s_infinite] shadow-[0_0_10px_var(--brand-pink)]"></div>
              <span class="text-[11px] font-bold tracking-[0.2em] text-brand uppercase">{{ carouselSongs[index]?.title || slide.tag }}</span>
            </div>
            
            <h1 class="text-3xl sm:text-4xl md:text-[56px] lg:text-[72px] font-black tracking-tighter leading-[1.1] text-foreground mb-4 w-full md:w-4/5 drop-shadow-2xl font-sans">
              {{ carouselSongs[index]?.title || slide.title }}
            </h1>
            <p class="text-[12px] md:text-[14px] text-foreground/70 max-w-md leading-relaxed font-sans font-light mb-6 md:mb-10 group-hover:text-foreground/90 transition-colors line-clamp-2 md:line-clamp-none">
              {{ carouselSongs[index]?.artist ? `来自 ${carouselSongs[index].artist} 的最新单曲。` : slide.description }}
            </p>


            <div class="flex gap-4 items-center pointer-events-auto">
              <button 
                @click="carouselSongs[index] ? handlePlaySong(carouselSongs[index]) : null"
                class="flex items-center gap-2 bg-brand hover:bg-white hover:text-black text-primary-foreground px-6 py-3 sm:px-10 sm:py-4 rounded-full font-bold text-[12px] sm:text-[14px] tracking-widest transition-all duration-300 shadow-[0_0_20px_rgba(255,0,85,0.4)] hover:shadow-[0_0_30px_rgba(255,255,255,0.5)] hover:-translate-y-1">
                立即播放
              </button>
              <button 
                @click="carouselSongs[index] ? handleToggleFavorite(carouselSongs[index]) : null"
                class="w-11 h-11 sm:w-14 sm:h-14 rounded-full border border-foreground/20 flex items-center justify-center text-foreground/80 hover:text-foreground hover:bg-foreground/10 hover:border-brand/50 transition-all duration-300 backdrop-blur-sm hover:-translate-y-1 hover:shadow-[0_0_20px_rgba(255,0,85,0.2)]">
                <Heart :size="18" :class="carouselSongs[index]?.isFavorited ? 'fill-brand text-brand' : ''" />
              </button>
            </div>
          </div>
        </div>

        <!-- 轮播指示器 & 控制 -->
        <div class="absolute bottom-8 right-10 z-20 flex items-center gap-4">
          <div class="flex gap-2 mr-4">
            <div
              v-for="(_, idx) in carouselSlides"
              :key="idx"
              class="h-2 rounded-full transition-all duration-300 cursor-pointer"
              :class="currentSlide === idx ? 'bg-brand w-6 shadow-[0_0_10px_var(--brand-pink)]' : 'bg-foreground/20 w-2 hover:bg-foreground/40'"
              @click="currentSlide = idx"
            ></div>
          </div>
        </div>
      </div>

      <!-- 右侧：巅峰榜单 (作为队列样式展示) - 弹性自适应边栏 -->
      <div class="w-full lg:w-[300px] xl:w-[380px] shrink-0 h-[320px] sm:h-[400px] lg:h-full flex flex-col gap-6">
        
        <div class="h-full rounded-[2rem] bg-background/60 backdrop-blur-2xl border border-foreground/5 p-5 flex flex-col relative shadow-xl hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)] transition-shadow duration-300 group/charts">
          <!-- 背景光晕：增加一点质感 -->
          <div class="absolute -right-10 -top-10 w-40 h-40 bg-brand rounded-full blur-[80px] opacity-10 group-hover/charts:opacity-20 transition-opacity duration-700 pointer-events-none"></div>

          <div class="flex justify-between items-center mb-4 px-2 relative z-10">
            <h3 class="text-[12px] font-bold tracking-widest text-brand uppercase flex items-center gap-2 group-hover/charts:text-brand transition-colors">
              巅峰榜单
            </h3>


            <div class="flex items-center gap-1.5">
               <span class="text-[9px] font-mono font-bold text-foreground/50 border border-foreground/10 px-2 py-0.5 rounded-lg">TOP 20</span>
               <Flame class="text-brand w-4 h-4 opacity-80" />
            </div>

            <button 
              @click="handlePlayAllSongs(topCharts, '巅峰榜单')"
              class="ml-auto w-8 h-8 rounded-full bg-brand/10 hover:bg-brand text-brand hover:text-white transition-all flex items-center justify-center shadow-lg hover:shadow-brand/20 group/playall" title="播放全部">
              <Play :size="14" fill="currentColor" class="group-hover/playall:scale-110 transition-transform" />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-1 pr-2 relative z-10">
            <div
              v-for="(track, i) in topCharts"
              :key="track.id"
              class="flex items-center gap-4 p-2.5 rounded-2xl transition-all duration-300 group border border-transparent hover:pl-4 hover:border-l-[var(--brand-pink)]/30 hover:bg-foreground/[0.02]"
            >
              <!-- 排名数字放大，更强的视觉冲击力 -->
              <div class="w-8 shrink-0 text-center">
                <span class="font-black text-[18px] md:text-[20px] italic drop-shadow-sm transition-colors" :class="i < 3 ? 'text-brand' : 'text-foreground/40 group-hover:text-foreground/60'">
                  {{ String(i + 1).padStart(2, '0') }}
                </span>
              </div>
              
              <div @click="handlePlayChartTrack(track)" class="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-lg group-hover:shadow-[0_0_15px_rgba(255,255,255,0.15)] transition-shadow border border-foreground/5 cursor-pointer">
                <img :src="track.coverUrl" :alt="track.title" loading="lazy" class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity group-hover:scale-105 duration-500" />
                <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[1px] bg-black/20">
                  <Play fill="white" stroke="white" :size="14" class="ml-0.5" />
                </div>
              </div>

              <div class="flex-1 min-w-0 flex flex-col justify-center">
                <div class="flex items-center gap-2 overflow-hidden">
                  <span class="text-[14px] tracking-wide font-extrabold text-foreground group-hover:text-brand transition-colors truncate">{{ track.title }}</span>
                  <Crown v-if="track.isVip" class="w-3 h-3 text-amber-400 fill-amber-400 shrink-0 translate-y-[0.5px]" />
                </div>
                <span class="text-[11px] text-foreground/50 font-medium group-hover:text-foreground/70 transition-colors truncate mt-0.5 font-serif italic">{{ track.artist }}</span>
              </div>

              <div class="shrink-0 flex items-center gap-1.5 opacity-100 transition-all pr-2">
                <div class="px-2 py-0.5 bg-foreground/5 rounded-md border border-foreground/5 flex items-center gap-1.5">
                  <Activity :size="10" class="text-foreground/30 group-hover:text-brand transition-colors" />
                  <span class="text-[10px] font-mono font-bold text-foreground/40 group-hover:text-brand transition-colors">{{ formatPlayCount(track.playCount) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>

    <!-- ================= 推荐单曲区块 (SongCard 演示) ================= -->
    <section class="mb-8 md:mb-12">
      <div class="w-full">
        <div class="flex items-end justify-between mb-8">
          <h2 class="text-[20px] font-black tracking-widest uppercase text-foreground flex items-center gap-3">
             <div class="w-1.5 h-6 bg-gradient-to-b from-blue-500 to-cyan-400 rounded-full"></div>
            推荐单曲
          </h2>
          <div class="flex items-center gap-3">
            <Button 
                variant="ghost"
                size="sm"
                @click="handleShufflePlay(recommendedSongs, '推荐单曲')"
                class="rounded-full h-8 px-4 text-[10px] font-black uppercase tracking-widest gap-2 text-foreground/40 hover:text-brand hover:bg-brand/5 border-transparent hover:border-brand/20 transition-all"
            >
                <Shuffle :size="12" />
                随机播放
            </Button>
            <Button 
                size="sm"
                @click="handlePlayAllSongs(recommendedSongs, '推荐单曲')"
                class="rounded-full h-8 px-5 text-[10px] font-black bg-brand hover:bg-brand/90 text-white uppercase tracking-widest gap-2 shadow-lg shadow-brand/10 hover:scale-105 transition-all"
            >
                <Play :size="12" fill="currentColor" />
                播放全部
            </Button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-8 min-h-[300px]">
          <transition-group 
            name="fade-slide"
            enter-active-class="transition duration-700 ease-out"
            enter-from-class="opacity-0 translate-y-4"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-300 ease-in absolute"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
          >
            <template v-if="isLoading">
              <SongCardSkeleton v-for="i in 5" :key="`skeleton-${i}`" />
            </template>
            <template v-else>
              <SongCard 
                v-for="song in recommendedSongs" 
                :key="song.id" 
                :song="song"
                :showVipBadge="false"
                @play="handlePlaySong"
                @toggleFavorite="handleToggleFavorite"
              />
            </template>
          </transition-group>
        </div>
      </div>
    </section>

    <!-- ================= 底部功能区块: 占满屏幕 ================= -->
    <section class="pb-12">
      <!-- 整个私荐歌单区域 -->
      <div class="w-full">
        <div class="flex items-end justify-between mb-8">
          <h2 class="text-[20px] font-black tracking-widest uppercase text-foreground flex items-center gap-3">
             <div class="w-1.5 h-6 bg-gradient-to-b from-[var(--brand-pink)] to-purple-600 rounded-full"></div>
            私荐歌单
          </h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6 md:gap-8 pb-12">
          <div v-for="(playlist, i) in recommendedPlaylists" :key="i" class="group/card cursor-pointer isolate relative h-full">
            <!-- 卡片容器强化景深 -->
            <div class="aspect-[4/3] relative rounded-2xl overflow-hidden bg-foreground/5 border border-foreground/10 group-hover/card:border-foreground/20 transition-all duration-500 shadow-sm group-hover/card:shadow-xl group-hover/card:-translate-y-1" @click="$router.push(`/playlist/${playlist.id}`)">
              <div 
                class="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover/card:scale-110" 
                :style="{ backgroundImage: `url('${playlist.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17'}')` }"
              ></div>
              <div class="absolute inset-0 bg-black/0 group-hover/card:bg-black/20 transition-colors duration-500 pointer-events-none"></div>
              
              <div class="absolute inset-0 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 flex items-center justify-center pointer-events-none group-hover/card:pointer-events-auto">
                <button 
                  @click.stop="handlePlayPlaylist(playlist)"
                  class="w-12 h-12 rounded-full bg-white/20 hover:bg-white/30 hover:scale-105 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-all shadow-xl opacity-0 group-hover/card:opacity-100 scale-90 group-hover/card:scale-100"
                >
                  <Play fill="currentColor" :size="20" class="ml-1" />
                </button>
              </div>
              


              <!-- 右上角添加歌单按钮 -->
              <button @click.stop="toast.info('收藏歌单功能即将上线')"
                class="absolute top-3 right-3 p-1.5 rounded-full backdrop-blur-md bg-black/20 hover:bg-black/40 text-white transition-all z-20 opacity-0 group-hover/card:opacity-100 hover:scale-110 active:scale-95"
                title="添加到我的歌单"
              >
                <Plus class="w-4 h-4 transition-colors" stroke-width="2.5" />
              </button>

              <!-- 底部内嵌信息条 -->
              <div class="absolute bottom-0 inset-x-0 p-3 pointer-events-none flex flex-col justify-end text-left transition-all duration-300 z-10">
                <h3 class="text-white font-bold tracking-wide text-sm md:text-[15px] truncate drop-shadow-md group-hover/card:text-brand transition-colors pointer-events-auto" :title="playlist.name">
                  {{ playlist.name }}
                </h3>
                <p class="text-white/70 text-[11px] md:text-xs mt-0.5 truncate drop-shadow-sm pointer-events-auto font-serif italic">
                  {{ playlist.description || 'No description available' }}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
@keyframes pulse-fast {
  0%, 100% { height: 20%; opacity: 0.5; }
  50% { height: 100%; opacity: 1; }
}
.animate-\[pulse-fast_1s_infinite\] {
  animation: pulse-fast 1s infinite;
}
.animate-\[pulse-fast_1\.2s_infinite\] {
  animation: pulse-fast 1.2s infinite;
}
.animate-\[pulse-fast_0\.8s_infinite\] {
  animation: pulse-fast 0.8s infinite;
}
</style>
