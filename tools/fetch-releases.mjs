// Collects upcoming films, series and games into one JSON file for the "coming soon" page.
// Runs once a day in GitHub Actions (.github/workflows/releases.yml), so the site never needs the API keys.
//
//   TMDB_KEY=… RAWG_KEY=… node tools/fetch-releases.mjs out.json
//
// Films: TMDB (Israeli date when there is one). Series: TMDB + TVmaze (new shows and new seasons).
// Games: IGDB (IGDB_ID + IGDB_SECRET, optional), RAWG and Wikidata (no key). If a source fails or has no key, that type keeps what the previous file had.

import { gameCovers } from '../js/data/games.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { worldOf } from '../js/data/franchises.js';
import { track } from '../js/data/moves.js';

const YEARS_AHEAD = 5;
const MAX_NEAR = { movies: 150, tv: 150, games: 200 }; // until the end of the coming year
const MAX_FAR = 60; // per type, for each year after that
const TOP_NEAR = { movies: 40, tv: 40, games: 75 }; // "highlights"
const TOP_FAR = 20;
const MAX_UNDATED = 100; // games that were announced without any date
const TOP_UNDATED = 40;
const UNDATED = '9999-12-31'; // sorts after everything; with precision 'none'
const EROTIC = 42; // IGDB's theme; such games are left out, whichever source knows them
const STALE_DAYS = 730; // announced once and not touched since: probably forgotten
const IMG = 'https://image.tmdb.org/t/p/w342';
const NOT_SERIES = '10763,10764,10766,10767'; // news, reality, soap, talk
const TVMAZE_TYPES = new Set(['Scripted', 'Animation', 'Documentary']);
const TVMAZE_MIN_WEIGHT = 85;
const WRESTLING = /\b(wrestling|wwe|tna)\b/i; // listed as scripted series

const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);
const FROM = day();
const NEAR_YEAR = Number(day(330).slice(0, 4));
const NEAR = `${NEAR_YEAR}-12-31`;
const LAST_YEAR = Number(FROM.slice(0, 4)) + YEARS_AHEAD;
const TO = `${LAST_YEAR}-12-31`;
const FAR_YEARS = Array.from({ length: LAST_YEAR - NEAR_YEAR }, (_, i) => NEAR_YEAR + 1 + i);
const inWindow = (d) => typeof d === 'string' && d >= FROM && d <= TO;
/** Databases use 31 December (or 1 January) when only the year is known. Close to it, it is a real date. */
const SOON = day(60);
const precision = (d) => (/-(12-31|01-01)$/.test(d) && d > SOON ? 'year' : 'day');
/** Loose dates are stored as the last day of their year, so they sort after the exact ones. */
const dated = (d) => (precision(d) === 'year' ? { date: `${d.slice(0, 4)}-12-31`, precision: 'year' } : { date: d, precision: 'day' });
const plain = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/&/g, 'and').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** A title nobody here could read (no Latin or Hebrew letters) is no use on the page. */
const readable = (s) => /[A-Za-z\u05D0-\u05EA]/.test(s ?? '');
/** Part of a world of this site: always a highlight. For films and games also by year, as a new one may share its name with an old one. */
const inWorld = (x) => [x.original, x.title].some((name) => worldOf({ category: x.type, title: x.type === 'tv' || x.precision === 'none' ? name : `${name} (${x.date.slice(0, 4)})` }));
const ROMAN = { ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 };
/** "Lords of the Fallen II" = "Lords of the Fallen 2"; "Exodus (Archetype Entertainment)" = "Exodus". */
const gameKey = (s) => plain(String(s).replace(/\([^)]*\)/g, '').replace(/×/g, 'x')).split(' ').map((w) => ROMAN[w] ?? w).join(' ');
export const USER_AGENT = { 'User-Agent': 'shelf-releases/1.0 (GitHub Actions)' };
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Errors name only the host and path: RAWG and TMDB v3 keys travel in the query string. */
export async function getJSON(url, headers = {}, { tries = 3, ...init } = {}) {
  const { host, pathname } = new URL(url);
  for (let i = 1; ; i += 1) {
    let status = 'no answer';
    try {
      const res = await fetch(url, { ...init, headers, signal: AbortSignal.timeout(60000) });
      if (res.ok) return await res.json();
      status = res.status;
    } catch { /* retried below */ }
    if (i >= tries || [401, 403, 404].includes(status)) throw new Error(`${host}${pathname}: ${status}`);
    await wait(2000 * i);
  }
}

