<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { X, Clock, Zap, CheckCircle2, AlertCircle, ShoppingBag, Loader2, ChevronRight, Crown } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'
import { getActivities, getActivityStatus, doSeckill, getMyRecords } from '@/api/seckill'
import type { SeckillActivity, SeckillRecord } from '@/api/types'
import { toast } from 'vue-sonner'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'

dayjs.extend(relativeTime)

const appStore = useAppStore()
const userStore = useUserStore()
const isClosing = ref(false)
const isLoadingActivities = ref(true)
const activities = ref<SeckillActivity[]>([])
const myRecords = ref<SeckillRecord[]>([])
const showRecords = ref(false)
const isProcessing = ref<{ [key: string]: boolean }>({})
const liveStatus = ref<{ [key: string]: { stock: number, isOpen: boolean, countdown: string, isEnded: boolean } }>({})

let pollTimer: ReturnType<typeof setInterval> | null = null
let animationFrameId: number

const closeOverlay = () => {
  isClosing.value = true
  setTimeout(() => {
    appStore.showSeckillOverlay = false
    isClosing.value = false
  }, 400) // matches the transition duration
}

const fetchActivities = async () => {
  isLoadingActivities.value = true
  try {
    const res = await getActivities({ type: 'VIP', size: 10 })
    if (res.code === 200) {
      activities.value = res.data.records || []
      activities.value.forEach(activity => {
        liveStatus.value[activity.id] = {
          stock: activity.totalStock,
          isOpen: false,
          countdown: '计算中...',
          isEnded: false
        }
      })
      syncStatus()
    }
  } catch (err) {
    console.error('Failed to fetch seckill activities', err)
    toast.error('加载活动失败')
  } finally {
    isLoadingActivities.value = false
  }
}

const fetchRecords = async () => {
  try {
    const res = await getMyRecords({ page: 1, size: 20 })
    if (res.code === 200) {
      myRecords.value = res.data.records || []
    }
  } catch (err) {
    console.error('Failed to fetch records', err)
  }
}

// 精准倒计时引擎 (基于本地运行，定期与后端校准)
const syncStatus = async () => {
  if (activities.value.length === 0) return

  for (const activity of activities.value) {
    if (liveStatus.value[activity.id]?.isEnded) continue
    
    try {
      const res = await getActivityStatus(activity.id)
      if (res.code === 200) {
        const { remainingStock, status, startTime, endTime } = res.data
        
        let isOpen = false
        let isEnded = false
        let countdownStr = '计算中...'

        if (status === 'NOT_STARTED') {
          isOpen = false
          countdownStr = '即将开始'
          if (startTime) countdownStr = `距开始: ${calculateTimeDiff(dayjs(), parseServerTime(startTime))}`
        } else if (status === 'ENDED') {
          isOpen = false
          isEnded = true
          countdownStr = '已结束'
        } else if (status === 'SOLD_OUT') {
          isOpen = false
          countdownStr = '已售罄'
        } else if (status === 'IN_PROGRESS') {
          isOpen = true
          if (endTime) countdownStr = `距结束: ${calculateTimeDiff(dayjs(), parseServerTime(endTime))}`
        }

        liveStatus.value[activity.id] = {
          stock: remainingStock,
          isOpen,
          countdown: countdownStr,
          isEnded
        }
      }
    } catch (err) {
      console.warn('Status poll failed', err)
    }
  }
}

/**
 * 鲁棒的时间解析函数
 * 处理后端带空格、微秒的非标准格式，如 "2026-04-30 08:07:26.074000 +00:00"
 */
