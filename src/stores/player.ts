import { defineStore } from 'pinia'
import { ref } from 'vue'
// 假设这是你在 api 中定义的类型，目前可以用 any 代替
// import type { Song } from '../api/types'

type PlayMode = 'sequence' | 'random' | 'loop'

export const usePlayerStore = defineStore('player', () => {
  // 需要持久化的状态
  const currentSong = ref<any | null>(null)
  const playlist = ref<any[]>([])
  const playMode = ref<PlayMode>('sequence')
  const volume = ref<number>(1) // 0 到 1 之间

  // 不需要持久化的运行时状态
  const isPlaying = ref<boolean>(false)
  const currentTime = ref<number>(0)

  // 示例动作
  const play = (song: any) => {
    currentSong.value = song
    isPlaying.value = true
    //...
  }

  return {
    currentSong,
    playlist,
    playMode,
    volume,
    isPlaying,
    currentTime,
    play
  }
}, {
  // 仅持久化关键状态
  persist: {
    pick: ['currentSong', 'playlist', 'playMode', 'volume']
  }
})