/** Run `fn` over `list`, a few at a time. Items that fail are skipped, unless they all do. `least`: the share that must succeed. */
export async function mapLimit(list, limit, fn, { least = 0 } = {}) {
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
  if (error && found.length) console.log(`  ${list.length - found.length} of ${list.length} skipped: ${error.message}`);
  if (error && (!found.length || found.length < list.length * least)) throw error; // a short list must not replace a full one
  return found.filter(Boolean);
}

// ---------- TMDB ----------
export function tmdb(path, params = {}) {
  const key = process.env.TMDB_KEY.trim();
  const v4 = key.startsWith('ey'); // the long "read access token"; the short one is the v3 key
  const q = new URLSearchParams({ language: 'he-IL', ...params, ...(v4 ? {} : { api_key: key }) });
  return getJSON(`https://api.themoviedb.org/3${path}?${q}`, v4 ? { Authorization: `Bearer ${key}` } : {});
}

async function discover(path, params, pages) {
  const lists = await mapLimit(Array.from({ length: pages }, (_, i) => i + 1), 4, (page) => tmdb(path, { sort_by: 'popularity.desc', ...params, page }), { least: 0.6 });
  return [...new Set(lists.flatMap((l) => l.results.map((r) => r.id)))];
}

/** First cinema date in a country (types: 2 limited, 3 theatrical). */
function cinemaDate(movie, country) {
  const list = movie.release_dates?.results?.find((r) => r.iso_3166_1 === country)?.release_dates ?? [];
  return list.filter((r) => r.type === 2 || r.type === 3).map((r) => r.release_date.slice(0, 10)).sort()[0];
}

export async function films() {
  const ids = [
    ...await discover('/discover/movie', { 'primary_release_date.gte': FROM, 'primary_release_date.lte': NEAR }, 10),
    ...await discover('/discover/movie', { region: 'IL', with_release_type: '2|3', 'release_date.gte': FROM, 'release_date.lte': NEAR }, 4),
    ...(await Promise.all(FAR_YEARS.map((y) => discover('/discover/movie', { 'primary_release_date.gte': `${y}-01-01`, 'primary_release_date.lte': `${y}-12-31` }, 4)))).flat(),
  ];
  return mapLimit([...new Set(ids)], 8, async (id) => {
    const m = await tmdb(`/movie/${id}`, { append_to_response: 'release_dates' });
    const il = cinemaDate(m, 'IL');
    const date = il ?? cinemaDate(m, 'US') ?? m.release_date;
    if (!inWindow(date) || m.adult || !readable(m.title)) return null;
    return {
      id: `tmdb-movie-${id}`, type: 'movies', title: m.title, original: m.original_title, ...dated(date),
      region: il ? 'IL' : null, poster: m.poster_path ? IMG + m.poster_path : null, minutes: m.runtime || null,
      score: m.popularity, url: `https://www.themoviedb.org/movie/${id}`,
    };
  }, { least: 0.6 });
}

