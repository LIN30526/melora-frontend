import request from './request'
import type { Result, LeaderboardVO } from './types'

/**
 * 获取播放排行榜 TopN
 * GET /api/v1/leaderboard
 */
export function getLeaderboard(limit: number = 10): Promise<Result<LeaderboardVO>> {
  return request.get('/v1/leaderboard', {
    params: { limit }
  })
}
