// The page of a franchise title: the daily collector against pretend TMDB and IGDB, and its place in the world.
import { ok } from './ok.mjs';
import { collectTitles, gameFacts } from '../tools/fetch-titles.mjs';
import { cleanDetails } from '../js/data/title-details.js';
import { FRANCHISES, placeOf, titleOf } from '../js/data/franchises.js';

Object.assign(process.env, { TMDB_KEY: 'SECRETKEY', IGDB_ID: 'id', IGDB_SECRET: 'SECRETTOO' });
const world = { id: 'w', titles: [{ id: 'film', category: 'movies' }, { id: 'show', category: 'tv' }, { id: 'game', category: 'games', title: 'Some Game' }, { id: 'lost', category: 'movies' }] };
const posters = { 'w/film': { u: 'https://www.themoviedb.org/movie/1' }, 'w/show': { u: 'https://www.themoviedb.org/tv/2' }, 'w/game': { u: 'https://www.igdb.com/games/some-game' } };
let asked = []; let refuse = true; let hebrew = false;
const json = (o) => ({ ok: true, status: 200, json: async () => o });
const real = async (u) => {
  const { pathname: p, host } = new URL(u);
  asked.push(p);
  if (host === 'id.twitch.tv') return json({ access_token: 't' });
  if (p === '/3/movie/1') return json({ overview: '', genres: [{ name: 'פעולה' }], runtime: 128, translations: { translations: [{ iso_639_1: 'en', data: { overview: 'In English.' } }] }, credits: { crew: [{ job: 'Director', name: 'Ann' }, { job: 'Writer', name: 'Bob' }] }, videos: { results: [{ site: 'YouTube', type: 'Teaser', key: 'teaser123', official: true }, { site: 'YouTube', type: 'Trailer', key: 'trailer123' }, { site: 'Vimeo', type: 'Trailer', key: 'x' }] } });
  if (p === '/3/tv/2') return json({ overview: 'תקציר בעברית', genres: [], number_of_episodes: 18, created_by: [{ name: 'Dan' }] });
  if (p === '/v4/games') return json([{ id: 7, url: posters['w/game'].u, summary: 'A game.', genres: [{ name: 'Adventure' }, { name: 'New Kind' }], videos: [{ name: 'Gameplay', video_id: 'play12345' }, { name: 'Launch Trailer', video_id: 'launch123' }], involved_companies: [{ developer: true, company: { name: 'Studio' } }, { developer: false, company: { name: 'Publisher' } }], platforms: [{ name: 'PlayStation 5', abbreviation: 'PS5' }] }]);
  if (p === '/v4/game_time_to_beats') return json([{ game_id: 7, normally: 36500 }]);
  if (host === 'en.wikipedia.org') { if (refuse) return { ok: false, status: 429 }; return json({ query: { pages: { 1: { title: 'Some Game', extract: 'A video game.', description: 'video game', ...(hebrew && { langlinks: [{ lang: 'he', '*': 'משחק' }] }) } } } }); }
  if (host === 'he.wikipedia.org') return json({ query: { pages: { 1: { title: 'משחק', extract: 'משחק וידאו שבו השחקן יוצא להרפתקה ארוכה. '.repeat(4) } } } });
  return { ok: false, status: 404 };
};
globalThis.fetch = real;
const out = await collectTitles(posters, {}, [world], 0, { pause: 0 });
const { film, show, game, lost } = out.w;
ok('a film: English when there is no Hebrew, the trailer, the director', film.o === 'In English.' && film.y === 'trailer123' && film.m === 128 && film.by.join() === 'Ann' && film.g[0] === 'פעולה', JSON.stringify(film));
ok('a series: Hebrew summary and episodes, nothing empty kept', show.o === 'תקציר בעברית' && show.e === 18 && !('g' in show) && !('y' in show) && !('m' in show), JSON.stringify(show));
ok('a game: genres in Hebrew, the developer, the trailer', game.g.join() === 'הרפתקה,New Kind' && game.by.join() === 'Studio' && game.y === 'launch123' && game.on[0] === 'PS5', JSON.stringify(game));
ok('no page, no details; no keys in the file', !lost && !JSON.stringify(out).includes('SECRET'));
const days = [];
for (let d = 0; d < 7; d += 1) { asked = []; await collectTitles(posters, out, [world], d, { pause: 0 }); days.push(asked.filter((p) => p === '/3/movie/1').length); }
ok('a known film is asked about once a week', days.reduce((a, b) => a + b, 0) === 1, days.join());
globalThis.fetch = async () => ({ ok: false, status: 401 });
ok('a refusal keeps what there was', Object.keys((await collectTitles(posters, out, [world], 3, { pause: 0 })).w).length === 3);
// ---- Hebrew summaries of games ----
globalThis.fetch = real;
const again = async (previous, day) => { asked = []; return (await collectTitles(posters, previous, [world], day, { pause: 0 })).w.game; };
ok('Wikipedia refuses: English stays, and it is looked for again', game.o === 'A game.' && game.w === undefined && game.h === 600, JSON.stringify(game));
refuse = false; hebrew = true;
const told = await again(out, 0);
ok('a Hebrew summary with its article', told.o.startsWith('משחק וידאו') && told.w === `https://he.wikipedia.org/wiki/${encodeURIComponent('משחק')}` && told.g.length === 2, JSON.stringify(told));
const later = await again({ w: { game: told } }, 0);
ok('it stays the next day, without asking', later.o === told.o && later.w === told.w && !asked.includes('/w/api.php'));
const seen = cleanDetails(told);
ok('the page credits the article', seen.aboutUrl === told.w && !seen.noHebrew && cleanDetails({ w: 'https://evil.example/' }).aboutUrl === '');
const none = []; for (let d = 0; d < 7; d += 1) { const g = await again({ w: { game: { ...game, w: 0 } } }, d); none.push(asked.includes('/w/api.php') ? 1 : 0); if (!none.at(-1) && (g.w !== 0 || g.o !== 'A game.')) none.push(99); }
ok('none in Hebrew: known, and at most one look a week', cleanDetails({ w: 0 }).noHebrew && none.reduce((a, b) => a + b, 0) <= 1, none.join());
globalThis.fetch = async () => ({ ok: false, status: 401 });

