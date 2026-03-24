import request from './request'
import type { Result, Song } from './types'

export interface PlayHistoryParams {
  page?: number
  size?: number
}

/**
 * 1. 记录播放
 */
export function recordPlay(songId: string): Promise<Result<void>> {
  return request.post('/v1/history', { songId })
}

/**
 * 2. 获取播放历史
 */
export function getPlayHistory(params?: PlayHistoryParams): Promise<Result<{ list: Song[], total: number }>> {
  return request.get('/v1/history', { params })
}

/**
 * 3. 清空播放历史
 */
export function clearPlayHistory(): Promise<Result<void>> {
  return request.delete('/v1/history')
}

/**
 * 4. 删除单条播放历史
 */
export function removePlayHistory(id: number): Promise<Result<void>> {
  return request.delete(`/v1/history/${id}`)
}
