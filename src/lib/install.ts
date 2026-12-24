import { useSyncExternalStore } from 'react'

type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let offered: InstallPrompt | null = null
let justInstalled = false
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())

const fullScreen = window.matchMedia?.('(display-mode: standalone)')
const runningInstalled = () => !!fullScreen?.matches || (navigator as { standalone?: boolean }).standalone === true

// Chrome offers this once, early, so listen before the first screen is drawn.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  offered = event as InstallPrompt
  tell()
})
window.addEventListener('appinstalled', () => {
  offered = null
  justInstalled = true
  tell()
})

/** iPads say they are Macs, but Macs have no touch screen. */
export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  fullScreen?.addEventListener?.('change', listener)
  return () => {
    listeners.delete(listener)
    fullScreen?.removeEventListener?.('change', listener)
  }
}

export const useInstalled = () => useSyncExternalStore(subscribe, () => runningInstalled() || justInstalled)
export { runningInstalled }

/** Opens the phone's own prompt. Returns false when there is none, so the app can show steps instead. */
export async function askToInstall() {
  if (!offered) return false
  const prompt = offered
  offered = null // each offer works once
  await prompt.prompt()
  await prompt.userChoice
  return true
}

export function startServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  // Don't wait for the page's "load" event: it has usually fired already by the time this runs.
  void navigator.serviceWorker.register('/sw.js').then((registration) => {
    // An installed app can stay open for days, so look for a new version when she returns to it.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && navigator.onLine) void registration.update().catch(() => {})
    })
  }, () => {})
}
