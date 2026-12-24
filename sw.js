// Service worker: lets the site open without a connection.
//  - The site's own files and fonts: network first (always revalidated, so a new deploy shows up on the
//    next load), falling back to the saved copy when offline or when the network is very slow.
//  - Poster images: saved copy first.
//  - Everything else (GitHub sync, poster searches) is never touched or stored.

const SHELL = 'shelf-shell-v1';
const POSTERS = 'shelf-posters-v1';
const MAX_POSTERS = 600;
const SLOW_MS = 5000;
const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);
const noCors = new Set(); // image hosts that refuse CORS: loaded normally, not stored

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['./', 'manifest.webmanifest', 'icons/icon-192.png'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('shelf-') && key !== SHELL && key !== POSTERS) await caches.delete(key);
    await self.clients.claim();
  })());
});

const isShell = (url) => (url.origin === self.location.origin && url.href.startsWith(self.registration.scope)) || FONT_HOSTS.has(url.hostname);

// The first visit loads its files before this worker is in control, so the page sends their list.
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'precache') return;
  e.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    await Promise.all(e.data.urls.filter((u) => isShell(new URL(u))).map(async (u) => {
      if (await cache.match(u)) return;
      try { await cache.add(new Request(u, { mode: 'cors', credentials: 'omit' })); } catch { /* next load will retry */ }
    }));
  })());
});

async function shell(event, key) {
  const cache = await caches.open(SHELL);
  const network = fetch(event.request, { cache: 'no-cache' }).then(async (res) => {
    if (res.ok) await cache.put(key, res.clone());
    return res;
  });
  event.waitUntil(network.catch(() => {}));
  const saved = () => cache.match(key);
  const slow = new Promise((resolve) => { setTimeout(async () => { const hit = await saved(); if (hit) resolve(hit); }, SLOW_MS); });
  try {
    return await Promise.race([network, slow]);
  } catch {
    return (await saved()) ?? Response.error();
  }
}

async function posterImage(event) {
  const { url } = event.request;
  const { hostname } = new URL(url);
  const cache = await caches.open(POSTERS);
  const hit = await cache.match(url);
  if (hit) return hit;
  if (!noCors.has(hostname)) {
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(cache.put(url, copy).then(async () => {
          const keys = await cache.keys();
          for (const k of keys.slice(0, Math.max(0, keys.length - MAX_POSTERS))) await cache.delete(k);
        }).catch(() => {}));
      }
      return res;
    } catch { if (self.navigator.onLine) noCors.add(hostname); }
  }
  return fetch(event.request);
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate') {
    // The app is a single page; other pages in scope are left to the browser.
    const path = url.href.slice(self.registration.scope.length).split(/[?#]/)[0];
    if (path === '' || path === 'index.html') e.respondWith(shell(e, './'));
  } else if (isShell(url)) e.respondWith(shell(e, request.url));
  else if (request.destination === 'image' && url.protocol === 'https:') e.respondWith(posterImage(e));
});
