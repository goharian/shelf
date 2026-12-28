// What the page of a franchise title tells about it: summary, genres, length, trailer, who made it.
// Runs once a day in GitHub Actions after tools/fetch-posters.mjs, which knows each title's page at TMDB or IGDB.
//
//   TMDB_KEY=… IGDB_ID=… IGDB_SECRET=… node tools/fetch-titles.mjs posters.json out-folder
//
// Writes one file per world; js/data/title-details.js says what is in it and reads it.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getJSON, igdbHeaders, mapLimit, tmdb } from './fetch-releases.mjs';
import { FRANCHISES } from '../js/data/franchise-lists.js';
import { posterId } from '../js/data/world-posters.js';
import { shorten } from '../js/data/about.js';
import { shardOf } from '../js/data/watch.js';

const GAME_GENRES = {
  Fighting: 'מכות', Shooter: 'יריות', Music: 'מוזיקה', Platform: 'פלטפורמה', Puzzle: 'חידות', Racing: 'מרוצים',
  'Real Time Strategy (RTS)': 'אסטרטגיה', 'Role-playing (RPG)': 'תפקידים', Simulator: 'סימולציה', Sport: 'ספורט', Strategy: 'אסטרטגיה',
  'Turn-based strategy (TBS)': 'אסטרטגיה בתורות', Tactical: 'טקטיקה', 'Hack and slash/Beat \'em up': 'אקשן', 'Quiz/Trivia': 'טריוויה',
  Pinball: 'פינבול', Adventure: 'הרפתקה', Indie: 'אינדי', Arcade: 'ארקייד', 'Visual Novel': 'רומן אינטראקטיבי', 'Card & Board Game': 'קלפים ולוח', MOBA: 'MOBA', 'Point-and-click': 'הצבע ולחץ',
};
const names = (list, n = 3) => [...new Set((list ?? []).map((x) => x?.name).filter(Boolean))].slice(0, n);
/** Without the empty ones. */
const tidy = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => (Array.isArray(v) ? v.length : v)));

function trailer(videos) {
  const list = (videos ?? []).filter((v) => v.site === 'YouTube' && ['Trailer', 'Teaser'].includes(v.type));
  const score = (v) => (v.type === 'Trailer' ? 4 : 0) + (v.official ? 2 : 0) + (v.iso_639_1 === 'en' ? 1 : 0);
  return list.sort((a, b) => score(b) - score(a))[0]?.key;
}

/** The same for TMDB; also used for the films and series people add (tools/fetch-screen.mjs). */
export const SCREEN_DETAILS = { append_to_response: 'videos,translations,credits', include_video_language: 'he,en,null' };
export const screenFacts = (type, r) => tidy({
  r: type === 'tv' ? r.first_air_date : r.release_date, g: names(r.genres), m: type === 'movie' ? r.runtime : 0,
  s: type === 'tv' ? r.number_of_seasons : 0, e: type === 'tv' ? r.number_of_episodes : 0, y: trailer(r.videos?.results),
  by: type === 'tv' ? names(r.created_by) : names(r.credits?.crew?.filter((c) => c.job === 'Director')),
});

async function fromTmdb(url) {
  const [type, id] = url.split('/').slice(-2);
  const r = await tmdb(`/${type}/${id}`, SCREEN_DETAILS);
  const english = r.translations?.translations?.find((t) => t.iso_639_1 === 'en')?.data?.overview;
  return { ...tidy({ o: shorten(r.overview || english) }), ...screenFacts(type, r) };
}

/** What IGDB is asked for, and what is kept of it. Also used for the games people add (tools/fetch-games.mjs). */
export const GAME_FIELDS = 'genres.name,platforms.name,platforms.abbreviation,videos.name,videos.video_id,involved_companies.developer,involved_companies.company.name';
export const gameFacts = (g) => tidy({
  g: [...new Set((g.genres ?? []).map((x) => GAME_GENRES[x.name] ?? x.name))].slice(0, 3),
  y: (g.videos?.find((v) => /trailer/i.test(v.name ?? '')) ?? g.videos?.[0])?.video_id,
  by: names(g.involved_companies?.filter((c) => c.developer).map((c) => c.company), 2),
  on: [...new Set((g.platforms ?? []).map((p) => p.abbreviation ?? p.name).filter(Boolean))],
});

async function fromIgdb(urls) {
  const headers = await igdbHeaders();
  const out = new Map();
  for (let i = 0; i < urls.length; i += 100) {
    const slugs = urls.slice(i, i + 100).map((u) => `"${u.split('/').pop()}"`).join(',');
    const list = await getJSON('https://api.igdb.com/v4/games', headers, { method: 'POST', body: `fields url,summary,${GAME_FIELDS}; where slug = (${slugs}); limit 200;` });
    for (const g of list) out.set(g.url, { ...tidy({ o: shorten(g.summary) }), ...gameFacts(g) });
  }
  return out;
}

/**
 * { [world id]: { [title id]: { u: the page it came from, o: summary, g: genres, m: minutes, e: episodes, y: YouTube id, by: makers, on: platforms } } }
 * A film or series is asked about again once a week, a seventh of them every day.
 */
export async function collectTitles(posters, previous = {}, worlds = FRANCHISES, today = new Date().getUTCDay()) {
  const all = worlds.flatMap((w) => w.titles.map((t) => ({ w: w.id, id: t.id, game: t.category === 'games', url: posters[posterId(w, t)]?.u }))).filter((t) => t.url);
  const out = Object.fromEntries(worlds.map((w) => [w.id, {}]));
  for (const t of all) { const old = previous[t.w]?.[t.id]; if (old?.u === t.url) out[t.w][t.id] = old; }
  const save = (t, d) => { if (d) out[t.w][t.id] = { u: t.url, ...d }; };
  const due = all.filter((t) => !t.game && (!out[t.w][t.id] || Number(shardOf(t.url)) % 7 === today));
  const games = all.filter((t) => t.game);
  if (process.env.TMDB_KEY && due.length) {
    try { await mapLimit(due, 8, async (t) => { save(t, await fromTmdb(t.url)); return true; }); } catch (err) { console.log(`TMDB: ${err.message}`); }
  }
  if (process.env.IGDB_ID && process.env.IGDB_SECRET && games.length) {
    try { const found = await fromIgdb([...new Set(games.map((t) => t.url))]); games.forEach((t) => save(t, found.get(t.url))); } catch (err) { console.log(`IGDB: ${err.message}`); }
  }
  const have = all.map((t) => out[t.w][t.id]).filter(Boolean);
  console.log(`titles: ${have.length} of ${all.length}; asked TMDB about ${due.length}; summary ${have.filter((d) => d.o).length} (Hebrew ${have.filter((d) => /[א-ת]/.test(d.o ?? '')).length}), trailer ${have.filter((d) => d.y).length}`);
  return out;
}

if (process.argv[1]?.endsWith('fetch-titles.mjs')) {
  const [, , file = 'posters.json', dir = 'titles'] = process.argv;
  mkdirSync(dir, { recursive: true });
  const read = (path) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return undefined; } };
  const previous = Object.fromEntries(FRANCHISES.map((w) => [w.id, read(join(dir, `${w.id}.json`))]));
  const files = await collectTitles(read(file) ?? {}, previous);
  for (const [id, data] of Object.entries(files)) writeFileSync(join(dir, `${id}.json`), `${JSON.stringify(data)}\n`);
}