async function tmdbSeries() {
  const base = { without_genres: NOT_SERIES };
  const ids = [
    ...await discover('/discover/tv', { ...base, 'air_date.gte': FROM, 'air_date.lte': NEAR }, 10),
    ...await discover('/discover/tv', { ...base, 'first_air_date.gte': FROM, 'first_air_date.lte': NEAR }, 5),
    ...await discover('/discover/tv', { ...base, 'air_date.gte': `${NEAR_YEAR + 1}-01-01`, 'air_date.lte': TO }, 4),
    ...await discover('/discover/tv', { ...base, 'first_air_date.gte': `${NEAR_YEAR + 1}-01-01`, 'first_air_date.lte': TO }, 4),
  ];
  return mapLimit([...new Set(ids)], 8, async (id) => {
    const s = await tmdb(`/tv/${id}`);
    const season = (s.seasons ?? []).filter((x) => x.season_number > 0 && inWindow(x.air_date)).sort((a, b) => a.air_date.localeCompare(b.air_date))[0];
    if (!season || s.adult || !readable(s.name) || ['Reality', 'Talk Show', 'News'].includes(s.type) || WRESTLING.test(s.original_name)) return null;
    const poster = season.poster_path ?? s.poster_path;
    return {
      id: `tmdb-tv-${id}-s${season.season_number}`, type: 'tv', title: s.name, original: s.original_name, season: season.season_number,
      ...dated(season.air_date), poster: poster ? IMG + poster : null,
      score: s.popularity, url: `https://www.themoviedb.org/tv/${id}`,
    };
  }, { least: 0.6 });
}

// ---------- TVmaze ----------
export async function tvmazeSeries() {
  const episodes = await getJSON('https://api.tvmaze.com/schedule/full');
  const out = new Map();
  const skipped = new Set(); // names of sports, talk and reality shows, to clean the TMDB list too
  for (const e of episodes) {
    const s = e._embedded?.show;
    if (s && !TVMAZE_TYPES.has(s.type)) skipped.add(plain(s.name));
    if (!s || e.number !== 1 || !inWindow(e.airdate) || !TVMAZE_TYPES.has(s.type) || WRESTLING.test(s.name) || s.weight < TVMAZE_MIN_WEIGHT || !readable(s.name)) continue;
    if (e.season > 100) continue; // seasons numbered by year: daily and sports programmes
    const id = `tvmaze-${s.id}-s${e.season}`;
    const seen = out.get(id);
    if (seen && seen.date <= e.airdate) continue;
    out.set(id, {
      id, type: 'tv', title: s.name, original: s.name, season: e.season, ...dated(e.airdate),
      poster: s.image?.medium ?? null, score: s.weight / 10, url: s.url,
    });
  }
  return { items: [...out.values()], skipped };
}

/** Both sources; the same season of the same show appears once. TMDB wins (Hebrew names), TVmaze fills gaps. */
export async function series(previous = []) {
  const results = await Promise.allSettled([process.env.TMDB_KEY ? tmdbSeries() : Promise.reject(new Error('TMDB_KEY is not set')), tvmazeSeries()]);
  results.filter((r) => r.status === 'rejected').forEach((r) => console.log(`  tv: ${r.reason.message}`));
  if (results.every((r) => r.status === 'rejected')) throw new Error('no source answered');
  // Half an answer would make titles vanish for a day, so yesterday's full list is better.
  if (process.env.TMDB_KEY && previous.length && results.some((r) => r.status === 'rejected')) throw new Error('one source failed');
  const [fromTmdb, fromTvmaze] = [results[0].value ?? [], results[1].value ?? { items: [], skipped: new Set() }];
  const byKey = new Map();
  for (const item of fromTmdb) if (!fromTvmaze.skipped.has(plain(item.original))) byKey.set(`${plain(item.original)}|${item.season}`, item);
  for (const item of fromTvmaze.items) {
    const key = `${plain(item.original)}|${item.season}`;
    const same = byKey.get(key);
    if (same) same.score += 20; // both know it: more likely to matter
    else byKey.set(key, item);
  }
  return [...byKey.values()];
}

// ---------- RAWG ----------
async function rawgGames() {
  const key = process.env.RAWG_KEY.trim();
  const found = [];
  for (let page = 1; page <= 6; page += 1) {
    const p = await getJSON(`https://api.rawg.io/api/games?${new URLSearchParams({ key, dates: `${FROM},${NEAR}`, ordering: '-added', page_size: 40, page })}`);
    found.push(...p.results);
    if (!p.next) break;
  }
  // Only the coming year: further away RAWG is mostly made-up dates (dozens of games "in 2030").
  return found.filter((g) => inWindow(g.released) && !g.tba && readable(g.name)).map((g) => ({
    id: `rawg-${g.id}`, type: 'games', title: g.name, original: g.name, ...dated(g.released),
    poster: g.background_image, platforms: (g.parent_platforms ?? []).map((p) => p.platform.name), score: g.added,
    url: `https://rawg.io/games/${g.slug}`,
  }));
}

