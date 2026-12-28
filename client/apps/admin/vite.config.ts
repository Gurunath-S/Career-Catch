import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@careercatch/shared-types': path.resolve(__dirname, '../../../packages/shared-types/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'query-vendor': ['@tanstack/react-query', 'sonner'],
          'icons-vendor': ['@phosphor-icons/react'],
        },
      },
    },
  },
})
