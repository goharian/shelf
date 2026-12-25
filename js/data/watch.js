// Where a film or a series can be watched in Israel. A daily job (tools/fetch-watch.mjs) saves what every service has,
// split into small files by title, so only the file with the wanted title is read. The data is JustWatch's, through TMDB.
//   file: { services: { [id]: [name, 'stream' | 'store', logo path] }, titles: { [plain title]: [[tmdb id, 'm' | 't', year, [service ids]], …best known first] } }

import { getJSON, plain } from './wiki.js';
import { parseSeriesTitle } from './episodes.js';

export const SHARDS = 64;
export const REGION = 'IL';
const BASE = 'https://raw.githubusercontent.com/goharian/shelf/data/watch/';

export function shardOf(key) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return String(h % SHARDS).padStart(2, '0');
}

export const hasWatch = (e) => ['movies', 'tv', 'starwars'].includes(e.category);

/** What to look for: possible names, the best first, and the year when it is known. */
export function watchQuery(e) {
  const series = e.category === 'tv' || e.format === 'series';
  let { name, year } = series ? parseSeriesTitle(e.title) : { name: e.title.replace(/\s*\((\d{4}|film|סרט)\)\s*$/i, ''), year: e.title.match(/\((\d{4})\)\s*$/)?.[1] ?? null };
  const names = [name];
  if (e.category === 'starwars') {
    year = e.released?.slice(0, 4) ?? year;
    const own = name.replace(/^star wars:?\s*(episode [ivx]+\s*[–—:-]\s*)?/i, '');
    names.push(own, `Star Wars: ${own}`, ...(/a new hope/i.test(own) ? ['Star Wars'] : []));
  }
  return { type: series ? 't' : 'm', year: Number(year) || null, names: [...new Set(names.map(plain).filter(Boolean))] };
}

/** With a year only that film counts (sources differ by a year); without one, the best known. */
export function pickTitle(entries, { type, year }) {
  const same = (entries ?? []).filter((x) => x[1] === type);
  return (year ? same.filter((x) => Math.abs(x[2] - year) <= 1).sort((a, b) => Math.abs(a[2] - year) - Math.abs(b[2] - year))[0] : same[0]) ?? null;
}

const LOGOS = 'https://image.tmdb.org/t/p/w154';
const logoUrl = (path) => (/^\/[\w-]+\.(jpg|png|webp)$/.test(path ?? '') ? LOGOS + path : null);

const files = new Map();
function load(shard) {
  if (!files.has(shard)) files.set(shard, getJSON(`${BASE}${shard}.json`).catch((err) => { files.delete(shard); throw err; }));
  return files.get(shard);
}

/** { year, url, stream, store: [{ name, logo }] }, or null when no service in Israel has it. Rejects when there is no answer. */
export async function whereToWatch(e) {
  const q = watchQuery(e);
  const found = await Promise.all(q.names.map(async (name) => {
    const { services, titles } = await load(shardOf(name));
    const hit = pickTitle(Object.hasOwn(titles, name) ? titles[name] : null, q);
    if (!hit) return null;
    const [id, type, year, ids] = hit;
    const of = (kind) => ids.filter((x) => services[x]?.[1] === kind).map((x) => ({ name: services[x][0], logo: logoUrl(services[x][2]) }));
    return { year, url: `https://www.themoviedb.org/${type === 't' ? 'tv' : 'movie'}/${Number(id)}/watch?locale=${REGION}`, stream: of('stream'), store: of('store') };
  }));
  return found.find(Boolean) ?? null;
}

export const searchUrl = (e) => `https://www.justwatch.com/il/search?${new URLSearchParams({ q: e.category === 'tv' || e.format === 'series' ? parseSeriesTitle(e.title).name : e.title.replace(/\s*\([^()]*\)\s*$/, '') })}`;
