<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getMyDNA, refreshDNA } from '@/api/userFeatures'
import type { MusicDNAVO } from '@/api/userFeatures'
import { Sparkles, Fingerprint, Activity, Clock, RefreshCw, AudioLines } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import dayjs from 'dayjs'

const dna = ref<MusicDNAVO | null>(null)
const isLoading = ref(true)
const isRefreshing = ref(false)

const fetchDNA = async () => {
  isLoading.value = true
  try {
    const res = await getMyDNA()
    if (res.code === 200 && res.data) {
      dna.value = res.data
    } else {
      // If no DNA, we can try to generate one automatically
      await handleRefreshDNA()
    }
  } catch (err) {
    console.error('Failed to fetch DNA:', err)
  } finally {
    isLoading.value = false
  }
}

const handleRefreshDNA = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  toast.info('正在唤醒 Qwen AI，解析您的音乐灵魂...', { duration: 3000 })
  try {
    const res = await refreshDNA()
    if (res.code === 200 && res.data) {
      dna.value = res.data
      toast.success('音乐 DNA 解析完成，全新体验已构建！')
    }
  } catch (err) {
    toast.error('解析失败，请检查网络或稍后重试')
  } finally {
    isRefreshing.value = false
  }
}

onMounted(() => {
  fetchDNA()
})

// Dynamic Styling based on DNA
const dnaStyles = computed(() => {
  if (!dna.value) return { color: 'var(--brand)', speed: '3s', scale: 1 }
  
  // Speed is inverse to BPM (higher BPM = faster animation = smaller duration)
  const bpm = dna.value.bpm || 100
  const speed = Math.max(1, 4 - (bpm / 60)) + 's' // Normal: 120 bpm -> 2s
  
  // Scale based on Energy (0 - 1)
  const energy = dna.value.energy || 0.5
  const scale = 0.8 + (energy * 0.5) // 0.8 to 1.3
  
  // Color based on mood string (heuristic approach)
  let color = 'rgb(255, 0, 120)' // Default Brand
  const mood = (dna.value.mood || '').toLowerCase()
  if (mood.includes('happy') || mood.includes('joy') || mood.includes('快乐') || mood.includes('高兴')) {
    color = 'rgb(255, 180, 0)' // Yellow/Orange
  } else if (mood.includes('sad') || mood.includes('melancholy') || mood.includes('悲伤') || mood.includes('忧郁')) {
    color = 'rgb(0, 140, 255)' // Blue
  } else if (mood.includes('calm') || mood.includes('chill') || mood.includes('peace') || mood.includes('平静')) {
    color = 'rgb(16, 185, 129)' // Emerald Green
  } else if (mood.includes('energetic') || mood.includes('passion') || mood.includes('热情') || mood.includes('激情')) {
    color = 'rgb(255, 50, 50)' // Red
  } else if (mood.includes('dark') || mood.includes('mysterious') || mood.includes('神秘') || mood.includes('黑暗')) {
    color = 'rgb(147, 51, 234)' // Purple
  }
  
  return { color, speed, scale }
})

const formatDate = (dateString?: string) => {
  if (!dateString) return ''
  return dayjs(dateString).format('YYYY.MM.DD HH:mm')
}
</script>

