import request from './request'
import type { Result, Song, PageVO } from './types'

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
 * 注意：后端 Page 对象映射到给前端时，记录列表字段名为 list
 */
export function getSongs(params?: SongListParams): Promise<Result<PageVO<Song>>> {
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
export function getRecommendedSongs(limit: number = 10): Promise<Result<Song[]>> {
  return request.get('/v1/songs/recommended', { params: { limit } })
}

/**
 * 6. 获取 AI 电台下一首歌曲
 * @param currentId 当前播放歌曲ID
 */
export function getNextDJSong(currentId: string): Promise<Result<Song>> {
  return request.get(`/v1/songs/${currentId}/radio`)
}

/**
 * 7. 获取相似歌曲 (AI 驱动)
 * @param id 歌曲ID
 * @param limit 数量限制
 */
export function getSimilarSongs(id: string | number, limit: number = 10): Promise<Result<Song[]>> {
  return request.get(`/v1/songs/${id}/similar`, { params: { limit } })
}

/**
 * 8. 按歌手获取歌曲
 */
export function getSongsByArtist(name: string, page: number = 1, size: number = 20): Promise<Result<PageVO<Song>>> {
  return request.get(`/v1/songs/artist/${name}`, { params: { page, size } })
}

/**
 * 9. 按专辑获取歌曲
 */
export function getSongsByAlbum(name: string, page: number = 1, size: number = 20): Promise<Result<PageVO<Song>>> {
  return request.get(`/v1/songs/album/${name}`, { params: { page, size } })
}
