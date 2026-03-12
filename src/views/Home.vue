<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { Heart, Play, Activity, Flame, TrendingUp, TrendingDown, Minus } from 'lucide-vue-next'
import SongCard from '@/components/SongCard.vue'
import SongCardSkeleton from '@/components/SongCardSkeleton.vue'
import type { Song } from '@/api/types'
import { usePlayerStore } from '@/stores/player'

const playerStore = usePlayerStore()
const currentSlide = ref(0)
const isLoading = ref(true)
let timer: ReturnType<typeof setInterval> | null = null

// --- Data ---
const carouselSlides = [
  {
    tag: "本周主打推荐",
    title: "华语流行风暴",
    description: "无损音质体验，重新发现你最爱的华语金曲。沉浸于高保真流媒体的深海，体验与声音同频呼吸的视觉引擎。",
    image: "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=2564&auto=format&fit=crop"
  },
  {
    tag: "首发数字专辑",
    title: "最伟大的作品",
    description: "穿越时空的音符，周杰伦带你开启属于世代的音乐盛宴。华语乐坛的极致展现。",
    image: "https://images.unsplash.com/photo-1511379938547-c1f69419868d?q=80&w=2564&auto=format&fit=crop"
  },
  {
    tag: "编辑精选集",
    title: "独立之声",
    description: "告五人、草东没有派对的现场录音精选。年轻世代的态度，戴上耳机，坠入狂欢。",
    image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=2564&auto=format&fit=crop"
  }
]

