<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { getAdminSongList, createAdminSong, updateAdminSong, deleteAdminSong, uploadSongAudio, uploadSongCover, updateSongLyrics, bulkUpdateLyrics, generateEmbeddings, generateMoodTags, type AdminSongVO } from '@/api/admin'
import { getMoodTypes } from '@/api/mood'
import { Plus, Search, Edit2, Trash2, X, UploadCloud, Music, FileText, ImageIcon, Brain, Wand2, FileArchive, Crown, ChevronDown, Check } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

const isLoading = ref(true)
const songs = ref<AdminSongVO[]>([])
const total = ref(0)
const query = ref({
  page: 1,
  size: 20,
  keyword: ''
})

const isGeneratingEmbeddings = ref(false)
const isGeneratingMoods = ref(false)
const isUploadingBulkLyrics = ref(false)
const bulkLyricsInput = ref<HTMLInputElement | null>(null)

const handleGenerateEmbeddings = async () => {
  if (!confirm('这会向 AI 引擎发送整库数据以生成向量索引。可能需要花费一些时间，确认执行？')) return
  isGeneratingEmbeddings.value = true
  try {
    const res = await generateEmbeddings()
    if (res.code === 200) {
      toast.success('向量索引初始化任务已提交完成')
    }
  } catch {
    toast.error('请求失败')
  } finally {
    isGeneratingEmbeddings.value = false
  }
}

const handleGenerateMoods = async () => {
  if (!confirm('这会调用 AI 引擎为所有未标记歌曲生成心情标签，确认执行？')) return
  isGeneratingMoods.value = true
  try {
    const res = await generateMoodTags()
    if (res.code === 200) {
      toast.success('AI 情绪标签生成任务已提交')
    }
  } catch {
    toast.error('请求失败')
  } finally {
    isGeneratingMoods.value = false
  }
}

const triggerBulkLyricsUpload = () => {
  bulkLyricsInput.value?.click()
}

const handleBulkLyricsChange = async (e: Event) => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    const files = Array.from(target.files)
    isUploadingBulkLyrics.value = true
    try {
      const res = await bulkUpdateLyrics(files)
      if (res.code === 200) {
        toast.success(`成功批量导入歌词。成功: ${res.data.success || 0}, 失败: ${res.data.failed || 0}`)
      }
    } catch {
      toast.error('批量导入歌词失败')
    } finally {
      isUploadingBulkLyrics.value = false
      if (bulkLyricsInput.value) bulkLyricsInput.value.value = ''
    }
  }
}

const fetchSongs = async () => {
  isLoading.value = true
  try {
    const res = await getAdminSongList(query.value)
    if (res.code === 200 && res.data) {
      songs.value = res.data.list || (res.data as any).records || []
      total.value = res.data.total
    }
  } catch {
    toast.error('加载曲库数据失败')
  } finally {
    isLoading.value = false
  }
}

const moodTypes = ref<{label: string, value: string}[]>([])

const fetchMoodTypes = async () => {
  try {
    const res = await getMoodTypes()
    if (res.code === 200 && res.data) {
      moodTypes.value = res.data.filter(m => m.value !== 'all')
    }
  } catch (e) {
    console.error('获取Mood列表失败:', e)
  }
}

onMounted(() => {
  fetchSongs()
  fetchMoodTypes()
})

const handleSearch = () => {
  query.value.page = 1
  fetchSongs()
}

// Dialog state
const showDialog = ref(false)
const dialogType = ref<'create' | 'edit'>('create')
const formData = ref<Partial<AdminSongVO>>({})
const submitting = ref(false)
const currentSongId = ref<number | null>(null)

const isMoodDropdownOpen = ref(false)
const toggleMoodDropdown = () => {
  isMoodDropdownOpen.value = !isMoodDropdownOpen.value
}
const selectMood = (value: string) => {
  formData.value.mood = value
  isMoodDropdownOpen.value = false
}

const currentMoodLabel = computed(() => {
  const mood = moodTypes.value.find(m => m.value === formData.value.mood)
  return mood ? `${mood.label} (${mood.value})` : '请选择主题...'
})

// Extra uploads
const audioFile = ref<File | null>(null)
const coverFile = ref<File | null>(null)
const lyricsContent = ref('')

