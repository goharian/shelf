// Posters of the franchise titles: films and series from TMDB, games from IGDB. A daily job (tools/fetch-posters.mjs) puts the
// addresses in one public file, because those sources need a key. Until it answers, or without it, a title shows the poster from franchise-lists.js.

import { FRANCHISES } from './franchise-lists.js';

const URL_ = 'https://raw.githubusercontent.com/goharian/shelf/data/posters.json';
const CACHE_KEY = 'shelf.worldPosters.v1';
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const ALLOWED = /^https:\/\/(image\.tmdb\.org|images\.igdb\.com)\/[\w./-]+$/;

export const posterId = (world, title) => `${world.id}/${title.id}`;

/** Put the addresses on the titles. True when something changed. */
export function applyPosters(posters, worlds = FRANCHISES) {
  let changed = false;
  for (const w of worlds) {
    for (const t of w.titles) {
      const url = posters?.[posterId(w, t)];
      if (typeof url !== 'string' || !ALLOWED.test(url) || url === t.poster) continue;
      t.poster = url; changed = true;
    }
  }
  return changed;
}

let loading = null;
/** Once a day at most. Resolves to true when the page should be drawn again. */
export function loadWorldPosters() {
  loading ??= (async () => {
    let saved = null;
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
