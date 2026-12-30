// What was found online for the items: automatic poster links and series episode counts.
// Part of the saved data (`state.media`), so it is synced and backed up instead of being fetched again.
//   posters: { [posterKey]: { u: url | null, v: check, t: time } }   u = null: looked up, nothing found; v: see POSTER_CHECK
//   lengths: { [posterKey]: { n: film or game minutes / book pages | null, t } }
//   shows:   { [showKey]: { name, year, season, total, seasons, runtime, next, t } | { miss: true, t } }
//            next = the coming (or just released) season { s, d, id }, or null
//   tracks:  { [posterKey]: { list: [[song, seconds]], t } }     albums only; an empty list = nothing found
//   facts:   { [posterKey]: { r: came out, g: genres, by: makers, p: pages, in: series, l: label, e: episodes, z: last episode, la: language, t } }
//            books, albums and podcasts; see facts.js. Only what is known; nothing but t = nothing found
//   about:   { [posterKey]: { text: summary | '', url, src, t } }
// Pure functions, no I/O.

import { FRANCHISES } from './franchise-lists.js';
import { cleanDetails } from './title-details.js';

const MISS_RETRY_MS = 3 * 24 * 60 * 60 * 1000; // look again for things that weren't found after 3 days

/** Posters without this number were found when the kind of the article was not checked, so they may be of something else. */
export const POSTER_CHECK = 2;

const lower = (s) => String(s ?? '').trim().toLowerCase();
export const posterKey = ({ category, title, format }) => `${category}|${format ?? ''}|${lower(title)}`;
export const showKey = lower;

const count = (n) => (Number.isInteger(n) && n >= 0 && n <= 99999 ? n : null);
const nextSeason = (n) => (n && count(n.s) > 1 && /^\d{4}-\d{2}-\d{2}$/.test(n.d) ? { s: n.s, d: n.d, id: count(n.id) ?? 0 } : null);
const NORMALIZE = {
  posters(raw) {
    const u = typeof raw.u === 'string' && raw.u.length <= 2000 && /^https?:\/\/\S+$/i.test(raw.u) ? raw.u : null;
    return { u, ...(raw.v === POSTER_CHECK ? { v: raw.v } : {}), t: raw.t };
  },
  lengths: (raw) => ({ n: count(raw.n) || null, t: raw.t }),
  tracks: (raw) => ({ list: (Array.isArray(raw.list) ? raw.list : []).slice(0, 300).filter((x) => Array.isArray(x) && x[0]).map(([name, s]) => [String(name).slice(0, 200), count(s) ?? 0]), t: raw.t }),
  facts(raw) {
    const d = cleanDetails(raw);
    const all = { r: d.released, g: d.genres, by: d.by, p: d.pages, in: d.series, l: d.label, e: d.episodes, z: d.latest, la: d.language };
    return { ...Object.fromEntries(Object.entries(all).filter(([, v]) => (Array.isArray(v) ? v.length : v))), t: raw.t };
  },
  about(raw) {
    const text = typeof raw.text === 'string' ? raw.text.slice(0, 1000) : '';
    const url = /^https:\/\/[^\s"<>]+$/i.test(raw.url ?? '') ? raw.url.slice(0, 1000) : null;
    return { text, url, src: String(raw.src ?? '').slice(0, 40), ...(raw.v === 2 || raw.v === 3 ? { v: raw.v } : {}), t: raw.t };
  },
  shows(raw) {
    const total = count(raw.total);
    if (raw.miss || !total) return { miss: true, t: raw.t };
    const seasons = Array.isArray(raw.seasons) ? raw.seasons.slice(0, 100).map((n) => count(n) ?? 0) : null;
    return { name: String(raw.name ?? '').slice(0, 300), year: String(raw.year ?? '').slice(0, 4), season: count(raw.season), total, seasons, runtime: count(raw.runtime), ...(raw.next === undefined ? {} : { next: nextSeason(raw.next) }), t: raw.t };
  },
};
const KINDS = Object.keys(NORMALIZE);
const isMiss = (kind, e) => (kind === 'posters' ? !e.u : kind === 'lengths' ? !e.n : kind === 'about' ? !e.text : kind === 'tracks' ? !e.list.length : kind === 'facts' ? Object.keys(e).length < 2 : Boolean(e.miss));

// Covers saved by earlier versions from iTunes, whose terms don't fit this site: looked up again elsewhere.
export const retiredPoster = (url) => /^https?:\/\/[^/]*mzstatic\.com\//i.test(url ?? '');

export function normalizeEntry(kind, raw) {
  if (kind === 'posters' && retiredPoster(raw?.u)) return null;
  return raw && typeof raw === 'object' && Number.isFinite(raw.t) ? NORMALIZE[kind](raw) : null;
}

const worldKeys = FRANCHISES.flatMap((w) => w.titles.map(posterKey)); // shown on their page before they are in the list

/** Clean copy that keeps only entries belonging to an existing item (keys sorted, so it compares stably). */
export function normalizeMedia(raw, { items, starWars }) {
  const all = [...items, ...starWars.map((t) => ({ ...t, category: 'starwars' }))];
  const isSeries = (i) => i.category === 'tv' || i.format === 'series';
  const wanted = {
    posters: new Set([...all.map(posterKey), ...worldKeys]),
    lengths: new Set(all.filter((i) => ['books', 'movies', 'games', 'starwars'].includes(i.category) && !isSeries(i)).map(posterKey)),
    tracks: new Set(all.filter((i) => i.category === 'albums').map(posterKey)),
    facts: new Set(all.filter((i) => ['books', 'albums', 'podcasts'].includes(i.category)).map(posterKey)),
    about: new Set(all.map(posterKey)),
    shows: new Set(all.filter(isSeries).map((i) => showKey(i.title))),
  };
  const out = {};
  for (const kind of KINDS) {
    out[kind] = {};
    for (const key of [...wanted[kind]].sort()) {
      const entry = Object.hasOwn(raw?.[kind] ?? {}, key) ? normalizeEntry(kind, raw[kind][key]) : null;
      // Found by the name alone, so often someone else's album or book of that name.
      if (kind === 'about' && ((key.startsWith('albums|') && !entry?.v) || (key.startsWith('books|') && entry?.v !== 3))) continue;
      if (entry) out[kind][key] = entry;
    }
  }
  return out;
}

/** Same result whichever side is called local: a find beats a miss, then the newer one wins. */
function better(kind, a, b) {
  if (!a || !b) return a ?? b;
  // Also "nothing found" beats a picture from before the check, or a wrong one would come back from the other device.
  if (kind === 'posters' && a.v !== b.v) return a.v === POSTER_CHECK ? a : b;
  if (isMiss(kind, a) !== isMiss(kind, b)) return isMiss(kind, a) ? b : a;
  if (kind === 'shows' && (a.runtime == null) !== (b.runtime == null)) return a.runtime == null ? b : a; // saved by an older version
  if (a.t !== b.t) return a.t > b.t ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

export function mergeMedia(a, b) {
  const out = {};
  for (const kind of KINDS) {
    out[kind] = { ...a?.[kind] };
    for (const [key, entry] of Object.entries(b?.[kind] ?? {})) out[kind][key] = better(kind, out[kind][key], entry);
  }
  return out;
}

/** The saved entry, or undefined when it has to be looked up. */
export function readMedia(media, kind, key) {
  const e = Object.hasOwn(media?.[kind] ?? {}, key) ? media[kind][key] : undefined;
  return e && isMiss(kind, e) && Date.now() - e.t > MISS_RETRY_MS ? undefined : e;
}
