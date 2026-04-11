<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getChallenges, getChallengeDetail, updateChallengeProgress } from '@/api/userFeatures'
import type { Challenge, ChallengeDetailVO } from '@/api/userFeatures'
import { Trophy, Target, CheckCircle2, Clock, Zap, Flame, Music, Headphones, RefreshCw } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import dayjs from 'dayjs'

const challenges = ref<Challenge[]>([])
const details = ref<Record<number, ChallengeDetailVO>>({})
const isLoading = ref(true)
const isUpdating = ref<Record<number, boolean>>({})

const fetchChallenges = async () => {
  isLoading.value = true
  try {
    const res = await getChallenges(1, 20)
    if (res.code === 200 && res.data) {
      challenges.value = res.data.records || []
      // Fetch details for each challenge
      await Promise.allSettled(
        challenges.value.map(async (c) => {
          try {
            const detailRes = await getChallengeDetail(c.id)
            if (detailRes.code === 200 && detailRes.data) {
              details.value[c.id] = detailRes.data
            }
          } catch (err) {
            console.error('Failed to fetch detail for challenge', c.id, err)
            toast.error(`获取挑战 "${c.title}" 进度失败，请检查网络`)
          }
        })
      )
    }
  } catch (err) {
    console.error('Failed to fetch challenges:', err)
  } finally {
    isLoading.value = false
  }
}

const handleUpdateProgress = async (id: number) => {
  if (isUpdating.value[id]) return
  isUpdating.value[id] = true
  try {
    const res = await updateChallengeProgress(id)
    if (res.code === 200) {
      toast.success('打卡成功！进度已更新')
      // Re-fetch detail for this challenge
      const detailRes = await getChallengeDetail(id)
      if (detailRes.code === 200 && detailRes.data) {
        details.value[id] = detailRes.data
      }
    }
  } catch {
    toast.error('打卡失败，请稍后重试')
  } finally {
    isUpdating.value[id] = false
  }
}

onMounted(() => {
  fetchChallenges()
})

const getProgressPercent = (id: number) => {
  const detail = details.value[id]
  if (!detail) return 0
  const challenge = challenges.value.find(c => c.id === id)
  if (!challenge || !challenge.target) return 0
  return Math.min(100, Math.round((detail.progress / challenge.target) * 100))
}

const isCompleted = (id: number) => {
  return details.value[id]?.completed === true
}

const getTypeIcon = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'listen': return Headphones
    case 'streak': return Flame
    case 'play': return Music
    default: return Target
  }
}

const formatDeadline = (dateString: string) => {
  const d = dayjs(dateString)
  const now = dayjs()
  const diffDays = d.diff(now, 'day')
  if (diffDays < 0) return '已截止'
  if (diffDays === 0) return '今天截止'
  return `剩余 ${diffDays} 天`
}
</script>

