<script setup lang="ts">
import { ref } from 'vue'
import { 
  User, Shield, Bell, Monitor, Globe, 
  HelpCircle, Info, ChevronRight, Camera, Check
} from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'


const appStore = useAppStore()

const isEditing = ref(false)
const nickname = ref('Felix')
const email = ref('felix@melora.io')
const avatarUrl = ref('https://api.dicebear.com/7.x/avataaars/svg?seed=Felix')
const fileInput = ref<HTMLInputElement | null>(null)

const triggerAvatarUpload = () => {
  fileInput.value?.click()
}

const handleAvatarChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files[0]) {
    const file = target.files[0]
    avatarUrl.value = URL.createObjectURL(file)
  }
}

const toggleEdit = () => {
  isEditing.value = !isEditing.value
}

const sections: any[] = [
  {
    title: '个人资料',
    icon: User,
    items: [
      { id: 'nickname', label: '昵称', value: nickname },
      { id: 'email', label: '电子邮箱', value: email },
    ]
  },
  {
    title: '偏好设置',
    icon: Monitor,
    items: [
      { 
        id: 'theme',
        label: '显示模式 (Theme)', 
        type: 'select',
        options: [
          { label: '夜间模式 (Dark)', value: 'dark' },
          { label: '白天模式 (Light)', value: 'light' }
        ]
      },
      { 
        id: 'brandColor',
        label: '主题色调 (Brand Color)', 
        type: 'select',
        options: [
          { label: 'Melora Pink (默认粉)', value: 'pink' },
          { label: 'Ocean Blue (海洋蓝)', value: 'blue' },
          { label: 'Forest Green (森林绿)', value: 'green' },
          { label: 'Sunset Orange (日落橘)', value: 'orange' }
        ]
      },
    ]
  }
]
</script>

