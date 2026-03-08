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
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { requiresAuth: false }
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// 路由守卫：检查登录状态
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()

  // 1. 检查该路由是否被标记为“必须登录”（比如去“我的歌单” /my/playlists）
  if (to.meta.requiresAuth && !userStore.accessToken) {
    // 拦截：因为没登录（没有 token），所以强行重定向到登录页
    // query: { redirect: to.fullPath } 是个小技巧：顺路把本来想去的页面地址带上，等登录成功后，可以直接跳回想去的页面。
    next({ name: 'Login', query: { redirect: to.fullPath } })

    // 2. 检查用户是否已经登录了，却依然试图访问“登录页” (/login)
  } else if (to.name === 'Login' && userStore.accessToken) {
    // 拦截：已经登录了就没必要再看登录页了，直接送回“首页”
    next({ name: 'Home' })

    // 3. 其他情况
  } else {
    // 放行：让跳转正常进行
    next()
  }
})

export default router
