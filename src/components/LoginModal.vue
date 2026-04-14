<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useForm } from 'vee-validate'
import * as zod from 'zod'
import { toTypedSchema } from '@vee-validate/zod'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Headphones, Eye, EyeOff, Lock, AtSign, Loader2, User, Github } from 'lucide-vue-next'
import { login, register, refreshToken } from '@/api/auth'
import { useUserStore } from '@/stores/user'
import { useAppStore } from '@/stores/app'
import { useRouter, useRoute } from 'vue-router'

const userStore = useUserStore()
const appStore = useAppStore()
const router = useRouter()
const route = useRoute()

// 使用 store 的状态控制弹窗显示
const isOpen = computed({
  get: () => appStore.showLoginModal,
  set: (val) => appStore.showLoginModal = val
})

const isRegistering = ref(false)
const showPassword = ref(false)

const isLoading = ref(false)
const globalError = ref('')

const loginSchema = zod.object({
  email: zod.string({ required_error: '邮箱不能为空' }).min(1, '邮箱不能为空').email('邮箱格式不正确'),
  password: zod.string({ required_error: '密码不能为空' }).min(1, '密码不能为空').min(6, '密码长度至少为 6 位').max(50, '密码长度最多为 50 位'),
})

const registerSchema = zod.object({
  username: zod.string({ required_error: '用户名不能为空' }).min(1, '用户名不能为空').min(2, '用户名长度至少为 2 位').max(20, '用户名长度最多为 20 位'),
  email: zod.string({ required_error: '邮箱不能为空' }).min(1, '邮箱不能为空').email('邮箱格式不正确'),
  password: zod.string({ required_error: '密码不能为空' }).min(1, '密码不能为空').min(6, '密码长度至少为 6 位').max(50, '密码长度最多为 50 位'),
  confirmPassword: zod.string({ required_error: '确认密码不能为空' }).min(1, '确认密码不能为空').min(6, '密码长度至少为 6 位').max(50, '密码长度最多为 50 位'),
})
  .refine((data) => data.password === data.confirmPassword, {
    message: "两次输入的密码不一致",
    path: ['confirmPassword'],
  })

const currentSchema = computed(() => (isRegistering.value ? registerSchema : loginSchema))

const { handleSubmit, errors, defineField, resetForm } = useForm({
  validationSchema: computed(() => toTypedSchema(currentSchema.value)),
  initialValues: {
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  },
})

const [username, usernameProps] = defineField('username')
const [email, emailProps] = defineField('email')
const [password, passwordProps] = defineField('password')
const [confirmPassword, confirmPasswordProps] = defineField('confirmPassword')

const onSubmit = handleSubmit(async (values) => {
  globalError.value = ''
  isLoading.value = true

  try {
    // 1. 如果是处于"注册模式"，先进行注册
    if (isRegistering.value) {
      const regRes = await register({
        email: values.email!,
        password: values.password!,
        username: (values as any).username!
      })

      if (regRes && regRes.code !== 200) {
        globalError.value = regRes.message || '注册失败'
        return
      }

      // 注册成功：切换到登录模式，保留邮箱和密码
      isRegistering.value = false
      email.value = values.email!
      password.value = values.password!
      globalError.value = ''
      return
    }

    // 2. 核心登录逻辑
    const loginRes = await login({
      email: values.email!,
      password: values.password!
    })

    // 3. 登录成功后的其余逻辑...
    if (loginRes && loginRes.data) {
      userStore.accessToken = loginRes.data.accessToken
      userStore.tokenExpiresAt = loginRes.data.expiresAt
      
      // 登录成功后立即拉取全量属性（包含 preferences）以便即时触发主题同步
      await userStore.fetchUserInfo()

      isOpen.value = false
      globalError.value = ''

      // 检查是否有重定向目标
      if (route.query.redirect) {
        router.push(route.query.redirect as string)
      }
    } else {
      globalError.value = loginRes?.message || '登录异常'
    }

  } catch (error: any) {
    console.error('Account action failed:', error)
    globalError.value = error.response?.data?.message || error.message || '网络请求错误，请重试'
  } finally {
    isLoading.value = false
  }
})

