// Collects the names and covers of the known games from IGDB, for games people add on the site.
// Runs in GitHub Actions, so the site never needs the key. The job starts every day, but covers hardly change, so the
// list is collected once a week; after a failure the next run tries again.
//
//   IGDB_ID=… IGDB_SECRET=… node tools/fetch-games.mjs out-folder
//
// Writes one small file per group of names; js/data/games.js says what is in them and reads them.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { getJSON, igdbHeaders } from './fetch-releases.mjs';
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
      body: `fields name,alternative_names.name,first_release_date,total_rating_count,hypes,cover.image_id,themes;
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

/** One object per file. Sorted, so a file changes only when its games do. */
export function toFiles(games) {
  const files = Object.fromEntries(Array.from({ length: SHARDS }, (_, i) => [String(i).padStart(3, '0'), {}]));
  const known = (g) => (g.total_rating_count ?? 0) + (g.hypes ?? 0);
  const add = (name, g) => {
    const key = nameKey(name);
    if (!key) return;
    const file = files[shardOf(key)];
    const list = Object.hasOwn(file, key) ? file[key] : (file[key] = []);
    if (list.length < MAX_SAME && !list.some(([id]) => id === g.cover.image_id)) list.push([g.cover.image_id, g.first_release_date ? new Date(g.first_release_date * 1000).getUTCFullYear() : 0]);
  };
  const sorted = games.filter((g) => g.name && g.cover?.image_id && !g.themes?.includes(ADULT)).sort((a, b) => known(b) - known(a) || a.id - b.id);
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
  mkdirSync(dir, { recursive: true });
  const old = {};
  for (const f of readdirSync(dir).filter((x) => /^\d{3}\.json$/.test(x))) { try { old[f] = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { /* rewritten below */ } }
  let stamp = null;
  try { stamp = JSON.parse(readFileSync(join(dir, STAMP), 'utf8')); } catch { /* first run */ }
  if (!isDue(stamp)) { console.log(`game covers: collected ${stamp.at.slice(0, 10)}, next time in a week from then`); process.exit(0); }
  const games = await collectGames();
  const files = toFiles(games);
  const [was, now] = [countNames(old), countNames(files)];
  console.log(`game covers: ${games.length} games, ${now} names, ${Math.round(JSON.stringify(files).length / 1024)} KB`);
  // A bad day at the source should not empty the site.
  if (now < 5000 || now < was * 0.6) { console.error(`only ${now} names, there were ${was}; kept the previous files`); process.exit(1); }
  for (const [shard, file] of Object.entries(files)) writeFileSync(join(dir, `${shard}.json`), `${JSON.stringify(file)}\n`);
  writeFileSync(join(dir, STAMP), `${JSON.stringify({ at: new Date().toISOString() })}\n`);
}
