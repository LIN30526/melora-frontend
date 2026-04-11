<script setup lang="ts">
import { ref, watch } from 'vue'
import { Badge } from '@/components/ui/badge'
import { Slider } from '@/components/ui/slider'
import { Music2, Activity, Filter } from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'

const props = defineProps<{
  availableGenres?: string[]
}>()

const appStore = useAppStore()

const selectedGenres = ref<string[]>([])
const bpmRange = ref([40, 220]) // 默认最大刻度，不随搜索结果自动跳变

const emit = defineEmits<{
  (e: 'change', filters: { genre?: string, bpmMin: number, bpmMax: number }): void
}>()

const toggleGenre = (genre: string) => {
  const index = selectedGenres.value.indexOf(genre)
  if (index > -1) {
    selectedGenres.value.splice(index, 1)
  } else {
    selectedGenres.value = [genre]
  }
  emit('change', {
    genre: selectedGenres.value[0],
    bpmMin: bpmRange.value[0] ?? 40,
    bpmMax: bpmRange.value[1] ?? 220
  })
}

const handleBpmChange = (val: number[] | undefined) => {
  if (!val) return
  bpmRange.value = val
  emit('change', {
    genre: selectedGenres.value[0],
    bpmMin: val[0] ?? 40,
    bpmMax: val[1] ?? 220
  })
}
</script>

<template>
  <div 
    class="flex flex-col gap-6 p-6 backdrop-blur-2xl rounded-3xl border border-foreground/10 animate-in fade-in slide-in-from-top-4 duration-500 relative overflow-hidden group/tray transition-all duration-300"
    :class="[
      appStore.theme === 'light' 
        ? 'bg-white/70 shadow-[0_20px_40px_rgba(0,0,0,0.05)]' 
        : 'bg-[#0E0A14]/40 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]'
    ]"
  >
    <!-- Subtle Inner Glow -->
    <div class="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none"></div>

    <!-- Header -->
    <div class="flex items-center justify-between px-2 relative z-10">
      <div class="flex items-center gap-2">
        <Filter class="w-4 h-4 text-brand drop-shadow-[0_0_8px_rgba(255,0,85,0.4)]" />
        <span class="text-xs font-mono tracking-widest uppercase text-foreground/40">高级筛选</span>
      </div>
      <button 
        @click="selectedGenres = []; bpmRange = [60, 180]"
        class="text-[10px] text-foreground/30 hover:text-brand transition-all uppercase tracking-widest font-bold hover:scale-105"
      >
        重置
      </button>
    </div>

    <!-- Genre Selection -->
    <div class="flex flex-col gap-3 relative z-10">
      <div class="flex items-center gap-2 px-2">
        <Music2 class="w-3.5 h-3.5 text-foreground/30" />
        <span class="text-[11px] font-bold text-foreground/60 uppercase tracking-tight">流派</span>
      </div>
      <div class="flex flex-wrap gap-2">
        <Badge
          v-for="genre in availableGenres"
          :key="genre"
          variant="outline"
          class="cursor-pointer transition-all px-4 py-1.5 border-foreground/5 hover:border-brand/40 uppercase text-[10px] font-bold tracking-wider rounded-full overflow-hidden relative group/badge shadow-none"
          :class="selectedGenres.includes(genre) ? 'bg-brand text-primary-foreground border-transparent shadow-[0_0_20px_rgba(255,0,85,0.3)] scale-105' : 'bg-foreground/[0.03] text-foreground/40 hover:bg-foreground/[0.08] hover:text-foreground'"
          @click="toggleGenre(genre)"
        >
          <span class="relative z-10">{{ genre }}</span>
          <div v-if="selectedGenres.includes(genre)" class="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-[shimmer_2.5s_infinite] -skew-x-12"></div>
        </Badge>
      </div>
    </div>

    <!-- BPM Slider -->
    <div class="flex flex-col gap-4 relative z-10">
      <div class="flex items-center justify-between px-2">
        <div class="flex items-center gap-2">
          <Activity class="w-3.5 h-3.5 text-foreground/30" />
          <span class="text-[11px] font-bold text-foreground/60 uppercase tracking-tight">节奏 / BPM</span>
        </div>
        <div class="px-2 py-0.5 rounded-md bg-brand/10 border border-brand/20">
          <span class="text-[11px] font-mono font-bold text-brand">{{ bpmRange[0] }} - {{ bpmRange[1] }}</span>
        </div>
      </div>
      <div class="px-2 pt-2 pb-1">
        <Slider
          :model-value="bpmRange"
          @update:model-value="handleBpmChange"
          :min="40"
          :max="220"
          :step="1"
          class="relative flex items-center select-none touch-none w-full h-5"
        />
        <div class="flex justify-between mt-3 px-1 text-[9px] font-mono tracking-tighter uppercase text-foreground/20">
          <span>氛围 (40)</span>
          <span>极速 (220)</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import "@/styles/globals.css" reference;

@keyframes shimmer {
  0% { transform: translateX(-150%); }
  50% { transform: translateX(150%); }
  100% { transform: translateX(150%); }
}

:deep(.relative.flex.items-center.select-none.touch-none.w-full.h-5 [role="slider"]) {
  @apply bg-brand border-none shadow-[0_0_15px_rgba(255,0,85,0.8)] scale-110;
}

:deep(.relative.flex.items-center.select-none.touch-none.w-full.h-5 span[data-orientation="horizontal"]) {
  @apply bg-brand/20 h-1;
}

:deep(.relative.flex.items-center.select-none.touch-none.w-full.h-5 span[data-orientation="horizontal"] span[style*="left"]) {
  @apply bg-brand h-1;
}
</style>
