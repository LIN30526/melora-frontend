// 1. 定义后端统一返回的结果包装结构
// T = any 意味着默认泛型参数是 any，你可以具体传入数据类型，如 Result<LoginResponse>
export interface Result<T = any> {
  code: number
  message: string
  data: T
}

// 2. 用户基本信息结构 (VO = View Object，视图对象)
export interface UserVO {
  id: string
  username: string
  email: string
  avatarUrl?: string
  createdAt?: string
}

// 3. 歌曲实体结构
export interface Song {
  id: string
  title: string
  artist: string
  album?: string
  genre?: string
  duration: number    // 歌曲时长，单位秒或毫秒，需要与后端约定好
  musicUrl: string    // 核心：由 Nginx 直接代理出音频的完整 URL
  coverUrl?: string   // 封面的完整 URL
  isFavorited?: boolean // 当前用户是否已收藏
  isVip?: boolean      // 是否为 VIP 歌曲
  playCount?: number   // 播放次数
  bpm?: number         // 节奏
}

export interface Artist {
  id: string
  name: string
  avatarUrl?: string
  description?: string
  songCount?: number
  albumCount?: number
}

export interface Album {
  id: string
  title: string
  artist: string
  coverUrl?: string
  releaseDate?: string
  songCount?: number
}

// 4. 歌单实体结构
export interface Playlist {
  id: string
  name: string
  description?: string
  coverUrl?: string
  creatorId?: string
  songs?: Song[]      // 歌单里包含的歌曲数组
  songCount?: number  // 歌曲总数
  isFavorite?: boolean
  isCollaborative?: boolean
  isPublic?: boolean
  version?: number
  createdAt?: string
}

// 5. 登录成功返回的数据结构
export interface LoginResponse {
  accessToken: string  // 后续请求要带上的 Token
  expiresAt: number    // Token 的过期时间戳（前端依据它来判断何时发生无感刷新）
  user: UserVO         // 登录的用户信息
}

// 6. 分页视图对象 (VO)
export interface PageVO<T> {
  records?: T[] // 标准的分页字段
  list?: T[]    // 部分搜索接口使用的字段
  total: number
}

// 7. 秒杀与 VIP 活动相关数据结构
export interface SeckillActivity {
  id: string
  title: string
  description?: string
  coverUrl?: string
  type: string         // e.g. 'VIP', 'ALBUM'
  originalPrice?: number
  seckillPrice?: number
  totalStock: number
  startTime: string
  endTime: string
  status: number       // 0: 未开始, 1: 进行中, 2: 已结束
}

export interface SeckillStatusVO {
  activityId: string
  status: string       // "NOT_STARTED", "IN_PROGRESS", "SOLD_OUT", "ENDED"
  remainingStock: number
  startTime: string
  endTime: string
}

export interface SeckillResultVO {
  success: boolean
  message: string
  orderId?: string
}

export interface SeckillRecord {
  id: string
  userId: string
  activityId: string
  createdAt: string
  updatedAt?: string
}

// 8. 播放排行榜相关
export interface LeaderboardVO {
  total: number
  updateTime: string
  songs: SongRankVO[]
}

export interface SongRankVO extends Song {
  rank: number
  playCount: number
}
