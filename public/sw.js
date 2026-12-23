const CACHE = 'shoplite-shell-v16';
const ASSETS = [
  '/sale-math.js', '/forecast.css', '/forecast.js', '/purchase-workspace.css', '/purchase-workspace.js', '/workspace-layout.css', '/workspace-layout.js', '/interface.css', '/interface.js', '/operations.js', '/operations.css', '/checkout-ux.js', '/checkout-ux.css', '/staff-demo.js', '/staff-demo.css', '/payment.css', '/fulfillment.js', '/fulfillment.css', '/offline.html', '/reports.css', '/reports.js', '/catalog.css', '/product-art.svg', '/experience.css', '/appearance.css', '/appearance.js', '/mobile.css', '/pwa.js',
  '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png',
  '/icons/apple-touch-icon.png', '/photos/milk.jpg', '/photos/coffee.jpg',
  '/photos/bread.jpg', '/photos/juice.jpg', '/photos/rice.jpg', '/photos/apples.jpg'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('shoplite-shell-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')));
    return;
  }
  if (ASSETS.includes(url.pathname)) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
      }
      return response;
    }).catch(() => caches.match(request)));
  }
});
