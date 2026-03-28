<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { 
  User, Monitor, 
  ChevronRight, Camera, LogOut
} from 'lucide-vue-next'
import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'
import { logoutApi, refreshToken, updateProfile } from '@/api/auth'
import { uploadAvatar } from '@/api/upload'
import { toast } from 'vue-sonner'
import { useRouter } from 'vue-router'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog as UIDialog,
  DialogContent as UIDialogContent,
} from '@/components/ui/dialog'


const appStore = useAppStore()
const userStore = useUserStore()
const router = useRouter()

const isEditing = ref(false)
const showLogoutConfirm = ref(false)

const username = ref(userStore.userInfo?.username || 'Felix')
const email = ref(userStore.userInfo?.email || 'felix@melora.io')
const avatarUrl = ref(userStore.userInfo?.avatarUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix')
const fileInput = ref<HTMLInputElement | null>(null)

// 响应 store 变化
watch(() => userStore.userInfo, (newInfo) => {
  if (newInfo) {
    username.value = newInfo.username || ''
    email.value = newInfo.email || ''
    avatarUrl.value = newInfo.avatarUrl || 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + newInfo.username
  }
}, { deep: true })

onMounted(async () => {
  try {
    // 刷新用户信息以获取最新进度和资料
    await userStore.fetchUserInfo()
  } catch (err) {
    console.error('Failed to sync user info:', err)
  }
})

const triggerAvatarUpload = () => {
  fileInput.value?.click()
}

const handleAvatarChange = async (event: Event) => {
  const target = event.target as HTMLInputElement
  if (target.files && target.files[0]) {
    const file = target.files[0]
    try {
      const res = await uploadAvatar(file)
      if (res.code === 200) {
        // 兼容旧版后端(返回字符串)和新版后端(返回对象)的差异，使用 as any 避免 TS 类型检查跨界报错
        const dataAny = res.data as any;
        const newUrl = (typeof dataAny === 'string') ? dataAny : dataAny?.url;
        
        if (newUrl) {
          avatarUrl.value = newUrl
          if (userStore.userInfo) {
            // 实时保存到后端
            await updateProfile({ avatarUrl: newUrl })
            await userStore.fetchUserInfo()
          }
          toast.success('头像上传成功')
        } else {
          toast.error('头像上传失败，未获取到URL')
        }
      }
    } catch (err) {
      toast.error('头像上传失败')
    }
  }
}

const toggleEdit = async () => {
  if (isEditing.value) {
    try {
      const res = await updateProfile({
        username: username.value,
        avatarUrl: avatarUrl.value,
        preferences: {
          theme: appStore.theme,
          brandColor: appStore.brandColor
        }
      })
      if (res.code === 200) {
        await userStore.fetchUserInfo()
        toast.success('个人资料已保存')
      }
    } catch (err) {
      toast.error('保存失败')
    }
  }
  isEditing.value = !isEditing.value
}

const handleLogout = async () => {
  showLogoutConfirm.value = false
  try {
    await logoutApi()
  } catch (err) {
    console.error('Logout API failed:', err)
  } finally {
    // 无论后端成功与否，前端均清理状态并弹出登录框
    userStore.logout()
    appStore.showLoginModal = true
    toast.success('已安全退出账号')
    router.push('/')
  }
}

const sections: any[] = [
  {
    title: '个人资料',
    icon: User,
    items: [      
      { id: 'username', label: '用户名', value: username },
      { id: 'email', label: '邮箱', value: email },
    ]
  },
  {
    title: '偏好设置',
    icon: Monitor,
    items: [
      { 
        id: 'theme',
        label: '显示模式', 
        type: 'select',
        options: [
          { label: '夜间模式', value: 'dark' },
          { label: '白天模式', value: 'light' }
        ]
      },
      { 
        id: 'brandColor',
        label: '主题色调', 
        type: 'select',
        options: [
          { label: '默认粉', value: 'pink' },
          { label: '海洋蓝', value: 'blue' },
          { label: '森林绿', value: 'green' },
          { label: '日落橘', value: 'orange' }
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
      <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-3 font-sans">
        设置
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
          <h2 class="text-lg font-bold group-hover:text-brand transition-colors font-sans">{{ username }}</h2>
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
          <h3 class="text-[10px] font-bold text-foreground/10 flex items-center gap-3 px-2">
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
              
              <div v-if="item.type === 'select' && item.id === 'theme'" class="flex items-center gap-3 relative z-10 w-48 font-sans justify-end" @click.stop>
                <Select v-if="isEditing" :modelValue="appStore.theme" @update:modelValue="(v) => { if(v) appStore.theme = v as any; appStore.updateDocumentTheme(); }">
                  <SelectTrigger class="w-full bg-transparent border-none hover:bg-foreground/5 focus:ring-0 focus:ring-offset-0 gap-2 font-bold justify-end h-8 text-foreground/60 hover:text-brand transition-colors text-right shadow-none px-2 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent class="bg-background/95 backdrop-blur-3xl border-foreground/10 text-foreground rounded-2xl shadow-xl z-[100]">
                    <SelectItem v-for="opt in item.options" :key="opt.value" :value="opt.value" class="cursor-pointer font-bold focus:bg-foreground/10 focus:text-brand my-0.5 rounded-xl">
                      {{ opt.label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <span v-else class="text-foreground/60 font-bold text-sm pr-2 text-right w-full">
                  {{ (item.options as any[]).find((opt: any) => opt.value === appStore.theme)?.label }}
                </span>
              </div>

              <div v-else-if="item.type === 'select' && item.id === 'brandColor'" class="flex items-center gap-3 relative z-10 w-[220px] font-sans justify-end" @click.stop>
                <Select v-if="isEditing" :modelValue="appStore.brandColor" @update:modelValue="(v) => { if(v) appStore.brandColor = v as any; appStore.updateDocumentBrandColor(); }">
                  <SelectTrigger class="w-full bg-transparent border-none hover:bg-foreground/5 focus:ring-0 focus:ring-offset-0 gap-2 font-bold justify-end h-8 text-foreground/60 hover:text-brand transition-colors text-right shadow-none px-2 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent class="bg-background/95 backdrop-blur-3xl border-foreground/10 text-foreground rounded-2xl shadow-xl z-[100]">
                    <SelectItem v-for="opt in item.options" :key="opt.value" :value="opt.value" class="cursor-pointer font-bold focus:bg-foreground/10 focus:text-brand my-0.5 rounded-xl">
                      {{ opt.label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
                <span v-else class="text-foreground/60 font-bold text-sm pr-2 text-right w-full">
                  {{ (item.options as any[]).find((opt: any) => opt.value === appStore.brandColor)?.label }}
                </span>
              </div>

              <div v-else class="flex items-center gap-3 text-sm font-bold justify-end w-48">
                <template v-if="isEditing && item.id === 'username'">
                  <input 
                    v-model="item.value.value" 
                    type="text" 
                    class="bg-foreground/5 border-none rounded-lg px-3 py-1 text-right text-brand focus:ring-1 focus:ring-brand outline-none w-full"
                  />
                </template>
                <template v-else>
                  <span class="text-foreground/60 group-hover:text-brand transition-colors font-mono tracking-tight text-right w-full">{{ item.value }}</span>
                  <ChevronRight v-if="item.id !== 'email' && item.id !== 'username'" :size="14" class="text-foreground/5 group-hover:text-foreground transition-all transform group-hover:translate-x-1" />
                </template>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- Footer Actions -->
      <div class="pt-6 space-y-4 border-t border-foreground/5">
         <button 
           @click="showLogoutConfirm = true"
           class="w-full flex items-center justify-center gap-2 p-4 rounded-2xl bg-red-500/5 border border-red-500/10 text-red-500/40 hover:text-red-500 hover:bg-red-500/10 transition-all text-sm font-bold"
         >
           登出账号
         </button>
      </div>

      <!-- Logout Confirmation Dialog -->
      <UIDialog v-model:open="showLogoutConfirm">
        <UIDialogContent 
          class="backdrop-blur-3xl rounded-3xl max-w-[400px] p-8 z-[200] overflow-hidden transition-all duration-300"
          :class="[
            appStore.theme === 'light' 
              ? 'bg-white/90 border-brand/10 shadow-[0_20px_60px_rgba(255,0,85,0.1)]' 
              : 'bg-[#12091a]/95 border-brand-pink/20 shadow-[0_0_40px_rgba(255,0,85,0.15)]'
          ]"
        >
          <!-- 装饰背景光 -->
          <div class="absolute -top-20 -right-20 w-40 h-40 bg-brand/10 rounded-full blur-[50px] pointer-events-none"></div>
          <div class="absolute -bottom-20 -left-20 w-40 h-40 bg-purple-600/10 rounded-full blur-[50px] pointer-events-none"></div>

          <div class="flex flex-col items-center text-center space-y-6 font-sans relative z-10">
            <div class="w-16 h-16 rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center relative">
              <LogOut class="w-8 h-8 text-brand relative z-10" />
            </div>
            
            <div class="space-y-3">
              <h2 class="text-2xl font-bold tracking-tight" :class="appStore.theme === 'light' ? 'text-foreground' : 'text-white'">确认退出吗？</h2>
              <p class="text-[13px] leading-relaxed px-2 font-medium" :class="appStore.theme === 'light' ? 'text-foreground/60' : 'text-white/50'">
                退出后将中断当前的高保真沉浸体验，且无法使用云端同步功能。
              </p>
            </div>
            
            <div class="flex w-full gap-4 pt-4">
              <button 
                @click="showLogoutConfirm = false"
                class="flex-1 h-12 rounded-full border transition-all font-bold text-[13px] tracking-widest uppercase"
                :class="appStore.theme === 'light' ? 'border-foreground/10 text-foreground/60 hover:bg-foreground/5' : 'border-white/10 text-white/70 hover:bg-white/10'"
              >
                再听一会儿
              </button>
              <button 
                @click="handleLogout"
                class="flex-1 h-12 rounded-full bg-brand hover:bg-brand/90 text-primary-foreground transition-all font-bold text-[13px] tracking-widest uppercase shadow-[0_0_20px_rgba(255,0,85,0.3)] hover:shadow-[0_0_30px_rgba(255,0,85,0.5)] hover:scale-[1.03] active:scale-[0.97]"
              >
                确定退出
              </button>
            </div>
          </div>
        </UIDialogContent>
      </UIDialog>
    </div>

  </div>
</template>

<style scoped>
</style>
