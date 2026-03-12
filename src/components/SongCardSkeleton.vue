<script setup lang="ts">
// Skeleton for SongCard with Melora visual style
</script>

<template>
  <div class="flex flex-col gap-3 group animate-pulse">
    <!-- Image Skeleton -->
    <div class="relative w-full aspect-square rounded-2xl md:rounded-3xl bg-foreground/5 border border-foreground/5 overflow-hidden">
      <!-- Shimmer effect -->
      <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
    </div>
    
    <!-- Text Skeletons -->
    <div class="space-y-2 px-1">
      <div class="h-4 bg-foreground/10 rounded-md w-3/4 overflow-hidden relative">
        <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
      </div>
      <div class="h-3 bg-foreground/5 rounded-md w-1/2 overflow-hidden relative">
        <div class="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_2s_infinite]"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes shimmer {
  100% {
    transform: translateX(100%);
  }
}
</style>
