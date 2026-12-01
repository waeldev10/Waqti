const CACHE_PREFIX = 'waqti-'
const CACHE_NAME = 'waqti-shell-v8'
const APP_SCOPE = self.registration.scope
const appUrl = (path = '') => new URL(path, APP_SCOPE).href
const INDEX_URL = appUrl('index.html')
const REQUIRED_SHELL_URLS = [
  appUrl(''),
  INDEX_URL,
  appUrl('manifest.webmanifest'),
]
const OPTIONAL_SHELL_URLS = [
  appUrl('icons.svg'),
  appUrl('favicon.svg'),
  appUrl('pwa-192.png'),
  appUrl('pwa-512.png'),
  appUrl('pwa-maskable-512.png'),
  appUrl('apple-touch-icon.png'),
  appUrl('audio/workEnd.wav'),
  appUrl('audio/shortBreak.wav'),
  appUrl('audio/longBreak.wav'),
  appUrl('audio/breakEnd.wav'),
  appUrl('audio/complete.wav'),
  appUrl('audio/upcoming-fajr.wav'),
  appUrl('audio/prayer-fajr.wav'),
  appUrl('audio/upcoming-dhuhr.wav'),
  appUrl('audio/prayer-dhuhr.wav'),
  appUrl('audio/upcoming-asr.wav'),
  appUrl('audio/prayer-asr.wav'),
  appUrl('audio/upcoming-maghrib.wav'),
  appUrl('audio/prayer-maghrib.wav'),
  appUrl('audio/upcoming-isha-kasra-v3.wav'),
  appUrl('audio/prayer-isha-kasra-v3.wav'),
]
async function getBuildAssets(cache) {
  const manifestUrl = appUrl('asset-manifest.json')
  try {
    const response = await fetch(manifestUrl, { cache: 'reload' })
    if (response.ok) {
      const responseToCache = response.clone()
      const manifest = await response.json()
      const assets = Object.values(manifest).flatMap((entry) => [entry.file, ...(entry.css ?? []), ...(entry.assets ?? [])])
      await cache.put(manifestUrl, responseToCache)
      return [...new Set(assets.filter(Boolean).map((asset) => appUrl(asset)))]
    }
  } catch {
    // Fall back to the production HTML if the manifest is not available.
  }

  const response = await fetch(INDEX_URL, { cache: 'reload' })
  const html = await response.text()
  const assets = [...html.matchAll(/(?:src|href)="([^"]+\/assets\/[^\"]+)"/g)].map((match) => new URL(match[1], APP_SCOPE).href)
  return [...new Set(assets)]
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(CACHE_NAME)
    await shell.addAll(REQUIRED_SHELL_URLS)
    const buildAssets = await getBuildAssets(shell)
    const coreAssets = buildAssets.filter((asset) => /\.(js|css)$/.test(new URL(asset).pathname))
    const optionalAssets = [...new Set([
      ...OPTIONAL_SHELL_URLS,
      ...buildAssets.filter((asset) => !coreAssets.includes(asset)),
    ])]
    await shell.addAll(coreAssets)
    const optionalResults = await Promise.allSettled(optionalAssets.map((asset) => shell.add(asset)))
    if (self.location.hostname === 'localhost' || self.location.hostname === '127.0.0.1') {
      const failedAssets = optionalResults.flatMap((result, index) =>
        result.status === 'rejected' ? [optionalAssets[index]] : [],
      )
      if (failedAssets.length) console.warn('[Waqti SW] Optional cache misses:', failedAssets)
    }
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || !url.href.startsWith(APP_SCOPE)) return

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then((response) => {
      if (response.ok) {
        const responseToCache = response.clone()
        event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(INDEX_URL, responseToCache)))
      }
      return response
    }).catch(async () => (await caches.match(request)) ?? (await caches.match(INDEX_URL))))
    return
  }

  event.respondWith((async () => {
    const cached = await caches.match(request)
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok) {
      const responseToCache = response.clone()
      event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache)))
    }
    return response
  })())
})

self.addEventListener('push', (event) => {
  let payload = {}
  try { payload = event.data?.json() ?? {} } catch { payload = { body: event.data?.text() ?? '' } }
  const title = payload.title || 'وقتي'
  const options = {
    body: payload.body || 'لديك تذكير من وقتي.',
    icon: appUrl('pwa-192.png'),
    badge: appUrl('pwa-192.png'),
    tag: payload.tag || 'waqti-push',
    data: { url: payload.url || APP_SCOPE },
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = event.notification.data?.url || APP_SCOPE
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
    const appClient = clients.find((client) => new URL(client.url).origin === self.location.origin)
    if (appClient) return appClient.focus()
    return self.clients.openWindow(target)
  }))
})


