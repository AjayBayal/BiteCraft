import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const backend = process.env.BITECRAFT_API_URL || 'http://127.0.0.1:8001'
const djangoProxy = { target: backend, changeOrigin: false }
const proxy = { '/api': djangoProxy, '/django-admin': djangoProxy, '/static': djangoProxy }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy },
  preview: { proxy },
  build: {
    rollupOptions: { output: { manualChunks: { 'strategy-charts': ['recharts'] } } },
  },
})

