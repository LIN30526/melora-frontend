import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'logo.svg'],
      manifest: {
        name: 'Melora',
        short_name: 'Melora',
        description: 'Premium Immersive Music Experience',
        theme_color: '#ff0055',
        background_color: '#0a0a0a',
        display: 'standalone',
        icons: [
          {
            src: 'logo.svg',
            sizes: '192x192',
            type: 'image/svg+xml'
          },
          {
            src: 'logo.svg',
            sizes: '512x512',
            type: 'image/svg+xml'
          }
        ]
      },
      workbox: {
        globIgnores: ['**/oauth2-popup.html'],
        navigateFallbackDenylist: [
          /^\/api\//,
          /^\/login\/oauth2\//,
          /^\/oauth2-popup\.html/
        ],
        runtimeCaching: [
          {
            // 对于 API 和 授权重定向，强制只走网络，不准经过 SW 缓存
            urlPattern: ({ url }) => url.pathname.startsWith('/api/') || url.pathname.includes('oauth2'),
            handler: 'NetworkOnly',
            options: {
              backgroundSync: {
                name: 'oauth-sync',
                options: { maxRetentionTime: 60 }
              }
            }
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/avatars': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/covers': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/music': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      '/login/oauth2': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('vue') || id.includes('pinia')) {
              return 'vendor-vue'
            }
            if (id.includes('lucide-vue-next') || id.includes('reka-ui') || id.includes('vee-validate') || id.includes('zod')) {
              return 'vendor-ui'
            }
            if (id.includes('wavesurfer.js')) {
              return 'vendor-audio'
            }
          }
        }
      }
    }
  }
})
