/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const shortcutIcon = [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }]

export default defineConfig({
  // Đường dẫn tương đối để chạy được cả ở localhost lẫn GitHub Pages (/ten-repo/)
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: './',
        name: 'Học Tiếng Trung HSK',
        short_name: 'Tiếng Trung',
        description: 'Học tiếng Trung từ con số 0 đến HSK 3 — nghe, nói, đọc, viết, dành cho người Việt.',
        lang: 'vi',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        theme_color: '#b91c1c',
        background_color: '#fffaf5',
        categories: ['education'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Học tiếp', short_name: 'Học tiếp', url: './?go=hoc-tiep', icons: shortcutIcon },
          { name: 'Ôn tập hôm nay', short_name: 'Ôn tập', url: './?go=on-tap', icons: shortcutIcon },
          { name: 'Luyện viết', short_name: 'Luyện viết', url: './?go=luyen-viet', icons: shortcutIcon },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,json}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
      },
    }),
  ],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
})
