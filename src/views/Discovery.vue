<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { 
  Compass, Music2, Headphones, Radio, Sparkles, 
  Play, Heart, MoreHorizontal, ChevronRight
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { useDynamicTheme } from '@/composables/useDynamicTheme'
import SongCardSkeleton from '@/components/SongCardSkeleton.vue'

const playerStore = usePlayerStore()
const { currentThemeColor } = useDynamicTheme()

const isLoading = ref(true)
const activeMood = ref('全部')
const hoverColor = ref('')

const moods = ['全部', '放松', '专注', '运动', '派对', '伤感', '甜蜜']

const discoveryPlaylists = [
  { 
    id: 'd1', title: "浮光掠影", 
    desc: "捕捉都市霓虹下的微光氛围", 
    img: "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?q=80&w=800",
    color: "#FF3366", tags: ["电子", "城市"]
  },
  { 
    id: 'd2', title: "旷野之息", 
    desc: "在大自然中寻找声音的根基", 
    img: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=800",
    color: "#10B981", tags: ["民谣", "自然"]
  },
  { 
    id: 'd3', title: "赛博脉动", 
    desc: "解码未来的电子节拍", 
    img: "https://images.unsplash.com/photo-1605810230434-7631ac76ec81?q=80&w=800",
    color: "#8B5CF6", tags: ["EDM", "合成器"]
  },
  { 
    id: 'd4', title: "深海沉溺", 
    desc: "感受水面下的寂静律动", 
    img: "https://images.unsplash.com/photo-1551244072-5d12893278ab?q=80&w=800",
    color: "#3B82F6", tags: ["Ambient", "后摇"]
  },
  { 
    id: 'd5', title: "复古金曲", 
    desc: "穿梭回 80 年代的黄金岁月", 
    img: "https://images.unsplash.com/photo-1459749411177-042180ce673c?q=80&w=800",
    color: "#F59E0B", tags: ["流行", "怀旧"]
  },
  { 
    id: 'd6', title: "极简主义", 
    desc: "纯粹旋律带来的呼吸空间", 
    img: "https://images.unsplash.com/photo-1514525253361-bee8718a300c?q=80&w=800",
    color: "#6B7280", tags: ["古典", "极简"]
  }
]

onMounted(() => {
  setTimeout(() => {
    isLoading.value = false
  }, 800)
})

const handlePlay = (playlist: any) => {
  const mockSongs = [
    { id: `disc-${playlist.id}-1`, title: playlist.title + ' Vol.1', artist: 'Melora Selection', duration: 240, coverUrl: playlist.img, musicUrl: '' },
    { id: `disc-${playlist.id}-2`, title: playlist.title + ' Vol.2', artist: 'Various Artists', duration: 180, coverUrl: playlist.img, musicUrl: '' }
  ]

  playerStore.playlist = mockSongs
  playerStore.play(mockSongs[0])
}

const handleHover = (color: string) => {
  hoverColor.value = color
}

const handleLeave = () => {
  hoverColor.value = ''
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
      <div class="space-y-2 animate-in fade-in slide-in-from-top-4 duration-1000">
        <div class="flex items-center gap-2 text-brand/80 font-mono text-[9px] tracking-[0.3em] uppercase">
          <Sparkles :size="12" />
          <span>Curated For You</span>
        </div>
        <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
          发现 <span class="text-foreground/40 font-serif italic text-xl">Discovery</span>
        </h1>
      </div>


      <!-- Mood Selector (奶油感滑动) -->
      <div class="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar animate-in fade-in slide-in-from-top-4 duration-1000 delay-100">
        <button 
          v-for="mood in moods" 
          :key="mood"
          @click="activeMood = mood"
          :class="[
            'px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-500 whitespace-nowrap',
            activeMood === mood 
              ? 'bg-brand text-foreground shadow-brand scale-105' 
              : 'bg-foreground/5 text-foreground/40 hover:bg-foreground/10 hover:text-foreground'
          ]"
        >
          {{ mood }}
        </button>
      </div>


      <!-- Main Content Matrix (级联入场) -->
      <div v-if="isLoading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        <SongCardSkeleton v-for="i in 6" :key="i" />
      </div>

      <div 
        v-else 
        class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-10"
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
          <div class="relative aspect-square rounded-xl overflow-hidden shadow-2xl transition-all duration-700 group-hover:-translate-y-1.5 group-hover:scale-[1.02]">
            <img 
              :src="item.img" 
              :alt="item.title"
              loading="lazy"
              class="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
            />

            
            <!-- Overlay -->
            <div class="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-end p-6">
              <button 
                @click="handlePlay(item)"
                class="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center shadow-2xl transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-100 hover:scale-110 active:scale-95"
              >
                <Play :size="24" fill="currentColor" />
              </button>
            </div>

            <!-- Tags -->
            <div class="absolute top-4 left-4 flex gap-2">
              <span 
                v-for="tag in item.tags" 
                :key="tag"
                class="px-3 py-1 bg-black/40 backdrop-blur-md rounded-full text-[10px] uppercase tracking-widest text-white border border-white/20"
              >
                {{ tag }}
              </span>
            </div>
          </div>

          <!-- Info -->
          <div class="space-y-0.5 px-0.5">
            <h3 class="text-base font-bold text-foreground group-hover:text-brand transition-colors duration-300 font-sans">
              {{ item.title }}
            </h3>
            <p class="text-[12px] text-foreground/60 line-clamp-1 font-serif italic">
              {{ item.desc }}
            </p>
          </div>

        </div>
      </div>

      <!-- Secondary Row: Recently Added (精简列表) -->
      <div class="space-y-8 pt-8 animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-500">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-bold flex items-center gap-2 font-sans">
            <Compass :size="18" class="text-brand" />
            新曲直击 <span class="text-foreground/40 font-serif italic lowercase tracking-tight">New Arrivals</span>
          </h2>
          <button class="text-[10px] text-foreground/50 hover:text-brand transition-colors flex items-center gap-1 group uppercase tracking-widest font-bold">
            View All <ChevronRight :size="12" class="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>


        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div 
            v-for="i in 4" 
            :key="i"
            class="flex items-center gap-4 p-3 rounded-xl hover:bg-foreground/5 transition-all duration-300 group cursor-pointer border border-transparent hover:border-foreground/5"
          >
            <div class="w-16 h-16 rounded-lg overflow-hidden bg-foreground/5 relative">
              <img :src="`https://picsum.photos/seed/${i+50}/200`" loading="lazy" class="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
              <div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 bg-black/20 transition-opacity">
                <Play :size="16" fill="white" />
              </div>
            </div>
            <div class="flex-1 min-w-0">
              <p class="font-bold text-base truncate group-hover:text-brand transition-colors">午后的一场雨</p>
              <p class="text-xs text-foreground/60 uppercase tracking-widest mt-0.5">Lofi / Chill</p>
            </div>
            <button class="opacity-0 group-hover:opacity-100 p-2 text-foreground/50 hover:text-foreground transition-opacity">
              <MoreHorizontal :size="18" />
            </button>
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
