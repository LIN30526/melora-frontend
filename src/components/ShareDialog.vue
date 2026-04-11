<script setup lang="ts">
import { ref, watch } from 'vue'
import { Share2, Copy, Check, X } from 'lucide-vue-next'
import { generateShareCode } from '@/api/userFeatures'
import { toast } from 'vue-sonner'
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/stores/app'
import type { Playlist } from '@/api/types'

const props = defineProps<{
  open: boolean
  playlist: Playlist | null
  initialMode?: 'normal' | 'collab'
}>()

const emit = defineEmits(['update:open'])

const appStore = useAppStore()
const isSharing = ref(false)
const isCopied = ref(false)
const shareMode = ref<'normal' | 'collab'>(props.initialMode || 'normal')
const currentShareCode = ref('')

const fetchShareCode = async () => {
  if (!props.playlist || !props.playlist.id) return
  isSharing.value = true
  try {
    const res = await generateShareCode(props.playlist.id)
    if (res.code === 200 && res.data) {
      currentShareCode.value = res.data
    }
  } catch (err) {
    toast.error('生成分享码失败')
  } finally {
    isSharing.value = false
  }
}

watch(() => props.open, (newVal) => {
  if (newVal && props.playlist) {
    fetchShareCode()
  }
})

const copyShareLink = async () => {
  if (!currentShareCode.value) return
  let shareUrl = `${window.location.origin}/share/${currentShareCode.value}`
  if (shareMode.value === 'collab') {
    shareUrl += '?mode=collab'
  }
  
  try {
    await navigator.clipboard.writeText(shareUrl)
    isCopied.value = true
    toast.success(shareMode.value === 'collab' ? '协作邀请链接已复制' : '分享链接已复制')
    setTimeout(() => { isCopied.value = false }, 2000)
  } catch (err) {
    toast.error('复制失败，请手动复制')
  }
}

const defaultCover = 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=1000&auto=format&fit=crop'
const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent :class="[
        'border-border sm:rounded-[32px] p-0 overflow-hidden max-w-[420px] shadow-brand transition-all duration-300 z-[200]',
        appStore.theme === 'light' ? 'bg-white' : 'bg-[#0E0A14]/95 backdrop-blur-3xl'
      ]">
      <DialogTitle class="sr-only">分享歌单</DialogTitle>
      
      <div class="relative">
        <!-- Header Glow -->
        <div class="absolute -top-20 -left-20 w-48 h-48 bg-brand/10 rounded-full blur-[60px] pointer-events-none"></div>
        
        <div class="px-8 pt-10 pb-6 flex flex-col items-center">
          <div class="w-20 h-20 rounded-3xl bg-brand/10 border border-brand/20 flex items-center justify-center mb-6 shadow-brand overflow-hidden relative group">
            <img v-if="playlist" :src="playlist.coverUrl || defaultCover" @error="onImageError" class="w-full h-full object-cover opacity-40 blur-[2px]" />
            <Share2 class="absolute w-8 h-8 text-brand drop-shadow-[0_0_8px_var(--brand-glow)]" stroke-width="2.5" />
          </div>
          
          <div class="space-y-1.5 text-center">
            <h3 class="text-2xl font-black text-foreground tracking-tight font-sans">分享音乐灵感</h3>
            <p class="text-foreground/40 text-[13px] font-medium font-serif italic px-6 text-center">
              {{ shareMode === 'collab' ? '邀请好友一起管理这个协作歌单' : '将这段旋律的频率，同步给那个懂你的人' }}
            </p>
          </div>
        </div>
        
        <div class="px-8 pb-10 space-y-6">
          <!-- Mode Toggle -->
          <div class="flex p-1 bg-foreground/5 rounded-2xl border border-foreground/5">
            <button 
              @click="shareMode = 'normal'"
              :class="[
                'flex-1 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all',
                shareMode === 'normal' ? 'bg-white shadow-sm text-brand' : 'text-foreground/30 hover:text-foreground/50'
              ]"
            >
              普通分享
            </button>
            <button 
              @click="shareMode = 'collab'"
              :class="[
                'flex-1 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all',
                shareMode === 'collab' ? 'bg-brand text-white shadow-brand' : 'text-foreground/30 hover:text-foreground/50'
              ]"
            >
              协作邀请
            </button>
          </div>

          <!-- Share Code Card -->
          <div class="bg-foreground/5 border border-foreground/5 rounded-[24px] p-6 flex flex-col items-center gap-4 relative group hover:bg-foreground/[0.08] transition-all">
            <div v-if="shareMode === 'collab'" class="absolute -top-3 right-6 px-3 py-1 rounded-full bg-brand text-[9px] font-black text-white uppercase tracking-widest shadow-brand animate-bounce">
              Collab
            </div>
            
            <div class="text-[10px] font-black text-foreground/30 uppercase tracking-[4px]">
              {{ shareMode === 'collab' ? '协作专属分享码' : '专属分享码' }}
            </div>
            <div class="text-4xl font-black tracking-widest text-brand font-mono drop-shadow-[0_0_15px_rgba(255,0,120,0.3)]">
              <span v-if="isSharing" class="animate-pulse">Loading...</span>
              <span v-else>{{ currentShareCode || '----' }}</span>
            </div>
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-col gap-3">
            <Button 
               @click="copyShareLink"
               :disabled="isSharing || !currentShareCode"
               class="w-full h-12 rounded-full bg-brand hover:brightness-110 text-primary-foreground font-bold text-sm transition-all flex items-center justify-center gap-3 shadow-brand disabled:opacity-50"
            >
              <Check v-if="isCopied" :size="18" />
              <Copy v-else :size="18" />
              {{ isCopied ? '已复制链接' : (shareMode === 'collab' ? '复制协作邀请' : '复制分享链接') }}
            </Button>
            
            <Button 
              variant="ghost" 
              @click="emit('update:open', false)"
              class="w-full h-12 rounded-full bg-foreground/5 hover:bg-foreground/10 text-foreground/40 font-bold text-[13px] transition-all"
            >
              关闭
            </Button>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
