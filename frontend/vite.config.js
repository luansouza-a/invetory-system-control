import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isHttps = env.VITE_HTTPS === 'true'
  const host = env.VITE_HOST || '0.0.0.0'
  const apiTarget = env.VITE_API_TARGET || 'http://localhost:8000'
  const wsTarget = env.VITE_WS_TARGET || apiTarget.replace('http', 'ws')
  
  return {
    plugins: [
      react(),
      isHttps ? basicSsl() : null
    ].filter(Boolean),
    server: {
      host,
      port: 5173,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true
        },
        '/ws': {
          target: wsTarget,
          ws: true
        }
      }
    },
    preview: {
      host,
      port: 5173
    }
  }
})
