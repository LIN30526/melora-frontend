import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '../stores/user'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('../views/Search.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/discovery',
    name: 'Discovery',
    component: () => import('../views/Discovery.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/immersive',
    name: 'Immersive',
    component: () => import('../views/Immersive.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/recent',
    name: 'Recent',
    component: () => import('../views/Recent.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/favorites',
    name: 'Favorites',
    component: () => import('../views/Favorites.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('../views/Settings.vue'),
    meta: { requiresAuth: true },
  },

  {
    path: '/playlist/:id',
    name: 'PlaylistDetail',
    component: () => import('../views/PlaylistDetail.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/my/playlists',
    name: 'MyPlaylists',
    component: () => import('../views/MyPlaylists.vue'),
    meta: { requiresAuth: true }, // 暂时关闭以方便开发验证
  },
  {
    path: '/oauth2/callback',
    name: 'OAuth2Callback',
    component: () => import('../views/OAuth2Callback.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/dna',
    name: 'MusicDNA',
    component: () => import('../views/MusicDNA.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/journey',
    name: 'Journey',
    component: () => import('../views/Journey.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/challenges',
    name: 'Challenges',
    component: () => import('../views/Challenges.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/share/:code',
    name: 'SharedRedirect',
    component: () => import('../views/SharedRedirect.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/playlist/:id/collab',
    name: 'CollabPlaylist',
    component: () => import('../views/CollabPlaylist.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/artist/:name',
    name: 'ArtistDetail',
    component: () => import('../views/ArtistDetail.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/album/:name',
    name: 'AlbumDetail',
    component: () => import('../views/AlbumDetail.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/admin',
    redirect: '/admin/songs',
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/admin/songs',
    name: 'AdminSongs',
    component: () => import('../views/admin/AdminSongs.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 路由守卫：检查登录状态
router.beforeEach(async (to) => {
  const userStore = useUserStore()

  // --- [优化] 刷新页面场景：如果本地有用户但没 Token，先尝试恢复 Session ---
  if (userStore.userInfo && !userStore.accessToken) {
    console.debug('[Router] Recovering session before navigation...')
    await userStore.initializeAuth()
  }

  // 1. 如果目标路由需要登录，且用户未登录
  if (to.meta.requiresAuth && !userStore.accessToken) {
    // 拦截路由跳转
    const { useAppStore } = await import('../stores/app')
    const appStore = useAppStore()
    appStore.showLoginModal = true

    // 中断当前导航，并添加 redirect 参数
    if (to.path !== '/') {
      return { path: '/', query: { redirect: to.fullPath } }
    } else {
      return false
    }
  }

  // 2. 如果需要管理权限，检查角色 (加固：阻止非管理员进入管理页面)
  if (to.meta.requiresAdmin && userStore.role !== 'admin') {
    return { path: '/' }
  }

  // 正常放行
  return true
})

export default router
