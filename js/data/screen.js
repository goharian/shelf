// What the page of a film or series tells: release, genres, length, seasons, trailer, who made it. TMDB needs a secret
// key, so a daily job (tools/fetch-screen.mjs) saves the known ones, split into small files, and only the needed ones are read.
//   file:      { [plain name]: [[tmdb id, 'm' | 't', year], …best known first] }
//   info/file: { [type + id]: { r: release date, g: genres, by: makers, m: minutes, s: seasons, e: episodes, y: YouTube id } }

import { getJSON } from './wiki.js';
import { shardOf } from './games.js';
import { pickTitle, watchQuery } from './watch.js';
import { cleanDetails } from './title-details.js';

const BASE = 'https://raw.githubusercontent.com/goharian/shelf/data/screen/';
const files = new Map();
async function read(folder, key) {
  const path = `${folder}${shardOf(key)}`;
  if (!files.has(path)) files.set(path, getJSON(`${BASE}${path}.json`).catch((err) => { files.delete(path); throw err; }));
  const file = await files.get(path);
  return Object.hasOwn(file, key) ? file[key] : null;
}

/** The year of the best known film or series of this name, or null. The name alone may belong to several, or to something else. */
export async function knownYear(e) {
  const q = watchQuery(e);
  for (const name of q.names) {
    const hit = pickTitle(await read('', name), { type: q.type, year: null });
    if (hit?.[2]) return hit[2];
  }
  return null;
}

/** By the release the item was added from, else by name and year. Rejects when there is no answer. */
export async function screenDetails(e) {
  const q = watchQuery(e);
  const [, kind, id] = String(e.release?.id ?? '').match(/^tmdb-(movie|tv)-(\d+)/) ?? [];
  let found = id && (kind === 'tv') === (q.type === 't') ? await read('info/', q.type + id) : null;
  if (!found) {
    // The date of an awaited season says nothing about when the series began.
    const year = q.year ?? (q.type === 'm' && e.release?.precision !== 'none' ? Number(e.release?.date?.slice(0, 4)) || null : null);
    const hits = await Promise.all(q.names.map(async (name) => pickTitle(await read('', name), { type: q.type, year })));
    const hit = hits.find(Boolean);
    if (hit) found = await read('info/', hit[1] + hit[0]);
  }
  return cleanDetails(found);
}
