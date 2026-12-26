// Seasons and episode counts for a TV series, from TVmaze (free, no key). Only the title is sent.
// Each answer is saved with the app's data (state.media), so a series is looked up once for all devices.

import { readMedia, showKey } from './media.js';

const API = 'https://api.tvmaze.com';
let store = null;
const inflight = new Map();
export const connectEpisodes = (appStore) => { store = appStore; };

const SEASON_RE = /[\s–—:,-]*\(?(?:season|עונה)\s*(\d{1,2})\)?\s*$/i;
const YEAR_RE = /\s*\((\d{4})\)\s*$/;
const plain = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function parseSeriesTitle(title) {
  let name = String(title ?? '').trim();
  name = name.replace(/[\s–—:-]+(?:new season|עונה חדשה)$/i, '');
  name = name.replace(/\s*\((?:series|tv series|סדרה)\)$/i, '');
  const season = Number(name.match(SEASON_RE)?.[1]) || null;
  name = name.replace(SEASON_RE, '');
  const year = name.match(YEAR_RE)?.[1] ?? null;
  return { name: name.replace(YEAR_RE, '').trim(), year, season };
}

async function getJSON(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function find(title) {
  const { name, year, season } = parseSeriesTitle(title);
  if (!name) return null;
  const shows = (await getJSON(`${API}/search/shows?q=${encodeURIComponent(name)}`)).map((x) => x.show);
  const score = (s) => (plain(s.name) === plain(name) ? 2 : 0) + (year && s.premiered?.startsWith(year) ? 3 : 0);
  const show = shows.map((s, i) => ({ s, i })).sort((a, b) => score(b.s) - score(a.s) || a.i - b.i)[0]?.s;
  if (!show) return null;
  const counts = new Map();
  const { _embedded: more } = await getJSON(`${API}/shows/${show.id}?embed[]=episodes&embed[]=seasons`);
  for (const e of more.episodes) counts.set(e.season, (counts.get(e.season) ?? 0) + 1);
  const all = [...counts].sort((a, b) => a[0] - b[0]).map(([, n]) => n);
  const total = season ? counts.get(season) : all.reduce((a, b) => a + b, 0);
  if (!total) return null;
  return { name: show.name, year: show.premiered?.slice(0, 4) ?? '', season, total, seasons: season ? null : all, runtime: show.averageRuntime ?? show.runtime ?? 0, next: comingSeason(more, show.id) };
}

/** How many seasons a series has so far, or null when it isn't known (or the entry is one season of it). */
export function seasonCount(e, media, today = new Date().toISOString().slice(0, 10)) {
  if (e.format === 'series') return e.seasons.length;
  if (e.category !== 'tv' || parseSeriesTitle(e.title).season) return null;
  const { seasons, next } = readMedia(media, 'shows', showKey(e.title)) ?? {};
  if (!seasons?.length) return null;
  return seasons.length - (next?.s === seasons.length && next.d > today ? 1 : 0) || null; // announced, not out yet
}
export const seasonsText = (n) => (!n ? '' : n === 1 ? 'עונה אחת' : `${n} עונות`);

const RECENT_DAYS = 60;
/** The next season with a known date, or one that started in the last two months. */
export function comingSeason({ episodes = [], seasons = [] }, id, today = new Date()) {
  const starts = new Map();
  for (const s of seasons) if (s.number > 1 && s.premiereDate) starts.set(s.number, s.premiereDate);
  for (const e of episodes) if (e.season > 1 && e.number === 1 && e.airdate) starts.set(e.season, e.airdate);
  const day = (offset) => new Date(today.getTime() + offset * 864e5).toISOString().slice(0, 10);
  const list = [...starts].map(([s, d]) => ({ s, d, id })).sort((a, b) => a.d.localeCompare(b.d));
  return list.find((x) => x.d >= day(0)) ?? list.filter((x) => x.d >= day(-RECENT_DAYS)).at(-1) ?? null;
}

/**
 * Resolves to { name, year, season, total, seasons } or null (unknown show, or no connection).
 * `strict` throws when there is no connection. `refresh` asks TVmaze again, for a series that got new episodes; if that fails the saved answer stays.
 */
export async function lookupEpisodes(title, { refresh = false, strict = false } = {}) {
  const key = showKey(title);
  if (!key) return null;
  const saved = readMedia(store?.getState().media, 'shows', key);
  if (saved && !refresh) return saved.miss ? null : saved;
  if (!inflight.has(key)) {
    inflight.set(key, find(title).then((found) => {
      // A check that suddenly finds nothing doesn't erase what is known.
      const keep = saved && !saved.miss ? { ...saved, next: saved.next ?? null } : { miss: true };
      store?.putMedia('shows', key, { ...(found ?? keep), t: Date.now() });
      return found;
    }).finally(() => inflight.delete(key)));
  }
  try { return await inflight.get(key); } catch (err) {
    if (strict) throw err;
    return saved && !saved.miss ? saved : null;
  }
}
