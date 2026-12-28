// Covers and details of games. IGDB needs a secret key, so a weekly job (tools/fetch-games.mjs) saves the
// known games, split into small files by name, and only the file with the wanted name is read.
//   file: { [name key]: [[cover id, year], …best known first] }
//   info/file: { [cover id]: { r: release date, g: genres, by: developers, on: platforms, y: YouTube id, h: minutes to finish } }

import { cleanDetails } from './title-details.js';
import { getJSON, plain } from './wiki.js';

export const SHARDS = 256;
const BASE = 'https://raw.githubusercontent.com/goharian/shelf/data/games/';
const GAP_MS = 400; // between games already in the list, in the background

/** "Pokémon Red" and "pokemon red" are the same name. */
export const nameKey = (s) => plain(String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, ''));

export function shardOf(key) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return String(h % SHARDS).padStart(3, '0');
}

const files = new Map();
function load(shard) {
  if (!files.has(shard)) files.set(shard, getJSON(`${BASE}${shard}.json`).catch((err) => { files.delete(shard); throw err; }));
  return files.get(shard);
}

/** With a year only a game of about that year counts, the closest first; without one, the best known. */
export function pickCovers(entries, year) {
  const list = (entries ?? []).filter(([id]) => /^\w+$/.test(id));
  if (!year) return list;
  return list.filter((g) => Math.abs(g[1] - year) <= 1).sort((a, b) => Math.abs(a[1] - year) - Math.abs(b[1] - year));
}

/** The known games with exactly this name. */
async function findGames(title, year) {
  const [, name, own] = String(title).trim().match(/^(.*?)\s*(?:\((?:(\d{4})(?: video game)?|video game|game|משחק)\))?$/i);
  const key = nameKey(name);
  if (!key) return { name, list: [] };
  const file = await load(shardOf(key));
  return { name, list: pickCovers(Object.hasOwn(file, key) ? file[key] : null, Number(own ?? year) || null) };
}

/** Covers of games with exactly this name ("Doom", "Doom (2016)"). Rejects when there is no answer. */
export async function gameCovers(title, year = null) {
  const { name, list } = await findGames(title, year);
  return list.map(([id, y]) => ({ url: `https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg`, label: y ? `${name} (${y})` : name, source: 'IGDB' }));
}

/** What is known about a game: by its poster when that is an IGDB cover, else by name. Rejects when there is no answer. */
export async function gameDetails({ title, poster }, date = '') {
  const info = async (id) => { const file = await load(`info/${shardOf(id)}`); return Object.hasOwn(file, id) ? file[id] : null; };
  const [, cover] = String(poster ?? '').match(/^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_\w+\/(\w+)\.\w+$/) ?? [];
  let found = cover ? await info(cover) : null;
  if (!found) {
    const { list: [game] } = await findGames(title, Number(date?.slice(0, 4)) || null);
    if (game) found = await info(game[0]);
  }
  return cleanDetails(found);
}

// ---------- Games that were added before there was a catalog ----------
const WEAK = /^https?:\/\/(upload|thumb)\.wikimedia\.org\/|^https?:\/\/media\.rawg\.io\//;
/** A picture on an item that was changed after this was chosen when IGDB covers were already offered, so it stays. */
const SINCE = '2026-12-27T12:00:00.000Z';
const ASKED = 'shelf.gameCovers.v1'; // the day of the last round

/** Replaces pictures from other sources with the cover. Runs at most once a day. */
export async function upgradeCovers(store, { resolve, save, wait = (ms) => new Promise((r) => { setTimeout(r, ms); }) }) {
  const today = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem(ASKED) === today) return; } catch { /* asked again next time */ }
  for (const { id } of store.getState().items.filter((i) => i.category === 'games')) {
    const before = store.getState().items.find((i) => i.id === id);
    if (!before || !WEAK.test(resolve(before) ?? '') || (before.poster && before.updatedAt >= SINCE)) continue;
    let url;
    try { url = (await gameCovers(before.title))[0]?.url; } catch { return; } // no connection: next visit
    const now = store.getState().items.find((i) => i.id === id);
    if (url && now && now.title === before.title && now.poster === before.poster) {
      if (now.poster) store.improvePoster(id, url); else save(now, url);
    }
    await wait(GAP_MS);
  }
  try { localStorage.setItem(ASKED, today); } catch { /* asked again next time */ }
}
