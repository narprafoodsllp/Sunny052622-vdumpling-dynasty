// Minimal service worker: makes the app installable and keeps the shell
// available offline. API calls and payments always go to the network.
const CACHE = 'vdd-preorder-v1';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/'])));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/')))
  );
});

// Order alerts for staff devices: shown even when the browser is in the background.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { /* plain text or empty */ }
  e.waitUntil(self.registration.showNotification(d.title || 'New pre-order', {
    body: d.body || 'Open the kitchen screen.', tag: d.tag || 'vdd-new-order', renotify: true, requireInteraction: true,
    vibrate: [400, 150, 400, 150, 800], icon: '/logo.png', badge: '/logo.png', data: { url: d.url || '/staff' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '/staff';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const open = list.find((c) => ['/staff', '/kitchen', '/rider', '/admin'].includes(new URL(c.url).pathname));
    return open ? open.focus() : self.clients.openWindow(url);
  }));
});
