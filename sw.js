// Service worker: opens the site at once from a saved copy, also without a connection.
//  - The site's own files and fonts: saved copy first. After the page is up, one request checks for a new
//    deploy; its files are fetched together and replace the saved ones only when all of them arrived.
//    The page then refreshes, or offers to. It also asks for a check when an app left open comes back to the
//    screen, which is not a page load. On localhost: network first, so edits show up.
//  - Poster images: saved copy first. Very large ones (some are 3000 pixels tall) are saved scaled down.
//  - Everything else (GitHub sync, poster searches) is never touched or stored.

const SHELL = 'shelf-shell-v2';
const POSTERS = 'shelf-posters-v1';
const MAX_POSTERS = 600;
const POSTER_WIDTH = 640; // enough for the largest poster on a sharp screen
const POSTER_BYTES = 200 * 1024; // smaller files stay as they are
const CHECK_MS = 3000; // the check for a new version waits until the page is up
const DEV = ['localhost', '127.0.0.1'].includes(self.location.hostname);
const FONT_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);
const noCors = new Set(); // image hosts that refuse CORS: loaded normally, not stored

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const urls = ['./', 'manifest.webmanifest', 'icons/icon-192.png'];
    // Coming from an earlier version of this worker: the same files are needed here.
    for (const key of await caches.keys()) if (key.startsWith('shelf-shell-') && key !== SHELL) urls.push(...(await (await caches.open(key)).keys()).map((r) => r.url));
    await save(urls);
    // A new worker may be here to fix the old one's updates: bring the site up to date now, not on a later visit.
    if (!DEV) await checkForUpdate();
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('shelf-') && key !== SHELL && key !== POSTERS) await caches.delete(key);
    await self.clients.claim();
  })());
});

const isShell = (url) => (url.origin === self.location.origin && url.href.startsWith(self.registration.scope)) || FONT_HOSTS.has(url.hostname);

/** Straight from the server, not from the browser's own ten-minute copy. */
async function fresh(url) {
  const res = await fetch(new Request(url, { mode: 'cors', credentials: 'omit', cache: 'no-cache' }));
  if (!res.ok) return res;
  // Without this the browser may reuse a file from its memory after an update, and mix two versions of the site.
  const headers = new Headers(res.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(res.body, { status: res.status, headers });
}

async function save(urls) {
  const cache = await caches.open(SHELL);
  await Promise.all([...new Set(urls)].map(async (u) => {
    if (await cache.match(u)) return;
    try { const res = await fresh(u); if (res.ok) await cache.put(u, res); } catch { /* next load will retry */ }
  }));
}

// The first visit loads its files before this worker is in control, so the page sends their list.
self.addEventListener('message', (e) => {
  if (e.data?.type === 'precache') e.waitUntil(save(e.data.urls.filter((u) => isShell(new URL(u)))));
  // `saved`: the time of the deploy a page load would get now; the page compares it with its own.
  if (e.data?.type === 'check') {
    e.waitUntil((async () => {
      const ok = await checkForUpdate();
      e.ports[0]?.postMessage({ ok, saved: stamp(await (await caches.open(SHELL)).match('./')) });
    })());
  }
});

async function shell(request, key) {
  const cache = await caches.open(SHELL);
  const saved = await cache.match(key);
  if (saved && !DEV) return saved;
  try {
    const res = await fresh(request.url);
    if (res.ok) await cache.put(key, res.clone());
    return res;
  } catch {
    return saved ?? Response.error();
  }
}

const stamp = (res) => res?.headers.get('last-modified'); // GitHub Pages: the time of the deploy
// The files of one deploy are written over a few seconds, so their times differ a little.
const DEPLOY_MS = 30 * 1000;
const sameDeploy = (res, time) => Math.abs(Date.parse(stamp(res)) - Date.parse(time)) <= DEPLOY_MS;
let checking = null;
/** True when the server answered and the saved copy is up to date with it. */
const checkForUpdate = () => (checking ??= lookForUpdate().finally(() => { checking = null; }));
async function lookForUpdate() {
  try {
    const cache = await caches.open(SHELL);
    const page = await fresh('./');
    const now = stamp(page);
    if (!now) return false;
    // Files that are new in this deploy are not saved yet, but the page lists them.
    const listed = [...(await page.text()).matchAll(/href="((?:js|css)\/[^"]+)"/g)].map((m) => new URL(m[1], self.registration.scope).href);
    const own = [...new Set([...(await cache.keys()).map((r) => r.url).filter((u) => u.startsWith(self.registration.scope)), ...listed])];
    const old = await Promise.all(own.map((u) => cache.match(u)));
    if (old.every((r) => sameDeploy(r, now))) return true;
    const files = await Promise.all(own.map((u) => fresh(u)));
    // Halfway through a deploy: keep the old set whole and try again next time.
    if (files.some((r) => r.status !== 404 && (!r.ok || !sameDeploy(r, now)))) return false;
    const same = await Promise.all(files.map(async (r, i) => !old[i] || (r.ok && (await r.clone().text()) === (await old[i].text()))));
    await Promise.all(files.map((r, i) => (r.ok ? cache.put(own[i], r) : cache.delete(own[i]))));
    if (same.every(Boolean)) return true;
    for (const client of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) client.postMessage({ type: 'updated' });
    return true;
  } catch { return false; /* no connection: next time */ }
}

let resizing = Promise.resolve(); // one at a time: a large poster takes tens of megabytes while it is open
const sized = new Set(); // already looked at since this worker started
/** Replaces a saved poster with a smaller version of itself. */
function shrink(url) {
  if (sized.has(url) || typeof OffscreenCanvas === 'undefined') return Promise.resolve();
  sized.add(url);
  resizing = resizing.then(async () => {
    const cache = await caches.open(POSTERS);
    const saved = await cache.match(url);
    if (!saved || saved.type === 'opaque' || saved.headers.has('x-shelf-width')) return;
    const blob = await saved.blob();
    if (blob.size < POSTER_BYTES) return;
    const img = await createImageBitmap(blob);
    const k = Math.min(1, POSTER_WIDTH / img.width);
    const canvas = new OffscreenCanvas(Math.round(img.width * k), Math.round(img.height * k));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    let out = await canvas.convertToBlob({ type: 'image/webp', quality: 0.86 });
    if (out.type !== 'image/webp') out = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 }); // Safari
    if (out.size < blob.size) await cache.put(url, new Response(out, { headers: { 'content-type': out.type, 'x-shelf-width': String(canvas.width) } }));
  }).catch(() => {});
  return resizing;
}

async function posterImage(event) {
  const { url } = event.request;
  const { hostname } = new URL(url);
  const cache = await caches.open(POSTERS);
  const hit = await cache.match(url);
  if (hit) { event.waitUntil(shrink(url)); return hit; }
  if (!noCors.has(hostname)) {
    try {
      const res = await fetch(url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(cache.put(url, copy).then(async () => {
          const keys = await cache.keys();
          for (const k of keys.slice(0, Math.max(0, keys.length - MAX_POSTERS))) await cache.delete(k);
          await shrink(url);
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
    if (path !== '' && path !== 'index.html') return;
    e.respondWith(shell(request, './'));
    if (!DEV) e.waitUntil(new Promise((r) => { setTimeout(r, CHECK_MS); }).then(checkForUpdate));
  } else if (isShell(url)) e.respondWith(shell(request, request.url));
  else if (request.destination === 'image' && url.protocol === 'https:') e.respondWith(posterImage(e));
});
