import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const apiHost = env.VITE_API_HOST || 'localhost'
  const apiPort = env.VITE_API_PORT || '3000'
  const devHost = env.VITE_DEV_HOST || 'localhost'
  const devPort = Number(env.VITE_DEV_PORT) || 5173

  return {
    plugins: [react()],
    server: {
      host: devHost,
      port: devPort,
      proxy: {
        '/api': `http://${apiHost}:${apiPort}`
      }
    }
  }
})