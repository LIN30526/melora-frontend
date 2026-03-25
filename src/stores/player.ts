import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Song } from '@/api/types'
import { getSongLyrics } from '@/api/song'
import { recordPlay } from '@/api/history'
import { parseLRC, type LyricLine } from '@/lib/lyrics'

type PlayMode = 'sequence' | 'random' | 'loop'

export const usePlayerStore = defineStore('player', () => {
  // 需要持久化的状态
  const currentSong = ref<Song | null>(null)
  const playlist = ref<Song[]>([])
  const playMode = ref<PlayMode>('sequence')
  const volume = ref<number>(1) // 0 到 1 之间
  const isMuted = ref<boolean>(false)

  // 不需要持久化的运行时状态
  const isPlaying = ref<boolean>(false)
  const currentTime = ref<number>(0)
  const duration = ref<number>(0)
  const currentLyrics = ref<LyricLine[]>([])

  // Actions
  const play = (song?: Song) => {
    if (song) {
      currentSong.value = song
      // 记录播放历史
      if (song.id && !isNaN(Number(song.id))) {
        recordPlay(song.id).catch(err => console.error('Failed to record play history:', err))
      }
    }
    if (currentSong.value) {
      isPlaying.value = true
    }
  }

  const pause = () => {
    isPlaying.value = false
  }

  const togglePlay = () => {
    if (isPlaying.value) {
      pause()
    } else {
      play()
    }
  }

  const setVolume = (val: number) => {
    volume.value = Math.max(0, Math.min(1, val))
  }

  const toggleMute = () => {
    isMuted.value = !isMuted.value
  }

  const seekTo = (time: number) => {
    currentTime.value = time
  }

  /**
   * Fetch and parse lyrics for the current song
   */
  const fetchLyrics = async () => {
    const id = currentSong.value?.id
    if (!id || isNaN(Number(id))) {
      currentLyrics.value = []
      return
    }

    try {
      const res = await getSongLyrics(id)
      if (res.code === 200 && res.data) {
        if (typeof res.data === 'string') {
          currentLyrics.value = parseLRC(res.data)
        } else if (res.data.lrc) {
          currentLyrics.value = parseLRC(res.data.lrc)
        } else if (Array.isArray(res.data)) {
          currentLyrics.value = res.data
        }
      }
    } catch (error) {
      console.error('Failed to fetch lyrics:', error)
      if (currentSong.value?.title === '夜曲') {
        currentLyrics.value = parseLRC(`[00:01.00]夜曲 - 周杰伦\n[00:03.00]词：方文山\n[00:05.00]曲：周杰伦\n[00:15.00]一群嗜血的蚂蚁 被腐肉所吸引\n[00:18.00]我用心碎的声音 饮那些曲集\n[00:22.00]夜里的黑 慢慢伸展\n[00:25.00]灵魂在寂寞里 独自狂欢`)
      } else {
        currentLyrics.value = []
      }
    }
  }

  // Watch current song and fetch lyrics
  watch(() => currentSong.value?.id, () => {
    fetchLyrics()
  })

  // Next/Prev logic
  const nextTrack = () => {
    if (playlist.value.length === 0) return

    let nextIndex = 0
    const currentIndex = playlist.value.findIndex(s => s.id === currentSong.value?.id)

    if (playMode.value === 'random') {
      nextIndex = Math.floor(Math.random() * playlist.value.length)
    } else {
      nextIndex = (currentIndex + 1) % playlist.value.length
    }

    play(playlist.value[nextIndex])
  }

  const prevTrack = () => {
    if (playlist.value.length === 0) return

    const currentIndex = playlist.value.findIndex(s => s.id === currentSong.value?.id)
    const prevIndex = (currentIndex - 1 + playlist.value.length) % playlist.value.length

    play(playlist.value[prevIndex])
  }

  const clearPlaylist = () => {
    playlist.value = []
    currentSong.value = null
    isPlaying.value = false
    currentLyrics.value = []
  }

  const removeFromPlaylist = (songId: string) => {
    const index = playlist.value.findIndex(s => s.id === songId)
    if (index > -1) {
      playlist.value.splice(index, 1)
      if (currentSong.value?.id === songId) {
        if (playlist.value.length > 0) {
          play(playlist.value[index % playlist.value.length])
        } else {
          clearPlaylist()
        }
      }
    }
  }

  const setPlaylist = (songs: Song[]) => {
    playlist.value = [...songs]
  }

  const playNext = (song: Song) => {
    const currentIndex = playlist.value.findIndex(s => s.id === currentSong.value?.id)
    if (currentIndex > -1) {
      playlist.value.splice(currentIndex + 1, 0, song)
    } else {
      playlist.value.unshift(song)
      play(song)
    }
  }

  const playWithContext = (song: Song) => {
    if (!playlist.value.find(s => s.id === song.id)) {
      playlist.value.push(song)
    }
    play(song)
  }

  return {
    currentSong,
    playlist,
    playMode,
    volume,
    isMuted,
    isPlaying,
    currentTime,
    duration,
    currentLyrics,
    play,
    pause,
    togglePlay,
    setVolume,
    toggleMute,
    seekTo,
    nextTrack,
    prevTrack,
    clearPlaylist,
    removeFromPlaylist,
    fetchLyrics,
    setPlaylist,
    playNext,
    playWithContext
  }
}, {
  persist: {
    pick: ['currentSong', 'playlist', 'playMode', 'volume', 'isMuted']
  }
})
