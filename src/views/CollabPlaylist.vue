<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getPlaylistDetail } from '@/api/playlist'
import { enableCollaboration, collaborateAddSong, collaborateRemoveSong, getPlaylistVersion } from '@/api/userFeatures'
import { search } from '@/api/search'
import { Users, ChevronLeft, Plus, Trash2, RefreshCw, Search, ShieldCheck, Share2 } from 'lucide-vue-next'
import { usePlayerStore } from '@/stores/player'
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'
import { toast } from 'vue-sonner'
import type { Song, Playlist } from '@/api/types'
import { Button } from '@/components/ui/button'
import ShareDialog from '@/components/ShareDialog.vue'

const route = useRoute()
const router = useRouter()
const playerStore = usePlayerStore()

const playlist = ref<Playlist | null>(null)
const songs = ref<Song[]>([])
const isLoading = ref(true)
const version = ref(0)
const isEnabling = ref(false)
const userStore = useUserStore()

// 核心判定：协作模式必须来源于详情字段
const isCollabMode = computed(() => playlist.value?.isCollaborative ?? false)
// 归属判定：当前用户是否为创建者
const isOwner = computed(() => {
  if (!playlist.value || !userStore.userInfo) return false
  return String(playlist.value.creatorId) === String(userStore.userInfo.id)
})

// Search for adding songs
const searchQuery = ref('')
const searchResults = ref<Song[]>([])
const isSearching = ref(false)
const showSearch = ref(false)

const appStore = useAppStore()
const isShareOpen = ref(false)
const shareMode = ref<'normal' | 'collab'>('collab')

let pollTimer: ReturnType<typeof setInterval> | null = null

const fetchPlaylist = async () => {
  isLoading.value = true
  try {
    const res = await getPlaylistDetail(route.params.id as string)
    if (res.code === 200 && res.data) {
      playlist.value = res.data
      songs.value = res.data.songs || []
      version.value = res.data.version || 0
      
      // 如果进入界面时已经开启了协作，确保轮询器启动
      if (res.data.isCollaborative && !pollTimer) {
        pollTimer = setInterval(fetchVersion, 5000)
      }
    }
  } catch (err) {
    console.error('Failed to load playlist:', err)
  } finally {
    isLoading.value = false
  }
}

const fetchVersion = async () => {
  try {
    const res = await getPlaylistVersion(route.params.id as string)
    if (res.code === 200) {
      const newVer = res.data
      if (newVer !== version.value) {
        version.value = newVer
        // Refresh playlist data when version changes
        await fetchPlaylist()
      }
    }
  } catch (err) {
    console.warn('Polling collab version failed:', err)
    toast.error('网络连接异常，协作状态同步失败')
  }
}

const handleEnable = async () => {
  isEnabling.value = true
  try {
    const res = await enableCollaboration(route.params.id as string)
    if (res.code === 200) {
      toast.success('协作模式已开启！')
      await fetchPlaylist() // 重新拉取以更新 isCollaborative 状态
      await fetchVersion()
    }
  } catch (err) {
    toast.error('开启协作失败')
  } finally {
    isEnabling.value = false
  }
}

const handleSearch = async () => {
  if (!searchQuery.value.trim()) return
  isSearching.value = true
  try {
    const res = await search({ q: searchQuery.value, type: 'song', page: 1, limit: 10 })
    if (res.code === 200 && res.data) {
      // 兼容处理：搜索接口使用 list，标准分页使用 records
      searchResults.value = (res.data.songs?.list || res.data.songs?.records || []) as Song[]
    }
  } catch (err) {
    toast.error('搜索失败')
  } finally {
    isSearching.value = false
  }
}

const handleAddSong = async (song: Song) => {
  try {
    const res = await collaborateAddSong(route.params.id as string, song.id, version.value)
    if (res.code === 200) {
      toast.success(`已添加「${song.title}」`)
      searchResults.value = searchResults.value.filter(s => s.id !== song.id)
      await fetchVersion()
    }
  } catch (err) {
    toast.error('添加失败，可能存在版本冲突，请刷新重试')
    await fetchVersion()
  }
}

const handleRemoveSong = async (song: Song) => {
  try {
    const res = await collaborateRemoveSong(route.params.id as string, song.id, version.value)
    if (res.code === 200) {
      toast.success(`已移除「${song.title}」`)
      await fetchVersion()
    }
  } catch (err) {
    toast.error('移除失败，可能存在版本冲突')
    await fetchVersion()
  }
}

