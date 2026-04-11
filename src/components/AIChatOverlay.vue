<script setup lang="ts">
import { ref, nextTick, defineProps, defineEmits } from 'vue'
import { MessageSquare, X, Send, Sparkles, Loader2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'


import { useAppStore } from '@/stores/app'
import { useUserStore } from '@/stores/user'

const appStore = useAppStore()
const userStore = useUserStore()

const props = defineProps<{
  isEmbedded?: boolean
}>()

const emit = defineEmits(['close'])

const isOpen = ref(false)
const inputMessage = ref('')
const isLoading = ref(false)
const chatContainer = ref<HTMLElement | null>(null)

interface ChatMessage {
  role: 'user' | 'ai'
  content: string
}

const messages = ref<ChatMessage[]>([
  { role: 'ai', content: '你好！我是 Melora AI，很高兴遇见你。\n你可以告诉我你的心情，或者任何场景描述，我来为你寻找那首最契合的音乐。' }
])

const scrollToBottom = () => {
  nextTick(() => {
    if (chatContainer.value) {
      chatContainer.value.scrollTop = chatContainer.value.scrollHeight
    }
  })
}

const toggleOpen = () => {
  if (props.isEmbedded) {
    emit('close')
    return
  }
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    scrollToBottom()
  }
}

const sendMessage = async () => {
  if (!inputMessage.value.trim() || isLoading.value) return

  const prompt = inputMessage.value.trim()
  inputMessage.value = ''

  messages.value.push({ role: 'user', content: prompt })
  // Add placeholder for AI response
  messages.value.push({ role: 'ai', content: '' })
  scrollToBottom()

  isLoading.value = true

  try {
    const url = `/api/v1/ai/chat/stream?prompt=${encodeURIComponent(prompt)}&chatId=melora_frontend_session`
    
    const headers: Record<string, string> = {
      'Accept': 'text/event-stream'
    }

    if (userStore.accessToken) {
      headers['Authorization'] = `Bearer ${userStore.accessToken}`
    }

    const response = await fetch(url, {
      method: 'GET',
      headers
    })
    
    if (response.status === 401) {
      toast.error('登录已失效，请重新登录')
      appStore.showLoginModal = true
      throw new Error('Unauthorized')
    }

    if (!response.body) throw new Error('No readable stream')

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let done = false
    let buffer = '' // 添加缓冲区，处理被切断的数据包

    while (!done) {
      const { value, done: readerDone } = await reader.read()
      done = readerDone
      if (value) {
        // 解码新到达的数据块并追加到缓冲区
        buffer += decoder.decode(value, { stream: true })

        // SSE 消息以双换行符分隔
        let boundary = buffer.indexOf('\n')
        while (boundary !== -1) {
          const line = buffer.substring(0, boundary).trim()
          buffer = buffer.substring(boundary + 1)

          if (line.startsWith('data:')) {
            const dataStr = line.substring(5).trim() // 获取数据内容
            if (dataStr) {
              const lastMsg = messages.value[messages.value.length - 1]
              if (lastMsg && lastMsg.role === 'ai') {
                lastMsg.content += dataStr
              }
            }
          }
          boundary = buffer.indexOf('\n')
        }
        scrollToBottom()
      }
    }
  } catch (err) {
    console.error('Chat stream error:', err)
    toast.error('AI 连接中断，请稍后重试')
    const lastMsg = messages.value[messages.value.length - 1]
    if (lastMsg && lastMsg.content === '') {
      lastMsg.content = '*(由于网络波动，连接失败，请稍后重试)*'
    }
  } finally {
    isLoading.value = false
  }
}

const parseMarkdown = (text: string) => {
  if (!text) return ''
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>')
}
</script>

