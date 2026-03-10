import request from './request'
import type { Result, Song, Playlist } from './types'

export interface SearchParams {
  q: string
  page?: number
  limit?: number
  type?: 'song' | 'playlist' | 'all'  // song: 歌曲, playlist: 歌单, all: 全部
}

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
