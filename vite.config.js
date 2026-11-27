import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const backendUrl = process.env.BACKEND_URL || 'http://localhost:3000'
const frontendOrigin = process.env.FRONTEND_URL?.split(',')[0].trim() || 'http://localhost:5173'

const backendProxy = () => ({
  target: backendUrl,
  configure: (proxy) => {
    proxy.on('proxyReq', (proxyReq) => {
      proxyReq.setHeader('origin', frontendOrigin)
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    allowedHosts: ['.ts.net'],
    proxy: {
      '/api': backendProxy(),
      '/uploads': backendProxy(),
    },
  },
})