// ---------- IGDB (Twitch) ----------
const IGDB_PRECISION = { 0: 'day', 1: 'month', 2: 'year', 3: 'quarter', 4: 'quarter', 5: 'quarter', 6: 'quarter' };
export async function igdbHeaders() {
  const id = process.env.IGDB_ID.trim();
  const { access_token: token } = await getJSON('https://id.twitch.tv/oauth2/token', {}, {
    method: 'POST', body: new URLSearchParams({ client_id: id, client_secret: process.env.IGDB_SECRET.trim(), grant_type: 'client_credentials' }),
  });
  return { 'Client-ID': id, Authorization: `Bearer ${token}`, Accept: 'application/json' };
}
async function igdbGames() {
  const sec = (d, end = '00:00:00') => Date.parse(`${d}T${end}Z`) / 1000;
  const headers = await igdbHeaders();
  // game_type: 0 main game, 4 standalone expansion, 8 remake, 9 remaster, 10 expanded game
  const list = await getJSON('https://api.igdb.com/v4/games', headers, {
    method: 'POST',
    body: `fields name,url,hypes,first_release_date,cover.image_id,platforms.abbreviation,release_dates.date,release_dates.date_format,themes;
      where first_release_date >= ${sec(FROM)} & first_release_date <= ${sec(TO, '23:59:59')} & hypes > 0 & game_type = (0,4,8,9,10);
      sort hypes desc; limit 500;`,
  });
  // Announced, with no date at all.
  const undated = await getJSON('https://api.igdb.com/v4/games', headers, {
    method: 'POST',
    body: `fields name,url,hypes,cover.image_id,platforms.abbreviation,game_status.status,updated_at,themes;
      where first_release_date = null & version_parent = null & hypes > 0 & game_type = (0,4,8,9,10);
      sort hypes desc; limit 500;`,
  });
  const entry = (g, date, precise) => ({
    id: `igdb-${g.id}`, type: 'games', title: g.name, original: g.name, date, precision: precise,
    poster: g.cover?.image_id ? `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.cover.image_id}.jpg` : null,
    platforms: (g.platforms ?? []).map((p) => p.abbreviation).filter(Boolean), score: g.hypes, url: g.url, adult: (g.themes ?? []).includes(EROTIC),
  });
  const fresh = sec(day(-STALE_DAYS));
  const dated = list.map((g) => {
    const date = new Date(g.first_release_date * 1000).toISOString().slice(0, 10);
    const formats = (g.release_dates ?? []).filter((r) => r.date === g.first_release_date).map((r) => IGDB_PRECISION[r.date_format]).filter(Boolean);
    const exact = ['day', 'month', 'quarter', 'year'].find((p) => formats.includes(p)) ?? precision(date);
    return entry(g, date, exact);
  }).filter((g) => g.precision !== 'year' || g.date > SOON);
  const open = undated.filter((g) => !/^(released|offline|cancel|rumou?r|delist)/i.test(g.game_status?.status ?? '') && g.updated_at >= fresh).map((g) => entry(g, UNDATED, 'none'));
  return [...dated, ...open].filter((g) => readable(g.title));
}

