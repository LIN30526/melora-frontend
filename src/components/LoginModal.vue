<script setup lang="ts">
import { ref, computed } from 'vue'
import { useForm } from 'vee-validate'
import * as zod from 'zod'
import { toTypedSchema } from '@vee-validate/zod'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Headphones, Eye, EyeOff, Lock, AtSign, Loader2, User } from 'lucide-vue-next'
import { login, register } from '@/api/auth'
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
  email: zod.string({ required_error: '电子邮箱不能为空' }).min(1, '电子邮箱不能为空').email('邮箱格式不正确'),
  password: zod.string({ required_error: '密码不能为空' }).min(1, '密码不能为空').min(6, '密码长度至少为 6 位').max(50, '密码长度最多为 50 位'),
})

const registerSchema = zod.object({
  username: zod.string({ required_error: '用户名不能为空' }).min(1, '用户名不能为空').min(2, '用户名长度至少为 2 位').max(20, '用户名长度最多为 20 位'),
  email: zod.string({ required_error: '电子邮箱不能为空' }).min(1, '电子邮箱不能为空').email('邮箱格式不正确'),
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
      userStore.userInfo = loginRes.data.user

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
