import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { pwa } from './build/pwa.ts'

// Spotify rejects "localhost" as a redirect address, so always serve on 127.0.0.1.
const server = { host: '127.0.0.1', port: 5173, strictPort: true }

export default defineConfig({
  plugins: [react(), pwa()],
  server,
  preview: server,
  test: { env: { VITE_SPOTIFY_CLIENT_ID: 'test' }, environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'], environmentOptions: { jsdom: { url: 'http://127.0.0.1:5173' } } },
})
