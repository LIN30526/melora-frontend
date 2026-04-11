<script setup lang="ts">
import { ref, watch } from 'vue'
import { 
  Dialog, 
  DialogContent, 
  DialogTitle, 
  DialogDescription 
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Play, Music2, Loader2, Sparkles } from 'lucide-vue-next'
import { getSimilarSongs } from '@/api/song'
import type { Song } from '@/api/types'
import { usePlayerStore } from '@/stores/player'
import { toast } from 'vue-sonner'

const props = defineProps<{
  open: boolean
  song: Song | null
}>()

const emit = defineEmits(['update:open'])

const playerStore = usePlayerStore()
const similarSongs = ref<Song[]>([])
const isLoading = ref(false)

const fetchSimilar = async () => {
  if (!props.song) return
  isLoading.value = true
  try {
    const res = await getSimilarSongs(props.song.id, 12)
    if (res.code === 200) {
      similarSongs.value = res.data
    }
  } catch (err) {
    console.error('Failed to fetch similar songs:', err)
    toast.error('无法获取相似曲目')
  } finally {
    isLoading.value = false
  }
}

watch(() => props.open, (newVal) => {
  if (newVal) {
    fetchSimilar()
  } else {
    similarSongs.value = []
  }
})

const handlePlaySong = (song: Song) => {
  playerStore.playWithContext(song)
  emit('update:open', false)
}

const defaultCover = '/default-cover.svg'
const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}

</script>

<template>
  <Dialog :open="open" @update:open="val => emit('update:open', val)">
    <DialogContent class="bg-background/90 backdrop-blur-3xl border-border sm:rounded-[32px] p-0 overflow-hidden max-w-[500px] shadow-brand z-[200]">
      <!-- Header with Brand Glow -->
      <div class="px-8 pt-10 pb-6 flex flex-col items-center relative overflow-hidden">
        <div class="absolute -top-24 -right-20 w-48 h-48 bg-brand/10 rounded-full blur-[60px] pointer-events-none"></div>
        
        <div class="w-16 h-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center mb-5 shadow-brand relative z-10">
          <Sparkles class="w-8 h-8 text-brand drop-shadow-[0_0_8px_var(--brand-glow)]" stroke-width="2.5" />
        </div>
        
        <div class="space-y-2 text-center relative z-10">
          <DialogTitle class="text-2xl font-black text-foreground tracking-tight font-sans">探索相似频率</DialogTitle>
          <DialogDescription class="text-foreground/40 text-[13px] font-medium font-serif italic" v-if="song">
            基于《{{ song.title }}》的智能感知算法分析
          </DialogDescription>
        </div>
      </div>

      <div class="px-6 pb-8 min-h-[300px] flex flex-col">
        <div v-if="isLoading" class="flex-1 flex flex-col items-center justify-center gap-4 py-10 opacity-50">
          <Loader2 class="w-8 h-8 animate-spin text-brand" />
          <p class="text-xs font-bold tracking-widest uppercase">正在检索重叠的声波...</p>
        </div>

        <ScrollArea v-else-if="similarSongs.length > 0" class="max-h-[400px] pr-4">
          <div class="grid grid-cols-1 gap-3">
            <div 
              v-for="(s, index) in similarSongs" 
              :key="s.id"
              @click="handlePlaySong(s)"
              class="flex items-center gap-4 p-3 rounded-2xl hover:bg-white/5 border border-transparent hover:border-white/5 group cursor-pointer transition-all animate-in fade-in slide-in-from-bottom-2 duration-500"
              :style="{ animationDelay: `${index * 50}ms` }"
            >
              <div class="w-12 h-12 rounded-xl overflow-hidden relative flex-shrink-0 shadow-lg">
                <img :src="s.coverUrl || defaultCover" @error="onImageError" class="w-full h-full object-cover transition-transform group-hover:scale-110" />
                <div class="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Play class="w-5 h-5 text-white fill-white" />
                </div>
              </div>
              
              <div class="flex-1 min-w-0">
                <div class="text-[14px] font-bold text-foreground truncate group-hover:text-brand transition-colors">{{ s.title }}</div>
                <div class="text-[11px] text-foreground/40 truncate font-serif italic">{{ s.artist }}</div>
              </div>

              <div class="opacity-0 group-hover:opacity-100 transition-opacity pr-2">
                <Music2 class="w-4 h-4 text-brand" />
              </div>
            </div>
          </div>
        </ScrollArea>

        <div v-else class="flex-1 flex flex-col items-center justify-center gap-4 py-10 opacity-30">
          <Music2 class="w-10 h-10" />
          <p class="text-sm font-medium italic">未发现具有显著相似度的频率...</p>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
