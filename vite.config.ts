import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { checkStory } from './src/data/story.check.ts'

// The build stops when the sample numbers don't add up
const problems = checkStory()
if (problems.length > 0) throw new Error(problems.join('. '))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
})
