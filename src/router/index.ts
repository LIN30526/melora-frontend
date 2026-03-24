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
    meta: { requiresAuth: false },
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
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

// 路由守卫：检查登录状态
router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()

  // 如果目标路由需要登录，且用户未登录
  if (to.meta.requiresAuth && !userStore.accessToken) {
    // 拦截路由跳转
    const { useAppStore } = await import('../stores/app')
    const appStore = useAppStore()
    appStore.showLoginModal = true

    // 中断当前导航，并添加 redirect 参数
    if (to.path !== '/') {
      next({ path: '/', query: { redirect: to.fullPath } })
    } else {
      next(false)
    }
  } else {
    // 正常放行
    next()
  }
})

export default router
