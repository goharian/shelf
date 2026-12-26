// The franchise titles at their source, films and series in TMDB and games in IGDB: the poster, the page there and the number
// of seasons. A daily job (tools/fetch-posters.mjs) puts them in one public file, because those sources need a key.
// Until it answers, or without it, a title shows the poster from franchise-lists.js and links to a search.

import { FRANCHISES } from './franchise-lists.js';

const URL_ = 'https://raw.githubusercontent.com/goharian/shelf/data/posters.json';
const CACHE_KEY = 'shelf.worldPosters.v2';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const ALLOWED = /^https:\/\/(image\.tmdb\.org|images\.igdb\.com)\/[\w./-]+$/;

const PAGE = /^https:\/\/www\.(igdb\.com\/games\/[\w-]+|themoviedb\.org\/(movie|tv)\/\d+)$/;

export const posterId = (world, title) => `${world.id}/${title.id}`;

/** Put them on the titles. True when something changed. */
export function applyPosters(posters, worlds = FRANCHISES) {
  let changed = false;
  for (const w of worlds) {
    for (const t of w.titles) {
      const { p, u, s } = posters?.[posterId(w, t)] ?? {};
      const put = (key, value, fits) => { if (fits && t[key] !== value) { t[key] = value; changed = true; } };
      put('poster', p, ALLOWED.test(p ?? ''));
      put('page', u, PAGE.test(u ?? ''));
      put('seasons', s, t.category === 'tv' && Number.isInteger(s) && s > 0 && s < 100);
    }
  }
  return changed;
}

/** Where a film, a series or a game is described: { site, url }, or null for books. */
export function sourcePage({ category, title, page }) {
  if (!['movies', 'tv', 'games'].includes(category)) return null;
  const query = encodeURIComponent(title.replace(/\s*\(\d{4}\)$/, ''));
  return category === 'games' ? { site: 'IGDB', url: page ?? `https://www.igdb.com/search?type=1&q=${query}` }
    : { site: 'TMDB', url: page ?? `https://www.themoviedb.org/search/${category === 'tv' ? 'tv' : 'movie'}?query=${query}` };
}

let loading = null;
/** Once a day at most. Resolves to true when the page should be drawn again. */
export function loadWorldPosters() {
  loading ??= (async () => {
    let saved = null;
    try { localStorage.removeItem('shelf.worldPosters.v1'); } catch { /* nothing to clean */ }
    try { saved = JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { /* fetched again */ }
    const changed = applyPosters(saved?.posters);
    if (saved && Date.now() - saved.at < MAX_AGE_MS) return changed;
    try {
      const res = await fetch(URL_, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) return changed;
      const posters = await res.json();
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), posters })); } catch { /* no room: asked again next time */ }
      return applyPosters(posters) || changed;
    } catch { return changed; }
  })();
  return loading;
}