const moved = { ...posters, 'w/film': { u: 'https://www.themoviedb.org/movie/9' } };
ok('details of a page that was wrong are dropped', !(await collectTitles(moved, out, [world], 3, { pause: 0 })).w.film);

const clean = cleanDetails({ o: 5, g: ['a', 7], m: -3, y: '"><script>', by: 'x' });
ok('the site takes only what it expects', clean.about === '' && clean.genres.join() === 'a' && clean.minutes === 0 && clean.trailer === '' && !clean.by.length);
ok('platforms have names people know', cleanDetails({ on: ['PC', 'XONE', 'Series X|S', 'constructor'] }).platforms.join() === 'PC,Xbox One,Xbox Series X|S,constructor');
const many = Array.from({ length: 12 }, (_, i) => `P${i}`);
ok('every platform is kept', gameFacts({ platforms: many.map((name) => ({ name })) }).on.length === 12 && cleanDetails({ on: many }).platforms.length === 12);
ok('nothing collected yet', cleanDetails(null).about === '' && cleanDetails(undefined).platforms.length === 0);

ok('every title has a place, and neighbours point at each other', FRANCHISES.every((w) => w.titles.every((t) => {
  const { n, of, next } = placeOf(w, t.id);
  return n >= 1 && n <= of && (!next || placeOf(w, next.id).prev.id === t.id);
})));
const hit = titleOf({ category: 'movies', title: 'Iron Man 3' });
ok('an item knows its title', hit?.world.id === 'marvel' && hit.title.title === 'Iron Man 3' && titleOf({ category: 'movies', title: 'Heat' }) === null);