const openCreateDialog = () => {
  dialogType.value = 'create'
  formData.value = {
    title: '',
    artist: '',
    album: '',
    genre: '',
    duration: 0,
    isVip: false
  }
  audioFile.value = null
  coverFile.value = null
  lyricsContent.value = ''
  currentSongId.value = null
  showDialog.value = true
}

const openEditDialog = (song: AdminSongVO) => {
  dialogType.value = 'edit'
  formData.value = { ...song }
  audioFile.value = null
  coverFile.value = null
  lyricsContent.value = ''
  currentSongId.value = song.id
  showDialog.value = true
}

const handleDelete = async (id: number) => {
  if (!confirm('确定要删除这首歌曲吗？')) return
  try {
    const res = await deleteAdminSong(id)
    if (res.code === 200) {
      toast.success('删除成功')
      fetchSongs()
    }
  } catch {
    toast.error('删除失败')
  }
}

const handleFileChange = (e: Event, type: 'audio' | 'cover') => {
  const target = e.target as HTMLInputElement
  if (target.files && target.files.length > 0) {
    if (type === 'audio') audioFile.value = target.files[0] || null
    if (type === 'cover') coverFile.value = target.files[0] || null
  }
}

const submitForm = async () => {
  if (!formData.value.title || !formData.value.artist) {
    toast.error('标题和歌手不能为空')
    return
  }

  submitting.value = true
  try {
    // 1. Upload Cover if any
    if (coverFile.value) {
      const coverRes = await uploadSongCover(coverFile.value)
      if (coverRes.code === 200) {
        formData.value.coverUrl = coverRes.data.url
      }
    }

    // 2. Create/Update Song
    let songId = currentSongId.value
    if (dialogType.value === 'create') {
      const res = await createAdminSong(formData.value)
      if (res.code === 200) songId = res.data.id
    } else if (songId) {
      await updateAdminSong(songId, formData.value)
    }

    if (!songId) throw new Error('保存失败')

    // 3. Upload Audio if any
    if (audioFile.value) {
      await uploadSongAudio(songId, audioFile.value)
    }

    // 4. Update Lyrics if any
    if (lyricsContent.value.trim()) {
      await updateSongLyrics(songId, lyricsContent.value)
    }

    toast.success(dialogType.value === 'create' ? '创建成功' : '更新成功')
    showDialog.value = false
    fetchSongs()
  } catch {
    toast.error('操作失败，请检查填写内容或网络')
  } finally {
    submitting.value = false
  }
}

