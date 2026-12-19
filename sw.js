// Keeps ColorNotes working with no internet. Change the version when files change.
const CACHE = 'colornotes-v5';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's 10-minute file cache so we never store a stale copy
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Online: get the newest version (and save it). Offline, or no answer within 3 s: use the saved copy.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const net = fetch(e.request, { cache: 'no-cache' }).then(res => {
      if (res.ok || res.type === 'opaque') cache.put(e.request, res.clone());
      return res;
    });
    e.waitUntil(net.catch(() => {}));
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (!hit) return net.catch(() => Response.error());
    return Promise.race([net, new Promise(r => setTimeout(() => r(hit), 3000))]).catch(() => hit);
  }));
});
