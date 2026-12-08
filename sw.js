// ============================================================
//  SERVICE WORKER — Team Ojas Racing PWA
// ============================================================

const CACHE_NAME = 'ojas-cache-v22';

// Core assets to pre-cache on service worker installation
const CORE_ASSETS = [
  './',
  'index.html',
  'dashboard.html',
  'inventory.html',
  'docs.html',
  'handbook.html',
  'handbook-admin.html',
  'restocking.html',
  'team.html',
  'shared.css',
  'handbook.css',
  'config.js',
  'supabase-config.js',
  'handbook-store.js',
  'handbook.js',
  'logo.jpg',
  'manifest.json',
  'icon-192.png',
  'icon-512.png'
];

// ── 1. Install Event: Cache Core Static Files ───────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Pre-caching core application assets...');
      // Using cache.addAll with individual error tolerance
      return Promise.allSettled(
        CORE_ASSETS.map((url) =>
          cache.add(url).catch((err) => {
            console.warn(`[SW] Failed to cache: ${url}`, err);
          })
        )
      );
    }).then(() => self.skipWaiting())
  );
});

// ── 2. Activate Event: Clean Up Outdated Caches ──────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log('[SW] Purging outdated cache:', cache);
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// ── 3. Fetch Event: Network-First for App Shell, Cache Fallback Offline ───
self.addEventListener('fetch', (event) => {
  // Only handle GET requests; skip non-HTTP schemes and mutation calls
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  // Let real-time external Supabase API / Storage requests go straight to network
  if (requestUrl.hostname.includes('supabase.co') || requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('index.html') || caches.match('inventory.html');
          }
        });
      })
  );
});
