<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  History, Clock, Play, Heart, MoreHorizontal, 
  Trash2, Share2, ListMusic, ChevronRight
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'

const playerStore = usePlayerStore()
const isLoading = ref(true)

// --- Mock History Data ---
const historyGroups = [
  {
    label: '今天',
    items: [
      { id: 'h1', title: '晴天', artist: '周杰伦', time: '10:24', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=200', musicUrl: '' },
      { id: 'h2', title: '悬溺', artist: '葛东琪', time: '09:15', cover: 'https://images.unsplash.com/photo-1514525253361-bee8718a300c?q=80&w=200', musicUrl: '' },
      { id: 'h3', title: '午后的一场雨', artist: 'Lofi Chill', time: '08:45', cover: 'https://picsum.photos/seed/51/200', musicUrl: '' },
    ]
  },
  {
    label: '昨天',
    items: [
      { id: 'h4', title: '夜曲', artist: '周杰伦', time: '18:50', cover: 'https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=200', musicUrl: '' },
      { id: 'h5', title: '独立之声', artist: '告五人', time: '14:20', cover: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?q=80&w=200', musicUrl: '' },
    ]
  }
]


onMounted(() => {
  setTimeout(() => {
    isLoading.value = false
  }, 600)
})

const handlePlay = (item: any) => {
  playerStore.play({
    id: item.id,
    title: item.title,
    artist: item.artist,
    coverUrl: item.cover,
    duration: 200,
    musicUrl: ''
  })
}
</script>

<template>
  <div class="px-6 py-6 md:px-10 md:py-10 space-y-8 animate-in fade-in duration-1000">

    <!-- Header -->
    <div class="flex items-end justify-between border-b border-foreground/5 pb-6">
      <div class="space-y-2">
        <div class="flex items-center gap-2 text-brand/80 font-mono text-[9px] tracking-[0.3em] uppercase">
          <History :size="12" />
          <span>Playback History</span>
        </div>
        <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
          历史记录 <span class="text-foreground/40 font-serif italic text-xl">Recent</span>
        </h1>
      </div>

      
      <button class="flex items-center gap-2 px-4 py-2 bg-foreground/10 hover:bg-foreground/15 rounded-full transition-all text-xs text-foreground/70 hover:text-foreground border border-foreground/10">
        <Trash2 :size="14" />
        <span>清空全部</span>
      </button>
    </div>

    <!-- History Groups -->
    <div v-if="isLoading" class="space-y-12">
      <div v-for="g in 2" :key="g" class="space-y-6">
        <div class="h-6 w-24 bg-foreground/5 rounded-md animate-pulse"></div>
        <div class="space-y-3">
          <div v-for="i in 3" :key="i" class="h-16 w-full bg-foreground/5 rounded-xl animate-pulse"></div>
        </div>
      </div>
    </div>

    <div v-else class="space-y-10 pb-24">

      <div 
        v-for="(group, gIndex) in historyGroups" 
        :key="group.label"
        class="space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-700"
        :style="{ animationDelay: `${gIndex * 150}ms` }"
      >
        <h2 class="text-[11px] font-bold text-foreground/60 uppercase tracking-[0.2em] flex items-center gap-3">
          {{ group.label }}
          <div class="h-px flex-1 bg-foreground/10"></div>
        </h2>


        <div class="space-y-1">
          <div 
            v-for="(item, index) in group.items" 
            :key="item.id"
            class="group flex items-center gap-4 p-3 rounded-xl hover:bg-foreground/5 transition-all duration-300 relative overflow-hidden"
          >

            <!-- Index / Status -->
            <div class="w-10 text-center text-xs font-mono text-foreground/50 group-hover:text-brand transition-colors">
              <span class="group-hover:hidden">{{ index + 1 }}</span>
              <Play :size="14" class="hidden group-hover:inline-block mx-auto" fill="currentColor" />
            </div>

            <!-- Cover -->
            <div class="w-12 h-12 rounded-lg overflow-hidden bg-foreground/5 shadow-lg group-hover:scale-105 transition-transform duration-500">
              <img :src="item.cover" class="w-full h-full object-cover" />
            </div>


            <!-- Info -->
            <div class="flex-1 min-w-0">
              <h3 class="font-bold text-sm truncate group-hover:text-brand transition-colors font-sans text-foreground">
                {{ item.title }}
              </h3>
              <p class="text-xs text-foreground/70 font-serif italic mt-0.5">{{ item.artist }}</p>
            </div>


            <!-- Played Time -->
            <div class="hidden md:flex items-center gap-2 text-xs font-mono text-foreground/50">
              <Clock :size="12" />
              <span>{{ item.time }}</span>
            </div>

            <!-- Actions (Native Feel) -->
            <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button class="p-2 text-foreground/40 hover:text-foreground hover:bg-foreground/5 rounded-full transition-all">
                <Heart :size="16" />
              </button>
              <button class="p-2 text-foreground/40 hover:text-foreground hover:bg-foreground/5 rounded-full transition-all">
                <ListMusic :size="16" />
              </button>
              <button class="p-2 text-foreground/40 hover:text-foreground hover:bg-foreground/5 rounded-full transition-all">
                <Share2 :size="16" />
              </button>
              <button class="p-2 text-foreground/40 hover:text-red-500 hover:bg-red-500/10 rounded-full transition-all">
                <Trash2 :size="16" />
              </button>
              <button class="p-2 text-foreground/40 hover:text-foreground hover:bg-foreground/5 rounded-full transition-all ml-1">
                <MoreHorizontal :size="16" />
              </button>
            </div>


            <!-- Absolute Click Listener -->
            <div class="absolute inset-x-0 inset-y-0 cursor-pointer z-0" @click="handlePlay(item)"></div>
          </div>
        </div>
      </div>
      
      <!-- List Footer -->
      <div class="text-center pt-8 opacity-20 hover:opacity-100 transition-opacity cursor-default">
          <p class="text-[10px] uppercase tracking-[0.4em] font-medium">End of History / 到底记录了</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 增加平滑滚动交互感 */
.group:active {
  background-color: rgba(255, 255, 255, 0.08);
  transform: scale(0.995);
}
</style>
