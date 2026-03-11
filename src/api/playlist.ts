import request from './request'
import type { Playlist, Result } from './types'

// 获取推荐歌单
export const getRecommendedPlaylists = () => {
  return request.get<any, Result<Playlist[]>>('/v1/playlists/recommended')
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
export const createPlaylist = (data: { name: string; description?: string }) => {
  return request.post<any, Result<Playlist>>('/v1/playlists', data)
}
