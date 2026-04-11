import request from './request'
import type { Result, Song, PageVO } from './types'

/**
 * 1. 按心情获取歌曲
 * @param mood 心情标识 (calm, focus, energetic, sad, happy)
 * @param page 页码
 * @param size 每页数量
 */
export function getSongsByMood(mood: string, page: number = 1, size: number = 20): Promise<Result<{ records: Song[], total: number }>> {
  return request.get('/v1/songs/mood', {
    params: { mood, page, size }
  })
}

/**
 * 2. 获取支持的心情标签列表
 */
export function getMoodTypes(): Promise<Result<Array<{ label: string, value: string }>>> {
  return request.get('/v1/songs/mood/types')
}
