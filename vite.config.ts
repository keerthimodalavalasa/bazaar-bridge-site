import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { noteServer } from './server/route.ts'
import { checkStory } from './src/data/story.check.ts'

// The build stops when the sample numbers don't add up
const problems = checkStory()
if (problems.length > 0) throw new Error(problems.join('. '))

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  // The key is read here and stays in the server. Never give it a name that starts with VITE_.
  plugins: [react(), noteServer(loadEnv(mode, process.cwd(), 'SARVAM_').SARVAM_API_KEY)],
}))
