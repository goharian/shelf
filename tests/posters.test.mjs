// Posters of the franchise titles: the daily collector against pretend TMDB and IGDB, and the site using the result.
import { ok } from './ok.mjs';
import { collectPosters } from '../tools/fetch-posters.mjs';
import { applyPosters, sourcePage } from '../js/data/world-posters.js';
import { seasonCount, seasonsText } from '../js/data/episodes.js';

Object.assign(process.env, { TMDB_KEY: 'SECRETKEY', IGDB_ID: 'id', IGDB_SECRET: 'SECRETTOO' });
const world = { id: 'w', titles: [
  { id: 'new', category: 'movies', title: 'Dune (2021)', date: '2021-09-03' },
  { id: 'old', category: 'movies', title: 'Dune (1984)', date: '1984-12-14' },
  { id: 'show', category: 'tv', title: 'Arcane', date: '2021-11-06', also: ['Arcane: League of Legends'] },
  { id: 'odd', category: 'movies', title: 'Nothing Like It', date: '2001', poster: 'https://a.b/own.jpg' },
  { id: 'red', category: 'games', title: 'Pokémon Red and Blue', date: '1996-02-27', also: ['Pokémon Red', 'Pokémon Blue'] },
  { id: 'birds', category: 'movies', title: 'Birds of Prey', date: '2020-02-07' },
  { id: 'book', category: 'books', title: 'Dune – Frank Herbert', date: '1965' },
] };
let asked = [];
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u, o) => {
  const { pathname: p, searchParams: q, host } = new URL(u);
  asked.push(p);
  if (host === 'id.twitch.tv') return json({ access_token: 't' });
  if (p === '/3/search/movie') return json({ results: q.get('query') === 'Dune' ? [
    { id: 1, title: 'Dune World', release_date: '2021-01-01', poster_path: '/bad.jpg', vote_count: 9999 },
    { id: 2, title: 'Dune', release_date: '2021-09-15', poster_path: '/new.jpg', vote_count: 900 },
    { id: 3, title: 'Dune', release_date: '1984-12-14', poster_path: '/old.jpg', vote_count: 90 }] : q.get('query') === 'Birds of Prey' ? [{ id: 5, title: 'Birds of Prey (and the Emancipation)', release_date: '2020-02-05', poster_path: '/birds.jpg', vote_count: 5 }, { id: 7, title: 'Birds of Prey: World Premiere', release_date: '2020-02-01', poster_path: '/red-carpet.jpg', vote_count: 50 }, { id: 6, title: 'Birds of a Feather and Prey', release_date: '2019-01-01', poster_path: '/x.jpg', vote_count: 99 }] : [{ id: 4, title: 'Something Else', release_date: '2001-01-01', poster_path: '/no.jpg' }] });
  if (p === '/3/tv/77') return json({ seasons: [{ season_number: 0, air_date: '2020-01-01' }, { season_number: 1, air_date: '2021-11-06' }, { season_number: 2, air_date: '2024-11-09' }, { season_number: 3, air_date: '2099-01-01' }, { season_number: 4, air_date: null }] });
  if (p === '/3/search/tv') return json({ results: [{ id: 77, name: 'Arcane', first_air_date: '2021-11-06', poster_path: '/arcane.jpg' }] });
  if (p === '/v4/games') return json(o.body.includes('Pokémon Red') ? [{ name: 'Pokémon Red Version', url: 'https://www.igdb.com/games/pokemon-red-version', first_release_date: Date.parse('1996-02-27') / 1000, cover: { image_id: 'co1' } }] : []);
  return { ok: false, status: 404 };
};
const posters = await collectPosters({}, [world]);
const T = 'https://image.tmdb.org/t/p/w342';
ok('films are told apart by year', posters['w/new'].p === `${T}/new.jpg` && posters['w/new'].u === 'https://www.themoviedb.org/movie/2' && posters['w/old'].p === `${T}/old.jpg`, JSON.stringify(posters));
ok('series, with the seasons that are out', posters['w/show'].p === `${T}/arcane.jpg` && posters['w/show'].u.endsWith('/tv/77') && posters['w/show'].s === 2, JSON.stringify(posters['w/show']));
ok('a longer official name from the same year', posters['w/birds'].u.endsWith('/movie/5'));
ok('a game sold in two versions', posters['w/red']?.p.endsWith('/co1.jpg') && posters['w/red'].u === 'https://www.igdb.com/games/pokemon-red-version');
ok('no guess when the name differs, and no books', !('w/odd' in posters) && !('w/book' in posters));
ok('no key in the file', !JSON.stringify(posters).includes('SECRET'));
asked = [];
await collectPosters(posters, [world]);
ok('what was found is not asked about again', asked.sort().join() === '/3/search/movie,/3/tv/77', asked.join());
globalThis.fetch = async () => ({ ok: false, status: 401 });
ok('a refusal keeps what there was', Object.keys(await collectPosters(posters, [world])).length === 5);
ok('the site takes the posters', applyPosters(posters, [world]) && world.titles[0].poster === `${T}/new.jpg` && world.titles[3].poster === 'https://a.b/own.jpg');
ok('nothing new, nothing to draw', !applyPosters(posters, [world]));
ok('only the two known addresses', !applyPosters({ 'w/new': { p: 'https://evil.example/x.jpg', u: 'https://www.themoviedb.org.evil.example/movie/1' }, 'w/old': { p: 'javascript:alert(1)', u: 'javascript:alert(1)' }, 'w/show': { s: '<b>' } }, [world]));
ok('a wrong page is searched again', !(await collectPosters({ 'w/new': { p: `${T}/x.jpg`, u: 'https://www.themoviedb.org/movie/1516738' } }, [world]))['w/new']);

const [dune,, show, odd, red,, book] = world.titles;
ok('page at the source, or a search there', sourcePage(dune).url.endsWith('/movie/2') && sourcePage(red).site === 'IGDB' && sourcePage(odd).url === 'https://www.themoviedb.org/search/movie?query=Nothing%20Like%20It' && sourcePage(book) === null);
ok('seasons on the title', show.seasons === 2 && dune.seasons === undefined);
globalThis.fetch = async () => ({ ok: false, status: 401 });
const older = await collectPosters({ 'w/new': `${T}/new.jpg` }, [world]);
ok('a file of the earlier version keeps its posters', older['w/new'].p === `${T}/new.jpg`);

const media = (seasons, next = null) => ({ shows: { 'some show': { seasons, next, t: Date.now() } } });
const tv = { category: 'tv', title: 'Some Show' };
ok('seasons of a series in the list', seasonCount(tv, media([8, 8, 6])) === 3 && seasonCount(tv, {}) === null);
ok('an announced season does not count yet', seasonCount(tv, media([8, 8, 1], { s: 3, d: '2099-01-01', id: 1 })) === 2 && seasonCount(tv, media([8, 8, 1], { s: 3, d: '2020-01-01', id: 1 })) === 3);
ok('one season of a series, a film', seasonCount({ category: 'tv', title: 'Some Show – Season 2' }, media([8])) === null && seasonCount({ category: 'movies', title: 'Some Show' }, media([8])) === null);
ok('Star Wars series', seasonCount({ category: 'starwars', format: 'series', seasons: [true, false] }, {}) === 2);
ok('in words', seasonsText(1) === 'עונה אחת' && seasonsText(3) === '3 עונות' && seasonsText(null) === '');
