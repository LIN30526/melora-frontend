import request from './request'
import type { Playlist, Result } from './types'

// 获取推荐歌单
export const getRecommendedPlaylists = (limit: number = 10) => {
  return request.get<any, Result<Playlist[]>>('/v1/playlists/recommended', { params: { limit } })
}

// 获取我的歌单
export const getMyPlaylists = () => {
  return request.get<any, Result<Playlist[]>>('/v1/playlists/my')
}

// 获取歌单详情
export const getPlaylistDetail = (id: string) => {
  return request.get<any, Result<Playlist>>(`/v1/playlists/${id}`)
}

// 创建歌单
export const createPlaylist = (data: { name: string; description?: string; coverUrl?: string }) => {
  return request.post<any, Result<Playlist>>('/v1/playlists', data)
}

// 编辑歌单
export const updatePlaylist = (id: string, data: { name?: string; description?: string; coverUrl?: string }) => {
  return request.put<any, Result<void>>(`/v1/playlists/${id}`, data)
}

// 删除歌单
export const deletePlaylist = (id: string) => {
  return request.delete<any, Result<void>>(`/v1/playlists/${id}`)
}

// 向歌单添加歌曲
export const addSongToPlaylist = (playlistId: string, songId: string) => {
  return request.post<any, Result<void>>(`/v1/playlists/${playlistId}/songs`, { songId })
}

// 从歌单移除歌曲
export const removeSongFromPlaylist = (playlistId: string, songId: string) => {
  return request.delete<any, Result<void>>(`/v1/playlists/${playlistId}/songs/${songId}`)
}

// 调整歌单歌曲顺序
export const reorderPlaylistSongs = (playlistId: string, songIds: string[]) => {
  return request.put<any, Result<void>>(`/v1/playlists/${playlistId}/songs/order`, { songIds })
}
