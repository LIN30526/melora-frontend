<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { 
  Clock, Play, Heart, MoreHorizontal, 
  Trash2, Share2, ListMusic, Music, Crown
} from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { getPlayHistory, clearPlayHistory, removePlayHistory } from '@/api/history'
import { toggleFavoriteSong } from '@/api/song'
import { toast } from 'vue-sonner'
import type { Song } from '@/api/types'
import EmptyState from '@/components/EmptyState.vue'
import SongContextMenu from '@/components/SongContextMenu.vue'

const router = useRouter()
const playerStore = usePlayerStore()
const historyItems = ref<any[]>([])
const isLoading = ref(true)

const fetchHistory = async () => {
  try {
    isLoading.value = true
    const res = await getPlayHistory()
    if (res.code === 200) {
      historyItems.value = res.data.list || []
    }
  } catch (err) {
    console.error('Failed to fetch history:', err)
  } finally {
    isLoading.value = false
  }
}

const handleClearHistory = async () => {
  try {
    const res = await clearPlayHistory()
    if (res.code === 200) {
      toast.success('历史记录已清空')
      historyItems.value = []
    }
  } catch (err) {
    toast.error('操作失败')
  }
}

const defaultCover = 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=1000&auto=format&fit=crop'
const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}

onMounted(() => {
  fetchHistory()
})

const handleToggleFavorite = async (item: any) => {
  if (!item.song) return
  try {
    const res = await toggleFavoriteSong(item.song.id)
    if (res.code === 200) {
      item.song.isFavorited = !item.song.isFavorited
      toast.success(item.song.isFavorited ? '已收藏' : '已取消收藏')
    }
  } catch (err) {
    toast.error('操作失败')
  }
}

const handleRemoveHistory = async (item: any) => {
  try {
    const res = await removePlayHistory(item.id)
    if (res.code === 200) {
      toast.success('已删除记录')
      historyItems.value = historyItems.value.filter(h => h.id !== item.id)
    }
  } catch (err) {
    toast.error('删除失败')
  }
}

const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

const groupedHistory = computed(() => {
  const groups: Record<'今天' | '昨天' | '本周较早时候' | '更早以前', any[]> = {
    '今天': [],
    '昨天': [],
    '本周较早时候': [],
    '更早以前': []
  }

  historyItems.value.forEach(item => {
    const date = dayjs(item.playedAt)
    const now = dayjs()

    if (date.isSame(now, 'day')) {
      groups['今天'].push(item)
    } else if (date.isSame(now.subtract(1, 'day'), 'day')) {
      groups['昨天'].push(item)
    } else if (date.isAfter(now.startOf('week'))) {
      groups['本周较早时候'].push(item)
    } else {
      groups['更早以前'].push(item)
    }
  })

  return Object.entries(groups)
    .filter(([_, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }))
})
</script>

<template>
  <div class="px-6 py-6 md:px-10 md:py-10 space-y-8 animate-in fade-in duration-1000">

    <!-- Header -->
    <div class="flex items-end justify-between pb-6">
      <div class="space-y-2">
        <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
          历史记录
        </h1>
        <p class="text-foreground/50 font-serif italic text-sm max-w-md">每一次驻足，都是时光留下的回响。</p>
      </div>

      
      <button 
        v-if="historyItems.length > 0"
        @click="handleClearHistory" 
        class="flex items-center gap-2 px-4 py-2 bg-foreground/10 hover:bg-foreground/15 rounded-full transition-all text-xs text-foreground/70 hover:text-foreground border border-foreground/10"
      >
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

    <div v-else class="space-y-12 pb-24">
      <div v-if="groupedHistory.length > 0" class="space-y-12">
        <div v-for="group in groupedHistory" :key="group.label" class="space-y-6">
          <!-- Group Header -->
          <div class="flex items-center gap-4 animate-in fade-in slide-in-from-left-4 duration-700">
            <h2 class="text-[10px] font-black uppercase tracking-[0.3em] text-brand bg-brand/5 px-3 py-1 rounded-md border border-brand/10 shadow-sm">
              {{ group.label }}
            </h2>
            <div class="h-px flex-1 bg-gradient-to-r from-brand/10 to-transparent"></div>
          </div>

          <!-- Group Items -->
          <div class="space-y-1">
            <div 
              v-for="(item, index) in group.items" 
              :key="item.id"
              class="group flex items-center gap-4 p-3 rounded-2xl hover:bg-foreground/[0.03] transition-all duration-500 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4"
              :style="{ animationDelay: `${index * 40}ms` }"
            >
              <!-- Index / Status -->
              <div class="w-10 text-center text-xs font-mono text-foreground/40 group-hover:text-brand transition-colors">
                <span class="group-hover:hidden">{{ index + 1 }}</span>
                <Play :size="14" class="hidden group-hover:inline-block mx-auto" fill="currentColor" />
              </div>

              <!-- Cover -->
              <div class="w-12 h-12 rounded-xl overflow-hidden bg-foreground/5 shadow-lg group-hover:scale-105 transition-transform duration-700">
                <img :src="item.song?.coverUrl || defaultCover" @error="onImageError" class="w-full h-full object-cover" />
              </div>

              <!-- Info -->
              <div class="flex-1 min-w-0">
                <h3 class="font-bold text-sm truncate group-hover:text-brand transition-colors font-sans text-foreground flex items-center gap-1.5">
                  <span class="truncate">{{ item.song?.title }}</span>
                  <Crown v-if="item.song?.isVip" class="w-3 h-3 text-amber-400 fill-amber-400 shrink-0 translate-y-[0.5px]" />
                </h3>
                <p class="text-xs text-foreground/50 mt-0.5 font-serif italic">{{ item.song?.artist }}</p>
              </div>

              <!-- Played Time (Relative formatted or just time) -->
              <div class="hidden md:flex items-center gap-2 text-xs font-mono text-foreground/30 group-hover:text-foreground/50 transition-colors">
                <Clock :size="12" />
                <span>{{ formatDuration(item.song?.duration || 0) }}</span>
              </div>

              <!-- Actions -->
              <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <button @click.stop="handleToggleFavorite(item)" class="p-2.5 text-foreground/40 hover:text-brand transition-all">
                    <Heart :size="18" :fill="item.song?.isFavorited ? 'currentColor' : 'none'" :class="item.song?.isFavorited ? 'text-brand' : ''" />
                  </button>
                  
                  <SongContextMenu :song="item.song">
                    <button class="p-2.5 text-foreground/40 hover:text-foreground transition-all">
                      <MoreHorizontal :size="18" />
                    </button>
                  </SongContextMenu>

                  <button @click.stop="handleRemoveHistory(item)" class="p-2.5 text-foreground/40 hover:text-red-500 transition-all ml-1" title="删除该记录">
                    <Trash2 :size="18" />
                  </button>
              </div>

              <!-- Absolute Click Listener -->
              <div class="absolute inset-x-0 inset-y-0 cursor-pointer z-0" @click="item.song && playerStore.playWithContext(item.song)"></div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Empty State -->
      <EmptyState 
        v-else 
        :icon="Clock" 
        title="暂无播放历史" 
        description="你听过的旋律都会被记录在这里。去发现一些新音乐吧？" 
        action-text="前往发现"
        @action="router.push('/discovery')"
      />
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