const formatDuration = (seconds?: number) => {
  if (!seconds) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <h2 class="text-2xl font-bold tracking-tight">歌曲管理</h2>
      <div class="flex items-center gap-3">
        <!-- Hidden input for bulk lyrics -->
        <input
          type="file"
          multiple
          accept=".lrc,.txt"
          class="hidden"
          ref="bulkLyricsInput"
          @change="handleBulkLyricsChange"
        />
        <button
          @click="triggerBulkLyricsUpload"
          :disabled="isUploadingBulkLyrics"
          class="flex items-center gap-2 px-3 py-1.5 bg-foreground/5 hover:bg-foreground/10 text-foreground rounded-xl transition-all font-medium text-sm disabled:opacity-50"
          title="批量导入 LRC 歌词文件"
        >
          <FileArchive :size="16" />
          批量歌词
        </button>
        <button
          @click="handleGenerateEmbeddings"
          :disabled="isGeneratingEmbeddings"
          class="flex items-center gap-2 px-3 py-1.5 bg-brand/10 hover:bg-brand/20 text-brand rounded-xl transition-all font-medium text-sm disabled:opacity-50"
          title="生成全库 AI 向量索引 (用于语义搜索)"
        >
          <Brain :size="16" class="animate-pulse-slow" />
          重建索引
        </button>
        <button
          @click="handleGenerateMoods"
          :disabled="isGeneratingMoods"
          class="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-500 rounded-xl transition-all font-medium text-sm disabled:opacity-50"
          title="AI 自动分析并打上心情标签"
        >
          <Wand2 :size="16" />
          全库情绪
        </button>
        <button
          @click="openCreateDialog"
          class="flex items-center gap-2 px-4 py-2 bg-brand text-white rounded-xl shadow-brand hover:brightness-110 transition-all font-bold text-sm ml-2"
        >
          <Plus :size="16" />
          新增歌曲
        </button>
      </div>
    </div>

    <!-- Toolbar -->
    <div class="flex items-center gap-4 bg-card/30 backdrop-blur-md border border-border p-4 rounded-2xl">
      <div class="relative flex-1 max-w-md">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40 w-4 h-4" />
        <input
          v-model="query.keyword"
          @keyup.enter="handleSearch"
          placeholder="搜索歌曲名、歌手、专辑..."
          class="w-full bg-background border border-border rounded-xl h-10 pl-10 pr-4 text-sm focus:border-brand/50 focus:outline-none transition-all"
        />
      </div>
      <button
        @click="handleSearch"
        class="px-4 h-10 bg-foreground/5 hover:bg-foreground/10 rounded-xl text-sm font-medium transition-colors"
      >
        搜索
      </button>
    </div>

    <!-- Table -->
    <div class="bg-card/50 backdrop-blur-xl border border-border rounded-2xl overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-foreground/5 text-foreground/50 font-bold uppercase tracking-wider text-[11px]">
            <tr>
              <th class="px-6 py-4">ID</th>
              <th class="px-6 py-4">歌曲信息</th>
              <th class="px-6 py-4">流派/主题</th>
              <th class="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-if="isLoading">
              <td colspan="4" class="px-6 py-12 text-center text-foreground/40 font-medium">加载中...</td>
            </tr>
            <tr v-else-if="songs.length === 0">
              <td colspan="4" class="px-6 py-12 text-center text-foreground/40 font-medium">未找到歌曲数据</td>
            </tr>
            <tr
              v-else
              v-for="song in songs"
              :key="song.id"
              class="hover:bg-foreground/[0.02] transition-colors group"
            >
              <td class="px-6 py-4 text-foreground/40 font-mono">{{ song.id }}</td>
              <td class="px-6 py-4">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-lg overflow-hidden bg-foreground/10 shrink-0">
                    <img v-if="song.coverUrl" :src="song.coverUrl" class="w-full h-full object-cover" />
                    <div v-else class="w-full h-full flex items-center justify-center text-foreground/20">
                      <Music :size="20" />
                    </div>
                  </div>
                  <div>
                    <div class="flex items-center gap-2">
                      <div class="font-bold text-foreground mb-0.5">{{ song.title }}</div>
                      <div v-if="song.isVip" class="px-1.5 py-0.5 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black text-brand uppercase tracking-tighter">VIP</div>
                    </div>
                    <div class="text-[12px] text-foreground/50">
                      {{ song.artist }}
                      <span v-if="song.album"> · {{ song.album }}</span>
                      <span v-if="song.duration" class="ml-2 bg-foreground/5 px-1.5 py-0.5 rounded">{{ formatDuration(song.duration) }}</span>
                    </div>
                  </div>
                </div>
              </td>
              <td class="px-6 py-4 text-[12px]">
                <div class="text-foreground/70">{{ song.genre || '-' }}</div>
                <div class="text-foreground/40">{{ song.mood || '-' }}</div>
              </td>
              <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button @click="openEditDialog(song)" class="p-1.5 text-foreground/40 hover:text-brand bg-foreground/5 rounded-md transition-colors" title="编辑">
                    <Edit2 :size="14" />
                  </button>
                  <button @click="handleDelete(song.id)" class="p-1.5 text-foreground/40 hover:text-red-500 bg-foreground/5 rounded-md transition-colors" title="删除">
                    <Trash2 :size="14" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="p-4 border-t border-border flex items-center justify-between text-sm text-foreground/50">
        <div>共 {{ total }} 条记录</div>
        <div class="flex items-center gap-2">
          <button
            :disabled="query.page === 1"
            @click="query.page--; fetchSongs()"
            class="px-3 py-1 rounded-md hover:bg-foreground/10 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            上一页
          </button>
          <span class="font-mono">{{ query.page }}</span>
          <button
            @click="query.page++; fetchSongs()"
            class="px-3 py-1 rounded-md hover:bg-foreground/10"
          >
            下一页
          </button>
        </div>
      </div>
    </div>

    <!-- Create/Edit Dialog -->
    <div v-if="showDialog" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-background/80 backdrop-blur-sm" @click="!submitting && (showDialog = false)"></div>
      <div class="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        <div class="flex items-center justify-between p-6 border-b border-border">
          <h3 class="text-xl font-bold">{{ dialogType === 'create' ? '新增歌曲' : '编辑歌曲' }}</h3>
          <button @click="!submitting && (showDialog = false)" class="text-foreground/50 hover:text-foreground transition-colors">
            <X :size="20" />
          </button>
        </div>

        <div class="p-6 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
          <!-- 基本信息 -->
          <div class="space-y-4">
            <h4 class="text-sm font-bold text-brand uppercase tracking-wider flex items-center gap-2">
              <Music :size="14" /> 基本信息
            </h4>
            <div class="grid grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <label class="text-sm font-medium text-foreground/70">歌曲名 *</label>
                <input v-model="formData.title" class="w-full bg-background border border-border rounded-xl h-10 px-3 text-sm focus:border-brand/50 focus:outline-none transition-all" />
              </div>
              <div class="space-y-1.5">
                <label class="text-sm font-medium text-foreground/70">歌手 *</label>
                <input v-model="formData.artist" class="w-full bg-background border border-border rounded-xl h-10 px-3 text-sm focus:border-brand/50 focus:outline-none transition-all" />
              </div>
              <div class="space-y-1.5">
                <label class="text-sm font-medium text-foreground/70">专辑</label>
                <input v-model="formData.album" class="w-full bg-background border border-border rounded-xl h-10 px-3 text-sm focus:border-brand/50 focus:outline-none transition-all" />
              </div>
              <div class="space-y-1.5">
                <label class="text-sm font-medium text-foreground/70">时长 (秒)</label>
                <input v-model.number="formData.duration" type="number" class="w-full bg-background border border-border rounded-xl h-10 px-3 text-sm focus:border-brand/50 focus:outline-none transition-all" />
              </div>
              <div class="space-y-1.5">
                <label class="text-sm font-medium text-foreground/70">流派 Genre</label>
                <input v-model="formData.genre" placeholder="Pop, Rock..." class="w-full bg-background border border-border rounded-xl h-10 px-3 text-sm focus:border-brand/50 focus:outline-none transition-all" />
              </div>
              <div class="space-y-1.5">
                <label class="text-sm font-medium text-foreground/70">主题 Mood</label>
                <div class="relative">
                  <button 
                    type="button"
                    @click="toggleMoodDropdown"
                    class="w-full bg-background border rounded-xl h-10 px-3 text-sm flex items-center justify-between transition-all"
                    :class="isMoodDropdownOpen ? 'border-brand ring-1 ring-brand/20' : 'border-border hover:border-brand/30'"
                  >
                    <span :class="formData.mood ? 'text-foreground' : 'text-foreground/40'">{{ currentMoodLabel }}</span>
                    <ChevronDown :size="16" class="text-foreground/40 transition-transform duration-200" :class="{ 'rotate-180': isMoodDropdownOpen }" />
                  </button>
                  
                  <transition name="dropdown">
                    <div 
                      v-if="isMoodDropdownOpen" 
                      class="absolute top-full left-0 w-full mt-2 bg-card border border-border rounded-xl shadow-xl z-[70] overflow-hidden py-1"
                    >
                      <button
                        v-for="mood in moodTypes"
                        :key="mood.value"
                        type="button"
                        @click="selectMood(mood.value)"
                        class="w-full px-4 py-2.5 text-left text-sm hover:bg-brand/5 flex items-center justify-between group transition-colors"
                        :class="{ 'bg-brand/10 text-brand font-bold': formData.mood === mood.value }"
                      >
                        <span>{{ mood.label }} <span class="text-[10px] opacity-40 ml-1">({{ mood.value }})</span></span>
                        <Check v-if="formData.mood === mood.value" :size="14" />
                      </button>
                    </div>
                  </transition>
                </div>
              </div>
              <div class="space-y-1.5">
                <label class="text-sm font-medium text-foreground/70 text-brand flex items-center gap-1.5">
                  <Crown :size="14" /> VIP 专属歌曲
                </label>
                <div class="flex items-center gap-3 h-10 px-3 bg-brand/5 border border-brand/20 rounded-xl">
                  <input 
                    type="checkbox" 
                    v-model="formData.isVip" 
                    class="w-4 h-4 rounded border-brand/30 text-brand focus:ring-brand" 
                  />
                  <span class="text-xs font-medium text-brand/80">仅限 VIP 播放</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 资源上传 -->
          <div class="space-y-4 pt-4 border-t border-border">
            <h4 class="text-sm font-bold text-brand uppercase tracking-wider flex items-center gap-2">
              <UploadCloud :size="14" /> 资源上传
            </h4>

            <div class="space-y-4">
              <!-- Cover -->
              <div>
                <label class="text-sm font-medium text-foreground/70 block mb-2">封面图片 (Cover)</label>
                <div class="flex items-center gap-4">
                  <div v-if="formData.coverUrl && !coverFile" class="w-16 h-16 rounded-xl overflow-hidden shrink-0">
                    <img :src="formData.coverUrl" class="w-full h-full object-cover" />
                  </div>
                  <label class="flex-1 cursor-pointer border border-dashed border-border hover:border-brand/50 bg-foreground/[0.02] hover:bg-foreground/5 rounded-xl p-4 flex items-center gap-3 transition-colors">
                    <ImageIcon class="text-foreground/40" :size="20" />
                    <div class="flex-1">
                      <div class="text-sm font-medium">{{ coverFile ? coverFile.name : '选择新的封面图片...' }}</div>
                      <div class="text-xs text-foreground/40">支持 JPG, PNG (Max 5MB)</div>
                    </div>
                    <input type="file" accept="image/*" class="hidden" @change="e => handleFileChange(e, 'cover')" />
                  </label>
                </div>
              </div>

              <!-- Audio -->
              <div>
                <label class="text-sm font-medium text-foreground/70 block mb-2">音频文件 (Audio)</label>
                <div class="flex items-center gap-4">
                  <div v-if="formData.musicUrl && !audioFile" class="text-xs text-brand bg-brand/10 px-2 py-1 rounded-md shrink-0">
                    已有音频
                  </div>
                  <label class="flex-1 cursor-pointer border border-dashed border-border hover:border-brand/50 bg-foreground/[0.02] hover:bg-foreground/5 rounded-xl p-4 flex items-center gap-3 transition-colors">
                    <Music class="text-foreground/40" :size="20" />
                    <div class="flex-1">
                      <div class="text-sm font-medium">{{ audioFile ? audioFile.name : '选择新的音频文件...' }}</div>
                      <div class="text-xs text-foreground/40">支持 MP3, FLAC (Max 100MB)</div>
                    </div>
                    <input type="file" accept="audio/*" class="hidden" @change="e => handleFileChange(e, 'audio')" />
                  </label>
                </div>
              </div>

              <!-- Lyrics -->
              <div>
                <label class="text-sm font-medium text-foreground/70 block mb-2">歌词内容 (LRC 格式)</label>
                <div class="border border-border rounded-xl focus-within:border-brand/50 transition-colors bg-background overflow-hidden relative">
                  <FileText class="absolute left-3 top-3 text-foreground/40 w-4 h-4" />
                  <textarea
                    v-model="lyricsContent"
                    placeholder="[00:00.00] 粘贴 LRC 歌词内容，保存后将自动覆盖原有歌词..."
                    class="w-full h-32 bg-transparent p-3 pl-10 text-sm focus:outline-none custom-scrollbar resize-y"
                  ></textarea>
                </div>
                <div class="text-xs text-foreground/40 mt-1">留空则不更新歌词。</div>
              </div>
            </div>
          </div>
        </div>

        <div class="p-6 border-t border-border flex items-center justify-end gap-3 bg-foreground/[0.02]">
          <button
            @click="showDialog = false"
            :disabled="submitting"
            class="px-5 py-2 rounded-xl text-sm font-medium hover:bg-foreground/10 transition-colors disabled:opacity-50"
          >
            取消
          </button>
          <button
            @click="submitForm"
            :disabled="submitting"
            class="px-5 py-2 bg-brand text-white rounded-xl shadow-brand hover:brightness-110 transition-all font-bold text-sm disabled:opacity-50 flex items-center gap-2"
          >
            <span v-if="submitting" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            保存更改
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: var(--foreground-40);
}

/* 下拉菜单动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease-out;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}
</style>
