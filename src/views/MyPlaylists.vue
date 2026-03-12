<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Plus, Wand2, ListMusic, Upload } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import PlaylistCard from '@/components/PlaylistCard.vue'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { usePlayerStore } from '@/stores/player'
import type { Playlist, Song } from '@/api/types'

const router = useRouter()
const playerStore = usePlayerStore()
const isCreateDialogOpen = ref(false)
const isGeneratingDescription = ref(false)
const isLoading = ref(true)
const fileInput = ref<HTMLInputElement | null>(null)

onMounted(() => {
  setTimeout(() => {
    isLoading.value = false
  }, 600)
})

const newPlaylist = ref({
  name: '',
  description: '',
  coverUrl: ''
})

// 模拟数据
const myPlaylists = ref<Playlist[]>([
  {
    id: '1',
    name: '周杰伦经典合集',
    description: '收录了周杰伦从《JAY》到《最伟大的作品》的所有精选曲目，华语流行巅峰。',
    coverUrl: 'https://images.unsplash.com/photo-1514525253361-bee8718a300c?q=80&w=400&auto=format&fit=crop',
    songs: Array(120).fill({})
  },
  {
    id: '2',
    name: '深夜 R&B 氛围',
    description: '适合深夜独自聆听的节奏与蓝调，微醺感拉满。',
    coverUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=400&auto=format&fit=crop',
    songs: Array(45).fill({})
  },
  {
    id: '3',
    name: '赛博朋克：霓虹雨',
    description: '电子乐、合成器浪潮，带你进入夜之城的脉搏。',
    coverUrl: 'https://images.unsplash.com/photo-1605810230434-7631ac76ec81?q=80&w=400&auto=format&fit=crop',
    songs: Array(32).fill({})
  }
])

const handleCreatePlaylist = () => {
  const playlist: Playlist = {
    id: Math.random().toString(36).substr(2, 9),
    name: newPlaylist.value.name || '未命名歌单',
    description: newPlaylist.value.description,
    coverUrl: newPlaylist.value.coverUrl || 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17',
    songs: []
  }
  myPlaylists.value.unshift(playlist)
  isCreateDialogOpen.value = false
  // 重置表单
  newPlaylist.value = { name: '', description: '', coverUrl: '' }
}

const generateAIDescription = () => {
  if (!newPlaylist.value.name) return
  isGeneratingDescription.value = true
  
  setTimeout(() => {
    const inspirations = [
      `这是一份关于 ${newPlaylist.value.name} 的沉浸式音乐旅程，融合了情感与律动。`,
      `专为喜爱 ${newPlaylist.value.name} 的你打造，音符间流淌着无尽的想象力。`,
      `让 ${newPlaylist.value.name} 带你穿越时空，在旋律中寻找共鸣。`
    ]
    newPlaylist.value.description = inspirations[Math.floor(Math.random() * inspirations.length)] || ''
    isGeneratingDescription.value = false
  }, 1500)
}

const triggerFileUpload = () => {
  fileInput.value?.click()
}

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    newPlaylist.value.coverUrl = URL.createObjectURL(file)
  }
}

const navigateToDetail = (playlist: Playlist) => {
  router.push(`/playlist/${playlist.id}`)
}

const handlePlayPlaylist = (playlist: Playlist) => {
  if (playlist.songs && playlist.songs.length > 0) {
    playerStore.playlist = [...playlist.songs]
    playerStore.play(playlist.songs[0])
  } else {
    const mockSongs: Song[] = [
      { id: 'm1', title: '晴天', artist: '周杰伦', duration: 269, coverUrl: playlist.coverUrl, musicUrl: '' },
      { id: 'm2', title: '七里香', artist: '周杰伦', duration: 299, coverUrl: playlist.coverUrl, musicUrl: '' },
      { id: 'm3', title: '稻香', artist: '周杰伦', duration: 223, coverUrl: playlist.coverUrl, musicUrl: '' }
    ]
    playerStore.playlist = mockSongs
    playerStore.play(mockSongs[0])
  }
}
</script>

