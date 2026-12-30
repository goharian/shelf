// What the home page counts and offers: the built-in Star Wars checklist, and what was added last.
import { ok } from './ok.mjs';
import { createStore } from '../js/data/store.js';
import { createSeedState } from '../js/data/seed.js';
import { nowPlaying, overallStats, shownCategories, upNext } from '../js/data/selectors.js';
import { evaluate } from '../js/data/achievements.js';
import { isWorldOn } from '../js/data/franchises.js';
import { mergeStates } from '../js/data/merge.js';
import { normalizeState } from '../js/data/schema.js';
import { backlogTime } from '../js/data/time.js';
import { buildSoon } from '../js/data/releases.js';

let saved = JSON.stringify(createSeedState());
const store = createStore({ load: () => JSON.parse(saved), save: (s) => { saved = JSON.stringify(s); return true; } });
const year = new Date().getFullYear() + 1;
const ahsoka = [{ id: 'tv-1', type: 'tv', title: 'Ahsoka', original: 'Ahsoka', season: 2, date: `${year}-03-01`, precision: 'day', rank: 1, platforms: [] }];

ok('a new visitor starts from zero', overallStats(store.getState()).total === 0 && backlogTime(store.getState()).left === 0);
ok('and waits for nothing', buildSoon(store.getState(), ahsoka).mine.length === 0);
const first = store.addItem({ title: 'Hades', category: 'games' });
ok('the first item is the only one counted', overallStats(store.getState()).total === 1 && backlogTime(store.getState()).worlds.map((w) => w.id).join() === 'games');
store.addItem({ title: 'Dune', category: 'books' });
store.addItem({ title: 'Seen', category: 'movies', status: 'completed' });
ok('what was added last comes first, without what is finished', upNext(store.getState()).map((i) => i.title).join() === 'Dune,Hades');
store.updateItem(first.id, { status: 'in_progress' });
ok('nor what was started', upNext(store.getState()).map((i) => i.title).join() === 'Dune');
store.toggleSwWatching('sw-ahsoka');
ok('Star Wars counts once something in it was marked', overallStats(store.getState()).total === 31 && backlogTime(store.getState()).worlds.some((w) => w.id === 'starwars'));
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
  ok('removed: no list, nothing in progress, no hours left', !lists().includes('starwars') && lists().length === 6 && nowPlaying(now()).length === 0 && backlogTime(now()).left === 0);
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
