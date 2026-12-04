import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const poemApiOrigin = process.env.POEM_API_ORIGIN || 'https://billy-unflowery-eliana.ngrok-free.dev'

const poemApiProxy = {
  '/poem-api': {
    target: poemApiOrigin,
    changeOrigin: true,
    headers: { 'ngrok-skip-browser-warning': 'true' },
    rewrite: path => path.replace(/^\/poem-api/, '/api/v1'),
  },
}

export default defineConfig({
  plugins: [react()],
  server: { proxy: poemApiProxy },
  preview: { proxy: poemApiProxy },
})
