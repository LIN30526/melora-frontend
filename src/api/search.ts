import request from './request'
import type { Result, Song, Playlist } from './types'

export interface SearchParams {
  q: string
  page?: number
  limit?: number
  type?: 'song' | 'playlist' | 'all'  // song: 歌曲, playlist: 歌单, all: 全部
}

export interface AdvancedSearchParams {
  genre?: string
  bpmMin?: number
  bpmMax?: number
  key?: string
  page?: number
  size?: number
}

/**
 * 搜索结果结构
 * MyBatis-Plus 分页返回的是 records，但 VO 层包装后变成了 list
 */
export interface SearchResult {
  songs: { list: Song[], total: number }
  playlists?: { list: Playlist[], total: number }
}

/**
 * 1. 全局搜索
 * 默认可用于搜索歌曲和歌单
 */
export function search(params: SearchParams): Promise<Result<SearchResult>> {
  return request.get('/v1/search', { params })
}

/**
 * 2. 高级搜索
 * 基于多条件组合过滤：BPM, 调性
 */
export function advancedSearch(params: AdvancedSearchParams): Promise<Result<SearchResult>> {
  return request.get('/v1/search/advanced', { params })
}
/**
 * 3. 获取搜索热词
 * 返回搜索热度 Top10
 */
export function getHotKeywords(limit: number = 10): Promise<Result<string[]>> {
  return request.get('/v1/search/hot', { params: { limit } })
}
