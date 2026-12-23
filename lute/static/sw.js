// Lute Minimal Service Worker for PWA installation support
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Bypass non-GET requests (e.g. large multipart uploads), cross-origin, and dynamic media/AI routes
  if (event.request.method !== 'GET') {
    return;
  }
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  if (url.pathname.startsWith('/media/') || url.pathname.startsWith('/ai/api/')) {
    return;
  }
  // Pass-through network requests
  event.respondWith(fetch(event.request));
});
