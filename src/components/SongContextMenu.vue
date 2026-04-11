<script setup lang="ts">
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu'
import { 
  Play, ListMusic, Heart, Plus, Music2, Share2, Info
} from 'lucide-vue-next'
import { ref, onMounted } from 'vue'
import { usePlayerStore } from '@/stores/player'
import { useAppStore } from '@/stores/app'
import { toggleFavoriteSong } from '@/api/song'
import { getMyPlaylists, addSongToPlaylist } from '@/api/playlist'
import type { Song, Playlist } from '@/api/types'
import { toast } from 'vue-sonner'
import AddToPlaylistDialog from './AddToPlaylistDialog.vue'

const props = defineProps<{
  song: Song
}>()

const playerStore = usePlayerStore()
const appStore = useAppStore()
const myPlaylists = ref<Playlist[]>([])
const isAddDialogOpen = ref(false)

const fetchMyPlaylists = async () => {
  try {
    const res = await getMyPlaylists()
    if (res.code === 200) {
      myPlaylists.value = res.data
    }
  } catch (err) {
    console.error('Failed to fetch playlists:', err)
  }
}

const handlePlayNow = () => {
  playerStore.play(props.song)
}

const handlePlayNext = () => {
  playerStore.playNext(props.song)
  toast.success(`《${props.song.title}》已设为下一首播放`)
}

const handleToggleFavorite = async () => {
  try {
    const res = await toggleFavoriteSong(props.song.id)
    if (res.code === 200) {
      props.song.isFavorited = !props.song.isFavorited
      toast.success(props.song.isFavorited ? '已添加至我喜欢的音乐' : '已取消收藏')
    }
  } catch (err) {
    toast.error('操作失败')
  }
}

const handleAddToPlaylist = async (playlistId: string) => {
  try {
    const res = await addSongToPlaylist(playlistId, props.song.id)
    if (res.code === 200) {
      toast.success('已添加到歌单')
    }
  } catch (err) {
    toast.error('添加失败')
  }
}

const openAddDialog = () => {
  isAddDialogOpen.value = true
}

onMounted(() => {
  fetchMyPlaylists()
})
</script>

<template>
  <DropdownMenu @update:open="(val) => val && fetchMyPlaylists()">
    <DropdownMenuTrigger as-child>
      <slot />
    </DropdownMenuTrigger>
    
    <DropdownMenuContent 
      align="end" 
      class="w-56 bg-background/80 backdrop-blur-2xl border-foreground/10 text-foreground shadow-2xl animate-in fade-in zoom-in-95 duration-200"
    >
      <slot name="extra-top" />
      
      <DropdownMenuItem @click="handlePlayNow" class="gap-3 cursor-pointer focus:bg-brand/10 focus:text-brand">
        <Play :size="16" fill="currentColor" />
        <span>立即播放</span>
      </DropdownMenuItem>
      
      <DropdownMenuItem @click="handlePlayNext" class="gap-3 cursor-pointer focus:bg-brand/10 focus:text-brand">
        <Music2 :size="16" />
        <span>下一首播放</span>
      </DropdownMenuItem>
      
      <DropdownMenuItem 
        @click="appStore.openSimilarSongsDialog(song)"
        class="gap-3 cursor-pointer focus:bg-brand/10 focus:text-brand group"
      >
        <Sparkles class="w-4 h-4 text-brand animate-pulse drop-shadow-[0_0_8px_var(--brand-glow)]" />
        <span class="font-bold">智能推荐</span>
      </DropdownMenuItem>
      
      <DropdownMenuSeparator class="bg-foreground/5" />
      
      <DropdownMenuSub>
        <DropdownMenuSubTrigger class="gap-3 cursor-pointer focus:bg-brand/10 focus:text-brand">
          <Plus :size="16" />
          <span>添加到歌单</span>
        </DropdownMenuSubTrigger>
        <DropdownMenuPortal>
          <DropdownMenuSubContent class="w-48 bg-background/90 backdrop-blur-2xl border-foreground/10 text-foreground shadow-xl">
            <DropdownMenuItem @click="openAddDialog" class="gap-2 cursor-pointer text-brand focus:bg-brand/10">
              <Plus :size="14" />
              <span>新建歌单...</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator class="bg-foreground/5" />
            <ScrollArea class="max-h-[200px] overflow-y-auto">
              <DropdownMenuItem 
                v-for="p in myPlaylists" 
                :key="p.id"
                @click="handleAddToPlaylist(p.id)"
                class="gap-2 cursor-pointer focus:bg-brand/10 focus:text-brand"
              >
                <ListMusic :size="14" />
                <span class="truncate">{{ p.name }}</span>
              </DropdownMenuItem>
            </ScrollArea>
          </DropdownMenuSubContent>
        </DropdownMenuPortal>
      </DropdownMenuSub>

      <DropdownMenuItem @click="handleToggleFavorite" class="gap-3 cursor-pointer focus:bg-brand/10 focus:text-brand">
        <Heart :size="16" :class="{ 'fill-brand text-brand': song.isFavorited }" />
        <span>{{ song.isFavorited ? '取消收藏' : '收藏歌曲' }}</span>
      </DropdownMenuItem>

      <DropdownMenuSeparator class="bg-foreground/5" />
      
      <slot name="extra-bottom" />

    </DropdownMenuContent>
  </DropdownMenu>

  <AddToPlaylistDialog 
    v-model:open="isAddDialogOpen" 
    :song-id="song.id" 
    @success="fetchMyPlaylists" 
  />
</template>
