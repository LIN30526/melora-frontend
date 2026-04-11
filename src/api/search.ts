import request from './request'
import type { Result, Song, Playlist, Artist, Album, PageVO } from './types'

export interface SearchParams {
  q: string
  page?: number
  limit?: number
  type?: 'song' | 'playlist' | 'artist' | 'album' | 'all'  // song: 歌曲, playlist: 歌单, artist: 歌手, album: 专辑, all: 全部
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
  songs: PageVO<Song>
  playlists: PageVO<Playlist>
  artists: PageVO<Artist>
  albums: PageVO<Album>
  topArtist?: Artist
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

/**
 * 4. 语义搜索（基于向量大模型）
 */
export function semanticSearch(q: string, size: number = 20): Promise<Result<SearchResult>> {
  return request.get('/v1/search/semantic', { params: { q, size } })
}
