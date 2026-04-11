<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getShareInfo, recordShare } from '@/api/userFeatures'
import { AlertCircle } from 'lucide-vue-next'
import EmptyState from '@/components/EmptyState.vue'


const router = useRouter()
const route = useRoute()
const isLoading = ref(true)
const hasError = ref(false)
const errorMessage = ref('')

onMounted(async () => {
    const code = route.params.code as string
  
  if (!code) {
    hasError.value = true
    errorMessage.value = '无效的分享链接'
    isLoading.value = false
    return
  }

  try {
    const res = await getShareInfo(code)
    
    // 注意：request.ts 返回的是整个 Result 对象 { code, data, message }
    if (res.code === 200 && res.data) {
      const playlistId = res.data.playlistId
      
      if (!playlistId) {
        throw new Error('分享信息中缺少歌单ID')
      }

      // 预先记录分享（异步不阻塞跳转）
      recordShare(playlistId).catch(err => console.error('[Share] recordShare failed:', err))
      
      // 执行跳转
      const mode = route.query.mode as string
      if (mode === 'collab') {
        router.replace(`/playlist/${playlistId}/collab`)
      } else {
        router.replace(`/playlist/${playlistId}`)
      }
    } else {
      hasError.value = true
      errorMessage.value = res.message || '分享链接已过期或不存在'
      isLoading.value = false
    }
  } catch (err: any) {
    console.error('[Share] Critical error during redirection:', err)
    hasError.value = true
    errorMessage.value = '分享链接解析失败: ' + (err.message || '未知错误')
    isLoading.value = false
  }
})
</script>

<template>
  <div class="h-full min-h-[60vh] flex flex-col items-center justify-center pt-20">
    <div v-if="isLoading" class="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-500">
      <div class="w-10 h-10 border-2 border-brand border-t-transparent rounded-full animate-spin shadow-[0_0_15px_var(--brand-glow)]"></div>
      <p class="text-foreground/40 text-sm font-serif italic tracking-widest">正在解析来自远方的链接...</p>
    </div>
    
    <div v-else-if="hasError" class="w-full max-w-2xl px-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
       <EmptyState 
         :icon="AlertCircle" 
         title="链接已失效" 
         :description="errorMessage" 
         action-text="返回主页"
         @action="router.replace('/')"
       />
    </div>
  </div>
</template>
