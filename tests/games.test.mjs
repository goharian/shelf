// Game covers: the daily collector against a pretend IGDB, and the site reading its files.
import { ok } from './ok.mjs';
import { collectGames, collectTimes, isDue, toFiles, toInfo } from '../tools/fetch-games.mjs';
import { gameCovers, gameDetails, nameKey, shardOf, upgradeCovers } from '../js/data/games.js';
import { mergeDetails } from '../js/data/title-details.js';
import { itemTime } from '../js/data/time.js';
import { normalizeMedia, posterKey } from '../js/data/media.js';
import { largePoster, searchPosters } from '../js/data/posters.js';
import { suggest } from '../js/data/suggest.js';

process.env.IGDB_ID = 'ID'; process.env.IGDB_SECRET = 'SECRETKEY';
const at = (y) => Date.UTC(y, 5, 1) / 1000;
const game = (id, name, year, votes, o = {}) => ({ id, name, first_release_date: year && at(year), total_rating_count: votes, cover: { image_id: `co${id}` }, ...o });
const DB = [
  game(1, 'Doom', 1993, 500), game(2, 'Doom', 2016, 900), game(3, 'Pokémon Red Version', 1996, 300, { alternative_names: [{ name: 'Pocket Monsters Aka' }, { name: 'Pokemon Red' }] }),
  game(4, 'Final Fantasy VII', 1997, 800, { alternative_names: [{ name: 'FF7' }, { name: 'Final Fantasy 7' }] }), game(5, 'FF7', 2001, 1), game(6, 'Constructor', 1997, 5),
  game(7, 'Naughty', 2000, 9, { themes: [42] }), game(8, 'Celeste', 2018, 400),
  game(9, 'Hades', 2020, 700, { genres: [{ name: 'Role-playing (RPG)' }, { name: 'Indie' }], platforms: [{ name: 'PC (Microsoft Windows)', abbreviation: 'PC' }, { name: 'Nintendo Switch', abbreviation: 'Switch' }], involved_companies: [{ developer: true, company: { name: 'Supergiant Games' } }, { developer: false, company: { name: 'Someone Else' } }], videos: [{ name: 'Gameplay', video_id: 'play12345' }, { name: 'Launch Trailer', video_id: 'launch123' }] }),
  ...Array.from({ length: 600 }, (_, i) => game(100 + i, `Filler ${i}`, 2000, 1)),
];
const TIMES = [{ id: 1, game_id: 9, hastily: 20 * 3600, normally: 44.8 * 3600 }, { id: 2, game_id: 8, hastily: 8.1 * 3600 }, { id: 3, game_id: 6, normally: 0 }, { id: 4, game_id: 1, normally: 17 * 60 }];
let files = {}; let info = {}; let offline = false; const asked = [];
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u, init) => {
  const { host, pathname: p } = new URL(u);
  asked.push(host);
  if (host === 'id.twitch.tv') return json({ access_token: 'TOKEN' });
  if (p === '/v4/game_time_to_beats') { const last = Number(init.body.match(/id > (\d+)/)[1]); return json(TIMES.filter((t) => t.id > last)); }
  if (host === 'api.igdb.com') { const last = Number(init.body.match(/id > (\d+)/)[1]); return json(DB.filter((g) => g.id > last).slice(0, 500)); }
  if (host === 'raw.githubusercontent.com') { if (offline) throw new Error('offline'); return json((p.includes('/info/') ? info : files)[p.match(/(\d{3})\.json$/)[1]]); }
  if (host === 'en.wikipedia.org') return json({ query: { pages: { 1: { index: 1, title: 'Celeste (video game)', description: '2018 video game', thumbnail: { source: 'https://upload.wikimedia.org/x/celeste.jpg' } }, 2: { index: 2, title: 'Celeste Unknown', description: 'video game', thumbnail: { source: 'https://upload.wikimedia.org/x/unknown.jpg' } } } } });
  return { ok: false, status: 404 };
};

const games = await collectGames({ pause: 0 });
files = toFiles(games);
info = toInfo(games, await collectTimes({ pause: 0 }));
const id = async (t, y) => (await gameCovers(t, y)).map((c) => c.url.match(/(co\d+)\.jpg/)[1]).join();
ok('every page was read', Object.values(files).reduce((n, f) => n + Object.keys(f).length, 0) >= 606);
ok('collected once a week, and at once when there is no list', isDue(null) && isDue({ at: 'x' }) && !isDue({ at: '2026-12-27T03:17:00Z' }, Date.parse('2027-01-02T03:17:00Z')) && isDue({ at: '2026-12-27T03:17:00Z' }, Date.parse('2027-01-03T03:10:00Z')));
ok('no key in the files', !/SECRET|TOKEN/.test(JSON.stringify([files, info])));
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

// What the page tells
const cover = (n) => `https://images.igdb.com/igdb/image/upload/t_cover_big/co${n}.jpg`;
const hades = await gameDetails({ title: 'Hades', poster: null });
ok('details: release, genres in Hebrew, developer, platforms, trailer, time', hades.released === '2020-06-01' && hades.genres.join() === 'תפקידים,אינדי' && hades.by.join() === 'Supergiant Games'
  && hades.platforms.join() === 'PC,Switch' && hades.trailer === 'launch123' && hades.time === 45 * 60, JSON.stringify(hades));
ok('the time without extras when there is no other, short games to five minutes', (await gameDetails({ title: 'Celeste' })).time === 8 * 60 && (await gameDetails({ title: 'Doom (1993)' })).time === 20);
ok('a time of zero is no time', (await gameDetails({ title: 'Constructor 1997' })).time === 0 && (await gameDetails({ title: 'Constructor' })).time === 0);
ok('of games with one name: the one on the poster, else the year, else the best known', (await gameDetails({ title: 'Doom', poster: cover(1) })).released.startsWith('1993')
  && (await gameDetails({ title: 'Doom' }, '1993-12-10')).released.startsWith('1993') && (await gameDetails({ title: 'Doom' })).released.startsWith('2016'));
ok('a poster that is gone from the list, or from elsewhere: by name', (await gameDetails({ title: 'Hades', poster: cover(9999) })).time === 2700 && (await gameDetails({ title: 'Hades', poster: 'https://example.com/x.jpg' })).time === 2700);
ok('unknown and adult games: nothing', (await gameDetails({ title: 'Nobody Knows This' })).released === '' && (await gameDetails({ title: 'Naughty', poster: cover(7) })).released === '');
const merged = mergeDetails({ ...hades, genres: [], by: ['Own'], time: 0 }, hades);
ok('own details first, the rest is filled in', merged.by.join() === 'Own' && merged.genres.length === 2 && merged.time === 2700);
const mine = { id: 'h', category: 'games', title: 'Hades', status: 'planned' };
const media = normalizeMedia({ lengths: { [posterKey(mine)]: { n: 1320, t: 1 } } }, { items: [mine], starWars: [] });
ok('the time that was found replaces the estimate, and typed hours replace both', itemTime(mine, media).total === 1320 && itemTime(mine, {}).total === 2700 && itemTime({ ...mine, hours: 10 }, media).total === 600);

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
let refused = false; await gameDetails({ title: 'Some Other Name' }).catch(() => { refused = true; });
ok('no connection is not "nothing found"', refused);
