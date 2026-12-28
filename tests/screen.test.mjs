// Details of films and series: the daily collector against a pretend TMDB, and the site reading its files.
import { ok } from './ok.mjs';
import { collectScreen, fromFiles, toFiles } from '../tools/fetch-screen.mjs';
import { screenDetails } from '../js/data/screen.js';

process.env.TMDB_KEY = 'SECRETKEY';
const DAY = 864e5;
const NOW = Date.parse('2026-12-28T03:17:00Z');
const film = (id, title, date, votes, o = {}) => ({ id, title, original_title: title, release_date: date, vote_count: votes, runtime: 100 + id, genres: [{ name: 'דרמה' }], credits: { crew: [{ job: 'Director', name: `Director ${id}` }, { job: 'Writer', name: 'W' }] }, ...o });
const FILMS = [
  film(1, 'חולית', '2021-09-15', 900, { original_title: 'Dune', videos: { results: [{ site: 'YouTube', type: 'Trailer', key: 'dune12345' }] } }), film(2, 'חולית', '1984-12-14', 90, { original_title: 'Dune' }),
  film(3, 'המסע המופלא', '2001-07-20', 800, { original_title: '千と千尋の神隠し', translations: { translations: [{ iso_639_1: 'en', data: { title: 'Spirited Away' } }] } }),
  film(4, 'Star Wars', '1977-05-25', 700), film(5, 'constructor', '2000-01-01', 1), film(6, 'Coming Film', '2027-06-01', 0), film(7, 'Adults', '2000-01-01', 5, { adult: true }),
];
const SHOWS = [{ id: 1, name: 'שובר שורות', original_name: 'Breaking Bad', first_air_date: '2008-01-20', vote_count: 999, number_of_seasons: 5, number_of_episodes: 62, created_by: [{ name: 'Vince Gilligan' }], genres: [{ name: 'פשע' }] }];
let files = { names: {}, info: {} }; let asked = []; let down = false; let offline = false;
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u) => {
  const { host, pathname: p, searchParams: q } = new URL(u);
  if (host === 'raw.githubusercontent.com') { if (offline) throw new Error('offline'); return json((p.includes('/info/') ? files.info : files.names)[p.match(/(\d{3})\.json$/)[1]]); }
  if (down) return { ok: false, status: 401 };
  const list = p.includes('/movie') ? FILMS : SHOWS;
  if (p.startsWith('/3/discover/')) return json({ results: q.get('page') === '1' ? list : [] });
  const [, id] = p.match(/^\/3\/(?:movie|tv)\/(\d+)$/) ?? [];
  asked.push(p);
  return json(list.find((x) => x.id === Number(id)));
};
const collect = (old, o) => { asked = []; return collectScreen(old, { now: NOW, pages: 1, ...o }); };

const first = await collect();
files = toFiles(first);
ok('every title is asked about once, adult films are not', asked.length === 7 && !asked.includes('/3/movie/7') && first.left === 0, asked.join());
ok('no key in the files', !JSON.stringify(files).includes('SECRET'));

const at = (title, o = {}) => screenDetails({ category: 'movies', title, ...o });
const dune = await at('Dune');
ok('a film: release, genres, length, director, trailer', dune.released === '2021-09-15' && dune.genres.join() === 'דרמה' && dune.minutes === 101 && dune.by.join() === 'Director 1' && dune.trailer === 'dune12345', JSON.stringify(dune));
ok('of films with one name: the year decides, else the best known', (await at('Dune (1984)')).minutes === 102 && (await at('חולית')).minutes === 101 && (await at('Dune (1950)')).minutes === 0);
ok('the release it was added from decides first', (await at('Dune', { release: { id: 'tmdb-movie-2', date: '1984-12-14', precision: 'day' } })).minutes === 102);
ok('a typed release date counts as the year', (await at('Dune', { release: { id: '', date: '1984-12-14', precision: 'day' } })).minutes === 102);
ok('announced without a date: by name', (await at('Dune', { release: { id: '', date: '9999-12-31', precision: 'none' } })).minutes === 101);
ok('English name of a foreign film', (await at('Spirited Away')).released === '2001-07-20');
const show = await at('Breaking Bad – Season 2', { category: 'tv', release: { id: 'x', date: '2027-01-01', precision: 'day' } });
ok('a series: first broadcast, seasons, episodes, creator', show.released === '2008-01-20' && show.seasons === 5 && show.episodes === 62 && show.by.join() === 'Vince Gilligan', JSON.stringify(show));
ok('films and series are apart', (await at('Breaking Bad')).released === '' && (await at('Dune', { category: 'tv' })).released === '');
ok('Star Wars films', (await at('Star Wars: Episode IV – A New Hope', { category: 'starwars', format: 'film', released: '1977-05' })).minutes === 104);
ok('names built into every object', (await at('constructor')).minutes === 105 && (await at('valueOf')).minutes === 0);

const old = fromFiles(files);
ok('the files hold all that is needed for the next day', old.size === 7 && JSON.stringify(toFiles({ titles: old, votes: first.votes })) === JSON.stringify(files));
const days = [];
for (let d = 0; d < 28; d += 1) { await collect(old, { now: NOW + d * DAY }); days.push(...asked); }
const times = (p) => days.filter((x) => x === p).length;
ok('known ones again: a film every four weeks, a series and a coming film every week', times('/3/movie/1') === 1 && times('/3/tv/1') === 4 && times('/3/movie/6') === 4, days.join());
const none = await collect(new Map(), { budget: -1 });
ok('out of time: the rest is left for the next run', none.asked === 0 && none.left === 7);
const some = new Map([...old].filter(([k]) => k !== 'm3')); await collect(some);
ok('a new title is asked about at once', asked.includes('/3/movie/3'));
down = true;
ok('a refusal is an error, so the previous files stay', await collect(old).then(() => false, () => true));
offline = true;
const { screenDetails: anew } = await import('../js/data/screen.js?offline');
ok('no connection is not "nothing found"', await anew({ category: 'movies', title: 'Dune' }).then(() => false, () => true));
