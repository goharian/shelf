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
    return own.length === 1 && own[0].id === t.id && !hit.some((x) => x.via);
  }));
}

// ---- Matching
ok('book with its author', found(['books', 'The Hobbit – J.R.R. Tolkien']) === 'hobbit');
ok('book without an author', found(['books', 'the hobbit']) === 'hobbit');
ok('Hebrew names', found(['books', 'ההוביט'], ['tv', 'טבעות הכוח']) === 'hobbit,rings-of-power');
ok('name without the accent', found(['books', 'The Children of Hurin']) === 'hurin');
ok('the film is not the book', found(['movies', 'The Return of the King']) === 'film-king');
ok('film with its year', found(['movies', 'The Lord of the Rings: The Two Towers (2002)']) === 'film-towers');
ok('film from another year', found(['movies', 'The Return of the King (1980)']) === 'king-1980' && found(['movies', 'The Return of the King (1990)']) === '');
ok('one entry for three books', found(['books', 'The Lord of the Rings']) === 'fellowship,towers,king');
ok('the 1978 film is not the trilogy', found(['movies', 'The Lord of the Rings (1978)']) === 'rings-1978');
ok('other things are left alone', found(['books', 'Dune – Frank Herbert'], ['games', 'The Hobbit'], ['movies', 'constructor']) === '');
ok('season in a series name', found(['tv', 'The Rings of Power (עונה 3)']) === 'rings-of-power' || found(['tv', 'The Rings of Power עונה 3']) === 'rings-of-power');
ok('an item knows its world', worldOf({ category: 'books', title: 'The Silmarillion' })?.id === 'middle-earth' && worldOf({ category: 'books', title: 'Emma' }) === null);
const two = worldTitles(state(['books', 'The Lord of the Rings', 'completed'], ['books', 'The Two Towers', 'in_progress']), W, DAY);
ok('its own entry wins over the set', two.find((t) => t.id === 'towers').active && two.find((t) => t.id === 'king').done && two.find((t) => t.id === 'king').via);

// ---- Marvel and DC
const inWorld = (id, ...items) => worldTitles(state(...items), FRANCHISE_MAP[id], DAY).filter((t) => t.item).map((t) => t.id).join();
ok('names without a year', inWorld('marvel', ['movies', 'Iron Man'], ['movies', 'ספיידרמן'], ['movies', 'The Avengers']) === 'iron-man,avengers,spider-1');
ok('a remake from another year is something else', inWorld('marvel', ['movies', 'Fantastic Four (1994)'], ['movies', 'The Punisher (1989)']) === '' && inWorld('marvel', ['movies', 'Fantastic Four (2015)']) === 'four-2015' && inWorld('marvel', ['movies', 'Fantastic Four']) === 'four-1');
ok('a film and a series with one name', inWorld('marvel', ['movies', 'Daredevil']) === 'daredevil-2003' && inWorld('marvel', ['movies', 'The Punisher']) === 'punisher-2004' && inWorld('marvel', ['tv', 'The Punisher']) === 'punisher');
ok('old and new series are apart', inWorld('marvel', ['tv', 'Daredevil']) === 'daredevil' && inWorld('marvel', ['tv', 'Daredevil: Born Again']) === 'born-again');
ok('DC: the same name in different years', inWorld('dc', ['movies', 'Superman (1978)']) === 'superman-1978' && inWorld('dc', ['movies', 'Superman']) === 'superman' && inWorld('dc', ['movies', 'The Suicide Squad (2021)']) === 'the-suicide-squad');
ok('DC: Batman and The Batman are two films', inWorld('dc', ['movies', 'The Batman']) === 'the-batman' && inWorld('dc', ['movies', 'Batman']) === 'batman-1989');
ok('a series from another year is something else', inWorld('dc', ['tv', 'The Flash (1991)'], ['tv', 'Teen Titans (1960)']) === '' && inWorld('dc', ['tv', 'The Flash (1990)']) === 'flash-1990' && inWorld('dc', ['tv', 'The Flash (2014)']) === 'flash-tv');
ok('DC: a film and a series with one name', inWorld('dc', ['tv', 'The Flash']) === 'flash-tv' && inWorld('dc', ['movies', 'The Flash']) === 'the-flash');
ok('DC: animated series with a shared name', inWorld('dc', ['tv', 'The Batman']) === 'batman-2004' && inWorld('dc', ['tv', 'Superman (1988)']) === 'superman-1988' && inWorld('dc', ['tv', 'Swamp Thing']) === 'swamp-thing' && inWorld('dc', ['tv', 'Teen Titans Go!']) === 'ttg' && inWorld('dc', ['tv', 'Teen Titans']) === 'teen-titans');
{
  const { titles, path } = FRANCHISE_MAP.dc; const placed = path.flatMap(([, , ids]) => ids);
  ok('DC: every title is in the order exactly once', placed.length === titles.length && titles.every((x) => placed.includes(x.id)));
}
ok('no title belongs to two worlds', FRANCHISES.every((w) => w.titles.every((t) => FRANCHISES.every((o) => o === w || !worldTitles(state([t.category, t.title]), o, DAY).some((x) => x.item)))));
ok('sequels are not the first film', inWorld('marvel', ['movies', 'Iron Man 2']) === 'iron-man-2' && inWorld('marvel', ['movies', 'Deadpool 2']) === 'deadpool-2');
ok('a title without a Hebrew name matches nothing by accident', inWorld('dc', ['tv', 'Dune: Prophecy']) === '');
for (const w of FRANCHISES) {
  const ids = new Set(w.titles.map((t) => t.id));
  ok(`${w.id}: story order fits the titles`, (w.story ?? []).every(([id]) => ids.has(id)) && new Set((w.story ?? []).map(([id]) => id)).size === (w.story ?? []).length);
  ok(`${w.id}: has a trophy`, w.trophy?.length === 2);
}

