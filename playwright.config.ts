import { defineConfig } from '@playwright/test'

// Chạy trên bản build thật (vite preview) để kiểm tra cả service worker.
// Dùng Edge có sẵn trên Windows (channel "msedge"), không cần tải trình duyệt.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    channel: process.env.PW_CHANNEL ?? 'msedge',
    locale: 'vi-VN',
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
