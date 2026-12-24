// Saves only the app's own files, from the exact list made at build time.
// Spotify's songs, covers and sign-in live on other addresses, and are never touched here.
const CACHE = 'app-' + "%VERSION%"
const FILES = ["%FILES%"]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((path) => new Request(path, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('app-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  // Coming back from Spotify adds a one-time code to the address. Serve the same page, and save nothing.
  const path = request.mode === 'navigate' ? '/' : url.pathname
  if (!FILES.includes(path)) return
  event.respondWith(caches.open(CACHE).then(async (cache) => (await cache.match(path)) ?? fetch(request)))
})
