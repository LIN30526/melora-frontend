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
 * 2. 上传封面
 * @param file 图片文件
 */
export function uploadCover(file: File): Promise<Result<{ url: string }>> {
  const formData = new FormData()
  formData.append('file', file)
  return request.post('/v1/upload/cover', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}
