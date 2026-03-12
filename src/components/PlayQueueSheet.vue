<script setup lang="ts">
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle 
} from '@/components/ui/sheet'
import { Play, Music, Trash2, X } from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { ScrollArea } from '@/components/ui/scroll-area'

const playerStore = usePlayerStore()

const handlePlayTrack = (song: any) => {
  playerStore.play(song)
}

const handleRemoveTrack = (e: Event, songId: string) => {
  e.stopPropagation()
  playerStore.removeFromPlaylist(songId)
}

const handleClearQueue = () => {
  if (confirm('确定要清空播放队列吗？')) {
    playerStore.clearPlaylist()
  }
}
</script>

<template>
  <SheetContent class="w-full sm:max-w-md bg-background/95 backdrop-blur-3xl border-foreground/5 text-foreground p-0 flex flex-col">
    <SheetHeader class="p-6 pb-2">
      <SheetTitle class="text-foreground flex items-center gap-3">
        <div class="flex items-center gap-2">
          <Music class="w-5 h-5 text-brand" />
          <span>播放队列</span>
          <span class="text-xs font-mono text-foreground/30 font-normal ml-1">({{ playerStore.playlist.length }} tracks)</span>
        </div>
        <button 
          v-if="playerStore.playlist.length > 0"
          @click="handleClearQueue"
          class="p-1.5 rounded-md hover:bg-foreground/5 text-foreground/20 hover:text-brand transition-all outline-none"
          title="清空队列"
        >
          <Trash2 :size="16" />
        </button>
      </SheetTitle>
    </SheetHeader>

    <ScrollArea class="flex-1 px-4">
      <div class="flex flex-col gap-1 py-4">
        <div 
          v-for="(song, index) in playerStore.playlist" 
          :key="song.id || index"
          @click="handlePlayTrack(song)"
          class="group flex items-center gap-4 p-3 rounded-xl transition-all cursor-pointer border border-transparent"
          :class="playerStore.currentSong?.id === song.id ? 'bg-brand/10 border-brand/20' : 'hover:bg-foreground/5'"
        >
          <!-- Track Info -->
          <div class="w-10 h-10 rounded-lg overflow-hidden relative shrink-0 shadow-md">
            <img :src="song.coverUrl" class="w-full h-full object-cover" />
            <div 
              v-if="playerStore.currentSong?.id === song.id" 
              class="absolute inset-0 bg-brand/40 flex items-center justify-center"
            >
              <div class="flex gap-0.5 items-end h-3">
                <div class="w-0.5 bg-white animate-pulse" style="height: 60%"></div>
                <div class="w-0.5 bg-white animate-pulse" style="height: 100%; animation-delay: 0.2s"></div>
                <div class="w-0.5 bg-white animate-pulse" style="height: 40%; animation-delay: 0.4s"></div>
              </div>
            </div>
          </div>

          <div class="flex flex-col flex-1 min-w-0">
            <h4 
              class="text-sm font-bold truncate transition-colors"
              :class="playerStore.currentSong?.id === song.id ? 'text-brand' : 'text-foreground/80 group-hover:text-foreground'"
            >
              {{ song.title }}
            </h4>
            <span class="text-[11px] text-foreground/40 truncate mt-0.5">{{ song.artist }}</span>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-2">
            <Play v-if="playerStore.currentSong?.id !== song.id" :size="14" class="text-brand fill-brand opacity-0 group-hover:opacity-100 transition-opacity" />
            <button 
              @click="handleRemoveTrack($event, song.id)"
              class="p-1.5 rounded-md hover:bg-foreground/10 text-foreground/20 hover:text-foreground transition-all md:opacity-0 group-hover:opacity-100"
            >
              <X :size="14" />
            </button>
          </div>
        </div>
      </div>
    </ScrollArea>

    <!-- Footer Space -->
    <div class="h-24 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
  </SheetContent>
</template>

<style scoped>
:deep(.custom-scrollbar::-webkit-scrollbar) { width: 4px; }
:deep(.custom-scrollbar::-webkit-scrollbar-thumb) { background: rgba(255, 0, 85, 0.2); border-radius: 4px; }
</style>
