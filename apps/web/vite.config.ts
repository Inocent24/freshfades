import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import pageHtml from './vite-page-html.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), pageHtml()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  server: {
    allowedHosts: ['.trycloudflare.com'],
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: false, xfwd: true },
      '/uploads': { target: 'http://localhost:4000', changeOrigin: false, xfwd: true },
    },
  }
})