<template>
  <div class="relative z-10 px-6 py-6 md:px-10 md:py-10 space-y-8">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-1000">
      <div class="space-y-4">
        <div class="flex items-center gap-2 text-brand/80 font-mono text-[9px] tracking-[0.3em] uppercase">
          <ListMusic :size="12" />
          <span>Archive & Collections</span>
        </div>
        <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
          我的歌单 <span class="text-foreground/20 font-serif italic text-xl">Collections</span>
        </h1>
        <p class="text-foreground/40 text-sm font-serif italic">管理你的私人音乐收藏与 AI 氛围空间</p>
      </div>
    </div>

    <!-- Grid Area -->
    <div v-if="isLoading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
      <div v-for="i in 5" :key="i" class="aspect-square bg-foreground/5 rounded-2xl animate-pulse"></div>
    </div>

    <transition-group 
      v-else
      tag="div"
      enter-active-class="transition-all duration-700 ease-out"
      enter-from-class="opacity-0 translate-y-8 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      move-class="transition-all duration-500"
      class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-6 gap-y-10"
    >
      <!-- Create Placeholder Card -->
      <Dialog key="placeholder" v-model:open="isCreateDialogOpen">
        <DialogTrigger as-child>
          <button 
            class="group relative aspect-square rounded-2xl border-2 border-dashed border-foreground/10 hover:border-brand/30 hover:bg-brand/5 transition-all duration-500 flex flex-col items-center justify-center gap-3 animate-in zoom-in-95"
          >
            <div class="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center group-hover:scale-110 group-hover:bg-brand group-hover:text-primary-foreground transition-all">
              <Plus :size="20" />
            </div>
            <span class="text-[11px] font-bold uppercase tracking-widest text-foreground/30 group-hover:text-brand transition-colors text-center px-4">Create New</span>
          </button>
        </DialogTrigger>
        <DialogContent class="sm:max-w-[480px] glass-card border-foreground/10 text-foreground bg-background/60 backdrop-blur-3xl overflow-hidden">
          <div class="absolute top-0 right-0 w-32 h-32 bg-brand/10 blur-[80px] -z-10"></div>
          
          <DialogHeader>
            <DialogTitle class="text-xl font-bold font-sans text-foreground">创建新歌单</DialogTitle>
            <DialogDescription class="text-foreground/40 font-serif italic text-xs">
              定义你的音乐领域，或让 Melora AI 为你提供灵感。
            </DialogDescription>
          </DialogHeader>
          
          <div class="grid grid-cols-[120px_1fr] gap-6 py-4">
            <!-- Cover Preview -->
            <div class="space-y-2">
              <Label class="text-[9px] uppercase tracking-widest font-bold text-foreground/50">封面预览</Label>
              <div class="aspect-square rounded-xl bg-foreground/5 border border-foreground/10 overflow-hidden relative group">
                <img 
                  v-if="newPlaylist.coverUrl" 
                  :src="newPlaylist.coverUrl" 
                  class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div v-else class="w-full h-full flex items-center justify-center">
                  <Plus :size="24" class="text-foreground/20" />
                </div>
                <div v-if="newPlaylist.coverUrl" class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Upload @click="triggerFileUpload" :size="20" class="cursor-pointer" />
                </div>
              </div>
            </div>

            <div class="space-y-4">
              <div class="grid gap-2">
                <Label for="name" class="text-xs font-medium text-foreground/70">歌单名称</Label>
                <Input 
                  id="name" 
                  v-model="newPlaylist.name" 
                  placeholder="例如：深夜微醺蓝调" 
                  class="bg-foreground/5 border-foreground/10 focus:border-brand/50 text-foreground h-9 text-xs"
                />
              </div>
              
              <div class="grid gap-2">
                <div class="flex items-center justify-between">
                  <Label for="description" class="text-xs font-medium text-foreground/70">描述</Label>
                  <button 
                    @click="generateAIDescription"
                    :disabled="isGeneratingDescription || !newPlaylist.name"
                    class="flex items-center gap-1.5 text-[9px] font-bold text-brand hover:text-brand/80 disabled:opacity-30 disabled:cursor-not-allowed transition-all uppercase tracking-widest"
                  >
                    <Wand2 :size="12" :class="{ 'animate-pulse': isGeneratingDescription }" />
                    AI 生成
                  </button>
                </div>
                <textarea 
                  id="description" 
                  v-model="newPlaylist.description"
                  placeholder="氛围描述..."
                  class="min-h-[70px] w-full rounded-md border border-foreground/10 bg-foreground/5 px-3 py-2 text-[11px] ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-50 text-foreground resize-none font-sans"
                ></textarea>
              </div>
            </div>
          </div>

          <div class="grid gap-2 py-2">
            <div class="flex items-center justify-between px-1">
              <Label for="cover" class="text-xs font-medium text-foreground/70 font-sans">封面图片 URL</Label>
              <button 
                @click="triggerFileUpload"
                class="flex items-center p-1 rounded-md text-foreground/40 hover:text-brand hover:bg-foreground/5 transition-all outline-none"
              >
                <Upload :size="14" />
              </button>
            </div>
            <Input 
              id="cover" 
              v-model="newPlaylist.coverUrl" 
              placeholder="外部图片链接" 
              class="bg-foreground/5 border-foreground/10 focus:border-brand/50 text-foreground h-9 text-xs font-sans"
            />
          </div>

          <input 
            type="file" 
            ref="fileInput" 
            class="hidden" 
            accept="image/*" 
            @change="handleFileUpload"
          />

          <DialogFooter class="mt-4">
            <Button variant="ghost" @click="isCreateDialogOpen = false" class="text-foreground/50 hover:text-foreground h-8 text-xs font-sans">取消</Button>
            <Button 
              @click="handleCreatePlaylist" 
              class="h-8 transition-all duration-500 font-bold text-xs font-sans"
              :class="newPlaylist.name ? 'bg-brand text-primary-foreground hover:bg-brand/90 shadow-lg shadow-brand/20' : 'bg-foreground/5 text-primary-foreground/30'"
            >
              立刻创建
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <!-- Actual Playlist Cards -->
      <PlaylistCard 
        v-for="(playlist, index) in myPlaylists" 
        :key="playlist.id" 
        :playlist="playlist"
        class="scale-95 hover:scale-100 transition-all duration-500"
        :style="{ transitionDelay: `${(index + 1) * 80}ms` }"
        @click="navigateToDetail"
        @play="handlePlayPlaylist"
      />
    </transition-group>
  </div>
</template>

<style scoped>
.glass-card {
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(20px);
}

.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 10px;
}

.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
</style>
