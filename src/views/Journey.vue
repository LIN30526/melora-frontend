<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getJourneyStats } from '@/api/userFeatures'
import type { JourneyStatsVO } from '@/api/userFeatures'
import { Activity, PlayCircle, Volume2, Music, Calendar, Zap, Crown } from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'

const stats = ref<JourneyStatsVO | null>(null)
const isLoading = ref(true)
const playerStore = usePlayerStore()

const fetchStats = async () => {
  isLoading.value = true
  try {
    const res = await getJourneyStats()
    if (res.code === 200) {
      stats.value = res.data
    }
  } catch (err) {
    console.error('Failed to fetch journey stats:', err)
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  fetchStats()
})

const maxPlayTime = computed(() => {
  if (!stats.value?.monthlyPlayTime?.length) return 1
  return Math.max(...stats.value.monthlyPlayTime.map(m => m.minutes))
})

const totalGenrePoints = computed(() => {
  if (!stats.value?.genreDistribution) return 1
  let total = 0
  for (const v of Object.values(stats.value.genreDistribution)) total += v
  return total === 0 ? 1 : total
})

const formatMonth = (monthStr: string) => {
  // Assuming "2023-10" format
  const [year, month] = monthStr.split('-')
  return `${month}月`
}

const defaultCover = '/default-cover.svg'


const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}


const playSong = (song: any) => {
  if (!song) return
  playerStore.play(song)
}
</script>