<template>
  <div class="max-w-[1200px] mx-auto min-h-[80vh] pb-24 font-sans px-4 pt-12 relative z-10">
    <!-- Header -->
    <div class="flex flex-col items-center justify-center mb-12 animate-in fade-in slide-in-from-top-8 duration-1000">
      <div class="inline-flex items-center justify-center p-3 rounded-2xl bg-amber-500/10 mb-5 shadow-[0_0_30px_rgba(245,158,11,0.1)] border border-amber-500/20">
        <Trophy class="w-7 h-7 text-amber-500" stroke-width="1.5" />
      </div>
      <h1 class="text-3xl md:text-5xl font-black text-foreground tracking-tighter mb-3 text-center">
        音乐 <span class="bg-clip-text text-transparent bg-gradient-to-r from-amber-500 to-brand">挑战</span>
      </h1>
      <p class="text-foreground/40 font-serif italic text-base text-center">
        突破极限，解锁成就，升级体验。
      </p>
    </div>

    <!-- Loading -->
    <div v-if="isLoading" class="flex justify-center py-20">
      <RefreshCw class="w-8 h-8 animate-spin text-amber-500" />
    </div>

    <!-- Empty State -->
    <div v-else-if="challenges.length === 0" class="flex flex-col items-center justify-center py-20 gap-6">
      <div class="w-20 h-20 rounded-full bg-foreground/5 flex items-center justify-center">
        <Trophy class="w-10 h-10 text-foreground/20" />
      </div>
      <p class="text-foreground/30 text-lg font-serif italic">暂无可用的挑战任务</p>
    </div>

    <!-- Challenge Cards Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div 
        v-for="challenge in challenges" 
        :key="challenge.id"
        class="relative bg-foreground/5 backdrop-blur-3xl rounded-[2rem] border border-foreground/5 p-8 shadow-xl overflow-hidden group hover:-translate-y-2 transition-all duration-500"
        :class="{ 'border-amber-500/20 shadow-[0_0_30px_rgba(245,158,11,0.1)]': isCompleted(challenge.id) }"
      >
        <!-- Completion Glow -->
        <div v-if="isCompleted(challenge.id)" class="absolute inset-0 bg-gradient-to-br from-amber-500/5 to-transparent pointer-events-none"></div>
        
        <!-- Top row: Icon + Deadline -->
        <div class="flex items-start justify-between mb-6 relative z-10">
          <div 
            class="w-14 h-14 rounded-2xl flex items-center justify-center border transition-colors duration-500"
            :class="isCompleted(challenge.id) 
              ? 'bg-amber-500/20 border-amber-500/30 text-amber-500' 
              : 'bg-foreground/5 border-foreground/10 text-foreground/50'"
          >
            <component :is="getTypeIcon(challenge.type)" class="w-7 h-7" />
          </div>
          
          <div class="flex items-center gap-2">
            <Clock class="w-3.5 h-3.5 text-foreground/30" />
            <span class="text-xs font-bold text-foreground/40 tracking-wider">{{ formatDeadline(challenge.deadline) }}</span>
          </div>
        </div>

        <!-- Title & Description -->
        <div class="mb-8 relative z-10">
          <h3 class="text-xl font-black text-foreground tracking-tight mb-2">{{ challenge.title }}</h3>
          <p class="text-sm text-foreground/40 leading-relaxed line-clamp-2">{{ challenge.description }}</p>
        </div>

        <!-- Progress -->
        <div class="relative z-10 mb-6">
          <div class="flex items-end justify-between mb-3">
            <span class="text-xs font-bold text-foreground/40 uppercase tracking-widest">进度</span>
            <div class="flex items-baseline gap-1">
              <span class="text-2xl font-black font-mono" :class="isCompleted(challenge.id) ? 'text-amber-500' : 'text-foreground'">
                {{ details[challenge.id]?.progress || 0 }}
              </span>
              <span class="text-sm text-foreground/30 font-bold">/{{ challenge.target }}</span>
            </div>
          </div>
          <!-- Progress Bar -->
          <div class="w-full h-2 bg-foreground/10 rounded-full overflow-hidden">
            <div 
              class="h-full rounded-full transition-all duration-1000 ease-out"
              :class="isCompleted(challenge.id) ? 'bg-gradient-to-r from-amber-500 to-amber-400' : 'bg-gradient-to-r from-brand to-purple-500'"
              :style="{ width: `${getProgressPercent(challenge.id)}%` }"
            ></div>
          </div>
        </div>

        <!-- Action -->
        <button 
          v-if="!isCompleted(challenge.id)"
          @click="handleUpdateProgress(challenge.id)"
          :disabled="isUpdating[challenge.id]"
          class="w-full py-3.5 rounded-2xl bg-brand text-white font-bold text-sm tracking-widest uppercase hover:brightness-110 transition-all shadow-[0_0_20px_rgba(255,0,85,0.2)] flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group/btn"
        >
          <div class="absolute inset-0 w-1/2 h-full bg-white/20 skew-x-12 -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite]"></div>
          <Zap v-if="!isUpdating[challenge.id]" class="w-4 h-4 fill-white" />
          <RefreshCw v-else class="w-4 h-4 animate-spin" />
          {{ isUpdating[challenge.id] ? '打卡中...' : '立即打卡' }}
        </button>
        
        <!-- Completed Badge -->
        <div v-else class="w-full py-3.5 rounded-2xl bg-amber-500/10 text-amber-500 font-bold text-sm tracking-widest uppercase flex items-center justify-center gap-2 border border-amber-500/20">
          <CheckCircle2 class="w-5 h-5" />
          挑战达成
        </div>
      </div>
    </div>
  </div>
</template>
