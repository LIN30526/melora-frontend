import request from './request'
import type { Result } from './types'
export interface AdminSongVO {
  id: number
  title: string
  artist: string
  album?: string
  coverUrl?: string
  audioUrl?: string
  duration?: number
  genre?: string
  theme?: string
  isVip?: boolean
  createdAt?: string
}
export interface PageVO<T> {
  list: T[]
  total: number
}
// 歌曲列表
export function getAdminSongList(params: { page: number; size: number; keyword?: string }) {
  return request.get<any, Result<PageVO<AdminSongVO>>>('/v1/admin/songs/list', { params })
}
// 创建歌曲
export function createAdminSong(data: Partial<AdminSongVO>) {
  return request.post<any, Result<AdminSongVO>>('/v1/admin/songs', data)
}
// 更新歌曲
export function updateAdminSong(id: number, data: Partial<AdminSongVO>) {
  return request.put<any, Result<AdminSongVO>>('/v1/admin/songs/' + id, data)
}
// 删除歌曲
export function deleteAdminSong(id: number) {
  return request.delete<any, Result<void>>('/v1/admin/songs/' + id)
}
// 上传歌曲音频
export function uploadSongAudio(id: number, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<any, Result<string>>('/v1/upload/admin/songs/' + id + '/audio', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
// 上传歌曲封面
export function uploadSongCover(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request.post<any, Result<{ url: string }>>('/v1/upload/admin/songs/cover', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
// 更新歌曲歌词
export function updateSongLyrics(id: number, lrcContent: string) {
  return request.post<any, Result<void>>('/v1/admin/songs/' + id + '/lyrics', lrcContent, {
    headers: { 'Content-Type': 'text/plain' }
  })
}
// 批量导入歌词
export function bulkUpdateLyrics(files: File[]) {
  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  return request.post<any, Result<any>>('/v1/admin/songs/lyrics/bulk', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
// AI: 生成向量索引
export function generateEmbeddings() {
  return request.post<any, Result<void>>('/v1/ai/admin/embeddings/generate')
}
// AI: 生成情绪标签
export function generateMoodTags() {
  return request.post<any, Result<void>>('/v1/ai/admin/moods/generate')
}
