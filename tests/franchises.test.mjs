// Franchises: matching with the user's own list, progress, and keeping the chosen worlds through save and sync.
import { ok } from './ok.mjs';
import { FRANCHISES, FRANCHISE_MAP, toListItem, worldOf, worldStats, worldTitles } from '../js/data/franchises.js';
import { normalizeState, normalizeItem } from '../js/data/schema.js';
import { mergeStates, joinStates, fingerprint } from '../js/data/merge.js';
import { createStore } from '../js/data/store.js';
import { evaluate } from '../js/data/achievements.js';

const W = FRANCHISE_MAP['middle-earth'];
const DAY = '2026-12-25';
const state = (...items) => normalizeState({ items: items.map(([category, title, status = 'planned']) => ({ category, title, status })), starWars: [] });
const found = (...items) => worldTitles(state(...items), W, DAY).filter((t) => t.item).map((t) => t.id).join();

// ---- The lists themselves
for (const w of FRANCHISES) {
  const ids = w.titles.map((t) => t.id);
  ok(`${w.id}: ids are unique`, new Set(ids).size === ids.length);
  ok(`${w.id}: the path has every title once`, w.path.flatMap((p) => p[2]).sort().join() === [...ids].sort().join());
  ok(`${w.id}: every title finds itself, and only itself`, w.titles.every((t) => {
    const hit = worldTitles({ items: [normalizeItem(toListItem({ ...t, upcoming: t.date > DAY }, 'completed'))] }, w, DAY).filter((x) => x.item);
    const own = hit.filter((x) => !x.via);
    return own.length === 1 && own[0].id === t.id && hit.filter((x) => x.via).map((x) => x.id).join() === w.titles.filter((x) => t.includes?.includes(x.id)).map((x) => x.id).join();
  }));
}

// ---- Matching
ok('book with its author', found(['books', 'The Hobbit – J.R.R. Tolkien']) === 'hobbit');
ok('book without an author', found(['books', 'the hobbit']) === 'hobbit');
ok('Hebrew names', found(['books', 'ההוביט'], ['tv', 'טבעות הכוח']) === 'hobbit,rings-of-power');
ok('name without the accent', found(['books', 'The Children of Hurin']) === 'hurin');
ok('the film is not the book', found(['movies', 'The Return of the King']) === 'film-king');
ok('film with its year', found(['movies', 'The Lord of the Rings: The Two Towers (2002)']) === 'film-towers');
ok('film from another year', found(['movies', 'The Return of the King (1980)']) === '');
ok('one entry for three books', found(['books', 'The Lord of the Rings']) === 'fellowship,towers,king');
ok('the 1978 film is not the trilogy', found(['movies', 'The Lord of the Rings (1978)']) === 'rings-1978');
ok('other things are left alone', found(['books', 'Dune – Frank Herbert'], ['games', 'The Hobbit'], ['movies', 'constructor']) === '');
ok('season in a series name', found(['tv', 'The Rings of Power (עונה 3)']) === 'rings-of-power' || found(['tv', 'The Rings of Power עונה 3']) === 'rings-of-power');
ok('an item knows its world', worldOf({ category: 'books', title: 'The Silmarillion' })?.id === 'middle-earth' && worldOf({ category: 'books', title: 'Dune' }) === null);
const two = worldTitles(state(['books', 'The Lord of the Rings', 'completed'], ['books', 'The Two Towers', 'in_progress']), W, DAY);
ok('its own entry wins over the set', two.find((t) => t.id === 'towers').active && two.find((t) => t.id === 'king').done && two.find((t) => t.id === 'king').via);

