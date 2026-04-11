<script setup lang="ts">
import { ref, defineProps } from 'vue'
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

const props = defineProps<{
  isInline?: boolean
}>()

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
  <component
    :is="isInline ? 'div' : SheetContent"
    class="w-full sm:max-w-md bg-background/95 backdrop-blur-3xl border-foreground/5 text-foreground p-0 flex flex-col h-full"
    v-bind="isInline ? {} : { class: 'w-full sm:max-w-md bg-background/95 backdrop-blur-3xl border-foreground/5 text-foreground p-0 flex flex-col' }"
  >
    <div v-if="isInline" class="hidden"></div> <!-- Placeholder for SheetHeader when inline if needed -->
    <div class="px-8 pt-8 pb-6 flex items-center justify-between relative overflow-hidden">
      <!-- Decorator mesh for header -->
      <div class="absolute -top-10 -right-10 w-32 h-32 bg-brand/5 blur-[50px] -z-10"></div>
      
      <div class="flex flex-col gap-0.5">
        <h2 class="text-2xl font-black italic tracking-tighter text-foreground flex items-center gap-2 group cursor-default">
          播放队列
          <div class="flex items-center gap-1 bg-foreground/5 px-2 py-0.5 rounded-full translate-y-[2px]">
            <span class="text-[9px] font-mono text-foreground/40 font-bold not-italic">{{ playerStore.playlist.length }}</span>
          </div>
        </h2>
        <div class="flex items-center gap-2 mt-1">
          <div class="w-1.5 h-1.5 rounded-full bg-brand animate-pulse"></div>
          <p class="text-[10px] uppercase tracking-[0.3em] font-black text-foreground/20">Up Next</p>
        </div>
      </div>

      <div v-if="playerStore.playlist.length > 0" class="flex items-center gap-2 relative z-10">
        <button 
          @click="playerStore.playlist.length > 0 && playerStore.play(playerStore.playlist[0])"
          class="w-10 h-10 flex items-center justify-center rounded-2xl bg-foreground/5 hover:bg-brand text-foreground/30 hover:text-white transition-all duration-500 hover:scale-110 active:scale-95 shadow-lg group/playall"
          title="播放全部"
        >
          <Play :size="16" fill="currentColor" class="translate-x-[1px] transition-transform group-hover/playall:scale-110" />
        </button>
        <button 
          @click="isClearDialogOpen = true"
          class="w-10 h-10 flex items-center justify-center rounded-2xl bg-foreground/5 hover:bg-red-500/10 text-foreground/30 hover:text-red-500 transition-all duration-500 hover:scale-110 active:scale-95"
          title="清空队列"
        >
          <Trash2 :size="16" />
        </button>
      </div>
    </div>
    
    <!-- Subtle Gradient Separator -->
    <div class="px-8 mb-2">
      <div class="h-[1px] w-full bg-gradient-to-r from-brand/20 via-foreground/5 to-transparent"></div>
    </div>

    <ScrollArea class="flex-1 px-4">
      <div class="flex flex-col gap-2 py-6">
        <div v-for="(song, index) in playerStore.playlist" :key="song.id || index" 
          @click="handlePlayTrack(song)"
          class="group flex items-center gap-4 p-4 rounded-2xl transition-all duration-500 cursor-pointer border relative overflow-hidden transform-gpu"
          :class="[
            playerStore.currentSong?.id === song.id 
              ? 'bg-brand/5 border-brand/30 shadow-[0_0_20px_rgba(255,0,85,0.1)] scale-[1.02] z-10' 
              : 'hover:bg-foreground/[0.03] border-transparent hover:translate-x-1'
          ]"
        >
          <!-- Active Glow Effect -->
          <div v-if="playerStore.currentSong?.id === song.id" class="absolute inset-0 bg-gradient-to-r from-brand/10 via-transparent to-transparent -z-10 animate-pulse"></div>
          
          <!-- Track Number / Index (Only on hover, or keep static but subtle) -->
          <div class="w-4 text-[10px] font-mono font-black text-foreground/10 group-hover:text-brand transition-colors shrink-0">
            {{ (index + 1).toString().padStart(2, '0') }}
          </div>

          <!-- Cover Art -->
          <div class="w-12 h-12 rounded-xl overflow-hidden relative shrink-0 shadow-lg transition-transform duration-500 group-hover:scale-105 border border-white/5">
            <img :src="song.coverUrl" class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
            
            <!-- Playing Indicator -->
            <div v-if="playerStore.currentSong?.id === song.id"
              class="absolute inset-0 bg-brand/40 backdrop-blur-[2px] flex items-center justify-center">
              <div class="flex gap-1 items-end h-4">
                <div class="w-0.5 bg-white animate-[musicBar_0.6s_ease-in-out_infinite]" style="height: 60%"></div>
                <div class="w-0.5 bg-white animate-[musicBar_0.8s_ease-in-out_infinite_0.1s]" style="height: 100%"></div>
                <div class="w-0.5 bg-white animate-[musicBar_0.7s_ease-in-out_infinite_0.2s]" style="height: 40%"></div>
              </div>
            </div>
          </div>

          <!-- Metadata -->
          <div class="flex flex-col flex-1 min-w-0">
            <h4 class="text-[15px] font-bold truncate transition-all duration-300"
              :class="playerStore.currentSong?.id === song.id ? 'text-brand drop-shadow-brand' : 'text-foreground/80 group-hover:text-foreground'">
              {{ song.title }}
            </h4>
            <div class="flex items-center gap-2 mt-0.5">
              <span class="text-[11px] font-bold text-foreground/30 truncate uppercase tracking-widest">{{ song.artist }}</span>
              <span v-if="playerStore.currentSong?.id === song.id" class="w-1 h-1 rounded-full bg-brand"></span>
              <span v-if="playerStore.currentSong?.id === song.id" class="text-[9px] font-black text-brand uppercase tracking-tighter animate-pulse">Now Playing</span>
            </div>
          </div>

          <!-- Action Container -->
          <div class="flex items-center gap-2 pointer-events-auto">
            <button 
              @click="handleRemoveTrack($event, song.id)"
              class="w-8 h-8 flex items-center justify-center rounded-xl bg-foreground/0 hover:bg-red-500/10 text-foreground/0 group-hover:text-foreground/30 hover:text-red-500 transition-all duration-300 transform-gpu hover:scale-110 active:scale-90"
            >
              <X :size="16" />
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
  </component>
</template>

<style scoped>
@keyframes musicBar {
  0%, 100% { height: 30%; }
  50% { height: 100%; }
}

:deep(.custom-scrollbar::-webkit-scrollbar) {
  width: 4px;
}

:deep(.custom-scrollbar::-webkit-scrollbar-thumb) {
  background: rgba(var(--brand-rgb, 255, 0, 85), 0.2);
  border-radius: 4px;
}

/* Glass card depth */
.shadow-brand {
  box-shadow: 0 10px 40px -10px rgba(var(--brand-rgb, 255, 0, 85), 0.2);
}

.drop-shadow-brand {
  filter: drop-shadow(0 0 8px rgba(var(--brand-rgb, 255, 0, 85), 0.4));
}
</style>
