import { existsSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import { functions } from './tools/functions.js'

// Every folder in games/ is a page of its own, and none of them knows about the others.
const games = readdirSync('games').filter((name) => existsSync(`games/${name}/index.html`))

export default defineConfig({
  appType: 'mpa',
  plugins: [functions()],
  // Games run in a closed frame with no origin, so their files must be readable from anywhere.
  server: { cors: { origin: '*' } },
  preview: { cors: { origin: '*' } },
  build: {
    target: 'es2023',
    chunkSizeWarningLimit: 9000,
    rollupOptions: {
      input: { arcade: 'index.html', ...Object.fromEntries(games.map((name) => [name, `games/${name}/index.html`])) },
    },
  },
})
