import { ref, onMounted, onUnmounted } from 'vue'

let audioCtx: AudioContext | null = null
let analyser: AnalyserNode | null = null
let source: MediaElementAudioSourceNode | null = null

export function useAudioVisualizer() {
  const frequencyData = ref<Uint8Array>(new Uint8Array(0))
  const isEnabled = ref(false)

  const initVisualizer = () => {
    // 获取之前的全局单例 Audio
    const audio = (window as any)._melora_audio as HTMLAudioElement
    if (!audio) return

    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)()
        analyser = audioCtx.createAnalyser()
        analyser.fftSize = 256 // 足够用于基本的环形频谱
        
        // 注意：MediaElementSource 必须只创建一次并保持连接
        if (!source) {
          source = audioCtx.createMediaElementSource(audio)
          source.connect(analyser)
          analyser.connect(audioCtx.destination)
        }
      }

      const bufferLength = analyser!.frequencyBinCount
      frequencyData.value = new Uint8Array(bufferLength)
      isEnabled.value = true

      // 处理浏览器自动播放/Context 挂起策略
      if (audioCtx.state === 'suspended') {
        audioCtx.resume()
      }
    } catch (err) {
      console.error('[useAudioVisualizer] Failed to init:', err)
      isEnabled.value = false
    }
  }

  const updateData = () => {
    if (analyser && isEnabled.value && frequencyData.value.length > 0) {
      analyser.getByteFrequencyData(frequencyData.value as any)
    }
  }

  const suspend = () => {
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend()
    }
  }

  const resume = () => {
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume()
    }
  }

  return {
    frequencyData,
    isEnabled,
    initVisualizer,
    updateData,
    suspend,
    resume,
    analyser
  }
}