const toggleMode = () => {
  isRegistering.value = !isRegistering.value
  globalError.value = '' // 切屏清空报错
  resetForm() // 清空所有输入框
}

const completeOAuthLogin = async (data: any) => {
  if (data.accessToken) {
    userStore.accessToken = data.accessToken
    userStore.tokenExpiresAt = data.expiresAt
    
    try {
      // 登录成功后，立即调用 refresh 接口获取用户信息
      const res = await refreshToken()
      if (res && res.data) {
        userStore.accessToken = res.data.accessToken
        userStore.tokenExpiresAt = res.data.expiresAt
        await userStore.fetchUserInfo()
      }
    } catch (err) {
      console.error('Fetch user info after OAuth failed:', err)
    } finally {
      // 关闭弹窗
      isOpen.value = false
      globalError.value = ''
      
      if (route.query.redirect) {
        router.push(route.query.redirect as string)
      }
    }
  } else {
    globalError.value = '第三方登录失败：未收到有效通行证'
  }
}

const messageListener = (event: MessageEvent) => {
  if (event.data?.type === 'OAUTH_SUCCESS') {
    completeOAuthLogin(event.data)
  }
}

const handleStorageChange = (event: StorageEvent) => {
  if (event.key === 'melora_oauth_result' && event.newValue) {
    try {
      const data = JSON.parse(event.newValue)
      if (data.type === 'OAUTH_SUCCESS') {
        // 验证时间戳，防止处理过期的事件 (如果不加时间戳，setItem 同一个值不会触发 storage 事件)
        completeOAuthLogin(data)
        // 处理完立即清除，防止页面刷新再次触发
        localStorage.removeItem('melora_oauth_result')
      }
    } catch (e) {
      console.error('Failed to parse oauth result from storage', e)
    }
  }
}

onMounted(() => {
  window.addEventListener('message', messageListener)
  window.addEventListener('storage', handleStorageChange)
})

onUnmounted(() => {
  window.removeEventListener('message', messageListener)
  window.removeEventListener('storage', handleStorageChange)
})

const handleOAuthLogin = (provider: string) => {
  // 兜底策略：如果弹窗被当作普通页面覆盖了当前页，我们记下当前位置以便跳回来
  const targetPath = route.query.redirect ? (route.query.redirect as string) : route.fullPath
  sessionStorage.setItem('oauth_redirect_url', targetPath)

  const width = 500
  const height = 650
  // 计算弹窗居中
  const left = window.screenX + (window.outerWidth - width) / 2
  const top = window.screenY + (window.outerHeight - height) / 2
  
  // 弹出子窗口，让用户授权，当前音乐播放等体验丝毫不受影响
  const authUrl = `/api/v1/auth/oauth2/authorization/${provider}?t=${new Date().getTime()}`
  
  // 注入来源 Cookie，让后端 OAuth2LoginSuccessHandler 知道重定向回哪里（解决本地和生产环境弹窗不同源导致的死锁问题）
  document.cookie = `oauth2_init_origin=${encodeURIComponent(window.location.origin)}; path=/; max-age=300`;

  window.open(
    authUrl,
    'oauthPopup',
    `width=${width},height=${height},left=${left},top=${top},status=yes,scrollbars=yes`
  )
}

