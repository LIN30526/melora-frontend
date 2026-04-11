<script setup lang="ts">
import { Music } from 'lucide-vue-next'

defineProps<{
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
  className?: string
  iconClassName?: string
}>()

const sizeClass = {
  sm: 'w-10 h-10',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-32 h-32',
  full: 'w-full h-full'
}

const iconSizeClass = {
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-10 h-10',
  xl: 'w-12 h-12',
  full: 'w-1/3 h-1/3'
}
</script>

<template>
  <div 
    class="relative flex items-center justify-center overflow-hidden bg-foreground/5 backdrop-blur-md border border-foreground/10"
    :class="[sizeClass[size || 'full'], className]"
  >
    <!-- Background gradients to mimic glassmorphism with brand colors -->
    <div class="absolute -top-1/4 -right-1/4 w-full h-full bg-brand/20 blur-2xl rounded-full mix-blend-screen pointer-events-none"></div>
    <div class="absolute -bottom-1/4 -left-1/4 w-full h-full bg-purple-500/20 blur-2xl rounded-full mix-blend-screen pointer-events-none"></div>
    
    <Music 
      class="text-foreground/30 relative z-10" 
      :class="[iconSizeClass[size || 'full'], iconClassName]" 
    />
  </div>
</template>
