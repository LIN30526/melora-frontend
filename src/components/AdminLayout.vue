<script setup lang="ts">
import { useRouter, useRoute } from 'vue-router'
import { Disc, ArrowLeft } from 'lucide-vue-next'

const router = useRouter()
const route = useRoute()


const menuItems = [
  { path: '/admin/songs', label: '曲库管理', icon: Disc }
]

const exitAdmin = () => {
  router.push('/')
}
</script>

<template>
  <div class="min-h-screen w-full bg-background text-foreground flex font-sans selection:bg-brand/30">
    <!-- Admin Sidebar -->
    <aside class="w-64 bg-card/50 backdrop-blur-xl border-r border-border flex flex-col hidden md:flex z-20">
      <div class="h-20 px-6 flex items-center border-b border-border relative">
        <span class="text-2xl font-serif italic font-light tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-r from-brand to-purple-500">
          Melora Admin
        </span>
      </div>

      <nav class="flex-1 p-4 space-y-2">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
          :class="route.path.startsWith(item.path) ? 'bg-brand text-primary-foreground shadow-brand font-bold' : 'text-foreground/70 hover:bg-foreground/5 hover:text-foreground font-medium'"
        >
          <component :is="item.icon" :size="18" />
          {{ item.label }}
        </router-link>
      </nav>

      <div class="p-4 border-t border-border">
        <button
          @click="exitAdmin"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-foreground/60 hover:bg-foreground/5 hover:text-foreground transition-all font-medium"
        >
          <ArrowLeft :size="18" />
          返回前台
        </button>
      </div>
    </aside>

    <!-- Main Content Area -->
    <main class="flex-1 min-w-0 flex flex-col relative z-10 h-screen overflow-hidden">
      <!-- Header -->
      <header class="h-20 px-8 flex items-center justify-between bg-background/80 backdrop-blur-md border-b border-border sticky top-0 z-10">
        <h1 class="text-xl font-bold tracking-tight">控制台</h1>
        <div class="flex items-center gap-4">
          <!-- Additional Admin header actions can go here -->
        </div>
      </header>

      <!-- Content -->
      <div class="flex-1 overflow-auto p-8 custom-scrollbar">
        <slot></slot>
      </div>
    </main>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 0, 85, 0.5);
}
</style>
