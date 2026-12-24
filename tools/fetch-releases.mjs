// Collects upcoming films, series and games into one JSON file for the "coming soon" page.
// Runs once a day in GitHub Actions (.github/workflows/releases.yml), so the site never needs the API keys.
//
//   TMDB_KEY=… RAWG_KEY=… node tools/fetch-releases.mjs out.json
//
// Films: TMDB (Israeli date when there is one). Series: TMDB + TVmaze (new shows and new seasons).
// Games: RAWG. If a source fails or has no key, that type keeps what the previous file had.

import { readFileSync, writeFileSync } from 'node:fs';

const DAYS = 365;
const MAX_PER_TYPE = 150;
const IMG = 'https://image.tmdb.org/t/p/w342';
const NOT_SERIES = '10763,10764,10766,10767'; // news, reality, soap, talk
const TVMAZE_TYPES = new Set(['Scripted', 'Animation', 'Documentary']);
const TVMAZE_MIN_WEIGHT = 85;

const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const FROM = day();
const TO = day(DAYS);
const inWindow = (d) => typeof d === 'string' && d >= FROM && d <= TO;
/** Databases use 31 December when only the year is known. */
const precision = (d) => (d.endsWith('-12-31') ? 'year' : 'day');
const plain = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Errors name only the host and path: RAWG and TMDB v3 keys travel in the query string. */
export async function getJSON(url, headers = {}, tries = 3) {
  const { host, pathname } = new URL(url);
  for (let i = 1; ; i += 1) {
    let status = 'no answer';
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(60000) });
      if (res.ok) return await res.json();
      status = res.status;
    } catch { /* retried below */ }
    if (i >= tries || [401, 403, 404].includes(status)) throw new Error(`${host}${pathname}: ${status}`);
    await wait(2000 * i);
  }
}

/** Run `fn` over `list`, a few at a time. Items that fail are skipped, unless they all do. */
async function mapLimit(list, limit, fn) {
  const out = [];
  let next = 0;
  let error = null;
  await Promise.all(Array.from({ length: limit }, async () => {
    while (next < list.length) {
      const i = next; next += 1;
      try { out[i] = await fn(list[i]); } catch (err) { error = err; }
    }
  }));
  const found = out.filter((x) => x !== undefined);
  if (list.length && !found.length && error) throw error;
  return found.filter(Boolean);
}

// ---------- TMDB ----------
function tmdb(path, params = {}) {
  const key = process.env.TMDB_KEY.trim();
  const v4 = key.startsWith('ey'); // the long "read access token"; the short one is the v3 key
  const q = new URLSearchParams({ language: 'he-IL', ...params, ...(v4 ? {} : { api_key: key }) });
  return getJSON(`https://api.themoviedb.org/3${path}?${q}`, v4 ? { Authorization: `Bearer ${key}` } : {});
}

async function discover(path, params, pages) {
  const lists = await mapLimit(Array.from({ length: pages }, (_, i) => i + 1), 4, (page) => tmdb(path, { sort_by: 'popularity.desc', ...params, page }));
  return [...new Set(lists.flatMap((l) => l.results.map((r) => r.id)))];
}

/** First cinema date in a country (types: 2 limited, 3 theatrical). */
function cinemaDate(movie, country) {
  const list = movie.release_dates?.results?.find((r) => r.iso_3166_1 === country)?.release_dates ?? [];
  return list.filter((r) => r.type === 2 || r.type === 3).map((r) => r.release_date.slice(0, 10)).sort()[0];
}

export async function films() {
  const ids = [
    ...await discover('/discover/movie', { 'primary_release_date.gte': FROM, 'primary_release_date.lte': TO }, 10),
    ...await discover('/discover/movie', { region: 'IL', with_release_type: '2|3', 'release_date.gte': FROM, 'release_date.lte': TO }, 4),
  ];
  return mapLimit([...new Set(ids)], 8, async (id) => {
    const m = await tmdb(`/movie/${id}`, { append_to_response: 'release_dates' });
    const il = cinemaDate(m, 'IL');
    const date = il ?? cinemaDate(m, 'US') ?? m.release_date;
    if (!inWindow(date) || m.adult) return null;
    return {
      id: `tmdb-movie-${id}`, type: 'movies', title: m.title, original: m.original_title, date, precision: precision(date),
      region: il ? 'IL' : null, poster: m.poster_path ? IMG + m.poster_path : null, minutes: m.runtime || null,
      score: m.popularity, url: `https://www.themoviedb.org/movie/${id}`,
    };
  });
}

