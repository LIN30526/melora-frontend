<script setup lang="ts">
import { ref } from 'vue'
import {
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet'
import { usePlayerStore } from '@/stores/player'
import { Play, Music, Trash2, X, AlertTriangle } from 'lucide-vue-next'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/stores/app'

const playerStore = usePlayerStore()
const appStore = useAppStore()
const isClearDialogOpen = ref(false)

const handlePlayTrack = (song: any) => {
  playerStore.play(song)
}

const handleRemoveTrack = (e: Event, songId: string) => {
  e.stopPropagation()
  playerStore.removeFromPlaylist(songId)
}

const handleClearQueue = () => {
  playerStore.clearPlaylist()
  isClearDialogOpen.value = false
}
</script>

<template>
  <SheetContent
    class="w-full sm:max-w-md bg-background/95 backdrop-blur-3xl border-foreground/5 text-foreground p-0 flex flex-col">
    <SheetHeader class="p-6 pb-2">
      <SheetTitle class="text-foreground flex items-center gap-3">
        <div class="flex items-center gap-2">
          <Music class="w-5 h-5 text-brand" />
          <span>播放队列</span>
          <span class="text-xs font-mono text-foreground/30 font-normal ml-1">({{ playerStore.playlist.length }}
            tracks)</span>
        </div>
        <button v-if="playerStore.playlist.length > 0" @click="isClearDialogOpen = true"
          class="p-1.5 rounded-md hover:bg-foreground/5 text-foreground/20 hover:text-brand transition-all outline-none"
          title="清空队列">
          <Trash2 :size="16" />
        </button>
      </SheetTitle>
    </SheetHeader>

    <ScrollArea class="flex-1 px-4">
      <div class="flex flex-col gap-1 py-4">
        <div v-for="(song, index) in playerStore.playlist" :key="song.id || index" @click="handlePlayTrack(song)"
          class="group flex items-center gap-4 p-3 rounded-xl transition-all cursor-pointer border border-transparent"
          :class="playerStore.currentSong?.id === song.id ? 'bg-brand/10 border-brand/20' : 'hover:bg-foreground/5'">
          <!-- Track Info -->
          <div class="w-10 h-10 rounded-lg overflow-hidden relative shrink-0 shadow-md">
            <img :src="song.coverUrl" class="w-full h-full object-cover" />
            <div v-if="playerStore.currentSong?.id === song.id"
              class="absolute inset-0 bg-brand/40 flex items-center justify-center">
              <div class="flex gap-0.5 items-end h-3">
                <div class="w-0.5 bg-white animate-pulse" style="height: 60%"></div>
                <div class="w-0.5 bg-white animate-pulse" style="height: 100%; animation-delay: 0.2s"></div>
                <div class="w-0.5 bg-white animate-pulse" style="height: 40%; animation-delay: 0.4s"></div>
              </div>
            </div>
          </div>

          <div class="flex flex-col flex-1 min-w-0">
            <h4 class="text-sm font-bold truncate transition-colors"
              :class="playerStore.currentSong?.id === song.id ? 'text-brand' : 'text-foreground/80 group-hover:text-foreground'">
              {{ song.title }}
            </h4>
            <span class="text-[11px] text-foreground/40 truncate mt-0.5">{{ song.artist }}</span>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-2">
            <Play v-if="playerStore.currentSong?.id !== song.id" :size="14"
              class="text-brand fill-brand opacity-0 group-hover:opacity-100 transition-opacity" />
            <button @click="handleRemoveTrack($event, song.id)"
              class="p-1.5 rounded-md hover:bg-foreground/10 text-foreground/20 hover:text-foreground transition-all md:opacity-0 group-hover:opacity-100">
              <X :size="14" />
            </button>
          </div>
        </div>
      </div>
    </ScrollArea>

    <!-- Footer Space -->
    <div class="h-24 bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
    <!-- Dialog for Clearing Queue -->
    <Dialog v-model:open="isClearDialogOpen">
      <DialogContent :class="[
          'border-border sm:rounded-[24px] p-0 overflow-hidden max-w-[380px] shadow-brand transition-all duration-300',
          appStore.theme === 'light' ? 'bg-white' : 'bg-background/95 backdrop-blur-3xl'
        ]">
        <DialogTitle class="sr-only">清空播放队列</DialogTitle>
        
        <div class="px-8 pt-8 pb-5 flex flex-col items-center">
          <!-- Icon -->
          <div class="w-16 h-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center mb-5 shadow-brand relative">
            <AlertTriangle class="w-8 h-8 text-brand drop-shadow-[0_0_10px_var(--brand-glow)]" stroke-width="2.5" />
            <div class="absolute inset-0 rounded-full bg-brand/10 blur-xl animate-pulse"></div>
          </div>
          
          <h3 class="text-xl font-black text-foreground text-center mb-2 tracking-wide font-sans">
            清空队列
          </h3>
          
          <p class="text-foreground/40 text-[13px] text-center font-medium leading-relaxed font-sans px-2">
            确定要清空当前的播放队列吗？此操作将停止当前播放。
          </p>
        </div>
        
        <div class="flex items-center gap-4 px-8 pb-8">
          <button 
            @click="isClearDialogOpen = false"
            class="flex-1 h-11 rounded-full border border-border bg-transparent hover:bg-foreground/5 transition-all font-bold text-[13px] text-foreground/70 hover:text-foreground tracking-widest uppercase"
          >
            取消
          </button>
          <button 
            @click="handleClearQueue"
            class="flex-1 h-11 rounded-full bg-brand hover:brightness-110 text-primary-foreground transition-all font-bold text-[13px] tracking-widest uppercase shadow-brand hover:scale-[1.03] active:scale-[0.97]"
          >
            确认清空
          </button>
        </div>
      </DialogContent>
    </Dialog>
  </SheetContent>
</template>

<style scoped>
:deep(.custom-scrollbar::-webkit-scrollbar) {
  width: 4px;
}

:deep(.custom-scrollbar::-webkit-scrollbar-thumb) {
  background: rgba(255, 0, 85, 0.2);
  border-radius: 4px;
}
</style>
