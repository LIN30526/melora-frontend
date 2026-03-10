import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '../stores/user'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'Home',
    component: () => import('../views/Home.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/search',
    name: 'Search',
    component: () => import('../views/Search.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/playlist/:id',
    name: 'PlaylistDetail',
    component: () => import('../views/PlaylistDetail.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/my/playlists',
    name: 'MyPlaylists',
    component: () => import('../views/MyPlaylists.vue'),
    meta: { requiresAuth: true } // 需登录才能访问
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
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
    
    // 中断当前导航
    next(false)
  } else {
    // 正常放行
    next()
  }
})

export default router
