// Poster / cover-art lookup using free, key-less public APIs:
//   games, movies, Star Wars films → Wikipedia page images
//   TV series, Star Wars series    → TVmaze (Wikipedia fallback)
//   books                          → Open Library covers (Wikipedia fallback)
//   albums, podcasts               → iTunes Search
//   experiences                    → Wikimedia Commons photos (Hebrew keyword → English query),
//                                    Hebrew Wikipedia fallback for named places/events
//
// Lookups run automatically the first time an item is shown, and again whenever its title changes.
// Automatic results are saved with the app's data (`state.media`), so they are synced and backed up and
// never looked up twice. A user-chosen poster is stored on the
// item itself (`poster`: null = automatic, 'none' = no poster, or an image URL).

import { posterKey, readMedia } from './media.js';

const LEGACY_CACHE_KEY = 'shelf.posters.v1';
const CONCURRENCY = 3;

export const SQUARE_CATEGORIES = new Set(['albums', 'podcasts']);
export const LANDSCAPE_CATEGORIES = new Set(['experiences']);
export const NO_LOOKUP_CATEGORIES = new Set();
export const posterShape = (category) =>
  (SQUARE_CATEGORIES.has(category) ? 'square' : LANDSCAPE_CATEGORIES.has(category) ? 'landscape' : 'portrait');

// Experiences are free-form Hebrew phrases ("ללכת להופעה חיה"), so map common words to an
// English photo search. Extend freely: [pattern, Commons query].
const EXPERIENCE_KEYWORDS = [
  [/IMAX|איימקס/i, 'IMAX theatre screen'],
  [/קולנוע|סרט/, 'cinema auditorium'],
  [/סטנד.?אפ|קומדי/, 'stand-up comedy show'],
  [/מחזמר/, 'musical theatre stage'],
  [/אופרה/, 'opera house performance'],
  [/בלט/, 'ballet performance stage'],
  [/תיאטרון|הצגה|הצגת/, 'theatre stage audience'],
  [/פסטיבל/, 'music festival crowd'],
  [/הופעה|קונצרט|הופעת/, 'concert crowd stage lights'],
  [/משחק לוח|משחקי לוח|משחק קופסה/, 'board game table'],
  [/חדר בריחה/, 'escape room'],
  [/מוזיאון|תערוכה|גלריה/, 'art museum gallery visitors'],
  [/גן חיות|ספארי/, 'zoo animals'],
  [/פארק שעשועים|לונה פארק|רכבת הרים/, 'amusement park roller coaster'],
  [/כדורגל/, 'football stadium crowd'],
  [/כדורסל/, 'basketball arena game'],
  [/צלילה|שנורקל/, 'scuba diving coral reef'],
  [/סקי|שלג/, 'skiing mountain snow'],
  [/קמפינג|אוהל/, 'camping tent night'],
  [/כוכבים|מצפה/, 'night sky stars milky way'],
  [/כדור פורח|בלון/, 'hot air balloons sky'],
  [/מפל/, 'waterfall'],
  [/מערה/, 'cave interior'],
  [/מדבר/, 'desert dunes'],
  [/חוף|(^|\s)ים(\s|$)/, 'beach sunset'],
  [/טיול|מסלול|(^|\s)הר(\s|$)/, 'hiking trail mountains'],
  [/יקב|יין/, 'vineyard winery'],
  [/מסעדה|ארוחה|שף/, 'restaurant fine dining'],
  [/בישול|סדנ/, 'cooking class kitchen'],
  [/ריקוד|לרקוד/, 'dance floor'],
  [/קיאק|שיט|סירה/, 'kayaking river'],
  [/אופניים/, 'cycling road'],
  [/טיסה|לטוס|חו"ל/, 'airplane window clouds'],
  [/רכבת/, 'scenic train journey'],
  [/ספא|עיסוי/, 'spa relaxation'],
  [/שקיעה|זריחה/, 'sunset landscape'],
];

/** "ללכת להופעה חיה" → "הופעה חיה": drop the leading infinitive and a prefix preposition. */
function hebrewCore(title) {
  let words = String(title).trim().split(/\s+/);
  if (words.length > 1 && /^ל[א-ת]{2,}$/.test(words[0])) words = words.slice(1);
  if (words[0] && /^[לב][א-ת]{3,}$/.test(words[0])) words[0] = words[0].slice(1);
  return words.join(' ').split(/\s+או\s+/)[0].replace(/\s+(חדש|חדשה|חדשים)$/, '').trim();
}

// Results live in the app's data (state.media, see media.js), so a poster is looked up once for all devices.
let store = null;
const failed = new Set(); // lookups that failed this session (no connection): not saved, retried when back online
const inflight = new Map();
const queue = [];
let running = 0;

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
  if (entity.poster) return entity.poster;
  if (NO_LOOKUP_CATEGORIES.has(entity.category)) return null;
  const key = posterKey(entity);
  const hit = readMedia(store?.getState().media, 'posters', key);
  if (hit) return hit.u;
  return failed.has(key) ? null : undefined;
}

