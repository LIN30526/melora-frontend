import request from './request'
import type { Result, Playlist } from './types'

/**
 * 歌单列表请求参数
 */
export interface PlaylistParams {
  page?: number
  limit?: number
}

/**
 * 1. 获取我的歌单列表
 */
export function getMyPlaylists(params?: PlaylistParams): Promise<Result<{ list: Playlist[], total: number }>> {
  return request.get('/v1/playlists/me', { params })
}

/**
 * 2. 获取歌单详情（包含歌曲列表）
 */
export function getPlaylistDetail(id: string): Promise<Result<Playlist>> {
  return request.get(`/v1/playlists/${id}`)
}

/**
 * 3. 创建新歌单
 */
export function createPlaylist(data: { name: string, description?: string, coverUrl?: string }): Promise<Result<Playlist>> {
  return request.post('/v1/playlists', data)
}

/**
 * 4. 更新歌单信息
 */
export function updatePlaylist(id: string, data: { name?: string, description?: string, coverUrl?: string }): Promise<Result<Playlist>> {
  return request.put(`/v1/playlists/${id}`, data)
}

/**
 * 5. 删除歌单
 */
export function deletePlaylist(id: string): Promise<Result<any>> {
  return request.delete(`/v1/playlists/${id}`)
}

/**
 * 6. 向歌单添加歌曲
 */
export function addSongToPlaylist(playlistId: string, songId: string): Promise<Result<any>> {
  return request.post(`/v1/playlists/${playlistId}/songs`, { songId })
}

/**
 * 7. 从歌单移除歌曲
 */
export function removeSongFromPlaylist(playlistId: string, songId: string): Promise<Result<any>> {
  return request.delete(`/v1/playlists/${playlistId}/songs/${songId}`)
}
