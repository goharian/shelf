// Finds the posters of the franchise titles: films and series in TMDB, games in IGDB.
// Runs once a day in GitHub Actions, so the site never needs the keys. A title that already has a poster isn't asked about again.
//
//   TMDB_KEY=… IGDB_ID=… IGDB_SECRET=… node tools/fetch-posters.mjs posters.json

import { readFileSync, writeFileSync } from 'node:fs';
import { getJSON, igdbHeaders, mapLimit, tmdb } from './fetch-releases.mjs';
import { FRANCHISES } from '../js/data/franchise-lists.js';
import { posterId } from '../js/data/world-posters.js';
import { plain } from '../js/data/wiki.js';

const bare = (s) => s.replace(/\s*\(\d{4}\)$/, '');
const nameKey = (s) => plain(bare(s)).replace(/ version$/, '');
const near = (date, year) => Math.abs(Number(String(date ?? '').slice(0, 4)) - year) <= 1;

/** The candidate with the same name and about the same year; the exact year and the better known come first. */
export function pick(title, candidates) {
  const year = Number(title.date.slice(0, 4));
  const names = new Set([title.title, ...(title.also ?? [])].map(nameKey));
  return candidates.filter((c) => c.poster && near(c.date, year) && c.names.some((n) => n && names.has(nameKey(n))))
    .sort((a, b) => (Number(b.date.slice(0, 4)) === year) - (Number(a.date.slice(0, 4)) === year) || b.votes - a.votes)[0]?.poster ?? null;
}

async function fromTmdb(title) {
  const type = title.category === 'tv' ? 'tv' : 'movie';
  const { results } = await tmdb(`/search/${type}`, { query: bare(title.title), language: 'en-US' });
  return pick(title, results.map((r) => ({
    names: [r.title ?? r.name, r.original_title ?? r.original_name], date: r.release_date ?? r.first_air_date, votes: r.vote_count ?? 0,
    poster: r.poster_path && `https://image.tmdb.org/t/p/w342${r.poster_path}`,
  })));
}

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
async function fromIgdb(title, headers) {
  await wait(300); // four requests a second are allowed
  const name = (title.also?.find((a) => /^Pokémon /.test(a)) ?? bare(title.title)).replace(/["\\]/g, '');
  const list = await getJSON('https://api.igdb.com/v4/games', headers, { method: 'POST', body: `search "${name}"; fields name,first_release_date,total_rating_count,cover.image_id; limit 30;` });
  return pick(title, list.map((g) => ({
    names: [g.name], date: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : '', votes: g.total_rating_count ?? 0,
    poster: g.cover?.image_id && `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg`,
  })));
}

export async function collectPosters(previous = {}, worlds = FRANCHISES) {
  const all = worlds.flatMap((w) => w.titles.map((t) => ({ ...t, key: posterId(w, t) })));
  const out = Object.fromEntries(all.filter((t) => previous[t.key]).map((t) => [t.key, previous[t.key]]));
  const missing = all.filter((t) => !out[t.key]);
  const run = async (label, list, limit, find) => {
    let found = 0;
    try {
      await mapLimit(list, limit, async (t) => { const url = await find(t); if (url) { out[t.key] = url; found += 1; } return true; });
    } catch (err) { console.log(`${label}: ${err.message}`); }
    console.log(`${label}: ${found} new posters of ${list.length}`);
  };
  if (process.env.TMDB_KEY) await run('TMDB', missing.filter((t) => t.category === 'movies' || t.category === 'tv'), 6, fromTmdb);
  const games = missing.filter((t) => t.category === 'games');
  if (games.length && process.env.IGDB_ID && process.env.IGDB_SECRET) {
    try { const headers = await igdbHeaders(); await run('IGDB', games, 1, (t) => fromIgdb(t, headers)); } catch (err) { console.log(`IGDB: ${err.message}`); }
  }
  const none = all.filter((t) => t.category !== 'books' && !out[t.key]);
  if (none.length) console.log(`keep their own poster: ${none.map((t) => t.key).join(', ')}`);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

if (process.argv[1]?.endsWith('fetch-posters.mjs')) {
  const file = process.argv[2] ?? 'posters.json';
  let previous = {};
  try { previous = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ }
  writeFileSync(file, `${JSON.stringify(await collectPosters(previous))}\n`);
}
