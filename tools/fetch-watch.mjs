// Collects which streaming services and stores in Israel have each film and series, for "where to watch" on the site.
// Runs once a day in GitHub Actions, so the site never needs the API key. The data is JustWatch's, through TMDB.
//
//   TMDB_KEY=… node tools/fetch-watch.mjs out-folder
//
// Writes one small file per group of titles; js/data/watch.js says what is in them and reads them.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapLimit, tmdb } from './fetch-releases.mjs';
import { plain } from '../js/data/wiki.js';
import { REGION, SHARDS, shardOf } from '../js/data/watch.js';

const PARALLEL = 10;
const MAX_PAGES = { stream: 400, store: 150 }; // 20 titles a page, the best known first
const MIN_SERVICE = 10; // titles; smaller ones are noise
const KINDS = { movie: 'm', tv: 't' };
const STREAM = ['flatrate', 'free', 'ads'];
const STORE = ['rent', 'buy'];

const discover = (type, service, kind, page, language) => tmdb(`/discover/${type}`, {
  watch_region: REGION, with_watch_providers: service, with_watch_monetization_types: (kind === 'store' ? STORE : STREAM).join('|'),
  sort_by: 'vote_count.desc', page, language,
});

/** Subscription or store? The search mixes services of one title, so a few titles are asked about directly. */
async function kindOf(type, service) {
  const { results } = await tmdb(`/discover/${type}`, { watch_region: REGION, with_watch_providers: service, sort_by: 'vote_count.desc' });
  if (results.length < MIN_SERVICE) return null;
  const answers = await mapLimit(results.slice(0, 6), 3, (r) => tmdb(`/${type}/${r.id}/watch/providers`));
  const votes = (groups) => answers.filter((a) => groups.some((g) => a.results?.[REGION]?.[g]?.some((p) => p.provider_id === service))).length;
  const [stream, store] = [votes(STREAM), votes(STORE)];
  return stream || store ? (stream >= store ? 'stream' : 'store') : null;
}

export async function collectWatch() {
  const services = {};
  const titles = new Map(); // "m123" → { id, type, year, votes, names, on }
  await Promise.all(Object.entries(KINDS).map(async ([type, letter]) => {
    const { results } = await tmdb(`/watch/providers/${type}`, { watch_region: REGION });
    const known = await mapLimit(results, 4, async (p) => {
      const kind = services[p.provider_id]?.[1] ?? await kindOf(type, p.provider_id);
      if (!kind) return null;
      services[p.provider_id] ??= [p.provider_name, kind, p.logo_path ?? null];
      const pages = Math.min((await discover(type, p.provider_id, kind, 1, 'he-IL')).total_pages, MAX_PAGES[kind]);
      return Array.from({ length: pages }, (_, i) => ['he-IL', 'en-US'].map((language) => ({ service: p.provider_id, kind, page: i + 1, language }))).flat();
    });
    const lists = await mapLimit(known.flat(), PARALLEL, async (job) => ({ ...job, results: (await discover(type, job.service, job.kind, job.page, job.language)).results }));
    for (const { service, results: found } of lists) {
      for (const r of found) {
        const key = letter + r.id;
        const t = titles.get(key) ?? { id: r.id, type: letter, year: 0, votes: 0, names: new Set(), on: new Set() };
        t.year = Number((r.release_date ?? r.first_air_date ?? '').slice(0, 4)) || 0;
        t.votes = Math.max(t.votes, r.vote_count ?? 0);
        for (const name of [r.title ?? r.name, r.original_title ?? r.original_name]) if (plain(name)) t.names.add(plain(name));
        t.on.add(service);
        titles.set(key, t);
      }
    }
  }));
  return { services, titles: [...titles.values()] };
}

/** One object per file. Sorted, so a file changes only when its titles do. */
export function toFiles({ services, titles }) {
  const files = Object.fromEntries(Array.from({ length: SHARDS }, (_, i) => [String(i).padStart(2, '0'), {}]));
  for (const t of [...titles].sort((a, b) => b.votes - a.votes || a.id - b.id)) {
    for (const name of t.names) {
      const file = files[shardOf(name)];
      if (!Object.hasOwn(file, name)) file[name] = []; // a title may be called "constructor"
      file[name].push([t.id, t.type, t.year, [...t.on].sort((a, b) => a - b)]);
    }
  }
  return Object.fromEntries(Object.entries(files).map(([shard, names]) => [shard, { services, titles: Object.fromEntries(Object.keys(names).sort().map((n) => [n, names[n]])) }]));
}

const countTitles = (files) => Object.values(files).reduce((n, f) => n + Object.keys(f.titles).length, 0);

if (process.argv[1]?.endsWith('fetch-watch.mjs')) {
  const dir = process.argv[2] ?? 'watch';
  mkdirSync(dir, { recursive: true });
  const old = {};
  for (const f of readdirSync(dir)) { try { old[f] = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { /* rewritten below */ } }
  const data = await collectWatch();
  const files = toFiles(data);
  const [was, now] = [countTitles(old), countTitles(files)];
  console.log(`where to watch: ${data.titles.length} titles, ${Object.values(data.services).map(([name, kind]) => `${name} (${kind})`).join(', ')}`);
  // A bad day at the source should not empty the site.
  if (now < 500 || now < was * 0.6) { console.error(`only ${now} names, there were ${was}; kept the previous files`); process.exit(1); }
  for (const [shard, file] of Object.entries(files)) writeFileSync(join(dir, `${shard}.json`), `${JSON.stringify(file)}\n`);
}
