// Posters of the franchise titles: the daily collector against pretend TMDB and IGDB, and the site using the result.
import { ok } from './ok.mjs';
import { collectPosters } from '../tools/fetch-posters.mjs';
import { applyPosters } from '../js/data/world-posters.js';

Object.assign(process.env, { TMDB_KEY: 'SECRETKEY', IGDB_ID: 'id', IGDB_SECRET: 'SECRETTOO' });
const world = { id: 'w', titles: [
  { id: 'new', category: 'movies', title: 'Dune (2021)', date: '2021-09-03' },
  { id: 'old', category: 'movies', title: 'Dune (1984)', date: '1984-12-14' },
  { id: 'show', category: 'tv', title: 'Arcane', date: '2021-11-06', also: ['Arcane: League of Legends'] },
  { id: 'odd', category: 'movies', title: 'Nothing Like It', date: '2001', poster: 'https://a.b/own.jpg' },
  { id: 'red', category: 'games', title: 'Pokémon Red and Blue', date: '1996-02-27', also: ['Pokémon Red', 'Pokémon Blue'] },
  { id: 'book', category: 'books', title: 'Dune – Frank Herbert', date: '1965' },
] };
let asked = [];
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u, o) => {
  const { pathname: p, searchParams: q, host } = new URL(u);
  asked.push(p);
  if (host === 'id.twitch.tv') return json({ access_token: 't' });
  if (p === '/3/search/movie') return json({ results: q.get('query') === 'Dune' ? [
    { title: 'Dune World', release_date: '2021-01-01', poster_path: '/bad.jpg', vote_count: 9999 },
    { title: 'Dune', release_date: '2021-09-15', poster_path: '/new.jpg', vote_count: 900 },
    { title: 'Dune', release_date: '1984-12-14', poster_path: '/old.jpg', vote_count: 90 }] : [{ title: 'Something Else', release_date: '2001-01-01', poster_path: '/no.jpg' }] });
  if (p === '/3/search/tv') return json({ results: [{ name: 'Arcane', first_air_date: '2021-11-06', poster_path: '/arcane.jpg' }] });
  if (p === '/v4/games') return json(o.body.includes('Pokémon Red') ? [{ name: 'Pokémon Red Version', first_release_date: Date.parse('1996-02-27') / 1000, cover: { image_id: 'co1' } }] : []);
  return { ok: false, status: 404 };
};
const posters = await collectPosters({}, [world]);
const T = 'https://image.tmdb.org/t/p/w342';
ok('films are told apart by year', posters['w/new'] === `${T}/new.jpg` && posters['w/old'] === `${T}/old.jpg`, JSON.stringify(posters));
ok('series', posters['w/show'] === `${T}/arcane.jpg`);
ok('a game sold in two versions', posters['w/red']?.endsWith('/co1.jpg'));
ok('no guess when the name differs, and no books', !('w/odd' in posters) && !('w/book' in posters));
ok('no key in the file', !JSON.stringify(posters).includes('SECRET'));
asked = [];
await collectPosters(posters, [world]);
ok('what was found is not asked about again', asked.length === 1, asked.join());
globalThis.fetch = async () => ({ ok: false, status: 401 });
ok('a refusal keeps what there was', Object.keys(await collectPosters(posters, [world])).length === 4);
ok('the site takes the posters', applyPosters(posters, [world]) && world.titles[0].poster === `${T}/new.jpg` && world.titles[3].poster === 'https://a.b/own.jpg');
ok('nothing new, nothing to draw', !applyPosters(posters, [world]));
ok('only the two known addresses', !applyPosters({ 'w/new': 'https://evil.example/x.jpg', 'w/old': 'javascript:alert(1)' }, [world]));
