<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Plus, Upload } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import PlaylistCard from '@/components/PlaylistCard.vue'
import { getMyPlaylists, createPlaylist } from '@/api/playlist'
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
const isLoading = ref(true)
const fileInput = ref<HTMLInputElement | null>(null)

const myPlaylists = ref<Playlist[]>([])

const fetchMyPlaylists = async () => {
  try {
    isLoading.value = true
    const res = await getMyPlaylists()
    if (res.code === 200) {
      myPlaylists.value = res.data
    }
  } catch (err) {
    console.error('Failed to fetch playlists:', err)
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  fetchMyPlaylists()
})

const newPlaylist = ref({
  name: '',
  description: '',
  coverUrl: ''
})

const selectedCoverFile = ref<File | null>(null)

const handleCreatePlaylist = async () => {
  if (!newPlaylist.value.name) return
  
  try {
    // 1. 先创建歌单
    const res = await createPlaylist({
      name: newPlaylist.value.name,
      description: newPlaylist.value.description,
      coverUrl: newPlaylist.value.coverUrl.startsWith('blob:') ? '' : newPlaylist.value.coverUrl
    })
    
    if (res.code === 200) {
      const createdPlaylistId = res.data.id
      
      // 2. 如果用户选择了本地图片，立刻调用我们刚写好的 uploadCover
      if (selectedCoverFile.value && createdPlaylistId) {
        // 由于我们在 upload.ts 修改了 uploadCover 需要 2 个参数，这里可以复用
        // 需要先从 '@/api/upload' 引入 uploadCover
        try {
          // 下面我们在顶部的 import 处会补充引入
          await import('@/api/upload').then(m => m.uploadCover(createdPlaylistId, selectedCoverFile.value!))
        } catch (uploadErr) {
          console.error('Failed to upload cover for new playlist', uploadErr)
        }
      }
      
      // 3. 刷新列表
      await fetchMyPlaylists()
      isCreateDialogOpen.value = false
      // 4. 重置表单
      newPlaylist.value = { name: '', description: '', coverUrl: '' }
      selectedCoverFile.value = null
    }
  } catch (err) {
    console.error('Failed to create playlist:', err)
  }
}

const triggerFileUpload = () => {
  fileInput.value?.click()
}

const defaultCover = 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=1000&auto=format&fit=crop'
const onImageError = (e: Event) => {
  const target = e.target as HTMLImageElement
  target.src = defaultCover
}