<template>
  <div class="max-w-[1200px] mx-auto min-h-screen pb-24 font-sans px-4 pt-12 relative z-10">
    <!-- Header -->
    <div class="flex flex-col items-center justify-center mb-12 animate-in fade-in slide-in-from-top-8 duration-1000">
      <div class="inline-flex items-center justify-center p-3 rounded-2xl bg-foreground/5 mb-5 shadow-lg border border-foreground/10">
        <Activity class="w-7 h-7 text-foreground" stroke-width="1.5" />
      </div>
      <h1 class="text-3xl md:text-5xl font-black text-foreground tracking-tighter mb-3 text-center">
        你的听歌 <span class="bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-brand">旅程</span>
      </h1>
      <p class="text-foreground/40 font-serif italic text-base text-center">
        每一个音符，每一个节拍，每一个瞬间。
      </p>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-20">
      <Volume2 class="w-8 h-8 animate-pulse text-brand" />
    </div>

    <div v-else-if="stats" class="space-y-16">
      <!-- Master Numbers -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
        <!-- Total Plays -->
        <div class="bg-foreground/5 backdrop-blur-3xl rounded-[2rem] border border-foreground/5 p-8 flex flex-col items-start shadow-xl relative overflow-hidden group">
          <div class="absolute -right-10 -bottom-10 w-40 h-40 bg-purple-500/10 rounded-full blur-[40px] group-hover:scale-150 transition-transform duration-700"></div>
          <PlayCircle class="w-8 h-8 text-purple-500 mb-6" />
          <div class="text-[12px] font-bold text-foreground/40 uppercase tracking-widest mb-2">累计播放曲目</div>
          <div class="text-4xl font-black text-foreground font-mono tracking-tighter">
            {{ stats.totalPlays }}<span class="text-xl text-foreground/30 font-sans tracking-normal ml-2">首</span>
          </div>
        </div>

        <!-- Active Days -->
        <div class="bg-foreground/5 backdrop-blur-3xl rounded-[2rem] border border-foreground/5 p-8 flex flex-col items-start shadow-xl relative overflow-hidden group">
          <div class="absolute -right-10 -bottom-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-[40px] group-hover:scale-150 transition-transform duration-700"></div>
          <Calendar class="w-8 h-8 text-emerald-500 mb-6" />
          <div class="text-[12px] font-bold text-foreground/40 uppercase tracking-widest mb-2">活跃打卡天数</div>
          <div class="text-4xl font-black text-foreground font-mono tracking-tighter">
            {{ stats.activeDays || 0 }}<span class="text-xl text-foreground/30 font-sans tracking-normal ml-2">天</span>
          </div>
        </div>

        <!-- Streak Days -->
        <div class="bg-foreground/5 backdrop-blur-3xl rounded-[2rem] border border-foreground/5 p-8 flex flex-col items-start shadow-xl relative overflow-hidden group">
          <div class="absolute -right-10 -bottom-10 w-40 h-40 bg-amber-500/10 rounded-full blur-[40px] group-hover:scale-150 transition-transform duration-700"></div>
          <Zap class="w-8 h-8 text-amber-500 mb-6" />
          <div class="text-[12px] font-bold text-foreground/40 uppercase tracking-widest mb-2">最高连续天数</div>
          <div class="text-4xl font-black text-foreground font-mono tracking-tighter">
            {{ stats.streakDays || 0 }}<span class="text-xl text-foreground/30 font-sans tracking-normal ml-2">天</span>
          </div>
        </div>
      </div>

      <!-- Analytics Area -->
      <div class="grid grid-cols-1 gap-8">

        <!-- Genre Distribution (Right - 1/3) -->
        <div class="bg-foreground/5 backdrop-blur-3xl rounded-[2rem] border border-foreground/5 p-8 shadow-xl flex flex-col">
          <div class="flex items-center gap-3 mb-8">
             <Music class="w-5 h-5 text-foreground/50" />
             <h3 class="text-lg font-black text-foreground uppercase tracking-widest">曲风分布</h3>
          </div>
          
          <div class="flex-1 flex flex-col justify-center gap-6">
             <div v-for="(count, genre) in stats.genreDistribution || {}" :key="genre" class="flex flex-col gap-2">
                <div class="flex justify-between items-end">
                  <span class="text-xs font-bold text-foreground">{{ genre }}</span>
                  <span class="text-[10px] font-mono text-foreground/40">{{ Math.round((count / totalGenrePoints) * 100) }}%</span>
                </div>
                <div class="w-full h-1 bg-foreground/10 rounded-full overflow-hidden">
                  <div class="h-full bg-gradient-to-r from-brand to-purple-500 rounded-full" :style="{ width: `${(count / totalGenrePoints) * 100}%` }"></div>
                </div>
             </div>
             
             <div v-if="Object.keys(stats.genreDistribution || {}).length === 0" class="text-center text-foreground/30 text-sm italic">
                暂无数据
             </div>
          </div>
        </div>
      </div>

      <!-- Monthly Top Songs Timeline -->
      <div class="mt-16">
        <h3 class="text-3xl font-black text-foreground mb-10 text-center tracking-tight">每月最佳曲目时间线</h3>
        
        <div class="flex flex-col gap-8 max-w-4xl mx-auto pl-4 md:pl-0">
          <div 
            v-for="(record, index) in stats.monthlyTopSongs || []" 
            :key="record.month"
            class="relative flex items-center md:items-stretch group"
          >
            <!-- Timeline connector -->
            <div v-if="index !== stats.monthlyTopSongs.length - 1" class="absolute left-[33px] md:left-[80px] top-[100px] bottom-[-40px] w-0.5 bg-foreground/5 group-hover:bg-brand/20 transition-colors"></div>
            
            <!-- Month Label -->
            <div class="hidden md:flex w-[160px] shrink-0 items-center justify-center relative">
              <div class="bg-background border-2 border-foreground/10 text-foreground text-sm font-black uppercase tracking-widest py-2 px-6 rounded-full z-10 group-hover:border-brand group-hover:text-brand transition-colors">
                {{ record.month }}
              </div>
            </div>
            
            <!-- Card -->
            <div class="flex-1 bg-foreground/5 backdrop-blur-3xl rounded-[2rem] border border-foreground/5 p-6 shadow-xl hover:-translate-y-1 hover:shadow-2xl transition-all ml-12 md:ml-0 relative">
               
               <!-- Mobile Date Bubble -->
               <div class="md:hidden absolute -left-6 top-1/2 -translate-y-1/2 w-12 h-12 bg-background border-2 border-foreground/10 text-foreground rounded-full flex items-center justify-center z-10 group-hover:border-brand transition-colors shadow-lg">
                 <span class="text-[10px] font-bold">{{ formatMonth(record.month) }}</span>
               </div>

               <div v-if="record.topSong" class="flex items-center gap-6" @click="playSong(record.topSong)">
                 <!-- Playable Cover -->
                 <div class="relative w-24 h-24 rounded-2xl overflow-hidden shrink-0 shadow-lg cursor-pointer group/cover">
                   <img :src="record.topSong.coverUrl || defaultCover" @error="onImageError" class="w-full h-full object-cover group-hover/cover:scale-110 transition-transform duration-700" />
                   <div class="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/cover:opacity-100 transition-opacity">
                     <PlayCircle class="w-10 h-10 text-white fill-white/20" />
                   </div>
                 </div>
                 
                 <!-- Song Info -->
                 <div class="flex flex-col min-w-0 pr-4">
                   <div class="text-[10px] font-bold text-brand uppercase tracking-widest mb-1 font-mono">最常播放 · {{ record.playCount }} 次</div>
                   <h4 class="text-lg font-bold text-foreground truncate cursor-pointer hover:text-brand transition-colors flex items-center gap-1.5">
                      <span class="truncate">{{ record.topSong.title }}</span>
                      <Crown v-if="record.topSong.isVip" class="w-3 h-3 text-amber-400 fill-amber-400 shrink-0 translate-y-[0.5px]" />
                   </h4>
                   <p class="text-sm text-foreground/40 truncate font-serif italic">{{ record.topSong.artist }}</p>
                 </div>
               </div>
               
               <div v-else class="flex h-24 items-center pl-4 text-foreground/30 text-sm italic">
                  此月份并无特别的数据记录...
               </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>
