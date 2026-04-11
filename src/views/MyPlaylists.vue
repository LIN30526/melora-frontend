<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Plus, Upload, Sparkles, Wand2, Music, Loader2 } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import PlaylistCard from '@/components/PlaylistCard.vue'
import { getMyPlaylists, createPlaylist, getPlaylistDetail, addSongToPlaylist } from '@/api/playlist'
import { generateAiPlaylist } from '@/api/userFeatures'
import { toast } from 'vue-sonner'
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
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'
import type { Playlist, Song } from '@/api/types'

const router = useRouter()
const playerStore = usePlayerStore()
const appStore = useAppStore()
const userStore = useUserStore()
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

const createMode = ref<'manual' | 'ai'>('manual')
const aiPrompt = ref('')
const aiSongs = ref<any[]>([])
const isGenerating = ref(false)
const selectedCoverFile = ref<File | null>(null)

const newPlaylist = ref({
  name: '',
  description: '',
  coverUrl: ''
})

const handleAiGenerate = async () => {
  if (!aiPrompt.value.trim()) {
    toast.error('请输入生成指令')
    return
  }
  if (!userStore.accessToken) {
    toast.error('请先登录后再进行 AI 创作')
    appStore.showLoginModal = true
    return
  }
  isGenerating.value = true
  try {
    const res = await generateAiPlaylist(aiPrompt.value)
    if (res.code === 200 && res.data) {
      aiSongs.value = res.data
      toast.success('已生成推荐曲目')
    }
  } catch (err) {
    toast.error('AI 生成失败，请重试')
  } finally {
    isGenerating.value = false
  }
}

