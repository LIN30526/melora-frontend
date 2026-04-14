import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'

import App from './App.vue'
import router from './router'
import './styles/globals.css'

// 强力清除旧版 Service Worker 缓存，解决其拦截 /api/v1/auth OAuth2 弹窗导致白屏死锁 / 渲染 index.html 的问题
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister().then(boolean => {
        console.log('Force unregistered legacy Service Worker:', boolean)
      })
    }
  }).catch(err => console.error('Service Worker unregistration failed: ', err))
}

const app = createApp(App)

const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

app.use(pinia)
app.use(router)

app.mount('#app')
