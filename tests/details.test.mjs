// Details of item pages: kept on the device, found ahead of time, and given up when the list needs the room.
import { ok } from './ok.mjs';

const saved = new Map(); let room = Infinity;
globalThis.localStorage = {
  getItem: (k) => saved.get(k) ?? null, removeItem: (k) => saved.delete(k),
  setItem: (k, v) => { if ([...saved].reduce((n, [key, x]) => n + (key === k ? 0 : x.length), v.length) > room) throw new Error('QuotaExceededError'); saved.set(k, v); },
};
let asked = []; let offline = false; let hold = null;
const json = (o) => ({ ok: true, status: 200, json: async () => o });
const WIKI = { query: { pages: { 1: { title: 'Heat (film)', extract: 'A film about a robbery.', description: '1995 film' } } } };
const FILM = { r: '2001-02-03', g: ['דרמה'], m: 111 };
globalThis.fetch = async (u) => {
  const { host, pathname: p } = new URL(u);
  asked.push(p);
  if (offline) throw new Error('offline');
  if (host === 'en.wikipedia.org' && /Heat/.test(u)) return json(WIKI);
  if (host !== 'raw.githubusercontent.com') return { ok: false, status: 404 };
  if (p.includes('/titles/')) return json({ botw: { o: 'About it', g: ['הרפתקה'] }, 'iron-man-3': { o: 'Tony', g: ['פעולה'] } });
  if (p.includes('/games/')) { await hold; return json(p.includes('/info/') ? { co1: { r: '2017-03-03', on: ['PC'] } } : {}); }
  if (p.includes('/screen/')) return json(p.includes('/info/') ? { m1: FILM } : { heat: [[1, 'm', 2001]] });
  if (p.includes('/watch/')) return json({ services: { 8: ['Netflix', 'stream', null] }, titles: { heat: [[1, 'm', 2001, [8]]] } });
  return { ok: false, status: 404 };
};

const { createDetailsFinder, findDetails, findWatch, isTold, savedDetails, savedSummary, savedWatch } = await import('../js/data/details.js');
const { forgetKept, keep, kept, isFresh } = await import('../js/data/kept.js');
const { createLocalStorageAdapter } = await import('../js/data/storage.js');

const heat = { id: 'a', category: 'movies', title: 'Heat' };
ok('nothing is kept at first', savedDetails(heat, null) === null && savedWatch(heat, null) === null);
offline = true;
const lost = await findDetails(heat, null);
ok('no connection: empty details, nothing kept', !lost.whole && lost.details.released === '' && savedDetails(heat, null) === null);
offline = false;
await findDetails(heat, null); await findWatch(heat, null);
const at = savedDetails(heat, null);
ok('found details are there at once the next time', at.fresh && at.details.minutes === 111 && at.details.genres.join() === 'דרמה' && savedWatch(heat, null).found.stream[0].name === 'Netflix', JSON.stringify(at));
ok('another release date is another film', savedDetails({ ...heat, release: { id: '', date: '1995-01-01' } }, null) === null);
const now = Date.now; Date.now = () => now() + 2 * 864e5;
ok('old ones are still shown, and asked about again', savedDetails(heat, null).details.minutes === 111 && !savedDetails(heat, null).fresh);
Date.now = now;
await findWatch({ category: 'movies', title: 'Unknown' }, null);
ok('no service has it: kept too', savedWatch({ category: 'movies', title: 'Unknown' }, null).found === null && savedWatch({ category: 'movies', title: 'Unknown' }, null).fresh);

let open; hold = new Promise((r) => { open = r; });
const spot = { world: { id: 'zelda' }, title: { id: 'botw', title: 'Breath of the Wild', date: '2017-03-03' } };
const parts = [];
const both = findDetails({ category: 'games', title: 'Breath of the Wild', poster: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg' }, spot, (d) => parts.push(d.about));
await new Promise((r) => { setTimeout(r, 20); });
const early = parts.join(); open();
const whole = await both;
ok('what the world knows comes first, the rest joins it', early === 'About it' && whole.details.about === 'About it' && whole.details.platforms.join() === 'PC', early);

for (let i = 0; i < 1605; i += 1) keep('about', `n${i}`, i);
ok('only the last ones are kept', !kept('about', 'n4') && kept('about', 'n5').v === 5 && kept('about', 'n1604').v === 1604 && !isFresh(undefined, 1));

// ---- In the background ----
forgetKept();
let tell; let state = { items: [heat, { id: 'b', category: 'books', title: 'Dune' }, { id: 'c', category: 'movies', title: 'Iron Man 3', status: 'completed' }], starWars: [] };
const finder = createDetailsFinder({ getState: () => state, subscribe: (f) => { tell = f; } }, { delay: 1, gap: 1 });
await new Promise((r) => { setTimeout(r, 150); });
const { titleOf } = await import('../js/data/franchises.js');
const iron = state.items[2];
ok('everything in the list is found ahead of time, a franchise title too', savedDetails(heat, null)?.details.minutes === 111 && savedWatch(heat, null) && kept('details', `marvel/${titleOf(iron).title.id}`) && !kept('details', 'books|Dune|||'), [...saved.keys()].join());
ok('summaries too, on the device only', savedSummary(heat)?.text === 'A film about a robbery.' && savedSummary(iron) === undefined, JSON.stringify(savedSummary(heat)));
ok('a summary in Hebrew is enough, one in English only when there is no other', isTold({ about: 'תקציר' }) && !isTold({ about: 'About' }) && isTold({ about: 'About', noHebrew: true }) && !isTold({ about: '', noHebrew: true }) && !isTold(null));
asked = []; await finder.run();
ok('nothing is asked twice', asked.length === 0, asked.join());

// Reading our own files doesn't wait in line, and what was just added doesn't wait for the summaries of the others.
state = { items: Array.from({ length: 8 }, (_, i) => ({ id: `g${i}`, category: 'games', title: `Game ${i}`, poster: 'https://images.igdb.com/igdb/image/upload/t_cover_big/co1.jpg' })), starWars: [] };
let added; createDetailsFinder({ getState: () => state, subscribe: (f) => { added = f; } }, { delay: 1, gap: 300 });
await new Promise((r) => { setTimeout(r, 40); });
const early8 = state.items.every((i) => savedDetails(i, null));
state = { ...state, items: [...state.items, { ...state.items[0], id: 'new', title: 'Just added' }] };
added(state); await new Promise((r) => { setTimeout(r, 40); });
ok('games of the list are found together, and a new one at once', early8 && savedDetails(state.items[8], null)?.details.released === '2017-03-03');
state = { items: [], starWars: [] }; tell(state, { replaced: true });
ok('a reset leaves nothing of the old list', savedDetails(heat, null) === null && !saved.has('shelf.pages.v1'));
await new Promise((r) => { setTimeout(r, 30); });

// ---- A full browser ----
keep('about', 'big', 'x'.repeat(500));
room = 700;
const adapter = createLocalStorageAdapter('list'); const list = { items: ['y'.repeat(300)], media: { about: { p: 'mine' } } };
ok('the list needs the room: the kept details go, all of the list stays', adapter.save(list) && !saved.has('shelf.pages.v1') && adapter.load().media.about.p === 'mine');
keep('about', 'later', 1);
ok('and they do not come back to take it', !saved.has('shelf.pages.v1') && kept('about', 'later').v === 1);
