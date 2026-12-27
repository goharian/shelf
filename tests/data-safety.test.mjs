// Nothing the user did may disappear: resets and backups with sync, the first sign-in, and editing on two devices.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ok } from './ok.mjs';
import { createStore } from '../js/data/store.js';
import { fingerprint, joinStates, mergeStates } from '../js/data/merge.js';
import { normalizeState } from '../js/data/schema.js';
import { createSeedState } from '../js/data/seed.js';
import { changedFields } from '../js/ui/dialogs.js';

const T = (day) => `2026-11-${String(day).padStart(2, '0')}T00:00:00.000Z`;
const wire = (s) => normalizeState(JSON.parse(JSON.stringify(s)));
const film = (id, title, day, more = {}) => ({ id, title, category: 'movies', createdAt: T(1), updatedAt: T(day), ...more });
const state = (items = [], more = {}) => normalizeState({ items, starWars: [], ...more });
const reset = (day, items = []) => state(items, { epoch: `epoch-${day}`, epochAt: T(day) });
const device = (s) => { let d = JSON.stringify(s ?? createSeedState()); return createStore({ load: () => JSON.parse(d), save: (x) => { d = JSON.stringify(x); return true; } }); };
const titles = (s) => s.items.map((i) => i.title).sort().join();
const same = (a, b) => fingerprint(wire(a)) === fingerprint(wire(b));
/** The result is the same on both devices, and merging it again changes nothing. */
const settled = (a, b) => { const m = mergeStates(a, b); return same(m, mergeStates(b, a)) && same(m, mergeStates(a, m)) && same(m, mergeStates(b, m)); };

// ---- Reset and restore
{
  const shared = state([film('a', 'Old', 2)]);
  const restored = reset(10, [film('b', 'From backup', 1)]);
  ok('a restored backup beats a list that was never reset', titles(mergeStates(restored, shared)) === 'From backup' && titles(mergeStates(shared, restored)) === 'From backup');
  ok('so does an empty list after a reset', titles(mergeStates(reset(10), shared)) === '' && titles(mergeStates(shared, reset(10))) === '');
  ok('the later of two resets wins', titles(mergeStates(reset(10, [film('x', 'First', 1)]), reset(12, [film('y', 'Second', 1)]))) === 'Second');
  ok('a device that lost its data does not empty the shared list', titles(mergeStates(normalizeState(createSeedState()), restored)) === 'From backup');
  const store = device(shared);
  store.applyBackup(store.parseBackup(JSON.stringify(state([film('b', 'From backup', 1)]))));
  store.applyRemote(mergeStates(store.getState(), wire(shared)));
  ok('the same through the store', titles(store.getState()) === 'From backup');
}
{
  const before = [film('a', 'Known', 2, { notes: 'before' }), film('gone', 'Not in the backup', 2)];
  const restored = reset(10, [film('a', 'Known', 1, { notes: 'backup' }), film('c', 'Deleted later', 1)]);
  const other = state([{ ...before[0], rating: 8, updatedAt: T(12), edits: { at: T(2), rating: T(12) } }, before[1], film('new', 'Added later', 11, { createdAt: T(11) })], { deleted: { c: T(12) }, worlds: { dune: { on: true, updatedAt: T(12) } } });
  const m = mergeStates(restored, other);
  const known = m.items.find((i) => i.id === 'a');
  ok('added on another device after the restore: kept', titles(m) === 'Added later,Known');
  ok('only what was changed after the restore is taken', known.rating === 8 && known.notes === 'backup');
  ok('deleted after the restore: stays deleted', !m.items.some((i) => i.id === 'c'));
  ok('a world turned on after the restore stays on', m.worlds.dune?.on === true);
  ok('both devices settle on the same list', settled(restored, other));
}

// ---- First sign-in
{
  const pc = device(); const phone = device();
  const sw = (s, id) => s.starWars.find((t) => t.id === id);
  pc.updateSwTitle('sw-ep4', { notes: 'seen with Dana' }); pc.toggleSwWatched('sw-ep5'); pc.toggleSwWatched('sw-clone-wars');
  phone.updateSwTitle('sw-ep4', { notes: 'on the train' }); phone.toggleSwSeason('sw-clone-wars', 0); phone.removeSwTitle('sw-ep5'); phone.toggleSwWatched('sw-ep6');
  const at = new Date(Date.now() + 1000).toISOString();
  const joined = joinStates(phone.getState(), wire(pc.getState()), at);
  ok('a title deleted on the new device stays in the account', sw(joined, 'sw-ep5')?.status === 'watched');
  ok('both notes are kept', ['seen with Dana', 'on the train'].every((n) => sw(joined, 'sw-ep4').notes.includes(n)));
  ok('the furthest progress is kept', sw(joined, 'sw-clone-wars').status === 'watched' && sw(joined, 'sw-clone-wars').seasons.every(Boolean) && sw(joined, 'sw-ep6').status === 'watched');
  ok('joining again changes nothing', same(joined, joinStates(phone.getState(), wire(joined), at)) && same(joined, joinStates(wire(joined), wire(joined))));
  ok('the other device takes the joined list as it is', same(joined, mergeStates(pc.getState(), wire(joined))));
  ok('two untouched lists join without a change', same(joinStates(device().getState(), device().getState()), device().getState()));
}

// ---- The edit window
{
  const phone = device(state([film('a', 'Dune', 2)]));
  const form = { title: 'Dune', priority: 'medium', rating: null, notes: '', release: null, progress: null };
  phone.updateItem('a', { notes: 'arrived meanwhile', rating: 9 });
  phone.updateItem('a', changedFields(form, { ...form, priority: 'high' }));
  const [item] = phone.getState().items;
  ok('saving one field leaves the others alone', item.priority === 'high' && item.notes === 'arrived meanwhile' && item.rating === 9);
  ok('emptying a field counts as a change', changedFields({ notes: 'x', rating: '7' }, { notes: '', rating: null }).notes === '' && changedFields({ rating: '7' }, { rating: null }).rating === null);
  phone.updateItem('a', {});
  ok('saving without a change is not a change', phone.getState().items[0] === item);
  test('an item that was removed meanwhile is reported', () => assert.equal(phone.updateItem('nope', { notes: 'x' }), null));
}