// ---- Marvel and the Cosmere
const inWorld = (id, ...items) => worldTitles(state(...items), FRANCHISE_MAP[id], DAY).filter((t) => t.item).map((t) => t.id).join();
ok('names without a year', inWorld('marvel', ['movies', 'Iron Man'], ['movies', 'ספיידרמן'], ['movies', 'The Avengers']) === 'iron-man,avengers,spider-1');
ok('a remake from another year is something else', inWorld('marvel', ['movies', 'Fantastic Four (2015)'], ['movies', 'The Punisher (2004)']) === '');
ok('old and new series are apart', inWorld('marvel', ['tv', 'Daredevil']) === 'daredevil' && inWorld('marvel', ['tv', 'Daredevil: Born Again']) === 'born-again');
ok('sequels are not the first film', inWorld('marvel', ['movies', 'Iron Man 2']) === 'iron-man-2' && inWorld('marvel', ['movies', 'Deadpool 2']) === 'deadpool-2');
ok('a title without a Hebrew name matches nothing by accident', inWorld('cosmere', ['books', 'Dune – Frank Herbert']) === '');
ok('a collection covers what is in it', inWorld('cosmere', ['books', 'Arcanum Unbounded', 'completed']) === 'emperor,secret-history,arcanum,edgedancer');
for (const w of FRANCHISES) {
  const ids = new Set(w.titles.map((t) => t.id));
  ok(`${w.id}: story order and groups fit the titles`, (w.story ?? []).every(([id]) => ids.has(id)) && new Set((w.story ?? []).map(([id]) => id)).size === (w.story ?? []).length && (!w.groups || w.titles.every((t) => w.groups.some(([g]) => g === t.group))));
  ok(`${w.id}: has a trophy`, w.trophy?.length === 2);
}
const cos = state(['books', 'The Well of Ascension', 'completed'], ['books', 'Elantris', 'completed']);
ok('progress by group', worldStats(cos, FRANCHISE_MAP.cosmere, 'mistborn', DAY).completed === 1 && worldStats(cos, FRANCHISE_MAP.cosmere, null, DAY).completed === 2);

// ---- Progress
const s = worldStats(state(['books', 'The Hobbit', 'completed'], ['books', 'Unfinished Tales', 'completed']), W, null, DAY);
ok('bonus is counted apart', s.completed === 1 && s.bonus.completed === 1 && s.total === 14 && s.bonus.total === 6);
ok('not out yet: outside the percentage, in on its day', worldStats(state(), W, 'movies', '2027-12-15').total === 7 && worldStats(state(), W, 'movies', '2027-12-16').total === 8);
const gollum = toListItem(worldTitles(state(), W, DAY).find((t) => t.id === 'gollum'), 'planned');
ok('waiting for a film keeps its date', gollum.status === 'future' && normalizeItem(gollum).release.date === '2027-12-16');

// ---- Pictures
const pic = normalizeState({ items: [], starWars: [], media: { posters: { 'books||the silmarillion – j.r.r. tolkien': { u: 'https://x.org/a.jpg', t: 1 }, 'books||gone': { u: 'https://x.org/b.jpg', t: 1 } } } }).media.posters;
ok('pictures of a world are kept before its titles are in the list', Object.keys(pic).join() === 'books||the silmarillion – j.r.r. tolkien');
ok('a fixed picture goes with the item', normalizeItem(gollum).poster?.startsWith('https://image.tmdb.org/'));

// ---- Saving and syncing
const blank = () => ({ data: null, load() { return this.data; }, save(x) { this.data = JSON.parse(JSON.stringify(x)); return true; } });
const a = blank(); const store = createStore(a);
ok('no world is on at first', Object.keys(store.getState().worlds).length === 0);
ok('its trophy is hidden until then', !evaluate(store.getState()).some((x) => x.id === 'middle-earth'));
store.setWorld('middle-earth', true);
ok('trophy appears with the world', evaluate(store.getState()).find((x) => x.id === 'middle-earth')?.goal === 14 || new Date().toISOString() > '2027-12-16');
ok('saved', createStore(a).getState().worlds['middle-earth'].on === true);
ok('in a backup', store.parseBackup(store.exportData()).worlds['middle-earth'].on === true);
const on = store.getState(); const { worlds, ...rest } = on; const old = normalizeState(rest);
ok('data from before franchises', Object.keys(old.worlds).length === 0 && fingerprint(old) !== fingerprint(on));
ok('a device that never heard of worlds does not turn them off', mergeStates(old, on).worlds['middle-earth'].on && mergeStates(on, old).worlds['middle-earth'].on && joinStates(old, on).worlds['middle-earth'].on);
const off = { ...on, worlds: { 'middle-earth': { on: false, updatedAt: '2099-01-01T00:00:00Z' } } };
ok('the later choice wins both ways', !mergeStates(on, off).worlds['middle-earth'].on && !mergeStates(off, on).worlds['middle-earth'].on);
ok('both sides agree after a merge', fingerprint(mergeStates(on, off)) === fingerprint(mergeStates(off, on)));
ok('worlds from a newer version are kept, junk is not', Object.keys(normalizeState({ ...rest, worlds: { cosmere: { on: true }, '<b>': { on: true }, x: 3 } }).worlds).join() === 'cosmere');
