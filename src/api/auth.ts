import request from './request'
import type { Result, LoginResponse } from './types'

/**
 * 登录请求所需的参数类型
 * (跟 zod 校验规则对应，一般传选其中的几种组合，比如邮箱+密码)
 */
export interface LoginData {
  email: string
  password: string
}

/**
 * 注册请求所需的参数类型
 */
export interface RegisterData {
  username: string
  email: string
  password: string
}

/**
 * 1. 登录接口
 * 发送用户凭证，成功后返回带有 accessToken 的响应
 */
export function login(data: LoginData): Promise<Result<LoginResponse>> {
  return request.post('/v1/auth/login', data)
}

/**
 * 2. 注册接口
 * 提交注册信息，后端可能会返回注册成功后的用户信息（不一定直接给 Token）
 */
export function register(data: RegisterData): Promise<Result<any>> {
  return request.post('/v1/auth/register', data)
}

/**
 * 3. 退出登录接口
 * 通知后端销毁当前 Session，并强制将保存在 HTTP-Only Cookie 里的 Refresh Token 过期/清空
 */
export function logoutApi(): Promise<Result<any>> {
  return request.post('/v1/auth/logout')
}

/**
 * 4. 刷新 Token
 * (你已经写好的，依赖浏览器自动携带 HttpOnly Cookie 里的 Refresh Token 进行换取)
 */
export function refreshToken(): Promise<Result<LoginResponse>> {
  return request.post('/v1/auth/refresh')
}

/**
 * 5. 更新个人资料
 */
export function updateProfile(data: {
  username?: string,
  avatarUrl?: string,
  preferences?: {
    theme?: string,
    brandColor?: string
  }
}): Promise<Result<any>> {
  return request.put('/v1/auth/profile', data)
}

/**
 * 6. 获取个人详情
 */
export function getProfile(): Promise<Result<any>> {
  return request.get('/v1/auth/profile')
}