/** Find the best automatic poster for an entity (deduplicated, rate-limited, cached). */
export function lookupPoster(entity) {
  const known = resolvePoster(entity);
  if (known !== undefined) return Promise.resolve(known);
  const key = posterKey(entity);
  if (inflight.has(key)) return inflight.get(key);
  const p = schedule(async () => {
    try {
      const url = (await searchPosters(entity, 1))[0]?.url ?? null;
      store?.putMedia('posters', key, { u: url, t: Date.now() });
      return url;
    } catch {
      failed.add(key);
      return null;
    }
  }).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

function schedule(task) {
  return new Promise((resolve, reject) => {
    queue.push({ task, resolve, reject });
    pump();
  });
}
function pump() {
  while (running < CONCURRENCY && queue.length) {
    const { task, resolve, reject } = queue.shift();
    running++;
    task().then(resolve, reject).finally(() => { running--; pump(); });
  }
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

/** Photos from Wikimedia Commons (free-licensed), resized to 800px wide. */
async function commons(query, limit) {
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*'
    + `&generator=search&gsrnamespace=6&gsrlimit=${Math.max(limit + 4, 6)}`
    + `&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}`
    + '&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=800';
  const j = await getJSON(url);
  return Object.values(j.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .map((p) => ({ p, info: p.imageinfo?.[0] }))
    .filter(({ info }) => info?.thumburl && /jpe?g|png|webp/.test(info.mime) && info.width >= 600 && info.width >= info.height * 0.9)
    .map(({ p, info }) => ({ url: info.thumburl, label: p.title.replace(/^File:/, '').replace(/\.\w+$/, ''), source: 'Wikimedia Commons' }));
}

/** Exact Hebrew Wikipedia page (e.g. "מוזיאון ישראל"), following redirects, skipping disambiguations. */
async function wikipediaHeExact(title) {
  const url = 'https://he.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1'
    + '&prop=pageimages|pageprops&ppprop=disambiguation&piprop=thumbnail&pithumbsize=800&pilicense=any'
    + `&titles=${encodeURIComponent(title)}`;
  const j = await getJSON(url);
  return Object.values(j.query?.pages ?? {})
    .filter((p) => p.missing === undefined && !p.pageprops && p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source))
    .map((p) => ({ url: p.thumbnail.source.split('?')[0], label: p.title, source: 'ויקיפדיה' }));
}

/** Hebrew Wikipedia full-text search (good for named places, events and venues). */
async function wikipediaHe(query, limit) {
  const url = 'https://he.wikipedia.org/w/api.php?action=query&format=json&origin=*'
    + `&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=${Math.max(limit + 2, 5)}`
    + '&prop=pageimages&piprop=thumbnail&pithumbsize=800&pilicense=any';
  const j = await getJSON(url);
  return Object.values(j.query?.pages ?? {})
    .sort((a, b) => a.index - b.index)
    .filter((p) => p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source))
    .map((p) => ({ url: p.thumbnail.source.split('?')[0], label: p.title, source: 'ויקיפדיה' }));
}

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

async function itunes(term, kind) {
  const params = new URLSearchParams({ term, limit: '12' });
  if (kind === 'podcast') params.set('media', 'podcast');
  else params.set('entity', 'album');
  const j = await getJSON(`https://itunes.apple.com/search?${params}`);
  return (j.results ?? []).filter((r) => r.artworkUrl100)
    .map((r) => ({
      url: (r.artworkUrl600 || r.artworkUrl100).replace(/\/\d+x\d+bb\./, '/600x600bb.'),
      label: `${r.collectionName}${r.artistName ? ` · ${r.artistName}` : ''}`,
      source: 'iTunes',
    }));
}

/** Split "Title – Author" and drop parenthetical hints such as "(Film)". */
function parseTitle(title) {
  const [main, extra = ''] = String(title).split(/\s+[–—-]\s+/);
  return { main: main.trim(), extra: extra.trim() };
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
export async function searchPosters({ category, title, format }, limit = 8) {
  // Star Wars titles contain " – " as part of the name ("Episode IV – A New Hope"), so don't split them.
  const { main, extra } = category === 'starwars' ? { main: String(title).trim(), extra: '' } : parseTitle(title);
  if (!main || NO_LOOKUP_CATEGORIES.has(category)) return [];
  const plain = main.replace(/\s*\((film|series|movie)\)/i, '').replace(/[()]/g, '').trim();
  let list = [];
  const L = limit;
  switch (category) {
    case 'games':
      list = await collect(L, () => wikipediaExact(main, 'video game'), () => wikipedia(`${plain} video game`, L));
      break;
    case 'movies':
      list = await collect(L, () => wikipediaExact(main, 'film'), () => wikipedia(`${plain} film`, L));
      break;
    case 'tv':
      list = await collect(L, () => tvmaze(plain), () => wikipediaExact(main, 'TV series'), () => wikipedia(`${plain} TV series`, L));
      break;
    case 'books':
      list = await collect(L, () => openLibrary(plain, extra), () => wikipediaExact(main, 'novel'), () => openLibrary(plain), () => wikipedia(`${plain} novel`, L));
      break;
    case 'albums':
      list = await collect(L, () => itunes(`${plain} ${extra}`.trim(), 'album'), () => itunes(plain, 'album'));
      break;
    case 'podcasts':
      list = await collect(L, () => itunes(plain, 'podcast'));
      break;
    case 'experiences': {
      // Search with the original title so " – " inside a phrase isn't lost.
      const core = hebrewCore(title);
      const queries = EXPERIENCE_KEYWORDS.filter(([re]) => re.test(` ${title} `)).map(([, q]) => q);
      const latin = /[a-z]{3,}/i.test(title) ? [title.replace(/[^\w\s'-]/g, ' ').trim()] : [];
      // A specific named place/event wins; otherwise a mood photo for the keyword; then free search.
      const specific = core.split(/\s+/).length > 1;
      list = await collect(L,
        ...(specific ? [() => wikipediaHeExact(core)] : []),
        ...queries.slice(0, 2).map((q) => () => commons(q, L)),
        () => wikipediaHe(core, L),
        ...latin.map((q) => () => commons(q, L)));
      break;
    }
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
