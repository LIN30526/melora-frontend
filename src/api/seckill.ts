import request from './request'
import type { Result, SeckillActivity, SeckillResultVO, SeckillStatusVO, SeckillRecord } from './types'

export interface ActivityListParams {
  type?: string
  page?: number
  size?: number
}

/**
 * 1. 参与秒杀抢购
 */
export function doSeckill(id: string): Promise<Result<SeckillResultVO>> {
  return request.post(`/v1/seckill/${id}`)
}

/**
 * 2. 获取秒杀活动状态 (倒计时与库存)
 */
export function getActivityStatus(id: string): Promise<Result<SeckillStatusVO>> {
  return request.get(`/v1/seckill/${id}/status`)
}

/**
 * 3. 获取所有秒杀活动列表
 */
export function getActivities(params?: ActivityListParams): Promise<Result<{ records: SeckillActivity[], total: number }>> {
  return request.get('/v1/seckill', { params })
}

/**
 * 4. 获取我的秒杀订单记录
 */
export function getMyRecords(params?: { page?: number; size?: number }): Promise<Result<{ records: SeckillRecord[], total: number }>> {
  return request.get('/v1/seckill/my', { params })
}
