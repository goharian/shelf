// Poster / cover-art lookup using free, key-less public APIs:
//   games                          → IGDB covers, from a weekly list (Wikipedia fallback), see games.js
//   movies, Star Wars films        → Wikipedia page images
//   TV series, Star Wars series    → TVmaze (Wikipedia fallback)
//   books                          → Open Library covers (Wikipedia fallback)
//   albums, podcasts               → see covers.js
//
// Lookups run automatically the first time an item is shown, and again whenever its title changes.
// Automatic results are saved with the app's data (`state.media`), so they are synced and backed up and
// never looked up twice. A user-chosen poster is stored on the
// item itself (`poster`: null = automatic, 'none' = no poster, or an image URL).

import { posterKey, readMedia } from './media.js';
import { splitName } from './wiki.js';
import { albumSources, fromGpodderSite, podcastSources } from './covers.js';
import { gameCovers, upgradeCovers } from './games.js';

const LEGACY_CACHE_KEY = 'shelf.posters.v1';
const CONCURRENCY = 3;

export const SQUARE_CATEGORIES = new Set(['albums', 'podcasts']);
export const NO_LOOKUP_CATEGORIES = new Set();
export const posterShape = (category) => (SQUARE_CATEGORIES.has(category) ? 'square' : 'portrait');

// Results live in the app's data (state.media, see media.js), so a poster is looked up once for all devices.
let store = null;
const failed = new Set(); // lookups that failed this session (no connection): not saved, retried when back online
const inflight = new Map();

export function connectPosters(appStore) {
  store = appStore;
  globalThis.addEventListener?.('online', () => failed.clear());
  // Move results saved by earlier versions, which kept them outside the app's data.
  try {
    const old = JSON.parse(localStorage.getItem(LEGACY_CACHE_KEY));
    if (old) store.importMedia({ posters: old });
    localStorage.removeItem(LEGACY_CACHE_KEY);
  } catch { /* nothing to move */ }
}

/**
 * Synchronous resolution for rendering.
 * Returns a URL, null (definitely no poster), or undefined (unknown — needs lookup).
 */
export function resolvePoster(entity) {
  if (entity.poster === 'none') return null;
  if (entity.poster) return swapped.get(entity.poster) ?? entity.poster;
  if (NO_LOOKUP_CATEGORIES.has(entity.category)) return null;
  const key = posterKey(entity);
  const hit = readMedia(store?.getState().media, 'posters', key);
  if (hit) return hit.u;
  return failed.has(key) ? null : undefined;
}

const swapped = new Map(); // address that didn't load → what is shown instead, until the page is closed
/** Another picture for a podcast whose saved one is at gpodder.net and doesn't load. Null when there is none. */
export function replacePoster(entity, bad) {
  if (entity.category !== 'podcasts' || !fromGpodderSite(bad)) return Promise.resolve(null);
  if (swapped.has(bad)) return Promise.resolve(swapped.get(bad));
  if (inflight.has(bad)) return inflight.get(bad);
  const p = (async () => {
    const url = await findFirst(entity).catch(() => null);
    if (!url || url === bad) return null;
    swapped.set(bad, url);
    const key = posterKey(entity);
    if (readMedia(store?.getState().media, 'posters', key)?.u === bad) store.putMedia('posters', key, { u: url, t: Date.now() });
    return url;
  })().finally(() => inflight.delete(bad));
  inflight.set(bad, p);
  return p;
}

/** Games from before the IGDB covers get theirs, quietly in the background. */
export const upgradeGamePosters = () => upgradeCovers(store, { resolve: resolvePoster, save: (e, u) => store.putMedia('posters', posterKey(e), { u, t: Date.now() }) });

/**
 * The same picture, larger, for the page of one item. Null when the source has only the one size.
 * Lists keep the small one, which is enough there.
 */
export function largePoster(url) {
  const [, igdb] = String(url ?? '').match(/^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_\w+\/(\w+)\.\w+$/) ?? [];
  if (igdb) return `https://images.igdb.com/igdb/image/upload/t_1080p/${igdb}.jpg`;
  const [, tmdb] = String(url ?? '').match(/^https:\/\/image\.tmdb\.org\/t\/p\/w(?:92|154|185|342|500)(\/[\w-]+\.\w+)$/) ?? [];
  if (tmdb) return `https://image.tmdb.org/t/p/w780${tmdb}`;
  return /^https:\/\/[\w.]*steamstatic\.com\/.*\/library_600x900\.jpg$/.test(url ?? '') ? url.replace('library_600x900.jpg', 'library_600x900_2x.jpg') : null;
}

