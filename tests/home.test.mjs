// What the home page counts and offers: the built-in Star Wars checklist, and what was added last.
import { ok } from './ok.mjs';
import { createStore } from '../js/data/store.js';
import { createSeedState } from '../js/data/seed.js';
import { overallStats, upNext } from '../js/data/selectors.js';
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
