import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Spotify rejects "localhost" as a redirect address, so always serve on 127.0.0.1.
const server = { host: '127.0.0.1', port: 5173, strictPort: true }

export default defineConfig({ plugins: [react()], server, preview: server })
