// Finds the franchise titles at their source: films and series in TMDB, games in IGDB. Saves the poster, the page there and
// how many seasons a series has. Runs once a day in GitHub Actions, so the site never needs the keys.
// A title that was found isn't searched again; only the number of seasons is refreshed.
//
//   TMDB_KEY=… IGDB_ID=… IGDB_SECRET=… node tools/fetch-posters.mjs posters.json

import { readFileSync, writeFileSync } from 'node:fs';
import { getJSON, igdbHeaders, mapLimit, tmdb } from './fetch-releases.mjs';
import { FRANCHISES } from '../js/data/franchise-lists.js';
import { posterId } from '../js/data/world-posters.js';
import { plain } from '../js/data/wiki.js';

const bare = (s) => s.replace(/\s*\(\d{4}\)$/, '');
const flat = (s) => s.normalize('NFKD').replace(/\p{M}/gu, ''); // Nausicaä, Altaïr: the sites write them both ways
const nameKey = (s) => plain(flat(bare(s))).replace(/ version$/, '');
const near = (date, year) => Math.abs(Number(String(date ?? '').slice(0, 4)) - year) <= 1;

// Pages about a film that aren't the film; one that was already saved is searched again.
const ABOUT = /\b(world premiere|making of|behind the scenes)\b/i;
const WRONG = new Set(['https://www.themoviedb.org/movie/1516738']); // the premiere of "First Steps"

/**
 * The candidate with the same name and about the same year; the exact year and the better known come first.
 * Without one, a longer name with all the same words from exactly that year ("Birds of Prey (and the …)").
 */
export function pick(title, candidates) {
  const year = Number(title.date.slice(0, 4));
  const names = [title.title, ...(title.also ?? [])].map(nameKey);
  const exact = (c) => Number(String(c.date).slice(0, 4)) === year;
  const best = (list) => list.sort((a, b) => exact(b) - exact(a) || b.votes - a.votes)[0];
  const same = best(candidates.filter((c) => near(c.date, year) && c.names.some((n) => n && names.includes(nameKey(n)))));
  if (same) return same;
  const within = (short, long) => { const words = nameKey(long).split(' '); return short.split(' ').every((w) => words.includes(w)); };
  return best(candidates.filter((c) => exact(c) && !c.names.some((n) => ABOUT.test(n)) && c.names.some((n) => n && names.some((own) => within(own, n))))) ?? null;
}

const found = (c) => (c ? { ...(c.poster && { p: c.poster }), u: c.url } : null);

async function fromTmdb(title) {
  const type = title.category === 'tv' ? 'tv' : 'movie';
  const { results } = await tmdb(`/search/${type}`, { query: flat(bare(title.title)), language: 'en-US' });
  return found(pick(title, results.map((r) => ({
    names: [r.title ?? r.name, r.original_title ?? r.original_name], date: r.release_date ?? r.first_air_date, votes: r.vote_count ?? 0,
    poster: r.poster_path && `https://image.tmdb.org/t/p/w342${r.poster_path}`, url: `https://www.themoviedb.org/${type}/${r.id}`,
  }))));
}

/** Seasons that already started; specials are not a season. */
export async function countSeasons(url, today = new Date().toISOString().slice(0, 10)) {
  const { seasons = [] } = await tmdb(`/tv/${url.split('/').pop()}`);
  return seasons.filter((s) => s.season_number > 0 && s.air_date && s.air_date <= today).length;
}

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
async function fromIgdb(title, headers) {
  await wait(300); // four requests a second are allowed
  const name = (title.also?.find((a) => /^Pokémon /.test(a)) ?? flat(bare(title.title))).replace(/["\\]/g, '');
  const list = await getJSON('https://api.igdb.com/v4/games', headers, { method: 'POST', body: `search "${name}"; fields name,url,first_release_date,total_rating_count,cover.image_id; limit 30;` });
  return found(pick(title, list.map((g) => ({
    names: [g.name], date: g.first_release_date ? new Date(g.first_release_date * 1000).toISOString() : '', votes: g.total_rating_count ?? 0,
    poster: g.cover?.image_id && `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg`, url: g.url,
  }))));
}

/** { "world/title": { p: poster, u: page at the source, s: seasons } } */
export async function collectPosters(previous = {}, worlds = FRANCHISES) {
  const all = worlds.flatMap((w) => w.titles.map((t) => ({ ...t, key: posterId(w, t) })));
  // Files of earlier versions had only the poster's address.
  const out = Object.fromEntries(all.filter((t) => previous[t.key] && !WRONG.has(previous[t.key].u)).map((t) => [t.key, typeof previous[t.key] === 'string' ? { p: previous[t.key] } : previous[t.key]]));
  const missing = all.filter((t) => !out[t.key]?.u || !out[t.key].p);
  const run = async (label, list, limit, find) => {
    let n = 0;
    try {
      await mapLimit(list, limit, async (t) => { const hit = await find(t); if (hit) { out[t.key] = { ...out[t.key], ...hit }; n += 1; } return true; });
    } catch (err) { console.log(`${label}: ${err.message}`); }
    console.log(`${label}: ${n} of ${list.length}`);
  };
  if (process.env.TMDB_KEY) {
    await run('TMDB', missing.filter((t) => t.category === 'movies' || t.category === 'tv'), 6, fromTmdb);
    await run('seasons', all.filter((t) => t.category === 'tv' && out[t.key]?.u), 6, async (t) => ({ s: await countSeasons(out[t.key].u) }));
  }
  const games = missing.filter((t) => t.category === 'games');
  if (games.length && process.env.IGDB_ID && process.env.IGDB_SECRET) {
    try { const headers = await igdbHeaders(); await run('IGDB', games, 1, (t) => fromIgdb(t, headers)); } catch (err) { console.log(`IGDB: ${err.message}`); }
  }
  const none = all.filter((t) => t.category !== 'books' && !out[t.key]?.u);
  if (none.length) console.log(`not found: ${none.map((t) => t.key).join(', ')}`);
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

if (process.argv[1]?.endsWith('fetch-posters.mjs')) {
  const file = process.argv[2] ?? 'posters.json';
  let previous = {};
  try { previous = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ }
  writeFileSync(file, `${JSON.stringify(await collectPosters(previous))}\n`);
}