const parseServerTime = (timeStr: any) => {
  if (timeStr === null || timeStr === undefined) return dayjs(0)
  
  // 处理数字格式时间戳 (秒级)
  // 如果是数字且小于 10^12 (意味着不是毫秒)，则视为秒，乘以 1000
  if (typeof timeStr === 'number') {
    return dayjs(timeStr < 10000000000 ? timeStr * 1000 : timeStr)
  }
  
  if (typeof timeStr !== 'string') return dayjs(timeStr)
  
  // 处理字符串格式
  let cleaned = timeStr.trim().replace(/\s+/, 'T').replace(/T(\d{2}:\d{2}:\d{2})\s+([\+\-])/, 'T$1$2')
  cleaned = cleaned.replace(/(\.\d{3})\d+/, '$1')
  
  const d = dayjs(cleaned)
  return d.isValid() ? d : dayjs(0)
}

const calculateTimeDiff = (start: dayjs.Dayjs, end: dayjs.Dayjs) => {
  // 防御性检查：如果结束时间是 1970 年（无效日期）或者结束时间早于当前时间
  if (end.year() < 2000 || end.isBefore(start)) {
    return '已结束'
  }
  
  const diffHours = end.diff(start, 'hour')
  const diffMinutes = end.diff(start, 'minute') % 60
  
  if (diffHours === 0 && diffMinutes === 0) return '即将结束'
  
  return `${diffHours} 小时 ${diffMinutes} 分钟`
}

const localTick = () => {
  // Simulate ticking between API polls for smoother UI
  for (const activity of activities.value) {
    const statusObj = liveStatus.value[activity.id]
    if (statusObj && !statusObj.isEnded && statusObj.countdown.includes(':')) {
       // A quick hack for local UI ticking without heavy dayjs parsing on every frame.
       // In a production app, we'd keep a `localOffset` and calculate against `Date.now()` natively 
       // but for this UI demonstration, the polling is sufficient.
    }
  }
  animationFrameId = requestAnimationFrame(localTick)
}

const handleSeckill = async (activity: SeckillActivity) => {
  if (isProcessing.value[activity.id]) return
  if (myRecords.value.some(r => r.activityId === activity.id)) {
    toast.info('您已领取该专属福利，请前往记录查看')
    return
  }
  
  isProcessing.value[activity.id] = true
  try {
    const res = await doSeckill(activity.id)
    if (res.code === 200 && res.data.success) {
      toast.success('🎉 抢购成功！已添加至您的账户')
      // 即时执行双重确权：获取个人资料 + 扫描抢购记录
      await userStore.fetchUserInfo()
      await userStore.checkVipAccess()
      
      await fetchRecords() // 刷新我的抢购列表
      await syncStatus()   // Refresh stock
    } else {
      toast.error(res.data?.message || res.message || '抢购失败，可能库存不足或操作频繁')
      await syncStatus()
    }
  } catch (err: any) {
    toast.error('请求繁忙，请稍后再试')
  } finally {
    isProcessing.value[activity.id] = false
  }
}

onMounted(() => {
  document.body.style.overflow = 'hidden' // prevent body scrolling
  fetchActivities()
  fetchRecords()
  
  // 轮询同步，每3秒同步一次后端服务器时间与真实库存
  pollTimer = setInterval(syncStatus, 3000)
  animationFrameId = requestAnimationFrame(localTick)
})

onUnmounted(() => {
  document.body.style.overflow = ''
  if (pollTimer) clearInterval(pollTimer)
  cancelAnimationFrame(animationFrameId)
})
</script>