// JS transition hooks for smooth expand/collapse
function onBeforeEnter(e: Element) {
  const el = e as HTMLElement
  el.style.maxHeight = '0'
  el.style.opacity = '0'
  el.style.overflow = 'hidden'
}
function onEnter(e: Element, done: () => void) {
  const el = e as HTMLElement
  el.style.transition = 'max-height 0.35s ease, opacity 0.35s ease'
  el.style.maxHeight = el.scrollHeight + 'px'
  el.style.opacity = '1'
  el.addEventListener('transitionend', done, { once: true })
}
function onAfterEnter(e: Element) {
  const el = e as HTMLElement
  el.style.maxHeight = ''
  el.style.overflow = ''
}
function onBeforeLeave(e: Element) {
  const el = e as HTMLElement
  el.style.maxHeight = el.scrollHeight + 'px'
  el.style.overflow = 'hidden'
}
function onLeave(e: Element, done: () => void) {
  const el = e as HTMLElement
  // force reflow
  void el.offsetHeight
  el.style.transition = 'max-height 0.3s ease, opacity 0.25s ease'
  el.style.maxHeight = '0'
  el.style.opacity = '0'
  el.addEventListener('transitionend', done, { once: true })
}
function onAfterLeave(e: Element) {
  const el = e as HTMLElement
  el.style.maxHeight = ''
  el.style.opacity = ''
  el.style.overflow = ''
}
</script>

