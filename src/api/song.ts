import request from './request'
import type { Result, Song } from './types'

/**
 * 歌曲列表请求参数
 */
export interface SongListParams {
  page?: number
  limit?: number
  keyword?: string
  genre?: string
}

/**
 * 1. 获取歌曲列表（可分页、筛选）
 * MyBatis-Plus 分页对象返回的是 records 字段
 */
export function getSongs(params?: SongListParams): Promise<Result<{ records: Song[], total: number }>> {
  return request.get('/v1/songs', { params })
}

/**
 * 2. 获取单首歌曲详细信息
 */
export function getSongDetail(id: string): Promise<Result<Song>> {
  return request.get(`/v1/songs/${id}`)
}

/**
 * 3. 收藏/取消收藏歌曲
 * @param id 歌曲ID
 */
export function toggleFavoriteSong(id: string): Promise<Result<any>> {
  return request.post(`/v1/songs/${id}/favorite`)
}

/**
 * 4. 获取歌曲歌词
 * @param id 歌曲ID
 */
export function getSongLyrics(id: string): Promise<Result<any>> {
  return request.get(`/v1/songs/${id}/lyrics`)
}

/**
 * 5. 获取推荐歌曲
 * @param limit 限制数量
 */
export function getRecommendedSongs(limit: number = 10): Promise<Result<any>> {
  return request.get('/v1/songs/recommended', { params: { limit } })
}
