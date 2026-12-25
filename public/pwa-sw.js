/* eslint-disable no-restricted-globals */
/**
 * PixelDrop Dedicated PWA Service Worker (/pwa-sw.js)
 * Keeps Monetag's /sw.js untouched in /public/sw.js.
 *
 * Strategy:
 * - Network-only (never cache errors): /api/*, /version.json, third-party ad scripts
 * - Network-first with cached shell fallback: HTML navigations
 * - Stale-while-revalidate / Cache-first: same-origin static assets & PNG icons
 */

const CACHE_VERSION = 'pixeldrop-pwa-v3';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/favicon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
];

const BYPASS_HOSTS = [
  'pagead2.googlesyndication.com',
  'googleads.g.doubleclick.net',
  'n6wxm.com',
  '3nbf4.com',
  'uplcm.com',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('pixeldrop-pwa-') && key !== STATIC_CACHE && key !== RUNTIME_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept non-HTTP(S) schemes or ad/analytics networks
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  if (BYPASS_HOSTS.some((host) => url.hostname.endsWith(host))) return;

  // Never cache dynamic wallpaper API responses, version manifest, APK downloads, or Vite dev/source modules
  if (url.origin === self.location.origin) {
    if (
      url.pathname.startsWith('/api/') ||
      url.pathname.startsWith('/src/') ||
      url.pathname.startsWith('/@') ||
      url.pathname.startsWith('/node_modules/') ||
      url.pathname === '/version.json' ||
      url.pathname === '/sw.js' ||
      url.pathname.endsWith('.apk') ||
      url.pathname.endsWith('.ts') ||
      url.pathname.endsWith('.tsx')
    ) {
      return;
    }
  }

  // Network-first for HTML page navigations with clean offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put('/', copy)).catch(() => undefined);
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match('/');
          if (cached) return cached;
          return new Response(
            `<!doctype html><html lang="fr"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><meta name="theme-color" content="#140e09"/><title>PixelDrop — Hors ligne</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#140e09;color:#f5ead6;font-family:system-ui,-apple-system,sans-serif;text-align:center;padding:24px}.card{max-width:340px;background:#1d150e;border:1px solid #3c2b1c;border-radius:16px;padding:24px}h1{font-size:20px;margin:0 0 8px}p{font-size:13px;color:#b59d7d;line-height:1.5;margin:0 0 18px}button{background:#d49a3a;color:#140e09;border:0;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer}</style></head><body><div class="card"><h1>PixelDrop hors ligne</h1><p>Vérifiez votre connexion internet puis réessayez pour charger de nouveaux fonds d'écran 4K.</p><button onclick="location.reload()">Réessayer</button></div></body></html>`,
            {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }
          );
        })
    );
    return;
  }

  // Same-origin static assets: only stale-while-revalidate immutable bundles/icons/images
  if (url.origin === self.location.origin) {
    const isStaticAsset =
      url.pathname.startsWith('/assets/') ||
      /\.(png|jpg|jpeg|webp|svg|ico|woff2?|ttf|css)$/i.test(url.pathname);
    if (!isStaticAsset) {
      return;
    }
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === 'basic') {
              const copy = response.clone();
              caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy)).catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