/** Find the best automatic poster for an entity (deduplicated, rate-limited, cached). */
export function lookupPoster(entity) {
  const known = resolvePoster(entity);
  if (known !== undefined) return Promise.resolve(known);
  const key = posterKey(entity);
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    try {
      const url = await findFirst(entity);
      store?.putMedia('posters', key, { u: url, t: Date.now() });
      return url;
    } catch {
      failed.add(key);
      return null;
    }
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

/** Runs a few tasks at a time, the rest wait in line. */
function line() {
  const queue = [];
  let running = 0;
  const pump = () => {
    while (running < CONCURRENCY && queue.length) {
      const { task, resolve, reject } = queue.shift();
      running += 1;
      task().then(resolve, reject).finally(() => { running -= 1; pump(); });
    }
  };
  return (task) => new Promise((resolve, reject) => { queue.push({ task, resolve, reject }); pump(); });
}
const schedule = line();
const scheduleSlow = line();

/** The best picture, or null. The slow sources have a line of their own, so nothing else waits for them. */
async function findFirst(entity) {
  const first = async (part) => (await searchPosters(entity, 1, part))[0]?.url ?? null;
  if (!SQUARE_CATEGORIES.has(entity.category)) return schedule(() => first());
  let error = null;
  const quick = await schedule(() => first('quick')).catch((err) => { error = err; return null; });
  const url = quick ?? await scheduleSlow(() => first('slow'));
  if (!url && error) throw error;
  return url;
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------
async function getJSON(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function wikipedia(query, limit) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*'
    + `&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${Math.max(limit + 2, 5)}`
    + '&prop=pageimages&piprop=thumbnail&pithumbsize=500&pilicense=any';
  const j = await getJSON(url);
  return Object.values(j.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .filter((p) => p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source))
    .map((p) => ({ url: p.thumbnail.source.split('?')[0], label: p.title, source: 'Wikipedia' }));
}

/** Exact article lookup, trying title variants in order: "X (2018 video game)", "X (video game)", "X". */
async function wikipediaExact(main, kind) {
  const m = main.match(/^(.*?)\s*\((\d{4})\)$/);
  const base = (m ? m[1] : main).replace(/\s*\((film|series|movie)\)$/i, '').trim();
  const variants = [...(m ? [`${base} (${m[2]} ${kind})`] : []), `${base} (${kind})`, base];
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1'
    + '&prop=pageimages|pageprops&ppprop=disambiguation&piprop=thumbnail&pithumbsize=500&pilicense=any'
    + `&titles=${encodeURIComponent(variants.join('|'))}`;
  const j = await getJSON(url);
  const q = j.query ?? {};
  const follow = (t) => {
    const n = q.normalized?.find((x) => x.from === t); if (n) t = n.to;
    const r = q.redirects?.find((x) => x.from === t); if (r) t = r.to;
    return t;
  };
  const pages = Object.values(q.pages ?? {});
  for (const v of variants) {
    const p = pages.find((x) => x.title === follow(v));
    if (p && p.missing === undefined && !p.pageprops && p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source)) {
      return [{ url: p.thumbnail.source.split('?')[0], label: p.title, source: 'Wikipedia' }];
    }
  }
  return [];
}

/** A name in Hebrew → the English article about it ("איש הפלדה" → "Man of Steel (film)"), through Hebrew Wikipedia. */
async function englishTitle(name, kind) {
  if (!/[\u05d0-\u05ea]/.test(name)) return null;
  const j = await getJSON('https://he.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6'
    + `&gsrsearch=${encodeURIComponent(`${name} ${kind}`)}&prop=langlinks&lllang=en&lllimit=20`);
  const bare = (s) => s.replace(/\s*\([^()]*\)$/, '').trim().replace(/^ה/, ''); // מטריקס is המטריקס there
  const same = Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index).filter((p) => p.langlinks?.[0] && !p.title.includes('(פירושונים)') && bare(p.title) === bare(name));
  // Of the pages with this name, the one about a film (series, book) before the one about the character.
  return (same.find((p) => p.title.includes(`(${kind}`)) ?? same[0])?.langlinks[0]['*'] ?? null;
}

/** The picture found under the English name of something written in Hebrew. */
async function viaHebrew(name, kind, search) {
  const en = await englishTitle(name, kind);
  return en ? search(en) : [];
}

