import request from './request'
import type { Result, Song } from './types'

// MyBatis-Plus Page wrapper
export interface Page<T> {
  records: T[]
  total: number
  size: number
  current: number
  pages: number
}

// ==========================
// Music DNA Types & APIs
// ==========================
export interface MusicDNAVO {
  userId: number
  bpm: number
  energy: number
  mood: string
  genre: string
  era: string
  updatedAt: string
}

export function getMyDNA(): Promise<Result<MusicDNAVO>> {
  return request.get('/v1/user/music-dna')
}

export function refreshDNA(): Promise<Result<MusicDNAVO>> {
  return request.post('/v1/user/music-dna/refresh')
}

// ==========================
// Stats Journey Types & APIs
// ==========================
export interface MonthlyTopSong {
  month: string
  topSong: Song
  playCount: number
}

export interface MonthlyPlayTime {
  month: string
  minutes: number
}

export interface JourneyStatsVO {
  totalPlays: number
  totalMinutes: number
  monthlyTopSongs: MonthlyTopSong[]
  genreDistribution: Record<string, number>
  monthlyPlayTime: MonthlyPlayTime[]
  activeDays?: number
  streakDays?: number
}

export function getJourneyStats(): Promise<Result<JourneyStatsVO>> {
  return request.get('/v1/stats/journey')
}

// ==========================
// Challenges Types & APIs
// ==========================
export interface Challenge {
  id: number
  title: string
  description: string
  type: string
  target: number
  deadline: string
  isDeleted: boolean
  createdAt: string
}

export interface ChallengeDetailVO {
  challenge: Challenge
  progress: number
  completed: boolean
  completedAt: string | null  // 未完成时后端返回 null
}

export function getChallenges(page: number = 1, size: number = 10): Promise<Result<Page<Challenge>>> {
  return request.get('/v1/challenges', {
    params: { page, size }
  })
}

export function getChallengeDetail(id: number): Promise<Result<ChallengeDetailVO>> {
  return request.get(`/v1/challenges/${id}`)
}

export function updateChallengeProgress(id: number): Promise<Result<void>> {
  return request.post(`/v1/challenges/${id}/progress`)
}

// ==========================
// Share Types & APIs
// ==========================
export interface ShareVO {
  shareCode: string
  playlistId: number
  shareCount: number
  createTime: string
}

export function generateShareCode(playlistId: string | number): Promise<Result<string>> {
  return request.post(`/v1/share/generate/${playlistId}`)
}

export function getShareInfo(code: string): Promise<Result<ShareVO>> {
  return request.get(`/v1/share/${code}`)
}

export function recordShare(playlistId: string | number): Promise<Result<void>> {
  return request.post(`/v1/share/record/${playlistId}`)
}

// ==========================
// Leaderboard Types & APIs
// ==========================
export interface SongRankVO {
  songId: number
  title: string
  artist: string
  coverUrl: string
  rank: number
  playCount: number
}

export interface LeaderboardVO {
  total: number
  updateTime: string
  songs: SongRankVO[]
}

export function getLeaderboard(limit: number = 20): Promise<Result<LeaderboardVO>> {
  return request.get('/v1/leaderboard', { params: { limit } })
}

/**
 * 查询单曲在排行榜中的排名和播放量
 */
export function getSongRank(songId: string | number): Promise<Result<SongRankVO>> {
  return request.get(`/v1/leaderboard/rank/${songId}`)
}

// ==========================
// Mood / AI DJ APIs
// ==========================
export function getSongsByMood(mood: string, page: number = 1, size: number = 20): Promise<Result<Page<Song>>> {
  return request.get('/v1/songs/mood', { params: { mood, page, size } })
}

export function getMoodTypes(): Promise<Result<{label: string, value: string}[]>> {
  return request.get('/v1/songs/mood/types')
}

export interface AiPlaylistSongVO extends Song {
  aiReason: string
}

export function generateAiPlaylist(prompt: string, size: number = 10): Promise<Result<AiPlaylistSongVO[]>> {
  return request.post('/v1/ai/playlist', { prompt, size })
}

export function checkAiHealth(): Promise<Result<boolean>> {
  return request.get('/v1/ai/health')
}

// ==========================
// Collaborative Playlist APIs
// ==========================
export function enableCollaboration(playlistId: string | number): Promise<Result<void>> {
  return request.post(`/v1/playlists/${playlistId}/collaborate/enable`)
}

export function collaborateAddSong(playlistId: string | number, songId: string | number, version: number): Promise<Result<void>> {
  return request.post(`/v1/playlists/${playlistId}/collaborate/songs`, null, {
    params: { songId, version }
  })
}

export function collaborateRemoveSong(playlistId: string | number, songId: string | number, version: number): Promise<Result<void>> {
  return request.delete(`/v1/playlists/${playlistId}/collaborate/songs/${songId}`, {
    params: { version }
  })
}

export function getPlaylistVersion(playlistId: string | number): Promise<Result<number>> {
  return request.get(`/v1/playlists/${playlistId}/collaborate/version`)
}
