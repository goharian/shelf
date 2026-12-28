// Collects the known games from IGDB, for games people add on the site: names and covers, and what their page tells
// (release, genres, developer, platforms, trailer, how long it takes).
// Runs in GitHub Actions, so the site never needs the key. The job starts every day, but this hardly changes, so the
// list is collected once a week; after a failure the next run tries again. GAMES_NOW=true collects without waiting.
//
//   IGDB_ID=… IGDB_SECRET=… node tools/fetch-games.mjs out-folder
//
// Writes one small file per group of names, and under info/ one per group of covers; js/data/games.js says what is in
// them and reads them.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getJSON, igdbHeaders } from './fetch-releases.mjs';
import { GAME_FIELDS, gameFacts } from './fetch-titles.mjs';
import { SHARDS, nameKey, shardOf } from '../js/data/games.js';

const PAGE = 500;
const MAX_PAGES = 300;
const MAX_SAME = 6; // games with one name
const WEEK_MS = 6.5 * 24 * 60 * 60 * 1000; // a run that starts a little early still counts
const STAMP = 'updated.json'; // when the files were last collected
const ADULT = 42; // the "Erotic" theme
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

export async function collectGames({ pause = 260 } = {}) { // four requests a second are allowed
  const headers = await igdbHeaders();
  const games = [];
  let last = 0;
  for (let i = 0; i < MAX_PAGES; i += 1) {
    // Rated by someone, or waited for. game_type: 0 main game, 2 and 4 expansions, 8 remake, 9 remaster, 10 expanded game, 11 port
    const list = await getJSON('https://api.igdb.com/v4/games', headers, {
      method: 'POST',
      body: `fields name,alternative_names.name,first_release_date,total_rating_count,hypes,cover.image_id,themes,${GAME_FIELDS};
        where id > ${last} & cover != null & (total_rating_count > 0 | hypes > 0) & game_type = (0,2,4,8,9,10,11);
        sort id asc; limit ${PAGE};`,
    });
    games.push(...list);
    if (list.length < PAGE) return games;
    last = list.at(-1).id;
    await wait(pause);
  }
  return games;
}

/** Minutes of a normal playthrough by game id, as players reported them. Many games have none. */
export async function collectTimes({ pause = 260 } = {}) {
  const headers = await igdbHeaders();
  const times = new Map();
  let last = 0;
  for (let i = 0; i < MAX_PAGES; i += 1) {
    const list = await getJSON('https://api.igdb.com/v4/game_time_to_beats', headers, {
      method: 'POST', body: `fields game_id,hastily,normally; where id > ${last}; sort id asc; limit ${PAGE};`,
    });
    for (const t of list) {
      const minutes = (t.normally || t.hastily || 0) / 60;
      // Rounded: it is an average, and the files should not change with every report.
      if (minutes > 0) times.set(t.game_id, minutes < 60 ? Math.ceil(minutes / 5) * 5 : Math.round(minutes / 30) * 30);
    }
    if (list.length < PAGE) return times;
    last = list.at(-1).id;
    await wait(pause);
  }
  return times;
}

const emptyFiles = () => Object.fromEntries(Array.from({ length: SHARDS }, (_, i) => [String(i).padStart(3, '0'), {}]));
const listed = (g) => g.name && g.cover?.image_id && !g.themes?.includes(ADULT);

/** What a game's page tells, by its cover, which is how the other files and the saved posters point at a game. */
export function toInfo(games, times = new Map()) {
  const files = emptyFiles();
  for (const g of games.filter(listed).sort((a, b) => (a.cover.image_id < b.cover.image_id ? -1 : 1))) {
    const facts = {
      ...(g.first_release_date && { r: new Date(g.first_release_date * 1000).toISOString().slice(0, 10) }), ...gameFacts(g), ...(times.has(g.id) && { h: times.get(g.id) }),
    };
    if (Object.keys(facts).length) files[shardOf(g.cover.image_id)][g.cover.image_id] = facts;
  }
  return files;
}

/** One object per file. Sorted, so a file changes only when its games do. */
export function toFiles(games) {
  const files = emptyFiles();
  const known = (g) => (g.total_rating_count ?? 0) + (g.hypes ?? 0);
  const add = (name, g) => {
    const key = nameKey(name);
    if (!key) return;
    const file = files[shardOf(key)];
    const list = Object.hasOwn(file, key) ? file[key] : (file[key] = []);
    if (list.length < MAX_SAME && !list.some(([id]) => id === g.cover.image_id)) list.push([g.cover.image_id, g.first_release_date ? new Date(g.first_release_date * 1000).getUTCFullYear() : 0]);
  };
  const sorted = games.filter(listed).sort((a, b) => known(b) - known(a) || a.id - b.id);
  for (const g of sorted) add(g.name, g);
  // After all the real names: "FF7" may also be somebody's nickname for another game.
  for (const g of sorted) for (const a of g.alternative_names ?? []) add(a.name, g);
  return Object.fromEntries(Object.entries(files).map(([shard, names]) => [shard, Object.fromEntries(Object.keys(names).sort().map((n) => [n, names[n]]))]));
}

/** Is it time to collect again? */
export const isDue = (stamp, now = Date.now()) => !(now - Date.parse(stamp?.at) < WEEK_MS);

const countNames = (files) => Object.values(files).reduce((n, f) => n + Object.keys(f).length, 0);

if (process.argv[1]?.endsWith('fetch-games.mjs')) {
  const dir = process.argv[2] ?? 'games';
  const infoDir = join(dir, 'info');
  const complete = existsSync(infoDir); // files from before there were details are collected again at once
  mkdirSync(infoDir, { recursive: true });
  const old = {};
  for (const f of readdirSync(dir).filter((x) => /^\d{3}\.json$/.test(x))) { try { old[f] = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { /* rewritten below */ } }
  let stamp = null;
  try { stamp = JSON.parse(readFileSync(join(dir, STAMP), 'utf8')); } catch { /* first run */ }
  if (complete && process.env.GAMES_NOW !== 'true' && !isDue(stamp)) { console.log(`game covers: collected ${stamp.at.slice(0, 10)}, next time in a week from then`); process.exit(0); }
  const games = await collectGames();
  const files = toFiles(games);
  const [was, now] = [countNames(old), countNames(files)];
  console.log(`game covers: ${games.length} games, ${now} names, ${Math.round(JSON.stringify(files).length / 1024)} KB`);
  // A bad day at the source should not empty the site.
  if (now < 5000 || now < was * 0.6) { console.error(`only ${now} names, there were ${was}; kept the previous files`); process.exit(1); }
  let times = null;
  try { times = await collectTimes(); } catch (err) { console.log(`times: ${err.message}`); }
  const info = toInfo(games, times ?? undefined);
  console.log(`game details: ${countNames(info)} games, ${times?.size ?? 0} times, ${Math.round(JSON.stringify(info).length / 1024)} KB`);
  const write = (to, all) => { for (const [shard, file] of Object.entries(all)) writeFileSync(join(to, `${shard}.json`), `${JSON.stringify(file)}\n`); };
  write(dir, files);
  write(infoDir, info);
  // Without the times it is not done: the next run tries again.
  if (times) writeFileSync(join(dir, STAMP), `${JSON.stringify({ at: new Date().toISOString() })}\n`);
}
