// Game covers: the daily collector against a pretend IGDB, and the site reading its files.
import { ok } from './ok.mjs';
import { collectGames, isDue, toFiles } from '../tools/fetch-games.mjs';
import { gameCovers, nameKey, shardOf, upgradeCovers } from '../js/data/games.js';
import { largePoster, searchPosters } from '../js/data/posters.js';
import { suggest } from '../js/data/suggest.js';

process.env.IGDB_ID = 'ID'; process.env.IGDB_SECRET = 'SECRETKEY';
const at = (y) => Date.UTC(y, 5, 1) / 1000;
const game = (id, name, year, votes, o = {}) => ({ id, name, first_release_date: year && at(year), total_rating_count: votes, cover: { image_id: `co${id}` }, ...o });
const DB = [
  game(1, 'Doom', 1993, 500), game(2, 'Doom', 2016, 900), game(3, 'Pokémon Red Version', 1996, 300, { alternative_names: [{ name: 'Pocket Monsters Aka' }, { name: 'Pokemon Red' }] }),
  game(4, 'Final Fantasy VII', 1997, 800, { alternative_names: [{ name: 'FF7' }, { name: 'Final Fantasy 7' }] }), game(5, 'FF7', 2001, 1), game(6, 'Constructor', 1997, 5),
  game(7, 'Naughty', 2000, 9, { themes: [42] }), game(8, 'Celeste', 2018, 400), ...Array.from({ length: 600 }, (_, i) => game(100 + i, `Filler ${i}`, 2000, 1)),
];
let files = {}; let offline = false; const asked = [];
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u, init) => {
  const { host, pathname: p } = new URL(u);
  asked.push(host);
  if (host === 'id.twitch.tv') return json({ access_token: 'TOKEN' });
  if (host === 'api.igdb.com') { const last = Number(init.body.match(/id > (\d+)/)[1]); return json(DB.filter((g) => g.id > last).slice(0, 500)); }
  if (host === 'raw.githubusercontent.com') { if (offline) throw new Error('offline'); return json(files[p.match(/(\d{3})\.json$/)[1]]); }
  if (host === 'en.wikipedia.org') return json({ query: { pages: { 1: { index: 1, title: 'Celeste (video game)', description: '2018 video game', thumbnail: { source: 'https://upload.wikimedia.org/x/celeste.jpg' } }, 2: { index: 2, title: 'Celeste Unknown', description: 'video game', thumbnail: { source: 'https://upload.wikimedia.org/x/unknown.jpg' } } } } });
  return { ok: false, status: 404 };
};

files = toFiles(await collectGames({ pause: 0 }));
const id = async (t, y) => (await gameCovers(t, y)).map((c) => c.url.match(/(co\d+)\.jpg/)[1]).join();
ok('every page was read', Object.values(files).reduce((n, f) => n + Object.keys(f).length, 0) >= 606);
ok('collected once a week, and at once when there is no list', isDue(null) && isDue({ at: 'x' }) && !isDue({ at: '2026-12-27T03:17:00Z' }, Date.parse('2027-01-02T03:17:00Z')) && isDue({ at: '2026-12-27T03:17:00Z' }, Date.parse('2027-01-03T03:10:00Z')));
ok('no key in the files', !/SECRET|TOKEN/.test(JSON.stringify(files)));
ok('without a year: the best known first', await id('Doom') === 'co2,co1');
ok('with a year: that game only', await id('Doom (1993)') === 'co1' && await id('DOOM', '2016') === 'co2' && await id('Doom (1950)') === '');
ok('accents and other names', await id('pokemon red version') === 'co3' && await id('Pokémon Red') === 'co3' && await id('Final Fantasy 7') === 'co4');
ok('a real name comes before a nickname', await id('FF7') === 'co5,co4');
ok('names built into every object', await id('Constructor') === 'co6' && await id('valueOf') === '');
ok('adult games are left out', await id('Naughty') === '');
ok('"(video game)" is not part of the name', await id('Celeste (video game)') === 'co8');
ok('stable files', shardOf(nameKey('Doom')) === shardOf('doom') && /^\d{3}$/.test(shardOf('doom')));

ok('a game that is added gets the IGDB cover', (await searchPosters({ category: 'games', title: 'Celeste' }, 1))[0].url.includes('/t_cover_big/co8.jpg'));
ok('a game IGDB does not know falls back to Wikipedia', (await searchPosters({ category: 'games', title: 'Celeste Unknown' }, 1))[0].source === 'Wikipedia');
let list = []; await suggest('games', 'celeste', { onList: (l) => { list = l; } });
ok('suggestions carry the cover', list.find((s) => s.name === 'Celeste')?.poster.includes('co8') && list.find((s) => s.name === 'Celeste Unknown')?.poster.includes('wikimedia'), JSON.stringify(list));

ok('larger copies', largePoster('https://images.igdb.com/igdb/image/upload/t_cover_big/co8.jpg') === 'https://images.igdb.com/igdb/image/upload/t_1080p/co8.jpg'
  && largePoster('https://image.tmdb.org/t/p/w342/a-B1.jpg') === 'https://image.tmdb.org/t/p/w780/a-B1.jpg' && largePoster('https://upload.wikimedia.org/x.jpg') === null && largePoster(null) === null);

// Games from before the catalog
const WIKI = 'https://upload.wikimedia.org/x/old.jpg';
const OLD = '2026-12-01T00:00:00.000Z';
const mk = (i, title, poster, updatedAt = OLD, category = 'games') => ({ id: i, title, poster, updatedAt, category });
const run = async (items) => {
  const state = { items }; const done = {};
  await upgradeCovers({ getState: () => state, improvePoster: (i, u) => { done[i] = u; } }, { resolve: (i) => i.poster ?? WIKI, save: (e, u) => { done[e.id] = `auto ${u}`; }, wait: async () => {} });
  return done;
};
const items = [mk('a', 'Celeste', WIKI), mk('b', 'Celeste', null, '2027-01-01T00:00:00.000Z'), mk('c', 'Celeste', WIKI, '2027-01-01T00:00:00.000Z'), mk('d', 'Celeste', 'https://example.com/mine.jpg'), mk('e', 'Celeste', 'none'), mk('f', 'Celeste', WIKI, OLD, 'movies'), mk('g', 'Nothing', WIKI)];
const saved = new Map(); globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) };
const done = await run(items);
ok('old pictures are replaced; chosen, own, none and other categories stay', Object.keys(done).join() === 'a,b' && done.a.includes('co8') && done.b.startsWith('auto '), JSON.stringify(done));
asked.length = 0; await run(items);
ok('once a day', asked.length === 0);
offline = true; saved.clear(); await run([mk('z', 'Some Other Name', WIKI)]);
ok('no connection: tried again on the next visit', saved.size === 0);
