<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ListMusic, Plus, Music } from 'lucide-vue-next'
import { getMyPlaylists, addSongToPlaylist } from '@/api/playlist'
import type { Playlist } from '@/api/types'
import { toast } from 'vue-sonner'

const props = defineProps<{
  songId: string | null
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void
  (e: 'success'): void
}>()

const playlists = ref<Playlist[]>([])
const isLoading = ref(false)

const fetchPlaylists = async () => {
  if (!props.open) return
  isLoading.value = true
  try {
    const res = await getMyPlaylists()
    if (res.code === 200) {
      playlists.value = res.data
    }
  } catch (err) {
    console.error('Failed to fetch playlists:', err)
  } finally {
    isLoading.value = false
  }
}

const handleAdd = async (playlistId: string) => {
  if (!props.songId) return
  try {
    const res = await addSongToPlaylist(playlistId, props.songId)
    if (res.code === 200) {
      toast.success('已成功添加到歌单')
      emit('update:open', false)
      emit('success')
    } else {
      toast.error(res.message || '添加失败')
    }
  } catch (err) {
    toast.error('网络错误，请稍后再试')
  }
}

// 监听 open 变化，打开时重新拉取歌单
import { watch } from 'vue'
watch(() => props.open, (newVal) => {
  if (newVal) {
    fetchPlaylists()
  }
})
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-[425px] bg-background/80 backdrop-blur-2xl border-foreground/10 text-foreground">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <ListMusic class="w-5 h-5 text-brand" />
          添加到歌单
        </DialogTitle>
        <DialogDescription class="text-foreground/50">
          请选择一个你想添加此歌曲的歌单。
        </DialogDescription>
      </DialogHeader>

      <ScrollArea class="h-[300px] pr-4 mt-4">
        <div v-if="isLoading" class="flex flex-col gap-2">
          <div v-for="i in 5" :key="i" class="h-14 w-full bg-foreground/5 animate-pulse rounded-xl"></div>
        </div>
        <div v-else-if="playlists.length === 0" class="flex flex-col items-center justify-center h-full py-10 text-foreground/40 gap-3">
          <Music :size="40" stroke-width="1" />
          <p class="text-sm">暂无歌单，先去创建一个吧</p>
          <button 
            @click="$router.push('/library')"
            class="text-xs text-brand hover:underline"
          >
            去我的库
          </button>
        </div>
        <div v-else class="flex flex-col gap-2">
          <button
            v-for="playlist in playlists"
            :key="playlist.id"
            @click="handleAdd(playlist.id)"
            class="w-full flex items-center justify-between p-3 rounded-xl hover:bg-foreground/5 transition-all text-left group active:scale-[0.98]"
          >
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg bg-foreground/5 overflow-hidden flex-shrink-0 border border-foreground/5">
                <img 
                  v-if="playlist.coverUrl" 
                  :src="playlist.coverUrl" 
                  class="w-full h-full object-cover"
                />
                <div v-else class="w-full h-full flex items-center justify-center">
                  <ListMusic :size="16" class="text-foreground/30" />
                </div>
              </div>
              <div class="flex flex-col">
                <span class="text-sm font-bold truncate max-w-[200px]">{{ playlist.name }}</span>
                <span class="text-[10px] text-foreground/40">{{ playlist.songCount || 0 }} 首歌曲</span>
              </div>
            </div>
            <Plus :size="16" class="opacity-0 group-hover:opacity-100 transition-opacity text-brand" />
          </button>
        </div>
      </ScrollArea>
    </DialogContent>
  </Dialog>
</template>
