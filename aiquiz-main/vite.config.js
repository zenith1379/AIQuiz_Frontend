import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        assetFileNames: 'assets/[name]-[hash]-v2[extname]',
        chunkFileNames: 'assets/[name]-[hash]-v2.js',
        entryFileNames: 'assets/[name]-[hash]-v2.js'
      }
    }
  },
  ssr: {
    noExternal: true
  }
})