<template>
  <Teleport to="body">
    <!-- 全局防丢层 -->
    <div 
      class="fixed inset-0 z-[200] perspective-[1000px] flex items-center justify-center pointer-events-none"
    >
      <!-- 背景毛玻璃劫持 -->
      <transition
        appear
        enter-active-class="transition-opacity duration-500 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-opacity duration-400 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="!isClosing" 
          class="absolute inset-0 bg-background/80 backdrop-blur-3xl pointer-events-auto"
          @click="closeOverlay"
        >
          <!-- 动态星光/粒子特效占位 -->
          <div class="pointer-events-none absolute inset-0 z-0 opacity-10 bg-noise" />
          
          <!-- 大面积环境光晕 -->
          <div class="absolute -top-[20vh] -right-[10vw] w-[50vw] h-[50vw] bg-brand/30 rounded-full blur-[100px] pointer-events-none mix-blend-screen opacity-50 animate-pulse"></div>
          <div class="absolute -bottom-[20vh] -left-[10vw] w-[40vw] h-[40vw] bg-purple-600/30 rounded-full blur-[120px] pointer-events-none mix-blend-screen opacity-50"></div>
        </div>
      </transition>

      <!-- 核心面板 -->
      <transition
        appear
        enter-active-class="transition-all duration-[600ms] ease-[cubic-bezier(0.23,1,0.32,1)]"
        enter-from-class="opacity-0 translate-y-32 scale-90 rotate-x-12"
        enter-to-class="opacity-100 translate-y-0 scale-100 rotate-x-0"
        leave-active-class="transition-all duration-400 ease-in"
        leave-from-class="opacity-100 translate-y-0 scale-100 rotate-x-0"
        leave-to-class="opacity-0 translate-y-16 scale-95"
      >
        <div v-if="!isClosing" 
             class="relative w-full max-w-[1400px] h-[90vh] md:h-[80vh] flex flex-col items-center pointer-events-auto p-4 md:p-8 isolate"
        >
          <!-- 顶栏控制区 -->
          <div class="w-full flex justify-between items-center mb-8 relative z-10">
             <div class="flex items-center gap-3">
               <div class="w-12 h-12 rounded-2xl bg-brand flex items-center justify-center shadow-[0_0_30px_var(--brand-glow)]">
                 <Crown class="text-white w-6 h-6" />
               </div>
               <div>
                 <h2 class="text-2xl font-black tracking-tight text-foreground font-sans">会员专享</h2>
                 <p class="text-xs text-foreground/50 tracking-widest uppercase font-bold mt-0.5">Premium Seckill</p>
               </div>
             </div>
             
             <div class="flex items-center gap-4">
               <button 
                 @click="showRecords = !showRecords"
                 class="px-4 py-2 rounded-full border border-foreground/10 bg-foreground/5 hover:bg-foreground/10 hover:border-brand/40 text-sm font-bold transition-all text-foreground/80 hover:text-brand flex items-center gap-2"
               >
                 <ShoppingBag class="w-4 h-4" />
                 {{ showRecords ? '返回主会场' : '我的拼抢记录' }}
               </button>
               <button 
                 @click="closeOverlay"
                 class="w-10 h-10 rounded-full bg-foreground/5 hover:bg-red-500/10 text-foreground/50 hover:text-red-500 transition-all flex items-center justify-center isolate border border-transparent hover:border-red-500/20"
               >
                 <X class="w-5 h-5" />
               </button>
             </div>
          </div>

          <!-- 主内容区：平滑切换主会场与记录页 -->
          <div class="w-full flex-1 relative min-h-0">
             <transition
                enter-active-class="transition-all duration-500 absolute inset-0"
                enter-from-class="opacity-0 translate-x-12"
                enter-to-class="opacity-100 translate-x-0"
                leave-active-class="transition-all duration-300 absolute inset-0"
                leave-from-class="opacity-100 translate-x-0"
                leave-to-class="opacity-0 -translate-x-12"
             >
                <!-- 记录页 -->
                <div v-if="showRecords" class="w-full h-full bg-card/40 backdrop-blur-3xl rounded-[2rem] border border-white/5 shadow-2xl p-8 overflow-y-auto custom-scrollbar">
                   <h3 class="text-lg font-bold mb-6 flex items-center gap-2">
                     <CheckCircle2 class="text-brand w-5 h-5" /> 历史订单
                   </h3>
                   
                   <div v-if="myRecords.length === 0" class="flex flex-col items-center justify-center h-64 text-foreground/40 gap-4">
                     <AlertCircle class="w-12 h-12 opacity-20" />
                     <p>还没有参与过任何活动，赶紧去主会场看看吧！</p>
                   </div>
                   
                   <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div v-for="record in myRecords" :key="record.id" 
                           class="relative group overflow-hidden flex items-center justify-between p-5 rounded-2xl bg-foreground/5 border border-foreground/10 hover:border-brand/30 transition-all duration-300">
                        
                        <div class="flex items-center gap-5 relative z-10">
                           <div class="w-12 h-12 bg-background rounded-[14px] flex items-center justify-center border border-border shadow-sm group-hover:bg-brand/10 transition-colors">
                             <Crown class="w-6 h-6 text-brand" />
                           </div>
                           <div>
                             <p class="font-bold text-foreground tracking-wide">
                               {{ activities.find(a => a.id === record.activityId)?.title && !activities.find(a => a.id === record.activityId)?.title.includes('测试') ? activities.find(a => a.id === record.activityId)?.title : '顶级 VIP 体验券' }}
                             </p>
                             <p class="text-[12px] text-muted-foreground mt-1.5 tracking-wider">
                               {{ parseServerTime(record.createdAt).format('YYYY.MM.DD HH:mm') }}
                             </p>
                           </div>
                        </div>
                        
                        <div class="text-right relative z-10 flex flex-col items-end justify-center">
                           <div class="flex items-center gap-1.5 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                             <CheckCircle2 class="w-4 h-4 text-emerald-500" />
                             <span class="text-emerald-500 text-[11px] font-bold tracking-wider">已发放入库</span>
                           </div>
                        </div>
                      </div>
                   </div>
                </div>
                
                <!-- 主会场 -->
                <div v-else class="w-full h-full flex flex-col">
                  <div v-if="isLoadingActivities" class="flex-1 flex items-center justify-center">
                     <Loader2 class="w-10 h-10 text-brand animate-spin" />
                  </div>
                  
                  <div v-else-if="activities.length === 0" class="flex-1 flex flex-col items-center justify-center text-foreground/40 gap-4">
                     <AlertCircle class="w-12 h-12 opacity-20" />
                     <p>当前没有正在进行的活动</p>
                  </div>
                  
                  <div v-else class="w-full pb-8 overflow-x-auto no-scrollbar flex items-center gap-6 snap-x snap-mandatory px-4" style="height: 100%">
                     <div v-for="(item, idx) in activities" :key="item.id" 
                          v-show="(liveStatus[item.id]?.stock ?? 1) > 0"
                          class="snap-center shrink-0 w-[300px] md:w-[380px] h-[500px] relative group isolate rounded-[2rem] p-[1px] transition-all duration-500 hover:-translate-y-4 shadow-2xl overflow-hidden"
                     >
                        <!-- 卡片流光边框层 -->
                        <div class="absolute inset-0 bg-gradient-to-br from-brand via-purple-500 to-transparent opacity-20 group-hover:opacity-100 transition-opacity duration-1000 -z-10 animate-[spin_4s_linear_infinite]"
                             style="clip-path: inset(0 0 0 0 round 2rem); margin: -200px">
                        </div>
                        
                        <!-- 卡片玻璃本体 -->
                        <div class="w-full h-full bg-[#12091a]/90 backdrop-blur-2xl rounded-[2rem] p-8 flex flex-col relative overflow-hidden z-10 border border-white/5">
                           <!-- 背景图或占位 -->
                           <div class="absolute inset-0 -z-10 opacity-20 group-hover:opacity-30 transition-opacity duration-700 blur-[2px]">
                             <img :src="item.coverUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop'" class="w-full h-full object-cover mix-blend-screen" />
                             <div class="absolute inset-0 bg-gradient-to-t from-[#12091a] to-transparent"></div>
                           </div>
                           
                           <!-- 倒计时区 -->
                           <div class="flex justify-between items-start mb-auto">
                              <div class="px-4 py-2 rounded-xl bg-white/10 backdrop-blur-xl border border-white/10 flex items-center gap-2 inline-flex shadow-[0_4px_24px_-8px_rgba(0,0,0,0.5)]">
                                <Clock class="w-4 h-4 text-brand" :class="liveStatus[item.id]?.isOpen ? 'animate-pulse' : ''" />
                                <span class="text-sm font-bold text-white tracking-widest whitespace-nowrap">
                                  {{ liveStatus[item.id]?.countdown || '计算中...' }}
                                </span>
                              </div>
                           </div>
                           
                           <!-- 活动主体信息 -->
                           <div class="mt-8 mb-6 relative flex-1">
                             <h3 class="text-3xl font-black text-white tracking-tight drop-shadow-lg">
                               {{ item.type === 'VIP' ? '限时免费 VIP 体验券' : (item.title && !item.title.includes('测试') ? item.title : '神秘专属特权') }}
                             </h3>
                             <p class="text-sm text-white/60 mt-3 line-clamp-2 leading-relaxed">
                               {{ item.title && !item.title.includes('测试') ? item.title : '参与 Melora 顶级听觉盛宴，赢取专属标志与全曲库高清特权。此为限量福利，先到先得。' }}
                             </p>
                           </div>
                           

                           
                           <!-- 劫持按钮 -->
                           <button 
                              @click="handleSeckill(item)"
                              :disabled="!liveStatus[item.id]?.isOpen || liveStatus[item.id]?.isEnded || isProcessing[item.id] || myRecords.some(r => r.activityId === item.id)"
                              class="w-full py-4 rounded-2xl font-black tracking-widest text-sm uppercase transition-all duration-300 flex items-center justify-center gap-2 outline-none relative overflow-hidden group/btn"
                              :class="[
                                myRecords.some(r => r.activityId === item.id)
                                  ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 cursor-not-allowed shadow-[0_0_15px_rgba(16,185,129,0.1)]'
                                  : (!liveStatus[item.id]?.isOpen 
                                      ? 'bg-white/5 text-white/30 cursor-not-allowed border border-white/5'
                                      : 'bg-brand text-white border border-brand hover:brightness-110 shadow-[0_0_30px_rgba(255,0,85,0.4)] hover:shadow-[0_0_50px_rgba(255,0,85,0.6)]')
                              ]"
                           >
                              <!-- 按钮流光扫光效果 -->
                              <div v-if="liveStatus[item.id]?.isOpen && !myRecords.some(r => r.activityId === item.id)" class="absolute inset-0 w-1/2 h-full bg-white/20 skew-x-12 -translate-x-full group-hover/btn:animate-[shimmer_1.5s_infinite]"></div>
                              
                              <template v-if="isProcessing[item.id]">
                                <Loader2 class="w-5 h-5 animate-spin" />
                                处理中...
                              </template>
                              <template v-else-if="myRecords.some(r => r.activityId === item.id)">
                                <CheckCircle2 class="w-5 h-5 text-emerald-500" />
                                已专属入库
                              </template>
                              <template v-else-if="(liveStatus[item.id]?.stock ?? 1) <= 0">
                                遗憾错失
                              </template>
                              <template v-else-if="liveStatus[item.id]?.isOpen">
                                <Zap class="w-5 h-5 fill-white" />
                                立即抢购
                              </template>
                              <template v-else>
                                未开始或已结束
                              </template>
                           </button>
                        </div>
                     </div>
                  </div>
                </div>
             </transition>
          </div>
        </div>
      </transition>
    </div>
  </Teleport>
</template>

<style scoped>
.bg-noise {
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
}
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255,255,255,0.1);
  border-radius: 4px;
}
@keyframes shimmer {
  100% {
    transform: translateX(300%) skewX(12deg);
  }
}
</style>
