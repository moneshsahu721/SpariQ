// Build supplies only public shell resources. No runtime/API responses enter the cache.
const cacheName = 'sparesetu-shell-' + '__BUILD__'
const assets = ['__FILES__'].map((file) => new URL(file, self.registration.scope).href)
const index = new URL('index.html', self.registration.scope).href
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(assets))
      .then(() => self.skipWaiting()),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('sparesetu-shell-') && key !== cacheName) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.headers.has('Authorization')) return
  const url = new URL(request.url)
  const target =
    request.mode === 'navigate' && url.origin + url.pathname === self.registration.scope ? index : request.url
  if (!assets.includes(target)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      const hit = await cache.match(target)
      if (hit) return hit
      try {
        return await fetch(request)
      } catch {
        return new Response(
          'SpareSetu is offline. Reconnect to restore the app. Your saved drafts remain on this device.',
          { status: 503, headers: { 'Content-Type': 'text/plain' } },
        )
      }
    })(),
  )
})
