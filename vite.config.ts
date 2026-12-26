import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { devApi } from './scripts/vite-dev-api.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), devApi()],
  base: './',
  build: { chunkSizeWarningLimit: 800 }, // three.js 本身约 600KB
})
