import request from './request'
import type { Result } from './types'

/**
 * 1. 上传头像
 * @param file 图片文件
 */
export function uploadAvatar(file: File): Promise<Result<{ url: string }>> {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/v1/upload/avatar', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 2. 上传并立即更新歌单封面
 * @param playlistId 歌单的 ID
 * @param file 图片文件
 */
export function uploadCover(playlistId: string | number, file: File): Promise<Result<{ url: string }>> {
  const formData = new FormData()
  formData.append('file', file)
  
  // 这里的 URL 对应后端新改的路径
  return request.post(`/v1/upload/playlists/${playlistId}/cover`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}
