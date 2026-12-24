import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/familjen-grotesk'
import '@fontsource/shrikhand'
import '@fontsource/vt323'
import '@fontsource/caveat/700.css'
import '@fontsource/source-sans-3/400.css'
import '@fontsource/source-sans-3/600.css'
import '@fontsource/source-sans-3/700.css'
import './index.css'
import { startServiceWorker } from './lib/install'

// Only `npm run dev:fake` uses the pretend Spotify. Real builds drop this line completely.
if (import.meta.env.MODE === 'fake') await import('./dev/start')
const { default: App } = await import('./App')

startServiceWorker()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