onMounted(async () => {
  await fetchPlaylist()
  
  // 初始化版本号
  try {
    const res = await getPlaylistVersion(route.params.id as string)
    if (res.code === 200) {
      version.value = res.data
    }
  } catch (e) {
    console.debug('Playlist not yet collaborative, skipping version lock')
  }

  document.addEventListener('mousedown', handleClickOutside)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
  document.removeEventListener('mousedown', handleClickOutside)
})

const defaultCover = '/default-cover.svg'
const onImageError = (e: Event) => { (e.target as HTMLImageElement).src = defaultCover }

const formatDuration = (seconds: number) => {
  const totalSeconds = Math.floor(seconds || 0)
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
}

const handleShare = () => {
  isShareOpen.value = true
}


// Click outside logic for search panel
const searchPanelRef = ref<HTMLElement | null>(null)
const toggleButtonRef = ref<HTMLElement | null>(null)

const handleClickOutside = (event: MouseEvent) => {
  if (showSearch.value && 
      searchPanelRef.value && 
      !searchPanelRef.value.contains(event.target as Node) &&
      toggleButtonRef.value &&
      !toggleButtonRef.value.contains(event.target as Node)) {
    showSearch.value = false
  }
}
</script>

<template>
  <div class="max-w-[1000px] mx-auto min-h-[80vh] pb-24 font-sans px-4 pt-12 relative z-10">
    <!-- Back -->
    <button @click="router.back()" class="mb-8 flex items-center gap-2 text-foreground/30 hover:text-foreground transition-colors group">
      <ChevronLeft class="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
    </button>

    <!-- Header -->
    <div class="flex flex-col items-center justify-center mb-12 animate-in fade-in slide-in-from-top-8 duration-1000">
      <div class="inline-flex items-center justify-center p-4 rounded-3xl bg-purple-500/10 mb-6 shadow-[0_0_40px_rgba(147,51,234,0.15)] border border-purple-500/20">
        <Users class="w-10 h-10 text-purple-500" stroke-width="1.5" />
      </div>
      <h1 class="text-3xl md:text-5xl font-black text-foreground tracking-tighter mb-2 text-center">
        协作 <span class="bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-brand">歌单</span>
      </h1>
      <p v-if="playlist" class="text-foreground/40 font-serif italic text-lg text-center">
        {{ playlist.name }}
      </p>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-20">
      <RefreshCw class="w-8 h-8 animate-spin text-purple-500" />
    </div>

    <div v-else>
      <!-- Enable Collab UI -->
      <div v-if="!isCollabMode" class="flex flex-col items-center py-16 gap-6">
        <div class="w-20 h-20 rounded-full bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
          <Users class="w-10 h-10 text-purple-500/50" />
        </div>
        <div class="text-center space-y-2 px-6">
          <h3 class="text-xl font-bold text-foreground">此歌单尚未开启协作</h3>
          <p v-if="isOwner" class="text-sm text-foreground/40 max-w-sm">开启后，其他用户可以通过分享链接协同编辑歌单，乐观锁保护版本安全。</p>
          <p v-else class="text-sm text-foreground/40 max-w-sm italic">请联系歌单所有者开启协作权限，开启后您即可在这里共同添加喜欢的曲目。</p>
        </div>
        <button
          v-if="isOwner"
          @click="handleEnable"
          :disabled="isEnabling"
          class="px-10 py-4 rounded-2xl bg-purple-500 text-white font-bold text-sm hover:brightness-110 transition-all shadow-[0_0_30px_rgba(147,51,234,0.3)] flex items-center gap-2"
        >
          <ShieldCheck class="w-4 h-4" />
          {{ isEnabling ? '正在开启...' : '即刻开启协作模式' }}
        </button>
      </div>

      <!-- Collab Active Area -->
      <div v-else>
        <!-- Status Bar -->
        <div class="flex items-center justify-between mb-8 px-4 py-3 rounded-2xl bg-foreground/[0.03] border border-foreground/5">
          <div class="flex items-center gap-3">
            <div class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
            <span class="text-xs font-bold text-foreground/50">协作中</span>
          </div>
          <div class="flex items-center gap-4">
            <span class="text-xs text-foreground/30">{{ songs.length }} 首歌曲</span>
            <button 
              @click="handleShare" 
              class="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-500 hover:bg-purple-500 hover:text-white transition-all flex items-center justify-center ml-2 border border-purple-500/10"
              title="分享协作邀请"
            >
              <Share2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Add Songs Toggle -->
        <div class="mb-8">
          <button
            ref="toggleButtonRef"
            @click="showSearch = !showSearch"
            class="flex items-center gap-2 px-6 py-3 rounded-2xl border transition-all text-sm font-bold"
            :class="showSearch ? 'bg-purple-500/10 text-purple-500 border-purple-500/30' : 'bg-foreground/5 text-foreground/50 border-foreground/10 hover:border-foreground/20'"
          >
            <Plus class="w-4 h-4" />
            搜索并添加歌曲
          </button>
        </div>

        <!-- Search Panel -->
        <div v-if="showSearch" ref="searchPanelRef" class="mb-10 p-6 rounded-[2rem] bg-foreground/[0.03] border border-foreground/5 animate-in slide-in-from-top-4 duration-500">
          <div class="flex gap-3 mb-6">
            <input
              v-model="searchQuery"
              @keyup.enter="handleSearch"
              type="text"
              placeholder="搜索歌曲名或歌手..."
              class="flex-1 bg-foreground/5 border border-foreground/10 rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-foreground/30 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all"
            />
            <button @click="handleSearch" :disabled="isSearching" class="px-6 py-3 rounded-xl bg-purple-500 text-white text-sm font-bold hover:brightness-110 transition-all shrink-0">
              <Search v-if="!isSearching" class="w-4 h-4" />
              <RefreshCw v-else class="w-4 h-4 animate-spin" />
            </button>
          </div>

          <div v-if="searchResults.length > 0" class="space-y-2">
            <div
              v-for="song in searchResults"
              :key="song.id"
              class="flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-foreground/5 transition-all"
            >
              <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                <img :src="song.coverUrl || defaultCover" @error="onImageError" class="w-full h-full object-cover" />
              </div>
              <div class="flex flex-col min-w-0 flex-1">
                <span class="text-sm font-bold text-foreground truncate">{{ song.title }}</span>
                <span class="text-xs text-foreground/30 truncate">{{ song.artist }}</span>
              </div>
              <button @click="handleAddSong(song)" class="px-4 py-1.5 rounded-full bg-purple-500/20 text-purple-500 text-xs font-bold hover:bg-purple-500 hover:text-white transition-all">
                添加
              </button>
            </div>
          </div>
        </div>

        <!-- Song List -->
        <div v-if="songs.length > 0" class="space-y-2">
          <div
            v-for="(song, idx) in songs"
            :key="song.id"
            class="group flex items-center gap-5 px-5 py-4 rounded-2xl bg-foreground/[0.03] border border-foreground/5 hover:bg-foreground/[0.06] transition-all"
          >
            <span class="text-xs font-mono text-foreground/15 w-6 text-center">{{ idx + 1 }}</span>
            <div class="w-12 h-12 rounded-xl overflow-hidden shrink-0 shadow-lg cursor-pointer" @click="song && playerStore.playWithContext(song)">
              <img :src="song.coverUrl || defaultCover" @error="onImageError" class="w-full h-full object-cover group-hover:scale-110 transition-transform" />
            </div>
            <div class="flex flex-col min-w-0 flex-1">
              <span class="text-sm font-bold text-foreground truncate group-hover:text-brand transition-colors cursor-pointer" @click="song && playerStore.playWithContext(song)">{{ song.title }}</span>
              <span class="text-xs text-foreground/30 truncate font-serif italic">{{ song.artist }}</span>
            </div>
            <span class="text-xs font-mono text-foreground/15">{{ formatDuration(song.duration) }}</span>
            <button
              @click="handleRemoveSong(song)"
              class="opacity-0 group-hover:opacity-100 p-2 text-foreground/20 hover:text-red-500 transition-all"
              title="移除"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div v-else class="flex flex-col items-center py-16 text-center gap-4">
          <Users class="w-12 h-12 text-foreground/10" />
          <p class="text-foreground/30 text-sm italic">歌单还是空的，试着添加一些歌曲吧</p>
        </div>
      </div>
    </div>

    <!-- Share Dialog -->
    <ShareDialog 
      v-model:open="isShareOpen" 
      :playlist="playlist" 
      initial-mode="collab"
    />
  </div>
</template>
