import { watch, onUnmounted } from 'vue'
import { usePlayerStore } from '@/stores/player'
import { useAudioVisualizer } from '@/composables/useAudioVisualizer'

export function usePlayer() {
  const playerStore = usePlayerStore()
  const { resume: resumeVisualizer } = useAudioVisualizer()
  
  // Use a global singleton audio object to ensure persistence across UI refreshes
  if (!window._melora_audio) {
    window._melora_audio = new Audio()
  }
  const audio = window._melora_audio


  // 初始化 Audio 实例
  const initAudio = () => {
    // If we've already set up these specific handlers, don't double up
    if (audio.onloadedmetadata && audio.ontimeupdate) return 
    try {
      // 同步时长
      audio.onloadedmetadata = () => {
        playerStore.duration = audio?.duration || 0
        // 核心：当元数据加载完成后，如果 Store 有记录的进度且音频还在起步阶段，则同步进度
        if (playerStore.currentTime > 0 && audio.currentTime < 1) {
          audio.currentTime = playerStore.currentTime
        }
      }

      // 同步当前时间
      audio.ontimeupdate = () => {
        // 只有在非跳转状态下才反向同步
        if (Math.abs(playerStore.currentTime - audio.currentTime) < 2) {
          playerStore.currentTime = audio?.currentTime || 0
        }
      }

      // 播放结束处理
      audio.onended = () => {
        if (playerStore.playMode === 'single') {
          audio.currentTime = 0
          audio.play().catch(() => {})
        } else {
          playerStore.nextTrack()
        }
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

  // Immediate initialization in setup to catch early state changes after refresh
  initAudio()

  // 监听播放状态变化
  watch(() => playerStore.isPlaying, (isPlaying) => {
    if (isPlaying) {
      // 在播放时尝试恢复 AudioContext，解决刷新后浏览器限制导致的静音/停顿
      resumeVisualizer()
      
      // Ensure audio starts from the beginning if store progress is 0
      if (audio && playerStore.currentTime === 0) {
        audio.currentTime = 0
      }
      
      audio?.play().catch(err => {
        if (err.name !== 'NotAllowedError') {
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
      // 核心：只有当音乐源真正改变时才重置 src，防止路由跳转重放
      const currentSrc = audio.src
      const targetSrc = song.musicUrl.startsWith('http') 
        ? song.musicUrl 
        : window.location.origin + song.musicUrl

      if (currentSrc !== targetSrc) {
        audio.src = targetSrc
        if (playerStore.isPlaying) {
          audio.play().catch(() => {})
        }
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
    } catch {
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

  // Removed onMounted initAudio call as it's now in setup

  onUnmounted(() => {
    // DO NOT kill audio on unmounted. 
    // This allows "Virtual Refreshes" of the UI without stopping the music.
  })

  return {
    // 可以在这里暴露一些辅助方法，但目前逻辑大多在 store 驱动
  }
}
