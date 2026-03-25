<script setup lang="ts">
import type { LucideIcon } from 'lucide-vue-next'

interface Props {
  icon?: LucideIcon
  title: string
  description?: string
  actionText?: string
}

const props = defineProps<Props>()
const emit = defineEmits(['action'])
</script>

<template>
  <div class="flex flex-col items-center justify-center py-20 px-6 text-center animate-in fade-in zoom-in duration-700">
    <div class="mb-6 relative">
      <!-- 氛围光晕 -->
      <div class="absolute inset-0 bg-brand/20 blur-[50px] rounded-full scale-150 transform -z-10 animate-pulse"></div>
      
      <div class="w-20 h-20 rounded-[2rem] bg-foreground/5 dark:bg-white/5 border border-foreground/10 flex items-center justify-center text-foreground/20">
        <component :is="icon" v-if="icon" :size="40" stroke-width="1" />
        <div v-else class="w-10 h-10 rounded-full border-2 border-dashed border-foreground/20"></div>
      </div>
    </div>

    <h3 class="text-xl font-bold text-foreground mb-2 font-sans tracking-tight">{{ title }}</h3>
    <p v-if="description" class="text-sm text-foreground/40 max-w-[280px] leading-relaxed font-serif italic mb-8">
      {{ description }}
    </p>

    <button 
      v-if="actionText"
      @click="emit('action')"
      class="bg-brand hover:bg-white hover:text-black text-white px-8 py-2.5 rounded-full text-sm font-bold tracking-widest transition-all duration-300 shadow-[0_0_20px_rgba(255,0,85,0.3)] hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]"
    >
      {{ actionText }}
    </button>
  </div>
</template>