async function tmdbSeries() {
  const base = { without_genres: NOT_SERIES };
  const ids = [
    ...await discover('/discover/tv', { ...base, 'air_date.gte': FROM, 'air_date.lte': TO }, 10),
    ...await discover('/discover/tv', { ...base, 'first_air_date.gte': FROM, 'first_air_date.lte': TO }, 5),
  ];
  return mapLimit([...new Set(ids)], 8, async (id) => {
    const s = await tmdb(`/tv/${id}`);
    const season = (s.seasons ?? []).filter((x) => x.season_number > 0 && inWindow(x.air_date)).sort((a, b) => a.air_date.localeCompare(b.air_date))[0];
    if (!season || s.adult) return null;
    const poster = season.poster_path ?? s.poster_path;
    return {
      id: `tmdb-tv-${id}-s${season.season_number}`, type: 'tv', title: s.name, original: s.original_name, season: season.season_number,
      date: season.air_date, precision: precision(season.air_date), poster: poster ? IMG + poster : null,
      score: s.popularity, url: `https://www.themoviedb.org/tv/${id}`,
    };
  });
}

// ---------- TVmaze ----------
export async function tvmazeSeries() {
  const episodes = await getJSON('https://api.tvmaze.com/schedule/full');
  const out = new Map();
  for (const e of episodes) {
    const s = e._embedded?.show;
    if (!s || e.number !== 1 || !inWindow(e.airdate) || !TVMAZE_TYPES.has(s.type) || s.weight < TVMAZE_MIN_WEIGHT) continue;
    if (e.season > 100) continue; // seasons numbered by year: daily and sports programmes
    const id = `tvmaze-${s.id}-s${e.season}`;
    const seen = out.get(id);
    if (seen && seen.date <= e.airdate) continue;
    out.set(id, {
      id, type: 'tv', title: s.name, original: s.name, season: e.season, date: e.airdate, precision: precision(e.airdate),
      poster: s.image?.medium ?? null, score: s.weight / 10, url: s.url,
    });
  }
  return [...out.values()];
}

/** Both sources; the same season of the same show appears once. TMDB wins (Hebrew names), TVmaze fills gaps. */
export async function series(previous = []) {
  const results = await Promise.allSettled([process.env.TMDB_KEY ? tmdbSeries() : Promise.reject(new Error('TMDB_KEY is not set')), tvmazeSeries()]);
  results.filter((r) => r.status === 'rejected').forEach((r) => console.log(`  tv: ${r.reason.message}`));
  if (results.every((r) => r.status === 'rejected')) throw new Error('no source answered');
  // Half an answer would make titles vanish for a day, so yesterday's full list is better.
  if (process.env.TMDB_KEY && previous.length && results.some((r) => r.status === 'rejected')) throw new Error('one source failed');
  const byKey = new Map();
  for (const item of results.flatMap((r) => r.value ?? [])) {
    const key = `${plain(item.original)}|${item.season}`;
    if (!byKey.has(key)) byKey.set(key, item);
  }
  return [...byKey.values()];
}

// ---------- RAWG ----------
export async function games() {
  const key = process.env.RAWG_KEY.trim();
  const pages = await mapLimit([1, 2, 3, 4, 5, 6], 2, (page) => getJSON(
    `https://api.rawg.io/api/games?${new URLSearchParams({ key, dates: `${FROM},${TO}`, ordering: '-added', page_size: 40, page })}`,
  ));
  return pages.flatMap((p) => p.results).filter((g) => inWindow(g.released) && !g.tba).map((g) => ({
    id: `rawg-${g.id}`, type: 'games', title: g.name, original: g.name, date: g.released, precision: precision(g.released),
    poster: g.background_image, platforms: (g.parent_platforms ?? []).map((p) => p.platform.name), score: g.added,
    url: `https://rawg.io/games/${g.slug}`,
  }));
}

// ---------- Put together ----------
export async function collect(previous) {
  const sources = { movies: [films, 'TMDB_KEY'], tv: [series, null], games: [games, 'RAWG_KEY'] };
  const failed = [];
  const parts = await Promise.all(Object.entries(sources).map(async ([type, [run, needs]]) => {
    const kept = (previous?.items ?? []).filter((x) => x.type === type && x.date >= FROM);
    try {
      if (needs && !process.env[needs]) throw new Error(`${needs} is not set`);
      const found = await run(kept);
      if (!found.length) throw new Error('empty answer');
      const top = [...new Map(found.map((x) => [x.id, x])).values()].sort((a, b) => b.score - a.score).slice(0, MAX_PER_TYPE);
      console.log(`${type}: ${top.length}`);
      return top.map(({ score, ...x }, i) => ({ ...x, rank: i + 1 }));
    } catch (err) {
      failed.push(type);
      console.log(`${type}: ${err.message}; kept ${kept.length} from before`);
      return kept;
    }
  }));
  const items = parts.flat().sort((a, b) => a.date.localeCompare(b.date) || a.rank - b.rank);
  return { data: { version: 1, updated: new Date().toISOString(), items }, failed };
}

if (process.argv[1]?.endsWith('fetch-releases.mjs')) {
  const file = process.argv[2] ?? 'releases.json';
  let previous = null;
  try { previous = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ }
  const { data, failed } = await collect(previous);
  if (!data.items.length) { console.error('nothing collected'); process.exit(1); }
  writeFileSync(file, `${JSON.stringify(data)}\n`);
  if (failed.length) console.log(`::warning::Not updated today: ${failed.join(', ')}`);
}