<template>
  <div class="max-w-[1200px] mx-auto min-h-[80vh] flex flex-col pt-12 items-center relative z-10 px-4">
    <!-- Header Title -->
    <div class="text-center mb-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      <div class="inline-flex items-center justify-center p-3 rounded-2xl bg-brand/10 mb-5 shadow-[0_0_30px_rgba(255,0,120,0.15)]">
        <Fingerprint class="w-7 h-7 text-brand" stroke-width="1.5" />
      </div>
      <h1 class="text-3xl md:text-5xl font-black text-foreground tracking-tighter mb-3">
        你的音乐 <span class="text-transparent bg-clip-text bg-gradient-to-r from-brand to-purple-500">DNA</span>
      </h1>
      <p class="text-foreground/40 font-serif italic text-base max-w-xl mx-auto">
        由 AI 深度解析你的音乐灵魂，多维度呈现专属画像。
      </p>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="w-full flex justify-center py-20">
      <RefreshCw class="w-10 h-10 text-brand animate-spin" />
    </div>

    <!-- Main Content -->
    <div v-else-if="dna" class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
      
      <!-- Visual Orb -->
      <div class="relative w-full aspect-square flex items-center justify-center">
        <!-- Background glows -->
        <div 
          class="absolute inset-0 rounded-full blur-[100px] opacity-40 mix-blend-screen transition-all duration-1000"
          :style="{ backgroundColor: dnaStyles.color, transform: `scale(${dnaStyles.scale})` }"
        ></div>
        
        <!-- The Core Orb -->
        <div 
          class="relative w-[300px] h-[300px] rounded-full border border-white/20 shadow-2xl backdrop-blur-3xl overflow-hidden flex items-center justify-center group"
          :style="{ 
            boxShadow: `0 0 80px ${dnaStyles.color.replace('rgb', 'rgba').replace(')', ', 0.4)')}`,
            animation: `float ${dnaStyles.speed} ease-in-out infinite alternate`
          }"
        >
          <!-- Internal spinning gradients -->
          <div 
            class="absolute inset-[-50%] bg-gradient-to-tr from-transparent via-current to-transparent opacity-50 blur-[20px]"
            :style="{ color: dnaStyles.color, animation: `spin ${parseFloat(dnaStyles.speed) * 3}s linear infinite` }"
          ></div>
          <div 
            class="absolute inset-[-50%] bg-gradient-to-bl from-transparent via-white/40 to-transparent opacity-60 blur-[30px]"
            :style="{ animation: `spin ${parseFloat(dnaStyles.speed) * 4}s linear infinite reverse` }"
          ></div>
          
          <!-- Inner icon -->
          <AudioLines class="w-24 h-24 text-white drop-shadow-2xl relative z-10 opacity-80" :style="{ animation: `pulse ${dnaStyles.speed} infinite` }" />
        </div>
      </div>

      <!-- Stats Breakdown -->
      <div class="flex flex-col gap-6">
        <!-- Traits Cards -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <!-- Mood -->
          <div class="bg-foreground/5 backdrop-blur-xl border border-foreground/10 rounded-3xl p-6 hover:-translate-y-2 transition-transform duration-500 shadow-xl relative overflow-hidden group">
            <div class="absolute inset-0 bg-gradient-to-br from-brand/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <Sparkles class="w-6 h-6 text-brand mb-4" />
            <div class="text-[11px] font-bold text-foreground/40 uppercase tracking-widest mb-1">主导情绪</div>
            <div class="text-xl font-black text-foreground">{{ dna.mood || '暂无' }}</div>
          </div>
          
          <!-- Genre -->
          <div class="bg-foreground/5 backdrop-blur-xl border border-foreground/10 rounded-3xl p-6 hover:-translate-y-2 transition-transform duration-500 shadow-xl relative overflow-hidden group">
            <div class="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <Activity class="w-6 h-6 text-purple-500 mb-4" />
            <div class="text-[11px] font-bold text-foreground/40 uppercase tracking-widest mb-1">偏好曲风</div>
            <div class="text-2xl font-black text-foreground">{{ dna.genre || '暂无' }}</div>
          </div>

          <!-- Era -->
          <div class="bg-foreground/5 backdrop-blur-xl border border-foreground/10 rounded-3xl p-6 hover:-translate-y-2 transition-transform duration-500 shadow-xl relative overflow-hidden group">
            <div class="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <Clock class="w-6 h-6 text-emerald-500 mb-4" />
            <div class="text-[11px] font-bold text-foreground/40 uppercase tracking-widest mb-1">音乐年代</div>
            <div class="text-2xl font-black text-foreground">{{ dna.era || '暂无' }}</div>
          </div>
          
          <!-- Metrics (Energy + BPM) -->
          <div class="bg-foreground/5 backdrop-blur-xl border border-foreground/10 rounded-3xl p-6 hover:-translate-y-2 transition-transform duration-500 shadow-xl relative overflow-hidden flex flex-col justify-between group">
             <div class="flex items-center justify-between font-mono">
               <div class="flex flex-col">
                 <span class="text-[10px] text-foreground/40 uppercase">能量值</span>
                 <span class="text-lg font-bold text-foreground">{{ Math.round((dna.energy || 0) * 100) }}%</span>
               </div>
               <div class="w-[1px] h-8 bg-foreground/10"></div>
               <div class="flex flex-col text-right">
                 <span class="text-[10px] text-foreground/40 uppercase">节奏</span>
                 <span class="text-lg font-bold text-foreground">{{ Math.round(dna.bpm || 0) }}<span class="text-xs text-foreground/40 ml-1">BPM</span></span>
               </div>
             </div>
             <!-- Mini visualizer bar -->
             <div class="w-full h-1.5 bg-foreground/10 rounded-full mt-4 overflow-hidden flex">
               <div class="h-full bg-brand" :style="{ width: `${Math.round((dna.energy || 0) * 100)}%` }"></div>
               <div class="h-full bg-purple-500" :style="{ width: `${100 - Math.round((dna.energy || 0) * 100)}%` }"></div>
             </div>
          </div>
        </div>
        
        <!-- Action Area -->
        <div class="mt-4 flex flex-col sm:flex-row items-center gap-4">
          <button 
            @click="handleRefreshDNA"
            :disabled="isRefreshing"
            class="w-full sm:w-auto px-8 py-4 rounded-2xl bg-brand text-white font-bold text-sm tracking-widest uppercase hover:brightness-110 transition-all shadow-[0_0_30px_rgba(255,0,120,0.3)] hover:shadow-[0_0_50px_rgba(255,0,120,0.5)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed group/btn isolate relative overflow-hidden"
          >
            <div class="absolute inset-0 w-1/2 h-full bg-white/20 skew-x-12 -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite]"></div>
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': isRefreshing }" />
            {{ isRefreshing ? '正在深潜解析...' : '重新提取 DNA' }}
          </button>
          
          <span class="text-xs text-foreground/30 font-serif italic">
            上次更新: {{ formatDate(dna.updatedAt) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
@keyframes float {
  0% { transform: translateY(0px) scale(1); }
  100% { transform: translateY(-15px) scale(1.02); }
}
@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.95); }
}
</style>
