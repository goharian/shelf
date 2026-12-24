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
  for (const e of await getJSON(`${API}/shows/${show.id}/episodes`)) counts.set(e.season, (counts.get(e.season) ?? 0) + 1);
  const all = [...counts].sort((a, b) => a[0] - b[0]).map(([, n]) => n);
  const total = season ? counts.get(season) : all.reduce((a, b) => a + b, 0);
  if (!total) return null;
  return { name: show.name, year: show.premiered?.slice(0, 4) ?? '', season, total, seasons: season ? null : all, runtime: show.averageRuntime ?? show.runtime ?? 0 };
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
      store?.putMedia('shows', key, { ...(found ?? { miss: true }), t: Date.now() });
      return found;
    }).finally(() => inflight.delete(key)));
  }
  try { return await inflight.get(key); } catch (err) {
    if (strict) throw err;
    return saved && !saved.miss ? saved : null;
  }
}
