// What the page of a franchise title tells about it: summary, genres, length, trailer, who made it.
// Runs once a day in GitHub Actions after tools/fetch-posters.mjs, which knows each title's page at TMDB or IGDB.
//
//   TMDB_KEY=… IGDB_ID=… IGDB_SECRET=… node tools/fetch-titles.mjs posters.json out-folder
//
// IGDB tells about games only in English, so their summaries are looked for in the Hebrew Wikipedia: slowly, some every day
// until all were looked for, and once a week again for those that have none.
//
// Writes one file per world; js/data/title-details.js says what is in it and reads it.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { USER_AGENT, getJSON, igdbHeaders, mapLimit, tmdb } from './fetch-releases.mjs';
import { FRANCHISES } from '../js/data/franchise-lists.js';
import { posterId } from '../js/data/world-posters.js';
import { findAbout, shorten } from '../js/data/about.js';
import { isHebrew } from '../js/data/wiki.js';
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

/** Minutes of a normal playthrough. Rounded: it is an average, and the files should not change with every report. */
export function playMinutes(t) {
  const minutes = (t.normally || t.hastily || 0) / 60;
  return minutes < 60 ? Math.ceil(minutes / 5) * 5 : Math.round(minutes / 30) * 30;
}

async function fromIgdb(urls) {
  const headers = await igdbHeaders();
  const out = new Map();
  for (let i = 0; i < urls.length; i += 100) {
    const slugs = urls.slice(i, i + 100).map((u) => `"${u.split('/').pop()}"`).join(',');
    const list = await getJSON('https://api.igdb.com/v4/games', headers, { method: 'POST', body: `fields url,summary,${GAME_FIELDS}; where slug = (${slugs}); limit 200;` });
    const times = new Map();
    try {
      const ids = list.map((g) => g.id).filter(Boolean);
      const found = ids.length ? await getJSON('https://api.igdb.com/v4/game_time_to_beats', headers, { method: 'POST', body: `fields game_id,hastily,normally; where game_id = (${ids.join(',')}); limit 500;` }) : [];
      for (const t of found) times.set(t.game_id, playMinutes(t));
    } catch (err) { console.log(`times: ${err.message}`); } // the previous ones stay
    for (const g of list) out.set(g.url, { ...tidy({ o: shorten(g.summary), h: times.get(g.id) }), ...gameFacts(g) });
  }
  return out;
}

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
/** Puts Hebrew summaries on the games: o and w, the article's address; w is 0 when there is none. Stops when Wikipedia refuses three times in a row. */
async function addHebrew(games, out, today, { budget, pause }) {
  const until = Date.now() + budget;
  const due = games.filter((t) => { const d = out[t.w][t.id]; return d && (d.w === undefined || (d.w === 0 && Number(shardOf(t.url)) % 7 === today)); })
    .sort((a, b) => (out[a.w][a.id].w === 0) - (out[b.w][b.id].w === 0)); // never looked for: first
  let asked = 0;
  let refused = 0; // in a row
  for (const t of due) {
    if (Date.now() > until || refused >= 3) break;
    try {
      const a = await findAbout({ category: 'games', title: t.title });
      Object.assign(out[t.w][t.id], a && isHebrew(a.text) && a.url.startsWith('https://he.') ? { o: a.text, w: a.url } : { w: 0 });
      asked += 1;
      refused = 0;
    } catch (err) { console.log(`Wikipedia: ${err.message}`); refused += 1; }
    await wait(pause * (1 + 5 * refused));
  }
  console.log(`Hebrew summaries of games: looked for ${asked} of ${due.length}`);
}

/**
 * { [world id]: { [title id]: { u: the page it came from, o: summary, g: genres, m: minutes, e: episodes, y: YouTube id, by: makers, on: platforms,
 *   h: minutes to finish, w: the Hebrew Wikipedia article of the summary, 0 when there is none } } }
 * A film or series is asked about again once a week, a seventh of them every day.
 */
export async function collectTitles(posters, previous = {}, worlds = FRANCHISES, today = new Date().getUTCDay(), { budget = 150000, pause = 700 } = {}) {
  const all = worlds.flatMap((w) => w.titles.map((t) => ({ w: w.id, id: t.id, title: t.title, game: t.category === 'games', url: posters[posterId(w, t)]?.u }))).filter((t) => t.url);
  const out = Object.fromEntries(worlds.map((w) => [w.id, {}]));
  for (const t of all) { const old = previous[t.w]?.[t.id]; if (old?.u === t.url) out[t.w][t.id] = old; }
  const save = (t, d) => { if (d) out[t.w][t.id] = { u: t.url, ...d }; };
  const due = all.filter((t) => !t.game && (!out[t.w][t.id] || Number(shardOf(t.url)) % 7 === today));
  const games = all.filter((t) => t.game);
  if (process.env.TMDB_KEY && due.length) {
    try { await mapLimit(due, 8, async (t) => { save(t, await fromTmdb(t.url)); return true; }); } catch (err) { console.log(`TMDB: ${err.message}`); }
  }
  if (process.env.IGDB_ID && process.env.IGDB_SECRET && games.length) {
    try { const found = await fromIgdb([...new Set(games.map((t) => t.url))]); games.forEach((t) => {
      const [d, old] = [found.get(t.url), out[t.w][t.id]];
      save(t, d && { ...(old?.h && { h: old.h }), ...d, ...(old?.w ? { o: old.o, w: old.w } : old?.w === 0 && { w: 0 }) });
    }); } catch (err) { console.log(`IGDB: ${err.message}`); }
  }
  await addHebrew(games, out, today, { budget, pause });
  const have = all.map((t) => out[t.w][t.id]).filter(Boolean);
  console.log(`titles: ${have.length} of ${all.length}; asked TMDB about ${due.length}; summary ${have.filter((d) => d.o).length} (Hebrew ${have.filter((d) => /[א-ת]/.test(d.o ?? '')).length}), trailer ${have.filter((d) => d.y).length}`);
  return out;
}

if (process.argv[1]?.endsWith('fetch-titles.mjs')) {
  const [, , file = 'posters.json', dir = 'titles'] = process.argv;
  mkdirSync(dir, { recursive: true });
  // Wikipedia wants to know who asks, and refuses many requests from those who don't say.
  const plainFetch = globalThis.fetch;
  globalThis.fetch = (url, init = {}) => plainFetch(url, /\.wikipedia\.org\//.test(url) ? { ...init, headers: { ...USER_AGENT, ...init.headers } } : init);
  const read = (path) => { try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return undefined; } };
  const previous = Object.fromEntries(FRANCHISES.map((w) => [w.id, read(join(dir, `${w.id}.json`))]));
  const files = await collectTitles(read(file) ?? {}, previous);
  for (const [id, data] of Object.entries(files)) writeFileSync(join(dir, `${id}.json`), `${JSON.stringify(data)}\n`);
}