const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    selectedCoverFile.value = file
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
      <div class="space-y-2">
        <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
          我的歌单
        </h1>
        <p class="text-foreground/50 font-serif italic text-sm max-w-md">管理你的私人音乐收藏与 AI 氛围空间</p>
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
      class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 md:gap-x-6 gap-y-8 md:gap-y-10"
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
          </button>
        </DialogTrigger>
        <DialogContent class="bg-background/95 backdrop-blur-3xl border-border sm:rounded-[32px] p-0 overflow-hidden max-w-[500px] shadow-brand z-[200]">
          <!-- Header with Premium Icon -->
          <div class="px-8 pt-10 pb-6 flex flex-col items-center relative overflow-hidden">
            <!-- Background Glow -->
            <div class="absolute -top-24 -left-20 w-48 h-48 bg-brand/10 rounded-full blur-[60px] pointer-events-none"></div>
            
            <div class="w-16 h-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center mb-5 shadow-brand relative z-10">
              <Plus class="w-8 h-8 text-brand drop-shadow-[0_0_8px_var(--brand-glow)]" stroke-width="2.5" />
            </div>
            
            <div class="space-y-2 text-center relative z-10">
              <DialogTitle class="text-2xl font-black text-foreground tracking-tight font-sans">创建新歌单</DialogTitle>
              <DialogDescription class="text-foreground/40 text-[13px] font-medium font-serif italic">
                每一段旋律，都是一次灵魂的共鸣
              </DialogDescription>
            </div>
          </div>
          
          <div class="px-8 pb-4 space-y-6">
            <!-- Cover & Name Group -->
            <div class="flex gap-6 items-start">
              <!-- Cover Preview -->
              <div class="space-y-2 flex-shrink-0">
                <div @click="triggerFileUpload" class="w-28 h-28 rounded-2xl bg-foreground/5 border border-border overflow-hidden relative group cursor-pointer shadow-lg hover:border-brand/40 transition-all">
                  <img 
                    v-if="newPlaylist.coverUrl" 
                    :src="newPlaylist.coverUrl || defaultCover" 
                    class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    @error="onImageError"
                  />
                  <div v-else class="w-full h-full flex flex-col items-center justify-center gap-2">
                    <Plus :size="24" class="text-foreground/20 group-hover:text-brand transition-colors" />
                    <span class="text-[10px] text-foreground/30 font-bold uppercase tracking-wider">上传封面</span>
                  </div>
                  <div class="absolute inset-0 bg-brand/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Upload :size="20" class="text-white drop-shadow-md" />
                  </div>
                </div>
              </div>

              <!-- Inputs -->
              <div class="flex-1 space-y-4 pt-1">
                <div class="space-y-1.5">
                  <Label for="name" class="text-[11px] font-bold text-foreground/40 uppercase tracking-widest ml-1">歌单名称</Label>
                  <Input 
                    id="name" 
                    v-model="newPlaylist.name" 
                    placeholder="给这个氛围起个名字..." 
                    class="bg-foreground/5 border-border h-11 rounded-xl focus-visible:ring-1 focus-visible:ring-brand px-4 font-bold text-sm placeholder:text-foreground/20 transition-all shadow-inner"
                  />
                </div>
                
                <div class="space-y-1.5">
                  <Label for="description" class="text-[11px] font-bold text-foreground/40 uppercase tracking-widest ml-1">描述 (可选)</Label>
                  <textarea 
                    id="description" 
                    v-model="newPlaylist.description"
                    placeholder="记录此刻的心情..."
                    class="min-h-[60px] w-full rounded-xl border border-border bg-foreground/5 px-4 py-3 text-sm focus:ring-1 focus:ring-brand outline-none resize-none font-medium placeholder:text-foreground/20 transition-all shadow-inner"
                  ></textarea>
                </div>
              </div>
            </div>

            <div class="space-y-1.5">
              <Label for="cover" class="text-[11px] font-bold text-foreground/40 uppercase tracking-widest ml-1">封面图片链接 (或点击上方上传)</Label>
              <Input 
                id="cover" 
                v-model="newPlaylist.coverUrl" 
                placeholder="https://..." 
                class="bg-foreground/5 border-border h-10 rounded-xl focus-visible:ring-1 focus-visible:ring-brand px-4 font-medium text-xs placeholder:text-foreground/20 transition-all shadow-inner"
              />
            </div>
          </div>

          <input 
            type="file" 
            ref="fileInput" 
            class="hidden" 
            accept="image/*" 
            @change="handleFileUpload"
          />

          <div class="flex items-center gap-4 px-8 pb-10 pt-2">
            <button 
              @click="isCreateDialogOpen = false"
              class="flex-1 h-12 rounded-full border border-border bg-transparent hover:bg-foreground/5 transition-all font-bold text-[13px] text-foreground/70 hover:text-foreground tracking-widest uppercase"
            >
              取消
            </button>
            <button 
              @click="handleCreatePlaylist"
              :disabled="!newPlaylist.name"
              class="flex-1 h-12 rounded-full transition-all font-bold text-[13px] tracking-widest uppercase shadow-brand disabled:opacity-30 disabled:shadow-none hover:scale-[1.03] active:scale-[0.97]"
              :class="newPlaylist.name ? 'bg-brand text-primary-foreground hover:brightness-110' : 'bg-foreground/10 text-foreground/30'"
            >
              立刻创建
            </button>
          </div>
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
