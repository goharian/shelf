// Seasons and episode counts for a TV series, from TVmaze (free, no key). Only the title is sent.

const API = 'https://api.tvmaze.com';
const cache = new Map(); // per session; episode lists of running shows change

const SEASON_RE = /[\s–—:,-]*\(?(?:season|עונה)\s*(\d{1,2})\)?\s*$/i;
const YEAR_RE = /\s*\((\d{4})\)\s*$/;
const plain = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function parseSeriesTitle(title) {
  let name = String(title ?? '').trim();
  name = name.replace(/[\s–—:-]+(?:new season|עונה חדשה)$/i, '');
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
  return { name: show.name, year: show.premiered?.slice(0, 4) ?? '', season, total, seasons: season ? null : all };
}

/** Resolves to { name, year, season, total, seasons } or null (unknown show, or no connection). */
export function lookupEpisodes(title) {
  const key = String(title ?? '').trim().toLowerCase();
  if (!key) return Promise.resolve(null);
  if (!cache.has(key)) cache.set(key, find(title).catch(() => { cache.delete(key); return null; }));
  return cache.get(key);
}