<template>
  <Teleport to="body" :disabled="isEmbedded">
    <!-- Floating Action Button -->
    <div
      v-if="!isEmbedded"
      class="fixed bottom-8 right-8 z-[150] md:bottom-10 md:right-10 flex flex-col items-end gap-4 pointer-events-none">

      <!-- Chat Drawer -->
      <transition enter-active-class="transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]"
        enter-from-class="opacity-0 translate-y-8 scale-95 origin-bottom-right"
        enter-to-class="opacity-100 translate-y-0 scale-100 origin-bottom-right"
        leave-active-class="transition-all duration-300 ease-in" leave-from-class="opacity-100 translate-y-0 scale-100"
        leave-to-class="opacity-0 translate-y-8 scale-95">
        <div v-show="isOpen" :class="[
          'w-[350px] md:w-[400px] h-[550px] max-h-[80vh] flex flex-col pointer-events-auto backdrop-blur-3xl rounded-[2rem] border shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden',
          appStore.theme === 'light' ? 'bg-[#fcfcfd]/95 border-black/10' : 'bg-[#12091a]/95 border-white/10'
        ]">

          <!-- Header -->
          <div :class="[
            'p-5 border-b flex items-center justify-between shrink-0 relative overflow-hidden',
            appStore.theme === 'light' ? 'bg-black/5 border-black/5' : 'bg-black/20 border-white/5'
          ]">
            <div class="absolute -top-10 -right-10 w-32 h-32 bg-brand/20 blur-[30px] rounded-full pointer-events-none">
            </div>
            <div class="flex items-center gap-3 relative z-10">
              <div
                class="w-10 h-10 rounded-full bg-brand/20 flex items-center justify-center border border-brand/30 shadow-[0_0_15px_var(--brand-glow)]">
                <Sparkles class="w-5 h-5 text-brand" />
              </div>
              <div class="flex flex-col">
                <span
                  :class="['text-[15px] font-black tracking-wide', appStore.theme === 'light' ? 'text-black' : 'text-white']">Melora
                  AI</span>
                <span
                  :class="['text-[11px] font-bold inline-flex items-center gap-1.5', appStore.theme === 'light' ? 'text-black/50' : 'text-white/50']">
                  <div class="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>在线
                </span>
              </div>
            </div>
            <button @click="toggleOpen" :class="[
              'w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-all relative z-10 border border-transparent',
              appStore.theme === 'light' ? 'bg-black/5 text-black/60 hover:text-black hover:border-black/10' : 'bg-white/5 text-white/60 hover:text-white hover:border-white/10'
            ]">
              <X class="w-4 h-4" />
            </button>
          </div>

          <!-- Messages Area -->
          <div ref="chatContainer" class="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar scroll-smooth">
            <div v-for="(msg, index) in messages" :key="index"
              :class="['flex w-full', msg.role === 'user' ? 'justify-end' : 'justify-start']">

              <!-- AI Role Bubble -->
              <div v-if="msg.role === 'ai'" class="flex gap-3 max-w-[85%]">
                <div
                  class="w-8 h-8 rounded-full bg-brand/10 shrink-0 flex items-center justify-center border border-brand/20 shadow-inner">
                  <Sparkles class="w-4 h-4 text-brand" />
                </div>
                <div class="flex flex-col gap-1 items-start">
                  <div v-if="msg.content" :class="[
                    'px-4 py-3 rounded-[1.2rem] rounded-tl-sm border text-sm leading-relaxed font-medium shadow-sm',
                    appStore.theme === 'light' ? 'bg-black/5 border-black/5 text-black/90' : 'bg-white/5 border-white/5 text-white/90'
                  ]" v-html="parseMarkdown(msg.content)"></div>
                  <div v-else :class="[
                    'px-4 py-3 rounded-[1.2rem] rounded-tl-sm border text-sm flex items-center h-[44px]',
                    appStore.theme === 'light' ? 'bg-black/5 border-black/5' : 'bg-white/5 border-white/5'
                  ]">
                    <div class="flex items-center gap-1.5 opacity-50">
                      <div class="w-1.5 h-1.5 bg-brand rounded-full animate-pulse"></div>
                      <div class="w-1.5 h-1.5 bg-brand rounded-full animate-pulse" style="animation-delay: 0.2s"></div>
                      <div class="w-1.5 h-1.5 bg-brand rounded-full animate-pulse" style="animation-delay: 0.4s"></div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- User Role Bubble -->
              <div v-else class="flex max-w-[85%] justify-end">
                <div
                  class="px-4 py-3 rounded-[1.2rem] rounded-tr-sm bg-brand text-white text-sm leading-relaxed font-bold shadow-[0_5px_15px_rgba(255,0,85,0.25)] border border-brand">
                  {{ msg.content }}
                </div>
              </div>
            </div>
          </div>

          <!-- Input Area -->
          <div :class="[
            'p-4 border-t shrink-0 backdrop-blur-md relative z-10',
            appStore.theme === 'light' ? 'bg-black/5 border-black/5' : 'bg-black/30 border-white/5'
          ]">
            <div class="relative flex items-center">
              <input v-model="inputMessage" @keyup.enter="sendMessage" type="text" placeholder="探索懂你的声音..." :class="[
                'w-full rounded-full h-12 pl-5 pr-14 text-sm focus:outline-none transition-all shadow-inner border',
                appStore.theme === 'light' ? 'bg-white border-black/10 hover:border-black/20 focus:border-brand/50 text-black placeholder-black/30' : 'bg-white/5 border-white/10 hover:border-white/20 focus:border-brand/50 text-white placeholder-white/30'
              ]" />
              <button @click="sendMessage" :disabled="!inputMessage.trim() || isLoading"
                class="absolute right-1.5 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 disabled:opacity-50 disabled:scale-95 text-white border"
                :class="inputMessage.trim() ? 'bg-brand border-brand shadow-[0_0_15px_rgba(255,0,85,0.3)] hover:brightness-110' : (appStore.theme === 'light' ? 'bg-black/10 border-black/5 text-black/50' : 'bg-white/10 border-white/5 text-white/50')">
                <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin text-white" />
                <Send v-else class="w-4 h-4"
                  :class="inputMessage.trim() ? 'text-white' : (appStore.theme === 'light' ? 'text-black/50' : 'text-white/50')" />
              </button>
            </div>
          </div>
        </div>
      </transition>

      <!-- FAB Trigger -->
      <button @click="toggleOpen"
        class="w-14 h-14 rounded-full bg-brand text-white flex items-center justify-center pointer-events-auto transition-all duration-500 shadow-[0_10px_30px_rgba(255,0,85,0.4)] hover:shadow-[0_15px_40px_rgba(255,0,85,0.6)] hover:-translate-y-1 hover:scale-105 border border-white/20 group isolate">
        <X v-if="isOpen" class="w-6 h-6 animate-in spin-in-180 duration-500" />
        <MessageSquare v-else class="w-6 h-6 animate-in spin-in-180 duration-500 fill-white/20" />
      </button>
    </div>

    <!-- Embedded Render Mode -->
    <div v-else :class="[
      'w-[350px] md:w-[400px] h-[550px] max-h-[80vh] flex flex-col backdrop-blur-3xl rounded-[2rem] border shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden pointer-events-auto',
      appStore.theme === 'light' ? 'bg-[#fcfcfd]/95 border-black/10' : 'bg-[#12091a]/95 border-white/10'
    ]">
      <!-- Header -->
      <div :class="[
        'p-5 border-b flex items-center justify-between shrink-0 relative overflow-hidden',
        appStore.theme === 'light' ? 'bg-black/5 border-black/5' : 'bg-black/20 border-white/5'
      ]">
        <div class="absolute -top-10 -right-10 w-32 h-32 bg-brand/20 blur-[30px] rounded-full pointer-events-none"></div>
        <div class="flex items-center gap-3 relative z-10">
          <div class="w-10 h-10 rounded-full bg-brand/20 flex items-center justify-center border border-brand/30 shadow-[0_0_15px_var(--brand-glow)]">
            <Sparkles class="w-5 h-5 text-brand" />
          </div>
          <div class="flex flex-col">
            <span :class="['text-[15px] font-black tracking-wide', appStore.theme === 'light' ? 'text-black' : 'text-white']">Melora AI</span>
            <span :class="['text-[11px] font-bold inline-flex items-center gap-1.5', appStore.theme === 'light' ? 'text-black/50' : 'text-white/50']">
              <div class="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>在线
            </span>
          </div>
        </div>
        <button @click="toggleOpen" :class="[
          'w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-all relative z-10 border border-transparent',
          appStore.theme === 'light' ? 'bg-black/5 text-black/60 hover:text-black hover:border-black/10' : 'bg-white/5 text-white/60 hover:text-white hover:border-white/10'
        ]">
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Messages Area -->
      <div ref="chatContainer" class="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar scroll-smooth">
        <div v-for="(msg, index) in messages" :key="index" :class="['flex w-full', msg.role === 'user' ? 'justify-end' : 'justify-start']">
          <div v-if="msg.role === 'ai'" class="flex gap-3 max-w-[85%]">
            <div class="w-8 h-8 rounded-full bg-brand/10 shrink-0 flex items-center justify-center border border-brand/20 shadow-inner">
              <Sparkles class="w-4 h-4 text-brand" />
            </div>
            <div class="flex flex-col gap-1 items-start">
              <div v-if="msg.content" :class="[
                'px-4 py-3 rounded-[1.2rem] rounded-tl-sm border text-sm leading-relaxed font-medium shadow-sm',
                appStore.theme === 'light' ? 'bg-black/5 border-black/5 text-black/90' : 'bg-white/5 border-white/5 text-white/90'
              ]" v-html="parseMarkdown(msg.content)"></div>
              <div v-else :class="['px-4 py-3 rounded-[1.2rem] rounded-tl-sm border text-sm flex items-center h-[44px]', appStore.theme === 'light' ? 'bg-black/5 border-black/5' : 'bg-white/5 border-white/5']">
                <div class="flex items-center gap-1.5 opacity-50">
                  <div class="w-1.5 h-1.5 bg-brand rounded-full animate-pulse"></div>
                  <div class="w-1.5 h-1.5 bg-brand rounded-full animate-pulse" style="animation-delay: 0.2s"></div>
                  <div class="w-1.5 h-1.5 bg-brand rounded-full animate-pulse" style="animation-delay: 0.4s"></div>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="flex max-w-[85%] justify-end">
            <div class="px-4 py-3 rounded-[1.2rem] rounded-tr-sm bg-brand text-white text-sm leading-relaxed font-bold shadow-[0_5px_15px_rgba(255,0,85,0.25)] border border-brand">
              {{ msg.content }}
            </div>
          </div>
        </div>
      </div>

      <!-- Input Area -->
      <div :class="['p-4 border-t shrink-0 backdrop-blur-md relative z-10', appStore.theme === 'light' ? 'bg-black/5 border-black/5' : 'bg-black/30 border-white/5']">
        <div class="relative flex items-center">
          <input v-model="inputMessage" @keyup.enter="sendMessage" type="text" placeholder="探索懂你的声音..." :class="[
            'w-full rounded-full h-12 pl-5 pr-14 text-sm focus:outline-none transition-all shadow-inner border',
            appStore.theme === 'light' ? 'bg-white border-black/10 hover:border-black/20 focus:border-brand/50 text-black placeholder-black/30' : 'bg-white/5 border-white/10 hover:border-white/20 focus:border-brand/50 text-white placeholder-white/30'
          ]" />
          <button @click="sendMessage" :disabled="!inputMessage.trim() || isLoading" class="absolute right-1.5 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 disabled:opacity-50 disabled:scale-95 text-white border" :class="inputMessage.trim() ? 'bg-brand border-brand shadow-[0_0_15px_rgba(255,0,85,0.3)] hover:brightness-110' : (appStore.theme === 'light' ? 'bg-black/10 border-black/5 text-black/50' : 'bg-white/10 border-white/5 text-white/50')">
            <Loader2 v-if="isLoading" class="w-4 h-4 animate-spin text-white" />
            <Send v-else class="w-4 h-4" :class="inputMessage.trim() ? 'text-white' : (appStore.theme === 'light' ? 'text-black/50' : 'text-white/50')" />
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}

.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}
</style>