// ---------- Wikidata ----------
const WIKIDATA_GAMES = () => `SELECT ?i ?iLabel (MIN(?d) AS ?date) (MAX(?p) AS ?prec) (SAMPLE(?s) AS ?links) (SAMPLE(?a) AS ?article) WHERE {
  ?i wdt:P31 wd:Q7889; p:P577/psv:P577 ?v; wikibase:sitelinks ?s.
  ?v wikibase:timeValue ?d; wikibase:timePrecision ?p.
  FILTER(?d >= "${FROM.slice(0, 4)}-01-01"^^xsd:dateTime && ?d <= "${TO}"^^xsd:dateTime) FILTER(?s >= 2)
  FILTER NOT EXISTS { ?i wdt:P577 ?e. FILTER(?e < "${FROM.slice(0, 4)}-01-01"^^xsd:dateTime) }
  OPTIONAL { ?a schema:about ?i; schema:isPartOf <https://en.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". }
} GROUP BY ?i ?iLabel ORDER BY DESC(?links) LIMIT 800`;

/** Cover art of Wikipedia articles, 50 at a time. */
async function wikiPosters(urls) {
  const titles = urls.map((u) => decodeURIComponent(u.split('/wiki/')[1]).replaceAll('_', ' '));
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: 2, prop: 'pageimages', piprop: 'thumbnail', pithumbsize: 342, pilicense: 'any', pilimit: 50, titles: titles.slice(i, i + 50).join('|') });
    const j = await getJSON(`https://en.wikipedia.org/w/api.php?${q}`, USER_AGENT);
    for (const p of j.query.pages) out[p.title] = p.thumbnail?.source;
  }
  return urls.map((_, i) => out[titles[i]] ?? null);
}

async function wikidataGames() {
  const j = await getJSON(`https://query.wikidata.org/sparql?${new URLSearchParams({ format: 'json', query: WIKIDATA_GAMES() })}`, USER_AGENT);
  const found = j.results.bindings.map((b) => {
    const exact = b.date.value.slice(0, 10);
    // 11 = day, 10 = month, 9 = year. 1 January marked as a day is a year typed carelessly.
    const p = Number(b.prec.value) >= 11 && !exact.endsWith('-01-01') ? 'day' : Number(b.prec.value) === 10 ? 'month' : 'year';
    // Loose dates sort after the exact ones of their month or year.
    const date = p === 'day' ? exact : p === 'year' ? `${exact.slice(0, 4)}-12-31` : new Date(Date.UTC(+exact.slice(0, 4), +exact.slice(5, 7), 0)).toISOString().slice(0, 10);
    const id = b.i.value.split('/').pop();
    return { id: `wikidata-${id}`, type: 'games', title: b.iLabel.value, original: b.iLabel.value, date, precision: p, poster: null, platforms: [], score: Number(b.links.value), url: b.article?.value ?? b.i.value };
  }).filter((g) => readable(g.title) && !/^Q\d+$/.test(g.title) && g.date >= FROM && g.date <= TO
    && (g.precision !== 'year' || g.date > SOON)); // "some time this year" in December is out of date
  const articles = found.filter((g) => g.url.includes('/wiki/') && g.url.includes('wikipedia'));
  try {
    const posters = await wikiPosters(articles.map((g) => g.url));
    articles.forEach((g, i) => { g.poster = posters[i]; });
  } catch (err) { console.log(`  covers: ${err.message}`); }
  return found;
}

/** Games that only Wikidata listed often have a cover in the IGDB catalog of the site (see js/data/games.js). */
export async function withCovers(list, find = gameCovers) {
  let failed = 0;
  await Promise.all(list.filter((g) => !g.poster).map(async (g) => {
    const year = g.date === UNDATED ? null : Number(g.date.slice(0, 4));
    try { g.poster = (await find(g.title, year))[0]?.url ?? null; } catch { failed += 1; } // tried again tomorrow
  }));
  if (failed) console.log(`  covers: no answer for ${failed} games`);
  return list;
}

