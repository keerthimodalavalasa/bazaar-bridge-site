import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { noteServer } from './server/route.ts'


// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // The key is read here and stays in the server. Never give it a name that starts with VITE_.
  plugins: [react(), noteServer(loadEnv(mode, process.cwd(), 'SARVAM_').SARVAM_API_KEY)],
}))
