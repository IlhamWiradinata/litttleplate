/* LittlePlate service worker — ubah VERSION setiap rilis agar cache lama dibersihkan */
const VERSION = 'lp-v1';
const SHELL_CACHE = `${VERSION}-shell`;
const RUNTIME_CACHE = `${VERSION}-runtime`;

const SHELL = ['/', '/index.html', '/styles.css', '/app.js', '/manifest.json', '/icons/icon-192.png', '/icons/icon-512.png'];
const CDN_PRECACHE = [
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2',
];
const CDN_HOSTS = ['cdn.tailwindcss.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await shell.addAll(SHELL);
    // CDN: best-effort (respons opaque tetap bisa dipakai offline)
    const rt = await caches.open(RUNTIME_CACHE);
    await Promise.all(CDN_PRECACHE.map((u) => fetch(new Request(u, { mode: 'no-cors' })).then((r) => rt.put(u, r)).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  const fetching = fetch(request).then((res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone()); return res; }).catch(() => hit);
  return hit || fetching;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Data Supabase & API lain: selalu langsung ke jaringan (jangan di-cache)
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('anthropic.com')) return;

  // Halaman (navigasi): jaringan dulu, jika offline pakai index.html dari cache
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, SHELL_CACHE).catch(() => caches.match('/index.html')));
    return;
  }

  // File aplikasi sendiri: jaringan dulu supaya update langsung terlihat
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(req, SHELL_CACHE));
    return;
  }

  // Library CDN & font: cache dulu, perbarui di latar belakang
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(req, RUNTIME_CACHE));
  }
});