const recommendedPlaylists = [
  { title: "华语金曲 2000s", desc: "经典华流岁月合集，首首都是回忆", img: "https://images.unsplash.com/photo-1516280440614-37939bbacd81?q=80&w=600&auto=format&fit=crop", trackCount: 128 },
  { title: "深夜华语 R&B", desc: "陶喆、方大同的微醺之夜", img: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=600&auto=format&fit=crop", trackCount: 56 },
  { title: "独立流行乐团", desc: "年轻世代的态度与声音", img: "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?q=80&w=600&auto=format&fit=crop", trackCount: 42 },
  { title: "治愈系纯净女声", desc: "睡前放松的首选歌单", img: "https://images.unsplash.com/photo-1484755560615-a4c64e778a6c?q=80&w=600&auto=format&fit=crop", trackCount: 89 },
  { title: "赛博朋克 2077 原声", desc: "夜之城的脉搏，霓虹狂欢", img: "https://images.unsplash.com/photo-1605810230434-7631ac76ec81?q=80&w=600&auto=format&fit=crop", trackCount: 35 },
  { title: "国风电子 / EDM", desc: "传统乐器与现代合成器的碰撞", img: "https://images.unsplash.com/photo-1514525253361-bee8718a300c?q=80&w=600&auto=format&fit=crop", trackCount: 64 },
  { title: "公路旅行电音", desc: "驾驶沿途风景的心跳节拍", img: "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=600&auto=format&fit=crop", trackCount: 45 },
  { title: "摇滚巅峰现场", desc: "伍佰、五月天万人合唱的震撼", img: "https://images.unsplash.com/photo-1459749411177-042180ce673c?q=80&w=600&auto=format&fit=crop", trackCount: 92 },
]

const topCharts = [
  { rank: "01", title: "夜曲", artist: "周杰伦", trend: "up", isNew: false, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=200&auto=format&fit=crop" },
  { rank: "02", title: "悬溺", artist: "葛东琪", trend: "up", isNew: true, cover: "https://images.unsplash.com/photo-1514525253361-bee8718a300c?q=80&w=200&auto=format&fit=crop" },
  { rank: "03", title: "诀爱", artist: "詹雯婷", trend: "same", isNew: false, cover: "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=200&auto=format&fit=crop" },
  { rank: "04", title: "乌梅子酱", artist: "李荣浩", trend: "down", isNew: false, cover: "https://images.unsplash.com/photo-1459749411177-042180ce673c?q=80&w=200&auto=format&fit=crop" },
  { rank: "05", title: "孤勇者", artist: "陈奕迅", trend: "up", isNew: false, cover: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=200&auto=format&fit=crop" },
  { rank: "06", title: "海底", artist: "一支榴莲", trend: "down", isNew: false, cover: "https://images.unsplash.com/photo-1453738773917-9c3f1bda6754?q=80&w=200&auto=format&fit=crop" },
  { rank: "07", title: "想见你", artist: "八三夭", trend: "same", isNew: false, cover: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=200&auto=format&fit=crop" },
]

const recommendedSongs: Song[] = [
  { id: '1', title: '夜曲', artist: '周杰伦', duration: 226, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=400&auto=format&fit=crop' },
  { id: '2', title: '悬溺', artist: '葛东琪', duration: 198, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1514525253361-bee8718a300c?q=80&w=400&auto=format&fit=crop' },
  { id: '3', title: '诀爱', artist: '詹雯婷', duration: 254, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=400&auto=format&fit=crop' },
  { id: '4', title: '乌梅子酱', artist: '李荣浩', duration: 243, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1459749411177-042180ce673c?q=80&w=400&auto=format&fit=crop' },
  { id: '5', title: '孤勇者', artist: '陈奕迅', duration: 256, musicUrl: '', coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=400&auto=format&fit=crop' },
]

onMounted(() => {
  // 模拟加载数据
  setTimeout(() => {
    isLoading.value = false
  }, 600)

  timer = setInterval(() => {
    currentSlide.value = (currentSlide.value + 1) % carouselSlides.length
  }, 6000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})

const handlePlaySong = (song: Song) => {
  playerStore.play(song)
}

const handlePlayPlaylist = (playlist: any) => {
  // 模拟歌单歌曲
  const mockSongs: Song[] = [
    { id: `hp-${playlist.title}-1`, title: '晴天', artist: '周杰伦', duration: 269, coverUrl: playlist.img, musicUrl: '' },
    { id: `hp-${playlist.title}-2`, title: '七里香', artist: '周杰伦', duration: 299, coverUrl: playlist.img, musicUrl: '' },
    { id: `hp-${playlist.title}-3`, title: '稻香', artist: '周杰伦', duration: 223, coverUrl: playlist.img, musicUrl: '' }
  ]
  playerStore.playlist = mockSongs
  playerStore.play(mockSongs[0])

}

const handlePlayChartTrack = (track: any) => {
  const song: Song = {
    id: `chart-${track.rank}`,
    title: track.title,
    artist: track.artist,
    coverUrl: track.cover,
    duration: 0,
    musicUrl: ''
  }
  playerStore.play(song)
  // 如果当前队列不包含这首歌，可以考虑加入队列
  if (!playerStore.playlist.find(s => s.id === song.id)) {
    playerStore.playlist.push(song)
  }
}
</script>

<template>
  <div class="h-full">
    <!-- ================= 顶部区块 ================= -->
    <section class="flex gap-6 lg:gap-8 mb-12 h-[340px] xl:h-[420px]">
      <!-- 左侧：音乐/专辑轮播图 (Carousel) - 弹性伸缩 -->
      <div class="flex-1 min-w-[300px] relative h-full rounded-[2rem] overflow-hidden group shadow-[0_20px_40px_rgba(0,0,0,0.6)] bg-foreground/5 transition-shadow duration-500 hover:shadow-[0_20px_60px_rgba(255,0,85,0.15)]">
        <div
          v-for="(slide, index) in carouselSlides"
          :key="index"
          class="absolute inset-0 transition-opacity duration-1000 ease-in-out"
          :class="index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'"
        >
          <!-- 背景图蒙版 (带视差放大动画) -->
          <div class="absolute inset-0 bg-cover bg-center mix-blend-screen opacity-[0.45] group-hover:opacity-60 transform scale-100 group-hover:scale-105 transition-all duration-[4s]" :style="{ backgroundImage: `url('${slide.image}')` }"></div>
          <div class="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background/80 to-transparent flex flex-col justify-end pointer-events-none z-0"></div>

          <!-- 内容区 -->
          <div class="absolute inset-0 p-12 flex flex-col justify-center z-10 pointer-events-none">
            <div class="flex items-center gap-3 mb-4">
              <div class="w-1.5 h-1.5 rounded-full bg-brand animate-[pulse-fast_2s_infinite] shadow-[0_0_10px_var(--brand-pink)]"></div>
              <span class="text-[11px] font-bold tracking-[0.2em] text-brand uppercase">{{ slide.tag }}</span>
            </div>
            
            <h1 class="text-[56px] md:text-[72px] font-black tracking-tighter leading-[1.1] text-foreground mb-4 w-4/5 drop-shadow-2xl font-sans">{{ slide.title }}</h1>
            <p class="text-[14px] text-foreground/70 max-w-md leading-relaxed font-sans font-light mb-10 group-hover:text-foreground/90 transition-colors">{{ slide.description }}</p>


            <div class="flex gap-4 items-center pointer-events-auto">
              <button class="flex items-center gap-2 bg-brand hover:bg-white hover:text-black text-primary-foreground px-10 py-4 rounded-full font-bold text-[14px] tracking-widest transition-all duration-300 shadow-[0_0_20px_rgba(255,0,85,0.4)] hover:shadow-[0_0_30px_rgba(255,255,255,0.5)] hover:-translate-y-1">
                启动引擎
              </button>
              <button class="w-14 h-14 rounded-full border border-foreground/20 flex items-center justify-center text-foreground/80 hover:text-foreground hover:bg-foreground/10 hover:border-brand/50 transition-all duration-300 backdrop-blur-sm hover:-translate-y-1 hover:shadow-[0_0_20px_rgba(255,0,85,0.2)]">
                <Heart :size="22" />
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
      <div class="w-[300px] xl:w-[380px] shrink-0 h-full flex flex-col gap-6">
        
        <div class="h-full rounded-[2rem] bg-background/60 backdrop-blur-2xl border border-foreground/5 p-5 flex flex-col relative shadow-xl hover:shadow-[0_10px_30px_rgba(0,0,0,0.5)] transition-shadow duration-300 group/charts">
          <!-- 背景光晕：增加一点质感 -->
          <div class="absolute -right-10 -top-10 w-40 h-40 bg-brand rounded-full blur-[80px] opacity-10 group-hover/charts:opacity-20 transition-opacity duration-700 pointer-events-none"></div>

          <div class="flex justify-between items-center mb-4 px-2 relative z-10">
            <h3 class="text-[12px] font-bold tracking-widest text-brand uppercase flex items-center gap-2 group-hover/charts:text-brand transition-colors">
              <span class="w-1.5 h-1.5 bg-brand rounded-full animate-pulse shadow-[0_0_8px_var(--brand-pink)]"></span>
              巅峰榜单 <span class="text-foreground/40 font-serif italic lowercase tracking-tight ml-1">Charts</span>
            </h3>


            <div class="flex items-center gap-3">
               <span class="text-[9px] font-mono font-bold text-foreground/50 border border-foreground/10 px-2 py-0.5 rounded-lg">TOP 10</span>
               <Flame class="text-brand w-4 h-4 opacity-80" />
            </div>
          </div>

          <div class="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-1 pr-2 relative z-10">
            <div
              v-for="(track, i) in topCharts"
              :key="i"
              @click="handlePlayChartTrack(track)"
              class="flex items-center gap-4 p-2.5 rounded-2xl transition-all duration-300 group cursor-pointer hover:bg-foreground/5 border border-transparent hover:pl-4 hover:border-l-[var(--brand-pink)]/30 hover:bg-foreground/[0.02]"
            >
              <!-- 排名数字代替原有状态，更有榜单感 -->
              <div class="w-6 shrink-0 text-center">
                <span class="font-black text-[15px] italic drop-shadow-md transition-colors" :class="i < 3 ? 'text-brand' : 'text-foreground/50 group-hover:text-foreground/70'">{{ track.rank }}</span>
              </div>
              
              <div class="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-lg group-hover:shadow-[0_0_15px_rgba(255,255,255,0.15)] transition-shadow">
                <img :src="track.cover" :alt="track.title" loading="lazy" class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity group-hover:scale-105 duration-500" />
                <div class="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[1px]">
                  <Play fill="white" :size="12" />
                </div>
              </div>

              <div class="flex-1 min-w-0 flex flex-col justify-center">
                <div class="flex items-center gap-2">
                  <span class="text-[13px] tracking-wide font-bold text-foreground/90 group-hover:text-brand transition-colors truncate">{{ track.title }}</span>
                  <span v-if="track.isNew" class="text-[8px] font-bold px-1.5 py-0.5 rounded-sm bg-brand/20 text-brand border border-brand/30">NEW</span>
                </div>
                <span class="text-[10px] font-mono text-foreground/60 group-hover:text-foreground/80 transition-colors truncate mt-0.5">{{ track.artist }}</span>
              </div>

              <div class="shrink-0 flex items-center justify-center w-6 opacity-60 group-hover:opacity-100 transition-opacity">
                <TrendingUp v-if="track.trend === 'up'" class="text-brand w-4 h-4" />
                <TrendingDown v-else-if="track.trend === 'down'" class="text-green-400 w-4 h-4" />
                <Minus v-else class="text-foreground/50 w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

      </div>
    </section>

    <!-- ================= 推荐单曲区块 (SongCard 演示) ================= -->
    <section class="mb-12">
      <div class="w-full">
        <div class="flex items-end justify-between mb-8">
          <h2 class="text-[20px] font-black tracking-widest uppercase text-foreground flex items-center gap-3">
             <div class="w-1.5 h-6 bg-gradient-to-b from-blue-500 to-cyan-400 rounded-full"></div>
            推荐单曲 <span class="text-foreground/40 font-serif italic lowercase tracking-tight ml-2">Daily Tracks</span>
          </h2>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-8 min-h-[300px]">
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
                @play="handlePlaySong" 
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
            私荐歌单 <span class="text-foreground/40 font-serif italic lowercase tracking-tight ml-2">For You</span>
          </h2>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-8 pb-12">
          <div v-for="(playlist, i) in recommendedPlaylists" :key="i" class="group/card cursor-pointer flex flex-col gap-4">
            <!-- 卡片容器强化景深和多层投影 -->
            <div class="aspect-[4/3] relative rounded-2xl overflow-hidden bg-[#16111D] border border-foreground/10 group-hover/card:border-foreground/20 transition-all duration-500 shadow-xl group-hover/card:shadow-[0_20px_40px_rgba(0,0,0,0.8)] group-hover/card:-translate-y-2">
              <div 
                class="absolute inset-0 bg-cover bg-center opacity-[0.4] group-hover/card:scale-110 group-hover/card:opacity-[0.7] transition-all duration-700" 
                :style="{ backgroundImage: `url('${playlist.img}')` }"
              ></div>
              <div class="absolute inset-0 bg-gradient-to-t from-[#0E0A14] via-[#0E0A14]/40 to-transparent group-hover/card:opacity-40 transition-opacity duration-500"></div>
              
              <div class="absolute bottom-4 right-4 translate-y-6 opacity-0 group-hover/card:translate-y-0 group-hover/card:opacity-100 transition-all duration-500 ease-out">
                <button 
                  @click.stop="handlePlayPlaylist(playlist)"
                  class="w-12 h-12 glass-card bg-foreground/10 backdrop-blur-md rounded-full flex items-center justify-center text-primary-foreground shadow-2xl hover:scale-110 hover:bg-brand transition-all duration-300"
                >
                  <Play fill="currentColor" :size="20" class="ml-1" />
                </button>
              </div>
              
              <div class="absolute top-4 left-4 bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-md border border-foreground/10 group-hover/card:border-foreground/30 transition-colors">
                <span class="text-[10px] font-mono font-bold text-foreground shadow-sm">{{ playlist.trackCount }} TRACKS</span>
              </div>
            </div>
            <div class="px-1 transform transition-transform duration-300 group-hover/card:translate-x-1">
              <h3 class="font-bold text-[15px] tracking-wide text-foreground group-hover/card:text-brand transition-colors truncate drop-shadow-md">{{ playlist.title }}</h3>
              <p class="text-[11px] text-foreground/60 mt-1.5 truncate group-hover/card:text-foreground/80 transition-colors">{{ playlist.desc }}</p>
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