const handleCreatePlaylist = async () => {
  if (!newPlaylist.value.name && createMode.value === 'manual') return
  if (createMode.value === 'ai' && aiSongs.value.length === 0) return

  try {
    // Determine playlist info based on mode
    const name = createMode.value === 'ai' 
      ? (newPlaylist.value.name || aiPrompt.value.substring(0, 15) + '...')
      : newPlaylist.value.name
    
    const description = createMode.value === 'ai'
      ? (newPlaylist.value.description || `AI 根据内容“${aiPrompt.value}”生成`)
      : newPlaylist.value.description

    // 1. Create playlist
    const res = await createPlaylist({
      name,
      description,
      coverUrl: newPlaylist.value.coverUrl.startsWith('blob:') ? '' : newPlaylist.value.coverUrl
    })
    
    if (res.code === 200) {
      const createdPlaylistId = res.data.id
      
      // 2. Add AI songs if in AI mode
      if (createMode.value === 'ai' && aiSongs.value.length > 0) {
        for (const song of aiSongs.value) {
          try {
            await addSongToPlaylist(createdPlaylistId, song.id)
          } catch (e) {
            console.warn(`Failed to add song ${song.id} to new ai playlist`)
          }
        }
      }

      // 3. Upload cover if exists
      if (selectedCoverFile.value && createdPlaylistId) {
        try {
          const { uploadCover } = await import('@/api/upload')
          await uploadCover(createdPlaylistId, selectedCoverFile.value!)
        } catch (uploadErr) {
          console.error('Failed to upload cover for new playlist', uploadErr)
        }
      }
      
      // 4. Refresh & Reset
      await fetchMyPlaylists()
      isCreateDialogOpen.value = false
      newPlaylist.value = { name: '', description: '', coverUrl: '' }
      aiPrompt.value = ''
      aiSongs.value = []
      createMode.value = 'manual'
      selectedCoverFile.value = null
      toast.success('歌单已创建')
    }
  } catch (err) {
    console.error('Failed to create playlist:', err)
    toast.error('创建失败')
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

// ... inside script ...
const handlePlayPlaylist = async (playlist: Playlist) => {
  try {
    const res = await getPlaylistDetail(playlist.id)
    if (res.code === 200 && res.data.songs && res.data.songs.length > 0) {
      playerStore.setPlaylist(res.data.songs)
      playerStore.play(res.data.songs[0])
      toast.success(`正在播放：${res.data.name}`)
    } else {
      toast.error('该歌单暂无歌曲')
    }
  } catch (err) {
    toast.error('获取歌单详情失败')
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
            
            <div class="w-16 h-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center mb-5 shadow-brand relative z-10 transition-all duration-700" :class="createMode === 'ai' ? 'rotate-[360deg] bg-amber-400/10 border-amber-400/30' : ''">
              <Sparkles v-if="createMode === 'ai'" class="w-8 h-8 text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
              <Plus v-else class="w-8 h-8 text-brand drop-shadow-[0_0_8px_var(--brand-glow)]" stroke-width="2.5" />
            </div>
            
            <div class="space-y-2 text-center relative z-10">
              <DialogTitle class="text-2xl font-black text-foreground tracking-tight font-sans">
                {{ createMode === 'ai' ? 'AI 灵感创作' : '创建新歌单' }}
              </DialogTitle>
              <DialogDescription class="text-foreground/40 text-[13px] font-medium font-serif italic">
                {{ createMode === 'ai' ? '描绘一段心境，让 AI 为您捕捉旋律' : '每一段旋律，都是一次灵魂的共鸣' }}
              </DialogDescription>
            </div>
          </div>
          
          <div class="px-8 pb-4 space-y-6">
            <!-- Mode Switcher -->
            <div class="flex p-1 bg-foreground/5 rounded-2xl border border-foreground/5 mb-2 shadow-inner">
              <button 
                @click="createMode = 'manual'"
                :class="[
                  'flex-1 py-2 text-[11px] font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2',
                  createMode === 'manual' ? (appStore.theme === 'light' ? 'bg-white shadow-sm' : 'bg-white/10 shadow-sm border border-white/5') + ' text-brand' : 'text-foreground/30 hover:text-foreground/50'
                ]"
              >
                <Plus :size="14" />
                手动创建
              </button>
              <button 
                @click="createMode = 'ai'"
                :class="[
                  'flex-1 py-2 text-[11px] font-black uppercase tracking-widest rounded-xl transition-all flex items-center justify-center gap-2',
                  createMode === 'ai' ? 'bg-amber-400 text-amber-950 shadow-[0_0_20px_rgba(251,191,36,0.2)]' : 'text-foreground/30 hover:text-foreground/50'
                ]"
              >
                <Sparkles :size="14" />
                AI 灵感生成
              </button>
            </div>

            <!-- Manual Form -->
            <transition name="fade" mode="out-in">
              <div v-if="createMode === 'manual'" class="space-y-6 animate-in fade-in zoom-in-95 duration-300">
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

              <!-- AI Form -->
              <div v-else class="space-y-6 animate-in fade-in zoom-in-95 duration-300">
                <div class="space-y-2 text-center pb-2">
                  <p class="text-xs text-foreground/40 px-6">输入任何你想创造的氛围，AI 将为您精准匹配数据库中的宝藏曲目。</p>
                </div>
                
                <div class="relative">
                  <textarea 
                    v-model="aiPrompt"
                    placeholder="例如：适合在雨夜开车听的电子乐，带一点忧郁和空飒感..."
                    class="min-h-[120px] w-full rounded-2xl border border-amber-400/20 bg-amber-400/[0.03] px-5 py-4 text-sm focus:ring-1 focus:ring-amber-400 outline-none resize-none font-medium placeholder:text-foreground/20 transition-all shadow-inner"
                  ></textarea>
                  <Button 
                    @click="handleAiGenerate" 
                    :disabled="isGenerating || !aiPrompt"
                    class="absolute bottom-4 right-4 h-9 rounded-full bg-amber-400 hover:bg-amber-500 text-amber-950 font-black text-[11px] uppercase tracking-wider px-5 shadow-lg shadow-amber-400/20"
                  >
                    <Loader2 v-if="isGenerating" class="w-3.5 h-3.5 animate-spin mr-2" />
                    <Wand2 v-else class="w-3.5 h-3.5 mr-2" />
                    {{ isGenerating ? '捕捉灵感中' : '开始生成' }}
                  </Button>
                </div>

                <!-- Preview Area -->
                <div v-if="aiSongs.length > 0" class="space-y-3">
                  <div class="flex items-center justify-between px-1">
                    <span class="text-[10px] font-black text-foreground/40 uppercase tracking-[0.2em]">推荐曲目预览</span>
                    <span class="text-[10px] text-amber-500/80 font-bold bg-amber-500/5 px-2.5 py-1 rounded-full border border-amber-500/10 flex items-center gap-1.5">
                      <span class="w-1 h-1 rounded-full bg-amber-500 animate-pulse"></span>
                      为您匹配到 {{ aiSongs.length }} 首灵感曲目
                    </span>
                  </div>
                  
                  <div class="max-h-[200px] overflow-y-auto pr-1 space-y-2 custom-scrollbar">
                    <div 
                      v-for="song in aiSongs" 
                      :key="song.id"
                      class="flex items-center gap-3 p-2.5 rounded-2xl bg-foreground/[0.02] border border-foreground/5 hover:bg-foreground/[0.05] transition-all group relative overflow-hidden"
                    >
                      <!-- Hover Detail Background -->
                      <div class="absolute inset-0 bg-gradient-to-r from-amber-500/0 via-amber-500/[0.03] to-amber-500/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>

                      <img :src="song.coverUrl" class="w-10 h-10 rounded-xl object-cover shadow-sm group-hover:scale-105 transition-transform" />
                      <div class="flex-1 min-w-0 relative z-10">
                        <div class="text-[13px] font-bold text-foreground truncate group-hover:text-amber-500 transition-colors">{{ song.title }}</div>
                        <div class="text-[11px] text-foreground/40 truncate mt-0.5">{{ song.artist }}</div>
                      </div>
                      <div class="px-2.5 py-1 rounded-full bg-amber-400/10 text-amber-600 text-[10px] font-bold tracking-tight border border-amber-400/10 flex items-center gap-1 shadow-inner relative z-10">
                         <Wand2 :size="10" class="opacity-70" />
                         入选
                      </div>
                    </div>
                  </div>
                </div>
                
                <!-- AI Empty Placeholder -->
                <div v-else-if="!isGenerating" class="flex flex-col items-center justify-center py-8 text-foreground/10 border-2 border-dashed border-foreground/5 rounded-2xl">
                   <Music :size="30" class="mb-2" />
                   <span class="text-[10px] font-black uppercase tracking-widest">等待解析您的灵感...</span>
                </div>
              </div>
            </transition>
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
              :disabled="(createMode === 'manual' && !newPlaylist.name) || (createMode === 'ai' && aiSongs.length === 0)"
              class="flex-1 h-12 rounded-full transition-all font-bold text-[13px] tracking-widest uppercase shadow-brand disabled:opacity-30 disabled:shadow-none hover:scale-[1.03] active:scale-[0.97]"
              :class="((createMode === 'manual' && newPlaylist.name) || (createMode === 'ai' && aiSongs.length > 0)) 
                ? (createMode === 'ai' ? 'bg-amber-400 text-amber-950 hover:brightness-110' : 'bg-brand text-primary-foreground hover:brightness-110') 
                : 'bg-foreground/10 text-foreground/30'"
            >
              {{ createMode === 'ai' ? '立即保存 AI 歌单' : '立刻创建' }}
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
