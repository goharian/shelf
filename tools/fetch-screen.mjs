// Collects what the page of a film or series tells (release, genres, length, seasons, trailer, who made it) from TMDB,
// for the ones people add on the site. Runs once a day in GitHub Actions, so the site never needs the key.
//
//   TMDB_KEY=… node tools/fetch-screen.mjs out-folder
//
// Every title takes a request of its own, so only new ones are asked about, and a part of the known ones every day.
// The first run may not get to all of them; the next ones go on from there, the best known first.
// Writes one small file per group of names, and under info/ one per group of titles; js/data/screen.js reads them.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapLimit, tmdb } from './fetch-releases.mjs';
import { SCREEN_DETAILS, screenFacts } from './fetch-titles.mjs';
import { plain } from '../js/data/wiki.js';
import { SHARDS, shardOf } from '../js/data/games.js';

const PARALLEL = 10;
const DAY_MS = 864e5;
const WEEK = 7;
const MONTH = 28;
const BUDGET_MS = 12 * 60 * 1000;
const KINDS = { m: 'movie', t: 'tv' };
const DATE = { m: 'primary_release_date', t: 'first_air_date' };
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

/** The best known of every period, Hebrew ones, which have few votes, and what is new or coming. 20 titles a page. */
const lists = (type, now) => {
  const best = { sort_by: 'vote_count.desc', 'vote_count.gte': 10 };
  const between = (from, to) => ({ ...(from && { [`${DATE[type]}.gte`]: from }), ...(to && { [`${DATE[type]}.lte`]: to }) });
  const periods = type === 'm' ? [['', '1989-12-31'], ['1990-01-01', '2004-12-31'], ['2005-01-01', '2014-12-31'], ['2015-01-01', '']] : [['', '2009-12-31'], ['2010-01-01', '']];
  return [
    ...periods.map(([from, to]) => [{ ...best, ...between(from, to) }, type === 'm' ? 200 : 150]),
    [{ sort_by: 'vote_count.desc', with_original_language: 'he' }, 40],
    [{ sort_by: 'popularity.desc', ...between(iso(now - 365 * DAY_MS), iso(now + 365 * DAY_MS)) }, 50],
  ];
};

/** Title key ("m603", "t1396") → votes. */
async function known(now, pages) {
  const jobs = Object.keys(KINDS).flatMap((type) => lists(type, now).flatMap(([params, n]) => Array.from({ length: Math.min(n, pages) }, (_, i) => ({ type, params: { ...params, page: i + 1 } }))));
  const votes = new Map();
  const answers = await mapLimit(jobs, PARALLEL, async ({ type, params }) => ({ type, results: (await tmdb(`/discover/${KINDS[type]}`, params)).results }), { least: 0.6 });
  for (const { type, results } of answers) for (const r of results) if (!r.adult) votes.set(type + r.id, r.vote_count ?? 0);
  return votes;
}

function namesOf(r) {
  const english = r.translations?.translations?.find((t) => t.iso_639_1 === 'en')?.data;
  return [...new Set([r.title ?? r.name, english?.title ?? english?.name, r.original_title ?? r.original_name].map(plain).filter(Boolean))];
}

/**
 * `old` and the result: Map of title key → { year, names, facts }, and the votes, which decide between namesakes.
 * A series, and a film that is new or not out yet, is asked about again once a week; other films every four weeks.
 */
export async function collectScreen(old = new Map(), { now = Date.now(), budget = BUDGET_MS, pages = Infinity } = {}) {
  const until = Date.now() + budget;
  const votes = await known(now, pages);
  const today = Math.floor(now / DAY_MS);
  const fresh = iso(now - 90 * DAY_MS);
  const isDue = (key, { facts }) => { const every = key[0] === 't' || !facts.r || facts.r >= fresh ? WEEK : MONTH; return Number(shardOf(key)) % every === today % every; };
  const byVotes = [...votes].sort((a, b) => b[1] - a[1]).map(([key]) => key);
  const due = [...byVotes.filter((k) => !old.has(k)), ...[...old].filter(([k, t]) => isDue(k, t)).map(([k]) => k)];
  const titles = new Map(old);
  let asked = 0;
  if (due.length) {
    await mapLimit(due, PARALLEL, async (key) => {
      if (Date.now() > until) return null;
      asked += 1;
      const r = await tmdb(`/${KINDS[key[0]]}/${key.slice(1)}`, SCREEN_DETAILS);
      const facts = screenFacts(KINDS[key[0]], r);
      titles.set(key, { year: Number(facts.r?.slice(0, 4)) || 0, names: namesOf(r), facts });
      return true;
    });
  }
  return { titles, votes, asked, left: due.length - asked };
}

const emptyFiles = () => Object.fromEntries(Array.from({ length: SHARDS }, (_, i) => [String(i).padStart(3, '0'), {}]));
const sorted = (file) => Object.fromEntries(Object.keys(file).sort().map((k) => [k, file[k]]));

/** Sorted, so a file changes only when its titles do. */
export function toFiles({ titles, votes }) {
  const names = emptyFiles();
  const info = emptyFiles();
  for (const [key, t] of [...titles].sort((a, b) => (votes.get(b[0]) ?? 0) - (votes.get(a[0]) ?? 0) || (a[0] < b[0] ? -1 : 1))) {
    info[shardOf(key)][key] = t.facts;
    for (const name of t.names) {
      const file = names[shardOf(name)];
      if (!Object.hasOwn(file, name)) file[name] = []; // a title may be called "constructor"
      file[name].push([Number(key.slice(1)), key[0], t.year]);
    }
  }
  for (const all of [names, info]) for (const shard of Object.keys(all)) all[shard] = sorted(all[shard]);
  return { names, info };
}

/** The other way: what the previous files know. */
export function fromFiles({ names, info }) {
  const titles = new Map(Object.values(info).flatMap((file) => Object.entries(file).map(([key, facts]) => [key, { year: Number(facts.r?.slice(0, 4)) || 0, names: [], facts }])));
  for (const file of Object.values(names)) for (const [name, list] of Object.entries(file)) for (const [id, type] of list) titles.get(type + id)?.names.push(name);
  for (const [key, t] of titles) if (!t.names.length) titles.delete(key); // half saved: asked about again
  return titles;
}

if (process.argv[1]?.endsWith('fetch-screen.mjs')) {
  const dir = process.argv[2] ?? 'screen';
  const infoDir = join(dir, 'info');
  mkdirSync(infoDir, { recursive: true });
  const read = (from) => Object.fromEntries(readdirSync(from).filter((f) => /^\d{3}\.json$/.test(f)).map((f) => { try { return [f.slice(0, 3), JSON.parse(readFileSync(join(from, f), 'utf8'))]; } catch { return [f, {}]; } }));
  const old = fromFiles({ names: read(dir), info: read(infoDir) });
  const found = await collectScreen(old);
  const files = toFiles(found);
  const count = (type) => [...found.titles.keys()].filter((k) => k[0] === type).length;
  console.log(`film and series details: ${count('m')} films, ${count('t')} series (there were ${old.size}); asked about ${found.asked}, ${found.left} left for the next run; ${Math.round(JSON.stringify(files).length / 1024)} KB`);
  const write = (to, all) => { for (const [shard, file] of Object.entries(all)) writeFileSync(join(to, `${shard}.json`), `${JSON.stringify(file)}\n`); };
  write(dir, files.names);
  write(infoDir, files.info);
}
