<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps<{
  data: Uint8Array
  color: string
  size?: number
}>()

const emit = defineEmits<{
  (e: 'beat', power: number): void
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
let animationId: number | null = null

const draw = () => {
  if (!canvasRef.value) return
  const canvas = canvasRef.value
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const width = canvas.width
  const height = canvas.height
  const centerX = width / 2
  const centerY = height / 2
  const baseRadius = (props.size || 340) / 2 + 10 // 比 CD 封面大一点

  ctx.clearRect(0, 0, width, height)

  const bufferLength = props.data.length
  const angleStep = (Math.PI * 2) / bufferLength
  
  let totalEnergy = 0

  // 绘制环形频谱
  for (let i = 0; i < bufferLength; i++) {
    const value = props.data[i] as number
    if (value === undefined) continue
    
    totalEnergy += value
    
    // 计算条形高度 (适当缩放)
    const barHeight = (value / 255) * 60
    
    if (barHeight > 0) {
      const angle = i * angleStep - Math.PI / 2
      
      const startX = centerX + Math.cos(angle) * baseRadius
      const startY = centerY + Math.sin(angle) * baseRadius
      const endX = centerX + Math.cos(angle) * (baseRadius + barHeight)
      const endY = centerY + Math.sin(angle) * (baseRadius + barHeight)

      // 设置渐变或半透明颜色
      ctx.beginPath()
      ctx.moveTo(startX, startY)
      ctx.lineTo(endX, endY)
      
      // 使用主题色，底部亮，顶部淡
      ctx.strokeStyle = props.color
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.globalAlpha = 0.3 + (value / 255) * 0.7
      ctx.stroke()
      
      // 增加一个小圆点结尾，点缀感
      ctx.beginPath()
      ctx.arc(endX, endY, 1.5, 0, Math.PI * 2)
      ctx.fillStyle = props.color
      ctx.fill()
    }
  }

  // 计算平均能量并发送给父组件用于“心跳”动效
  const avgEnergy = totalEnergy / bufferLength
  emit('beat', avgEnergy / 255)

  animationId = requestAnimationFrame(draw)
}

onMounted(() => {
  draw()
})

onUnmounted(() => {
  if (animationId) cancelAnimationFrame(animationId)
})

// 监听尺寸变化重绘
watch(() => props.size, () => {
  if (canvasRef.value) {
    const s = (props.size || 340) + 200
    canvasRef.value.width = s
    canvasRef.value.height = s
  }
}, { immediate: true })
</script>

<template>
  <canvas 
    ref="canvasRef" 
    class="pointer-events-none transition-opacity duration-1000"
    :width="(size || 340) + 200"
    :height="(size || 340) + 200"
  ></canvas>
</template>

<style scoped>
canvas {
  filter: drop-shadow(0 0 15px currentColor);
}
</style>
