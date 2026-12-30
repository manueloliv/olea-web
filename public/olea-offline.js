const VERSION = 'olea-public-v2'
const SCOPE_PATH = new URL(self.registration.scope).pathname

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys()
  await Promise.all(keys.filter(key => key.startsWith('olea-public-') && key !== VERSION).map(key => caches.delete(key)))
  await self.clients.claim()
})()))

const publicAsset = url => url.origin === self.location.origin && url.pathname.startsWith(SCOPE_PATH + 'assets/')
const publicFont = url => ['fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)
self.addEventListener('message', event => {
  if (event.data?.type !== 'warm' || !Array.isArray(event.data.assets)) return
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION)
    const assets = event.data.assets.slice(0, 150).flatMap(path => {
      try { const url = new URL(path, self.registration.scope); return publicAsset(url) || publicFont(url) ? [url.href] : [] } catch { return [] }
    })
    await Promise.allSettled([cache.add(new Request(SCOPE_PATH, { credentials: 'omit' })), ...assets.map(url => cache.add(url))])
  })())
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (event.request.mode === 'navigate' && url.origin === self.location.origin && url.pathname === SCOPE_PATH && !url.search) {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION)
      try {
        const response = await fetch(event.request)
        if (response.ok) await cache.put(SCOPE_PATH, response.clone())
        return response
      } catch { return (await cache.match(SCOPE_PATH)) || Response.error() }
    })())
  } else if (publicAsset(url) || publicFont(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION)
      const cached = await cache.match(event.request)
      try {
        const response = await fetch(event.request)
        if (response.ok || response.type === 'opaque') await cache.put(event.request, response.clone())
        return response
      } catch { return cached || Response.error() }
    })())
  }
})
