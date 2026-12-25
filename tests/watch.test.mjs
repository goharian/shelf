// Where to watch: the daily collector against a pretend TMDB, and the site reading its files.
import { ok } from './ok.mjs';
import { collectWatch, toFiles } from '../tools/fetch-watch.mjs';
import { shardOf, watchQuery, whereToWatch } from '../js/data/watch.js';

process.env.TMDB_KEY = 'SECRETKEY';
const film = (id, title, original, year, votes) => ({ id, title, original_title: original, release_date: `${year}-01-01`, vote_count: votes });
const filler = Array.from({ length: 10 }, (_, i) => film(100 + i, `Filler ${i}`, `Filler ${i}`, 2000, 1));
const HE = { 1: 'חולית', 2: 'חולית' };
const on = { // service → films
  8: [film(1, 'Dune', 'Dune', 2021, 900), film(3, 'Spirited Away', '千と千尋の神隠し', 2001, 800), film(4, 'The Empire Strikes Back', 'The Empire Strikes Back', 1980, 700), ...filler],
  2: [film(1, 'Dune', 'Dune', 2021, 900), film(2, 'Dune', 'Dune', 1984, 90), ...filler],
  99: [film(1, 'Dune', 'Dune', 2021, 900)],
};
const json = (o) => ({ ok: true, status: 200, json: async () => o });
let files = {};
globalThis.fetch = async (u) => {
  const { host, pathname: p, searchParams: q } = new URL(u);
  if (host === 'raw.githubusercontent.com') return json(files[p.match(/(\d\d)\.json$/)[1]]);
  if (p === '/3/watch/providers/movie') return json({ results: [[8, 'Streamy', '/a1.jpg'], [2, 'Shop', '/x"y.jpg'], [99, 'Tiny']].map(([provider_id, provider_name, logo_path]) => ({ provider_id, provider_name, logo_path })) });
  if (p === '/3/watch/providers/tv') return json({ results: [{ provider_id: 8, provider_name: 'Streamy', logo_path: '/a1.jpg' }] });
  if (p === '/3/discover/movie') return json({ total_pages: 1, results: on[q.get('with_watch_providers')].map((f) => (q.get('language') === 'he-IL' && HE[f.id] ? { ...f, title: HE[f.id] } : f)) });
  if (p === '/3/discover/tv') return json({ total_pages: 1, results: [{ id: 7, name: 'Dune', original_name: 'Dune', first_air_date: '2000-12-03', vote_count: 5 }, ...filler.map((f) => ({ id: f.id, name: f.title, original_name: f.title, first_air_date: '2000-01-01', vote_count: 1 }))] });
  if (/^\/3\/(movie|tv)\/\d+\/watch\/providers$/.test(p)) return json({ results: { IL: { flatrate: [{ provider_id: 8 }], rent: [{ provider_id: 2 }] } } });
  return { ok: false, status: 404 };
};

const data = await collectWatch();
files = toFiles(data);
ok('subscription and store told apart, tiny service left out', Object.values(data.services).map((x) => x.slice(0, 2).join()).join('|') === 'Shop,store|Streamy,stream', JSON.stringify(data.services));
ok('no key in the files', !JSON.stringify(files).includes('SECRET'));
const at = (title, o = {}) => whereToWatch({ category: 'movies', title, ...o });
const names = (list) => list.map((x) => x.name).join();
const dune = await at('Dune');
ok('without a year: the best known, with both kinds', dune.year === 2021 && names(dune.stream) === 'Streamy' && names(dune.store) === 'Shop' && dune.url.includes('/movie/1/'), JSON.stringify(dune));
ok('icon address, and none when the path looks odd', dune.stream[0].logo === 'https://image.tmdb.org/t/p/w154/a1.jpg' && dune.store[0].logo === null, JSON.stringify(dune));
const old = await at('Dune (1984)');
ok('with a year: that film only', old.year === 1984 && !old.stream.length && old.store.length === 1, JSON.stringify(old));
ok('a year nobody has: nothing', await at('Dune (1950)') === null);
ok('Hebrew name', (await at('חולית'))?.year === 2021);
ok('English name of a foreign film', (await at('Spirited Away'))?.year === 2001);
ok('series are apart from films', (await at('Dune – Season 1', { category: 'tv' }))?.url.includes('/tv/7/'));
ok('Star Wars episode names', (await at('Star Wars: Episode V – The Empire Strikes Back', { category: 'starwars', format: 'film', released: '1980-05' }))?.year === 1980);
ok('unknown title', await at('Nothing Like It') === null);
ok('names built into every object are not titles', await at('constructor') === null);
ok('first film has its later and earlier names', watchQuery({ category: 'starwars', format: 'film', released: '1977-05', title: 'Star Wars: Episode IV – A New Hope' }).names.includes('star wars'));
ok('file numbers are stable', /^\d\d$/.test(shardOf('dune')) && shardOf('dune') === shardOf('dune'));
