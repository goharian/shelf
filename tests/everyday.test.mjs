// Small things of every day: search, taking "completed" off, titles that are in the list already, names of statuses, order at home.
import { ok } from './ok.mjs';
import { filterItems, matchesQuery, nowPlaying } from '../js/data/selectors.js';
import { findSame } from '../js/data/same.js';
import { statusLabel } from '../js/data/constants.js';
import { createStore } from '../js/data/store.js';
import { mergeStates } from '../js/data/merge.js';
import { normalizeState } from '../js/data/schema.js';

const finds = [['Spider-Man: Into the Spider-Verse', 'spider man'], ['Spider-Man: Into the Spider-Verse', 'spiderman'], ['WALL-E', 'walle'], ['Amélie', 'amelie'], ['Pokémon Legends: Arceus', 'pokemon'],
  ["Baldur's Gate 3", 'baldurs gate'], ["Baldur's Gate 3", 'baldur’s gate'], ['The Witcher 3: Wild Hunt', 'witcher wild'], ['ג׳ון ויק', "ג'ון ויק"], ['Hades', 'had'], ['Hades', ''], ['What?', '?']];
ok('search forgives accents, signs, spaces and missing words', finds.every(([t, q]) => matchesQuery(t, q)), finds.filter(([t, q]) => !matchesQuery(t, q)).join(' / '));
ok('and still tells names apart', !matchesQuery('Hades', 'hollow') && !matchesQuery('The Witcher 3', 'witcher 2') && !matchesQuery('Hades', '?'));
ok('albums are found by artist and album together', filterItems([{ category: 'albums', title: 'Discovery – Daft Punk', status: 'planned', priority: 'low' }], { category: 'albums', query: 'daft discovery' }).length === 1);

const shop = () => { let data = { items: [{ id: 'a', category: 'games', title: 'Hades', status: 'considering' }], starWars: [] }; return createStore({ load: () => data, save: (s) => { data = JSON.parse(JSON.stringify(s)); return true; } }); };
const s = shop();
const a = () => s.getState().items.find((i) => i.id === 'a');
s.updateItem('a', { status: 'completed' });
ok('what it was is remembered, also in a saved copy', a().statusBefore === 'considering' && normalizeState(JSON.parse(JSON.stringify(s.getState()))).items[0].statusBefore === 'considering');
s.updateItem('a', { notes: 'x' });
const done = a();
s.updateItem('a', { status: done.statusBefore });
ok('and forgotten when the mark is off', a().status === 'considering' && a().statusBefore === null);
s.revertStatus(done);
ok('undo brings both back', a().status === 'completed' && a().statusBefore === 'considering' && a().completedAt === done.completedAt);
const other = { ...s.getState(), items: [{ ...normalizeState({ items: [{ id: 'a', category: 'games', title: 'Hades', status: 'considering', updatedAt: '2020-01-01T00:00:00.000Z' }], starWars: [] }).items[0] }] };
ok('it travels with the status to another device', [mergeStates(s.getState(), other), mergeStates(other, s.getState())].every((m) => m.items[0].status === 'completed' && m.items[0].statusBefore === 'considering'));

const mine = [['games', 'Hades'], ['movies', 'Dune (2021)'], ['tv', 'Severance'], ['books', 'Dune – Frank Herbert'], ['albums', 'Greatest Hits – Queen'], ['games', 'Pokémon Red']].map(([category, title], i) => ({ id: String(i), category, title }));
const same = (category, title, year) => findSame(mine, { category, title, year })?.id;
ok('the same title is recognised', same('games', ' hades ') === '0' && same('games', 'Pokemon Red') === '5' && same('movies', 'Dune') === '1' && same('movies', 'Dune', '2020') === '1' && same('books', 'Dune') === '3');
ok('namesakes are not the same', [same('games', 'Hades II'), same('movies', 'Hades'), same('movies', 'Dune (1984)'), same('movies', 'Dune', '1984'), same('tv', 'Severance – Season 2'), same('albums', 'Greatest Hits – ABBA'), same('albums', 'Greatest Hits (Live) – Queen'), same('games', '')].every((x) => x === undefined));

ok('statuses are called as people say', statusLabel('to_watch', 'games') === 'לשחק' && statusLabel('to_watch', 'books') === 'לקרוא' && statusLabel('to_watch', 'albums') === 'להאזין' && statusLabel('to_watch', 'tv') === 'לצפייה' && statusLabel('planned', 'games') === 'בתכנון');
const at = (id, day, status = 'in_progress') => ({ id, status, updatedAt: `2026-01-0${day}T00:00:00.000Z` });
ok('at home, what was touched last comes first', nowPlaying({ items: [at('x', 1), at('y', 3), at('z', 9, 'planned')], starWars: [{ ...at('w', 2), status: 'watching' }] }).map((e) => e.id).join() === 'y,w,x');