<template>
  <Dialog v-model:open="isOpen">
    <DialogContent
      class="p-0 overflow-hidden border-none glass-card bg-[#1a1225]/95 text-zinc-100 dark:text-zinc-100 max-w-[920px] sm:max-w-[920px] md:max-w-[920px]"
      :show-close-button="false">
      <div class="flex w-full h-[660px]">
        <!-- Left Pane: Branding -->
        <div
          class="relative flex-col justify-between hidden w-1/2 p-10 bg-gradient-to-br from-[#2a1a35] to-[#0d0812] md:flex">
          <div class="z-10">
            <div
              class="px-2 py-1 mb-10 text-[10px] tracking-[0.2em] border border-brand-pink/40 text-brand-pink w-fit rounded-sm uppercase">
              Melora
            </div>
            <h1 class="text-6xl font-bold leading-tight tracking-tight text-white dark:text-foreground mb-6">
              聆听 <br />
              <span class="text-brand">每一个</span> <br />
              声音细节。
            </h1>
            <p class="max-w-xs text-sm leading-relaxed text-zinc-400/80">
              您的专属音乐库。沉浸于高保真流媒体，重新发现您最爱的曲目。
            </p>
          </div>

          <div class="z-10 flex items-center gap-4">
            <div
              class="flex items-center justify-center w-12 h-12 rounded-lg bg-[#1a1225] border border-brand-pink/25 shadow-brand">
              <Headphones class="w-6 h-6 text-brand" />
            </div>
            <div>
              <div class="text-[10px] uppercase tracking-widest text-brand-pink mb-1">
                System Status
              </div>
              <div class="text-xs font-medium text-white dark:text-foreground">Audio Engine Ready</div>
            </div>
          </div>

          <!-- Background Decoration -->
          <div class="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-20">
            <div class="absolute -bottom-20 -left-20 w-80 h-80 bg-brand rounded-full blur-[100px]" />
          </div>
        </div>

        <!-- Right Pane: Form -->
        <div class="flex flex-col w-full bg-[#1e1428]/60 md:w-1/2 backdrop-blur-sm relative overflow-hidden">
          <div class="flex flex-col h-full px-10 pt-10 pb-8 overflow-y-auto scrollbar-hide">
            <div class="mb-6 text-center md:text-left shrink-0">
              <Transition name="fade-slide" mode="out-in">
                <h2 :key="isRegistering ? 'reg' : 'login'" class="text-3xl font-bold tracking-tight text-white dark:text-foreground">
                  {{ isRegistering ? '加入 Melora' : '欢迎回来' }}
                </h2>
              </Transition>
              <p class="mt-2 text-xs uppercase tracking-[0.2em] text-zinc-400/60 font-medium">
                登录您的账号
              </p>
            </div>
            <form @submit="onSubmit" class="space-y-3 pb-2 flex-grow">
              <Transition @before-enter="onBeforeEnter" @enter="onEnter" @after-enter="onAfterEnter"
                @before-leave="onBeforeLeave" @leave="onLeave" @after-leave="onAfterLeave" :css="false">
                <div v-if="isRegistering" class="space-y-1.5">
                  <Label for="username"
                    class="text-[10px] uppercase tracking-[0.2em] text-brand-pink font-bold">用户名</Label>
                  <div class="relative group">
                    <User
                      class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-brand transition-colors" />
                    <Input id="username" v-model="username" v-bind="usernameProps" type="text" placeholder="请输入用户名"
                      class="pl-10 h-11 bg-[#12091a]/60 border-brand-pink/20 text-white dark:text-zinc-200 placeholder:text-zinc-500 dark:placeholder:text-zinc-600 rounded-lg focus-visible:ring-brand focus-visible:border-brand-pink/50 disabled:opacity-50"
                      :disabled="isLoading" />
                  </div>
                  <span v-if="errors.username" class="text-[10px] text-brand block leading-tight">{{ errors.username
                    }}</span>
                </div>
              </Transition>

              <div class="space-y-1.5">
                <Label for="email" class="text-[10px] uppercase tracking-[0.2em] text-brand-pink font-bold">电子邮件</Label>
                <div class="relative group">
                  <AtSign
                    class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-brand transition-colors" />
                  <Input id="email" v-model="email" v-bind="emailProps" type="email" placeholder="请输入电子邮箱"
                    class="pl-10 h-11 bg-[#12091a]/60 border-brand-pink/20 text-white dark:text-zinc-200 placeholder:text-zinc-500 dark:placeholder:text-zinc-600 rounded-lg focus-visible:ring-brand focus-visible:border-brand-pink/50 disabled:opacity-50"
                    :disabled="isLoading" />
                </div>
                <span v-if="errors.email" class="text-[10px] text-brand block leading-tight">{{ errors.email }}</span>
              </div>

              <div class="space-y-1.5">
                <Label for="password"
                  class="text-[10px] uppercase tracking-[0.2em] text-brand-pink font-bold">密码</Label>
                <div class="relative group">
                  <Lock
                    class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-brand transition-colors" />
                  <Input id="password" v-model="password" v-bind="passwordProps"
                    :type="showPassword ? 'text' : 'password'" placeholder="请输入密码"
                    class="pl-10 pr-10 h-11 bg-[#12091a]/60 border-brand-pink/20 text-white dark:text-foreground placeholder:text-zinc-500 dark:placeholder:text-zinc-600 rounded-lg focus-visible:ring-brand focus-visible:border-brand-pink/50 disabled:opacity-50"
                    :disabled="isLoading" />
                  <button type="button" @click="showPassword = !showPassword"
                    class="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-brand transition-colors">
                    <Eye v-if="!showPassword" class="w-4 h-4" />
                    <EyeOff v-else class="w-4 h-4" />
                  </button>
                </div>
                <span v-if="errors.password" class="text-[10px] text-brand block leading-tight">{{
                  errors.password
                  }}</span>
              </div>

              <Transition @before-enter="onBeforeEnter" @enter="onEnter" @after-enter="onAfterEnter"
                @before-leave="onBeforeLeave" @leave="onLeave" @after-leave="onAfterLeave" :css="false">
                <div v-if="isRegistering" class="space-y-1.5">
                  <Label for="confirmPassword"
                    class="text-[10px] uppercase tracking-[0.2em] text-brand-pink font-bold">确认密码</Label>
                  <div class="relative group">
                    <Lock
                      class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-brand transition-colors" />
                    <Input id="confirmPassword" v-model="confirmPassword" v-bind="confirmPasswordProps" type="password"
                      placeholder="请再次输入密码"
                      class="pl-10 h-11 bg-[#12091a]/60 border-brand-pink/20 text-white dark:text-foreground placeholder:text-zinc-500 dark:placeholder:text-zinc-600 rounded-lg focus-visible:ring-brand focus-visible:border-brand-pink/50 disabled:opacity-50"
                      :disabled="isLoading" />
                  </div>
                  <span v-if="errors.confirmPassword" class="text-[10px] text-brand block leading-tight">{{
                    errors.confirmPassword
                    }}</span>
                </div>
              </Transition>

              <!-- --- 新增：全局报错提示区域 --- -->
              <div v-if="globalError" class="pb-1 text-xs text-center text-brand leading-tight">
                {{ globalError }}
              </div>

              <div class="pt-2 space-y-4 shrink-0">
                <Button type="submit" :disabled="isLoading"
                  class="w-full h-11 text-sm font-bold tracking-widest uppercase bg-brand hover:bg-brand/90 text-primary-foreground shadow-brand transition-all hover:scale-[1.02] active:scale-[0.98] rounded-full relative overflow-hidden disabled:opacity-70 disabled:pointer-events-none disabled:scale-100">
                  <Transition name="fade-slide" mode="out-in">
                    <div v-if="isLoading" key="loading" class="absolute inset-0 flex items-center justify-center">
                      <Loader2 class="w-5 h-5 animate-spin" />
                    </div>
                    <div v-else :key="isRegistering ? 'reg' : 'login'"
                      class="absolute inset-0 flex items-center justify-center">
                      {{ isRegistering ? '注 册' : '登 录' }}
                    </div>
                  </Transition>
                </Button>

                <button type="button" :disabled="isLoading" @click="toggleMode"
                  class="w-full h-4 text-[10px] font-bold tracking-widest uppercase text-zinc-400/60 hover:text-brand-pink transition-colors text-center relative disabled:opacity-50 disabled:pointer-events-none">
                  <Transition name="fade-slide">
                    <span :key="isRegistering ? 'reg' : 'login'" class="absolute inset-x-0 top-0">
                      {{ isRegistering ? '已经有账号了？去登录' : '创建一个新账号' }}
                    </span>
                  </Transition>
                </button>

                <!-- OAuth2 Social Login Section -->
                <div v-if="!isRegistering" class="pt-2 flex flex-col items-center gap-4">
                  <div class="flex items-center gap-4 w-full px-2">
                    <div class="h-[1px] flex-grow bg-zinc-800/50"></div>
                    <span class="text-[9px] uppercase tracking-[0.2em] text-zinc-500 font-bold">或通过以下方式继续</span>
                    <div class="h-[1px] flex-grow bg-zinc-800/50"></div>
                  </div>
                  <div class="flex gap-4">
                    <button type="button" @click="handleOAuthLogin('google')" 
                      class="flex items-center justify-center w-10 h-10 rounded-full bg-[#12091a]/80 border border-brand-pink/20 hover:border-brand-pink/50 hover:bg-[#1a1225] transition-all duration-300 hover:scale-110 group shadow-lg"
                      title="Google 登录">
                      <svg viewBox="0 0 24 24" class="w-5 h-5 fill-zinc-400 group-hover:fill-white transition-colors" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-1 .67-2.28 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.84-2.22l.82.38z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                    </button>
                    <button type="button" @click="handleOAuthLogin('github')" 
                      class="flex items-center justify-center w-10 h-10 rounded-full bg-[#12091a]/80 border border-brand-pink/20 hover:border-brand-pink/50 hover:bg-[#1a1225] transition-all duration-300 hover:scale-110 group shadow-lg"
                      title="GitHub 登录">
                      <Github class="w-5 h-5 text-zinc-400 group-hover:text-white transition-colors" />
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>

          <div
            class="absolute bottom-2 left-10 right-10 flex justify-end items-center opacity-30 text-[8px] uppercase tracking-widest text-zinc-400">
            <div class="flex gap-2">
              <!-- Icons represent interfaces -->
              <div class="w-3 h-3 border border-current rounded-full" title="Web" />
              <div class="w-3 h-3 border border-current" title="Desktop" />
            </div>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>

<style scoped>
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateX(10px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateX(-10px);
}

/* expand transition is handled by JS hooks */

.shadow-brand {
  box-shadow: 0 0 20px oklch(0.592 0.249 0.584 / 0.3);
}

/* Custom Input Glow on Focus */
input:focus-visible {
  box-shadow: 0 0 15px oklch(0.592 0.249 0.584 / 0.2);
}

.scrollbar-hide::-webkit-scrollbar {
  display: none;
}

.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
