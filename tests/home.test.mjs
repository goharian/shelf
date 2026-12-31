// What the home page counts and offers: the built-in Star Wars checklist, and what was added last.
import { ok } from './ok.mjs';
import { createStore } from '../js/data/store.js';
import { createSeedState } from '../js/data/seed.js';
import { listItems, nowPlaying, overallStats, shownCategories, upNext } from '../js/data/selectors.js';
import { evaluate } from '../js/data/achievements.js';
import { isWorldOn } from '../js/data/franchises.js';
import { mergeStates } from '../js/data/merge.js';
import { normalizeState } from '../js/data/schema.js';
import { buildSoon, waitingCount } from '../js/data/releases.js';
import { inkAt } from '../js/pixel/world.js';

// The title of the world at every quarter of an hour: heading, line below it, and the heading on a phone.
const hours = Array.from({ length: 96 }, (_, i) => i / 4);
for (const [name, from, to] of [['heading', 0.11, 0.28], ['line below', 0.3, 0.41], ['phone heading', 0.48, 0.6]]) {
  const weak = hours.filter((h) => { const t = inkAt(h, from, to); return t.contrast < 3 && !t.edge; });
  ok(`the ${name} can be read at any hour`, !weak.length, weak.join());
}
ok('dark text by day, light text by night', inkAt(12, 0.11, 0.28).ink === '#14111d' && inkAt(23, 0.11, 0.28).ink === '#fff8e8');
ok('an outline only where no colour is enough', hours.every((h) => !inkAt(h, 0.11, 0.41).edge || inkAt(h, 0.11, 0.41).contrast < 3) && !inkAt(12, 0.48, 0.6).edge && Boolean(inkAt(17.75, 0.48, 0.6).edge));

let saved = JSON.stringify(createSeedState());
const store = createStore({ load: () => JSON.parse(saved), save: (s) => { saved = JSON.stringify(s); return true; } });
const year = new Date().getFullYear() + 1;
const ahsoka = [{ id: 'tv-1', type: 'tv', title: 'Ahsoka', original: 'Ahsoka', season: 2, date: `${year}-03-01`, precision: 'day', rank: 1, platforms: [] }];

ok('a new visitor starts from zero', overallStats(store.getState()).total === 0);
ok('and waits for nothing', buildSoon(store.getState(), ahsoka).mine.length === 0);
const first = store.addItem({ title: 'Hades', category: 'games' });
ok('the first item is the only one counted', overallStats(store.getState()).total === 1);
store.addItem({ title: 'Dune', category: 'books' });
store.addItem({ title: 'Seen', category: 'movies', status: 'completed' });
ok('what was added last comes first, without what is finished', upNext(store.getState()).map((i) => i.title).join() === 'Dune,Hades');
store.updateItem(first.id, { status: 'in_progress' });
ok('nor what was started', upNext(store.getState()).map((i) => i.title).join() === 'Dune');
store.toggleSwWatching('sw-ahsoka');
ok('Star Wars counts once something in it was marked', overallStats(store.getState()).total === 31);
ok('and a new season of a series that was started is waited for', buildSoon(store.getState(), ahsoka).mine.length === 1);