/** The same game appears once. The first source that knows it gives the date; the others fill in what is missing. */
export async function games(previous = []) {
  const sources = [
    process.env.IGDB_ID && process.env.IGDB_SECRET && ['IGDB', igdbGames],
    process.env.RAWG_KEY && ['RAWG', rawgGames],
    ['Wikidata', wikidataGames],
  ].filter(Boolean);
  const results = await Promise.allSettled(sources.map(([, run]) => run()));
  results.forEach((r, i) => console.log(`  ${sources[i][0]}: ${r.status === 'fulfilled' ? r.value.length : r.reason.message}`));
  if (results.every((r) => r.status === 'rejected')) throw new Error('no source answered');
  if (previous.length && results.some((r) => r.status === 'rejected')) throw new Error('one source failed');
  const EXACT = ['none', 'year', 'quarter', 'month', 'day'];
  const byKey = new Map();
  for (const { value = [] } of results) {
    const top = Math.max(1, ...value.filter((g) => g.precision !== 'none').map((g) => g.score));
    for (const g of value) {
      const score = (g.score / top) * 10;
      const same = byKey.get(gameKey(g.title));
      if (!same) { byKey.set(gameKey(g.title), { ...g, score }); continue; }
      same.score += score;
      same.adult ||= g.adult;
      same.poster ??= g.poster;
      if (!same.platforms.length) same.platforms = g.platforms;
      if (EXACT.indexOf(g.precision) > EXACT.indexOf(same.precision)) Object.assign(same, { date: g.date, precision: g.precision });
      if (g.title.length < same.title.length) Object.assign(same, { title: g.title, original: g.original }); // "Exodus", not "Exodus (Studio)"
    }
  }
  return withCovers([...byKey.values()].filter((g) => !g.adult).map(({ adult: _, ...g }) => g));
}

// ---------- Put together ----------
export async function collect(previous) {
  const sources = { movies: [films, 'TMDB_KEY'], tv: [series, null], games: [games, null] };
  const failed = [];
  const parts = await Promise.all(Object.entries(sources).map(async ([type, [run, needs]]) => {
    const kept = (previous?.items ?? []).filter((x) => x.type === type && x.date >= FROM);
    try {
      if (needs && !process.env[needs]) throw new Error(`${needs} is not set`);
      const found = await run(kept);
      if (!found.length) throw new Error('empty answer');
      const unique = [...new Map(found.map((x) => [x.id, x])).values()].sort((a, b) => b.score - a.score);
      // Ranked separately for the coming year and for each later one, or the later ones would never make the list.
      // Far-off titles without a poster are mostly drafts and jokes.
      const pick = (list, max, top) => list.slice(0, max).map(({ score, ...x }, i) => ({ ...x, rank: i + 1, top: i < top || inWorld(x) }));
      const list = [
        ...pick(unique.filter((x) => x.date <= NEAR), MAX_NEAR[type], TOP_NEAR[type]),
        ...FAR_YEARS.flatMap((y) => pick(unique.filter((x) => x.date.startsWith(`${y}-`) && x.poster), MAX_FAR, TOP_FAR)),
        ...pick(unique.filter((x) => x.precision === 'none'), MAX_UNDATED, TOP_UNDATED),
      ];
      const years = {};
      for (const x of list) years[x.date.slice(0, 4)] = (years[x.date.slice(0, 4)] ?? 0) + 1;
      console.log(`${type}: ${list.length} ${JSON.stringify(years)}`);
      return list;
    } catch (err) {
      failed.push(type);
      console.log(`${type}: ${err.message}; kept ${kept.length} from before`);
      return kept;
    }
  }));
  const items = parts.flat().sort((a, b) => a.date.localeCompare(b.date) || a.rank - b.rank);
  return { data: { version: 1, updated: new Date().toISOString(), items, ...track(previous, items, FROM) }, failed };
}

if (process.argv[1]?.endsWith('fetch-releases.mjs')) {
  const file = process.argv[2] ?? 'releases.json';
  let previous = null;
  try { previous = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run */ }
  const { data, failed } = await collect(previous);
  if (!data.items.length) { console.error('nothing collected'); process.exit(1); }
  writeFileSync(file, `${JSON.stringify(data)}\n`);
  console.log(`dates: ${data.changes.filter((c) => c.at === FROM).length} changed today, ${Object.keys(data.pending).length} waiting, ${data.changes.length} in all`);
  if (failed.length) console.log(`::warning::Not updated today: ${failed.join(', ')}`);
}
