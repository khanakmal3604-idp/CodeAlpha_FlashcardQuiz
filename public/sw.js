const scope = self.registration.scope
const prefix = 'recalliq:' + scope + ':',
  version = prefix + 'VERSION'
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']),
      )
      .then(() => self.skipWaiting()),
  ),
)
self.addEventListener('activate', (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names.filter((n) => n.startsWith(prefix) && n !== version).map((n) => caches.delete(n)),
        ),
      )
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET' && event.request.url.startsWith(scope))
    event.respondWith(
      caches
        .open(version)
        .then((cache) => cache.match(event.request, { ignoreSearch: true }))
        .then((hit) => hit || fetch(event.request)),
    )
})