<template>
  <div class="px-6 py-6 md:px-10 md:py-10 max-w-4xl mx-auto space-y-10 animate-in fade-in duration-1000">
    <!-- Header -->
    <div class="space-y-2 border-b border-foreground/5 pb-8">
      <div class="flex items-center gap-2 text-brand/80 font-mono text-[9px] tracking-[0.3em] uppercase">
        <Monitor :size="12" />
        <span>System Preferences</span>
      </div>
      <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
        设置 <span class="text-foreground/10 font-serif italic text-xl">Settings</span>
      </h1>
    </div>


    <!-- Settings Content -->
    <div class="space-y-12 pb-32">
      <!-- Profile Summary (Compact) -->
      <div class="flex items-center gap-6 p-6 rounded-3xl bg-foreground/[0.02] border border-foreground/5 group">
        <div class="relative w-16 h-16 cursor-pointer" @click="triggerAvatarUpload">
          <div class="w-full h-full rounded-full overflow-hidden border border-brand/30 p-0.5">
             <img :src="avatarUrl" class="w-full h-full object-cover rounded-full" />
          </div>
          <button class="absolute -bottom-1 -right-1 p-1.5 bg-brand text-primary-foreground rounded-full shadow-lg hover:scale-110 transition-transform">
            <Camera :size="10" />
          </button>
          <input 
            type="file" 
            ref="fileInput" 
            class="hidden" 
            accept="image/*" 
            @change="handleAvatarChange"
          />
        </div>
        <div class="flex-1">
          <h2 class="text-lg font-bold group-hover:text-brand transition-colors font-sans">{{ nickname }}</h2>
        </div>
        <button 
          @click="toggleEdit"
          class="px-4 py-2 rounded-xl text-[11px] font-bold transition-all border"
          :class="isEditing ? 'bg-brand text-primary-foreground border-brand' : 'bg-foreground/5 hover:bg-foreground/10 border-foreground/5'"
        >
          {{ isEditing ? '保存' : '编辑资料' }}
        </button>
      </div>

      <!-- Sections (Flat List) -->
      <div class="space-y-10">
        <section v-for="section in sections" :key="section.title" class="space-y-4">
          <h3 class="text-[10px] font-bold text-foreground/10 uppercase tracking-[0.2em] flex items-center gap-3 px-2">
             <component :is="section.icon" :size="12" class="text-brand/50" />
             {{ section.title }}
             <div class="h-px flex-1 bg-foreground/[0.03]"></div>
          </h3>

          <div class="space-y-1">
            <div 
              v-for="item in section.items" 
              :key="item.label"
              class="group flex items-center justify-between p-4 px-6 rounded-2xl bg-foreground/[0.01] border border-transparent hover:border-foreground/5 hover:bg-foreground/[0.03] transition-all cursor-pointer relative"
            >
              <span class="text-sm font-medium text-foreground/40 group-hover:text-foreground transition-colors">{{ item.label }}</span>
              
              <div v-if="item.type === 'select' && item.id === 'theme'" class="flex items-center gap-3 relative z-10 w-48 font-sans" @click.stop>
                <Select :modelValue="appStore.theme" @update:modelValue="(v) => { if(v) appStore.theme = v as any; appStore.updateDocumentTheme(); }">
                  <SelectTrigger class="w-full bg-transparent border-none hover:bg-foreground/5 focus:ring-0 focus:ring-offset-0 gap-2 font-bold justify-end h-8 text-foreground/60 hover:text-brand transition-colors text-right shadow-none px-2 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent class="bg-background/95 backdrop-blur-3xl border-foreground/10 text-foreground rounded-2xl shadow-xl z-[100]">
                    <SelectItem v-for="opt in item.options" :key="opt.value" :value="opt.value" class="cursor-pointer font-bold focus:bg-foreground/10 focus:text-brand my-0.5 rounded-xl">
                      {{ opt.label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div v-else-if="item.type === 'select' && item.id === 'brandColor'" class="flex items-center gap-3 relative z-10 w-[220px] font-sans" @click.stop>
                <Select :modelValue="appStore.brandColor" @update:modelValue="(v) => { if(v) appStore.brandColor = v as any; appStore.updateDocumentBrandColor(); }">
                  <SelectTrigger class="w-full bg-transparent border-none hover:bg-foreground/5 focus:ring-0 focus:ring-offset-0 gap-2 font-bold justify-end h-8 text-foreground/60 hover:text-brand transition-colors text-right shadow-none px-2 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent class="bg-background/95 backdrop-blur-3xl border-foreground/10 text-foreground rounded-2xl shadow-xl z-[100]">
                    <SelectItem v-for="opt in item.options" :key="opt.value" :value="opt.value" class="cursor-pointer font-bold focus:bg-foreground/10 focus:text-brand my-0.5 rounded-xl">
                      {{ opt.label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div v-else class="flex items-center gap-3 text-sm font-bold">
                <template v-if="isEditing && (item.id === 'nickname' || item.id === 'email')">
                  <input 
                    v-model="item.value.value" 
                    type="text" 
                    class="bg-foreground/5 border-none rounded-lg px-3 py-1 text-right text-brand focus:ring-1 focus:ring-brand outline-none w-48"
                  />
                </template>
                <template v-else>
                  <span class="text-foreground/60 group-hover:text-brand transition-colors font-mono tracking-tight">{{ item.value }}</span>
                  <ChevronRight :size="14" class="text-foreground/5 group-hover:text-foreground transition-all transform group-hover:translate-x-1" />
                </template>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Footer Actions -->
      <div class="pt-6 space-y-4 border-t border-foreground/5">
         <button class="w-full flex items-center justify-center gap-2 p-4 rounded-2xl bg-red-500/5 border border-red-500/10 text-red-500/40 hover:text-red-500 hover:bg-red-500/10 transition-all text-sm font-bold">
           登出账号 (Melora_Felix_01)
         </button>
         <p class="text-[9px] text-foreground/5 uppercase tracking-[0.3em] text-center">Melora Music Engine - v1.0.4-build</p>
      </div>
    </div>

  </div>
</template>

<style scoped>
</style>