// ---- Progress
const s = worldStats(state(['books', 'The Hobbit', 'completed'], ['books', 'Unfinished Tales', 'completed']), W, null, DAY);
ok('bonus is counted apart', s.completed === 1 && s.bonus.completed === 1 && s.total === 14 && s.bonus.total === 9);
ok('not out yet: outside the percentage, in on its day', worldStats(state(), W, 'movies', '2027-12-15').total === 7 && worldStats(state(), W, 'movies', '2027-12-16').total === 8);
const gollum = toListItem(worldTitles(state(), W, DAY).find((t) => t.id === 'gollum'), 'planned');
ok('waiting for a film keeps its date', gollum.status === 'future' && normalizeItem(gollum).release.date === '2027-12-16');

// ---- Pictures
const pic = normalizeState({ items: [], starWars: [], media: { posters: { 'books||the silmarillion – j.r.r. tolkien': { u: 'https://x.org/a.jpg', t: 1 }, 'books||gone': { u: 'https://x.org/b.jpg', t: 1 } } } }).media.posters;
ok('pictures of a world are kept before its titles are in the list', Object.keys(pic).join() === 'books||the silmarillion – j.r.r. tolkien');
ok('a fixed picture goes with the item', normalizeItem(gollum).poster?.startsWith('https://image.tmdb.org/'));

// ---- Undoing a status
{
  const mem = { data: null, load() { return this.data; }, save(x) { this.data = JSON.parse(JSON.stringify(x)); return true; } };
  const shop = createStore(mem);
  shop.applyBackup(normalizeState({ items: [{ id: 'a', category: 'movies', title: 'Alien', status: 'completed', completedAt: '2026-10-01T00:00:00.000Z' }], starWars: [{ id: 's', title: 'Andor', format: 'series', releaseDate: '2022', seasons: [true, true], status: 'watched', completedAt: '2026-09-01T00:00:00.000Z' }] }));
  const [item] = shop.getState().items; const [sw] = shop.getState().starWars;
  shop.updateItem('a', { status: 'planned' }); shop.updateItem('a', { notes: 'later' }); shop.revertStatus(item);
  ok('undo keeps the original date, and newer notes', shop.getState().items[0].completedAt === '2026-10-01T00:00:00.000Z' && shop.getState().items[0].status === 'completed' && shop.getState().items[0].notes === 'later');
  if (sw) { shop.toggleSwWatched(sw.id); shop.revertStatus(sw); }
  ok('undo brings the seasons back', shop.getState().starWars.find((t) => t.id === sw?.id)?.seasons.join() === 'true,true' && shop.getState().starWars[0].completedAt === sw.completedAt);
  shop.removeItem('a'); shop.revertStatus(item);
  ok('undo does not bring back what was deleted', shop.getState().items.length === 0);
}
ok('built-in names are not a category', normalizeItem({ category: 'constructor', title: 'x' }) === null && normalizeItem({ category: 'movies', title: 'x', status: 'toString' }).status === 'planned');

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
ok('worlds from a newer version are kept, junk is not', Object.keys(normalizeState({ ...rest, worlds: { dune: { on: true }, '<b>': { on: true }, x: 3 } }).worlds).join() === 'dune');

// ---- Changes that come from another device
{
  const mem = { data: null, load() { return this.data; }, save(x) { this.data = JSON.parse(JSON.stringify(x)); return true; } };
  const shop = createStore(mem);
  shop.applyBackup(normalizeState({ items: [{ id: 'a', category: 'games', title: 'Halo', status: 'future', updatedAt: '2026-10-01T00:00:00.000Z' }], starWars: [] }));
  shop.linkRelease('a', { id: 'igdb-1', date: '2027-05-01', precision: 'day' });
  const linked = shop.getState().items[0];
  ok('a date the site fills in does not beat a real change elsewhere', linked.release.date === '2027-05-01' && linked.updatedAt < '2026-10-01T00:00:01');
  shop.restoreItem(linked, 0);
  ok('restoring an item that is already back does not double it', shop.getState().items.length === 1);
}