async function pageImage(title) {
  const j = await getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&pilicense=any&titles=${encodeURIComponent(title)}`);
  return Object.values(j.query?.pages ?? {}).filter((p) => p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source))
    .map((p) => ({ url: p.thumbnail.source.split('?')[0], label: p.title, source: 'Wikipedia' }));
}
const bareName = (s) => s.replace(/\s*\([^()]*\)$/, '');

async function tvmaze(query) {
  const j = await getJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(query)}`);
  return j.filter((x) => x.show?.image)
    .map((x) => ({
      url: x.show.image.original || x.show.image.medium,
      label: `${x.show.name}${x.show.premiered ? ` (${x.show.premiered.slice(0, 4)})` : ''}`,
      source: 'TVmaze',
    }));
}

async function openLibrary(title, author) {
  const params = new URLSearchParams({ title, limit: '12', fields: 'title,author_name,cover_i' });
  if (author) params.set('author', author);
  const j = await getJSON(`https://openlibrary.org/search.json?${params}`);
  return (j.docs ?? []).filter((d) => d.cover_i)
    .map((d) => ({
      url: `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`,
      label: `${d.title}${d.author_name?.[0] ? ` · ${d.author_name[0]}` : ''}`,
      source: 'Open Library',
    }));
}

/** Split "Title – Author" and drop parenthetical hints such as "(Film)". */
function parseTitle(title) {
  const [main, extra] = splitName(title);
  return { main, extra };
}

/**
 * Run sources in order until `limit` candidates are collected (limit 1 = first hit wins).
 * Throws if nothing was found and a source failed, so "no connection" isn't mistaken for "no poster".
 */
async function collect(limit, ...tasks) {
  const out = [];
  let error = null;
  for (const task of tasks) {
    try { out.push(...(await task())); } catch (err) { error = err; /* try next source */ }
    if (out.length >= limit) break;
  }
  if (!out.length && error) throw error;
  return out;
}

/** Return up to `limit` poster candidates for an entity, best match first. */
export async function searchPosters({ category, title, format }, limit = 8, part = 'all') {
  // Of the sources of albums and podcasts, the first ones are quick and the others are slow.
  const only = (sources, quick) => (part === 'quick' ? sources.slice(0, quick) : part === 'slow' ? sources.slice(quick) : sources);
  // Star Wars titles contain " – " as part of the name ("Episode IV – A New Hope"), so don't split them.
  const { main, extra } = category === 'starwars' ? { main: String(title).trim(), extra: '' } : parseTitle(title);
  if (!main || NO_LOOKUP_CATEGORIES.has(category)) return [];
  const plain = main.replace(/\s*\((film|series|movie)\)/i, '').replace(/[()]/g, '').trim();
  let list = [];
  const L = limit;
  switch (category) {
    case 'games':
      list = await collect(L, () => gameCovers(main), () => viaHebrew(main, 'משחק', async (en) => { const own = await gameCovers(en).catch(() => []); return own.length ? own : pageImage(en); }), () => wikipediaExact(main, 'video game'), () => wikipedia(`${plain} video game`, L));
      break;
    case 'movies':
      list = await collect(L, () => viaHebrew(main, 'סרט', pageImage), () => wikipediaExact(main, 'film'), () => wikipedia(`${plain} film`, L));
      break;
    case 'tv':
      list = await collect(L, () => viaHebrew(main, 'סדרת טלוויזיה', (en) => tvmaze(bareName(en))), () => tvmaze(plain), () => wikipediaExact(main, 'TV series'), () => wikipedia(`${plain} TV series`, L));
      break;
    case 'books':
      list = await collect(L, () => openLibrary(plain, extra), () => viaHebrew(main, 'ספר', (en) => openLibrary(bareName(en))), () => wikipediaExact(main, 'novel'), () => openLibrary(plain), () => wikipedia(`${plain} novel`, L));
      break;
    case 'albums':
      list = await collect(L, ...only(albumSources(plain, extra, L), 2));
      break;
    case 'podcasts':
      list = await collect(L, ...only(podcastSources(plain, L), 1));
      break;
    case 'starwars':
      list = format === 'series'
        ? await collect(L, () => tvmaze(plain), () => wikipediaExact(main, 'TV series'), () => wikipedia(`${plain} TV series`, L))
        : await collect(L, () => wikipediaExact(main, 'film'), () => wikipedia(`${plain} film`, L));
      break;
    default:
      list = await collect(L, () => wikipedia(plain, L));
  }
  const seen = new Set();
  return list.filter((c) => !seen.has(c.url) && seen.add(c.url)).slice(0, limit);
}
