<script setup lang="ts">
import { computed } from 'vue'
import { User } from 'lucide-vue-next'

const props = defineProps<{
  name?: string
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  className?: string
}>()

const initials = computed(() => {
  if (!props.name) return ''
  return props.name
    .split(' ')
    .map((word: string) => word[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
})

const sizeClass = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-xl',
  full: 'w-full h-full text-2xl'
}
</script>

<template>
  <div 
    class="relative flex items-center justify-center rounded-full overflow-hidden bg-gradient-to-br from-brand/20 to-purple-500/20 border border-foreground/10"
    :class="[sizeClass[size || 'md'], className]"
  >
    <!-- Soft glow behind -->
    <div class="absolute inset-0 bg-foreground/5 backdrop-blur-md"></div>
    
    <span v-if="initials" class="relative z-10 font-bold text-foreground font-sans uppercase tracking-widest mix-blend-plus-lighter">
      {{ initials }}
    </span>
    <User v-else class="relative z-10 w-1/2 h-1/2 text-foreground/40" />
  </div>
</template>
