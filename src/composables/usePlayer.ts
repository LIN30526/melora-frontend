import { watch, onMounted, onUnmounted } from 'vue'
import { usePlayerStore } from '@/stores/player'

export function usePlayer() {
  const playerStore = usePlayerStore()
  
  // Use a global singleton audio object to ensure persistence across UI refreshes
  if (!(window as any)._melora_audio) {
    (window as any)._melora_audio = new Audio()
  }
  const audio = (window as any)._melora_audio as HTMLAudioElement


  // 初始化 Audio 实例
  const initAudio = () => {
    if (audio.onloadedmetadata) return // Already initialized
    console.log('[usePlayer] Initializing Persistent Audio instance')
    try {
    
      // 同步时长
      audio.onloadedmetadata = () => {
        playerStore.duration = audio?.duration || 0
      }

      // 同步当前时间
      audio.ontimeupdate = () => {
        playerStore.currentTime = audio?.currentTime || 0
      }

      // 播放结束处理
      audio.onended = () => {
        playerStore.nextTrack()
      }

      // 错误处理
      audio.onerror = (e) => {
        console.error('[usePlayer] Audio error:', e)
        playerStore.isPlaying = false
      }
    } catch (err) {
      console.error('[usePlayer] Failed to initialize Audio:', err)
    }
  }

  // 监听播放状态变化
  watch(() => playerStore.isPlaying, (isPlaying) => {
    if (!audio) initAudio()
    if (isPlaying) {
      audio?.play().catch(err => {
        if (err.name !== 'NotAllowedError') { // Ignore autoplay block errors
           console.error('[usePlayer] Play failed:', err)
        }
        playerStore.isPlaying = false
      })
    } else {
      audio?.pause()
    }
  })

  // 监听歌曲变化
  watch(() => playerStore.currentSong, (song) => {
    if (!audio) initAudio()
    if (audio && song?.musicUrl) {
      console.log('[usePlayer] Setting audio source:', song.musicUrl)
      audio.src = song.musicUrl
      if (playerStore.isPlaying) {
        audio.play().catch(() => {}) // Ignore errors here, handled by state watch
      }
      try {
        updateMediaSession(song)
      } catch (e) {
        console.error('[usePlayer] MediaSession update failed:', e)
      }
    }
  }, { immediate: true })

  // 监听进度跳转
  watch(() => playerStore.currentTime, (time) => {
    try {
      if (audio && Math.abs(audio.currentTime - time) > 1.5) {
        audio.currentTime = time
      }
    } catch (e) {
      // Ignored: audio might not be ready
    }
  })

  // 监听音量变化
  watch(() => playerStore.volume, (vol) => {
    if (audio) audio.volume = vol
  }, { immediate: true })

  watch(() => playerStore.isMuted, (muted) => {
    if (audio) audio.muted = muted
  }, { immediate: true })

  // Media Session API 支持
  const updateMediaSession = (song: any) => {
    if ('mediaSession' in navigator && song) {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: song.title,
        artist: song.artist,
        album: song.album || 'Melora',
        artwork: [
          { src: song.coverUrl, sizes: '512x512', type: 'image/jpeg' }
        ]
      })

      navigator.mediaSession.setActionHandler('play', () => playerStore.play())
      navigator.mediaSession.setActionHandler('pause', () => playerStore.pause())
      navigator.mediaSession.setActionHandler('previoustrack', () => playerStore.prevTrack())
      navigator.mediaSession.setActionHandler('nexttrack', () => playerStore.nextTrack())
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (details.seekTime !== undefined) {
          playerStore.seekTo(details.seekTime)
        }
      })
    }
  }

  onMounted(() => {
    initAudio()
  })

  onUnmounted(() => {
    // DO NOT kill audio on unmounted. 
    // This allows "Virtual Refreshes" of the UI without stopping the music.
    console.log('[usePlayer] UI Component unmounted, keeping audio alive.')
  })

  return {
    // 可以在这里暴露一些辅助方法，但目前逻辑大多在 store 驱动
  }
}