// ---- Taking Star Wars out of the backlog, and bringing it back
{
  let data = JSON.stringify(createSeedState());
  const shop = createStore({ load: () => JSON.parse(data), save: (s) => { data = JSON.stringify(s); return true; } });
  const now = () => shop.getState();
  const lists = () => shownCategories(now()).map((c) => c.id);
  const galaxy = () => evaluate(now()).filter((a) => a.section === 'galaxy').map((a) => a.id).join();
  ok('a new visitor does not have Star Wars in the backlog', !isWorldOn(now(), 'starwars') && !lists().includes('starwars') && galaxy() === '' && now().starWars.length === 28);
  shop.setWorld('starwars', true);
  ok('it can be added before anything in it is marked', lists().includes('starwars') && galaxy().includes('master'));
  shop.reset();
  shop.toggleSwWatched('sw-ep4');
  ok('marking something adds it, so whoever already used it keeps it', isWorldOn(now(), 'starwars') && !now().worlds.starwars);
  shop.toggleSwWatched('sw-ep4');
  ok('and taking the mark back removes it', !isWorldOn(now(), 'starwars'));
  shop.addSwTitle({ title: 'Starfighter', format: 'film', released: '2027-05' });
  ok('adding a title of your own adds it too', isWorldOn(now(), 'starwars'));
  shop.reset();
  shop.toggleSwWatched('sw-ep4');
  shop.toggleSwWatching('sw-andor');
  shop.setWorld('starwars', false);
  ok('removed: no list, nothing in progress', !lists().includes('starwars') && lists().length === 4 && nowPlaying(now()).length === 0);
  ok('what was watched still counts', overallStats(now()).total === 1 && overallStats(now()).completed === 1);
  ok('and so does a trophy that was won, without those that are left', galaxy() === 'padawan');
  ok('the marks are kept', now().starWars.length === 28 && now().starWars.find((t) => t.id === 'sw-andor').status === 'watching');
  ok('removed after a reload too', !isWorldOn(createStore({ load: () => JSON.parse(data), save: () => true }).getState(), 'starwars'));
  const untouched = createStore({ load: () => createSeedState(), save: () => true }).getState();
  ok('and on a device where nobody chose', !isWorldOn(mergeStates(untouched, now()), 'starwars') && !isWorldOn(mergeStates(now(), untouched), 'starwars'));
  shop.toggleSwWatched('sw-ep5');
  ok('ticking what was watched does not bring it back', !isWorldOn(now(), 'starwars') && overallStats(now()).completed === 2);
  shop.toggleSwWatching('sw-ahsoka');
  ok('starting to watch something does', isWorldOn(now(), 'starwars') && nowPlaying(now()).length === 2 && overallStats(now()).total === 28);
}
{
  const list = (n, status) => Array.from({ length: n }, (_, i) => ({ id: `i${i}`, category: 'games', title: `Game ${i}`, status, completedAt: status === 'completed' ? '2026-10-01T00:00:00.000Z' : null }));
  const endgame = (items) => evaluate(normalizeState({ ...createSeedState(), items })).find((a) => a.id === 'endgame');
  ok('finishing the first item is not the end of the game', !endgame(list(1, 'completed')).unlocked);
  ok('finishing a whole list is', endgame(list(25, 'completed')).unlocked && !endgame([...list(25, 'completed'), { id: 'x', category: 'books', title: 'Dune' }]).unlocked);
}

// ---- Podcasts and albums are lists that are added when wanted
{
  const open = (state) => createStore({ load: () => JSON.parse(JSON.stringify(state)), save: () => true });
  const lists = (s) => shownCategories(s.getState()).map((c) => c.id).join();
  const trophies = (s) => evaluate(s.getState()).map((a) => a.id);
  const at = '2026-06-01T10:00:00.000Z';
  const item = (id, category, status, more) => ({ id, title: id, category, status, createdAt: at, updatedAt: at, ...more });
  const old = { ...createSeedState(), items: [
    item('Hades', 'games', 'planned'), item('Radiolab', 'podcasts', 'in_progress'), item('Discovery', 'albums', 'planned'),
    item('Later', 'albums', 'future', { release: { id: '', date: `${year}-05-01`, precision: 'day' } }),
    ...['One', 'Two', 'Three'].map((id) => item(id, 'albums', 'completed', { completedAt: at }))] };
  const s = open(old);
  ok('podcasts and albums are not shown until added', lists(s) === 'games,books,movies,tv' && lists(open(createSeedState())) === lists(s));
  ok('nothing in them is saved any less', s.getState().items.length === 7 && normalizeState(JSON.parse(s.exportData())).items.length === 7);
  ok('hidden: not in progress, not offered, not waited for', nowPlaying(s.getState()).length === 0 && upNext(s.getState()).map((i) => i.id).join() === 'Hades'
    && waitingCount(s.getState()) === 0 && buildSoon(s.getState(), []).mine.length === 0);
  ok('what was completed still counts', overallStats(s.getState()).completed === 3 && listItems(s.getState()).length === 4);
  ok('a trophy that was won stays, one that was not is gone', trophies(s).includes('world-albums') && !trophies(s).includes('world-podcasts'));
  s.setWorld('albums', true);
  ok('each is added by itself, with everything that was in it', lists(s) === 'games,books,movies,tv,albums' && waitingCount(s.getState()) === 1 && overallStats(s.getState()).total === 6);
  ok('and stays added on another device', lists(open(mergeStates(normalizeState(old), s.getState()))) === lists(s) && lists(open(mergeStates(s.getState(), normalizeState(old)))) === lists(s));
  s.setWorld('albums', false);
  ok('and can be taken out again', lists(s) === 'games,books,movies,tv');
  s.updateItem('Discovery', { rating: 8 });
  ok('a change in a hidden list does not bring it back', lists(s) === 'games,books,movies,tv');
  s.updateItem('Discovery', { status: 'in_progress' });
  ok('starting something in it does', lists(s).endsWith(',albums') && nowPlaying(s.getState()).length === 1);
  s.addItem({ title: 'Hardcore History', category: 'podcasts' });
  ok('and so does adding to it', lists(s) === 'games,books,movies,tv,podcasts,albums');
  const tour = open({ ...createSeedState(), items: ['games', 'books', 'movies', 'tv'].map((c) => item(c, c, 'completed', { completedAt: at })) });
  ok('the tour trophy needs only the four main lists', evaluate(tour.getState()).find((a) => a.id === 'tour').unlocked);
}
