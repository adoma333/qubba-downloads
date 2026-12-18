// Qubba service worker: fast repeat loads + offline shell
const V = 'qubba-v3'
self.addEventListener('install', (e) => { self.skipWaiting() })
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  const isTile = /arcgisonline|elevation-tiles|openfreemap|wikimedia/.test(url.host)
  const isSame = url.origin === self.location.origin
  if (!isSame && !isTile) return
  if (isSame && req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(V).then((ca) => ca.put(req, c)); return r }).catch(() => caches.match(req).then((r) => r || caches.match('./'))))
    return
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok || r.type === 'opaque') { const c = r.clone(); caches.open(V).then((ca) => ca.put(req, c)) }
    return r
  })))
})

// open the right screen when a notification is tapped
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const link = (e.notification.data && e.notification.data.link) || '/reels'
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { c.focus(); c.navigate ? c.postMessage({ go: link }) : 0; return }
    return self.clients.openWindow('./#' + link)
  }))
})
