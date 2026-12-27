// What may go wrong between two devices: both change the same title, one has a wrong clock, very large lists.
import { ok } from './ok.mjs';
import { createStore } from '../js/data/store.js';
import { fingerprint, mergeStates } from '../js/data/merge.js';
import { normalizeState } from '../js/data/schema.js';

const RealDate = Date;
/** Runs `fn` as if this device's clock were `minutes` away from the right time. */
const clock = (minutes, fn) => {
  const shift = minutes * 60000;
  globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [RealDate.now() + shift])); } static now() { return RealDate.now() + shift; } };
  try { return fn(); } finally { globalThis.Date = RealDate; }
};
const empty = { version: 1, items: [], starWars: [], epoch: '', deleted: {} };
const device = (state = empty) => { let saved = JSON.stringify(state); return createStore({ load: () => JSON.parse(saved), save: (s) => { saved = JSON.stringify(s); return true; } }); };
const wire = (s) => normalizeState(JSON.parse(JSON.stringify(s)));
/** Both devices meet: each merges what the other has, until nothing changes. Returns the rounds it took. */
const meet = (a, b) => {
  for (let i = 1; i <= 6; i += 1) {
    a.applyRemote(mergeStates(a.getState(), wire(b.getState())));
    b.applyRemote(mergeStates(b.getState(), wire(a.getState())));
    if (fingerprint(a.getState()) === fingerprint(b.getState())) return i;
  }
  return Infinity;
};
const pair = (over = {}) => { const a = device(); const item = a.addItem({ title: 'Dune', category: 'movies', ...over }); const b = device(a.getState()); return { a, b, id: item.id, of: (d) => d.getState().items.find((i) => i.id === item.id) }; };

{
  const { a, b, id, of } = pair();
  clock(1, () => a.updateItem(id, { status: 'completed' }));
  clock(2, () => b.updateItem(id, { notes: 'with Dana' }));
  clock(3, () => a.updateItem(id, { rating: 9 }));
  meet(a, b);
  ok('different fields of one title, changed on both: all are kept', [a, b].every((d) => of(d).status === 'completed' && of(d).completedAt && of(d).notes === 'with Dana' && of(d).rating === 9));
}
{
  const { a, b, id, of } = pair();
  clock(1, () => a.updateItem(id, { notes: 'old' })); clock(2, () => b.updateItem(id, { notes: 'new' }));
  meet(a, b);
  ok('the same field: the later one', of(a).notes === 'new' && of(b).notes === 'new');
  clock(3, () => a.updateItem(id, { notes: '' })); meet(a, b);
  ok('emptying a field also arrives', of(b).notes === '');
}
{
  const { a, b, id, of } = pair();
  clock(120, () => b.updateItem(id, { status: 'in_progress' })); meet(a, b);
  a.updateItem(id, { status: 'completed' }); meet(a, b);
  ok('a clock that runs ahead does not beat later changes', of(a).status === 'completed' && of(b).status === 'completed');
  clock(240, () => b.updateItem(id, { priority: 'high' })); meet(a, b);
  a.removeItem(id); meet(a, b);
  ok('nor bring back what was deleted', !of(a) && !of(b));
}
{
  const { a, b, id, of } = pair();
  const kept = of(a);
  clock(120, () => b.removeItem(id)); meet(a, b);
  a.restoreItem(kept, 0); meet(a, b);
  ok('nor delete again what was brought back', of(a) && of(b));
}
{
  const at = '2027-01-01T10:00:00.000Z';
  const make = (notes, epoch = '') => device({ ...empty, epoch, epochAt: epoch ? at : null, items: [{ id: 'x', title: 'Same', category: 'books', notes, createdAt: at, updatedAt: at }] });
  ok('two versions with the same time settle on one', meet(make('one'), make('two')) < 6);
  ok('two resets at the same time settle on one', meet(make('one', 'e1'), make('two', 'e2')) < 6);
}
{
  const a = device(); const t = a.addSwTitle({ title: 'Andor', format: 'series', seasons: [false, false] });
  const b = device(a.getState()); const of = (d) => d.getState().starWars.find((x) => x.id === t.id);
  clock(1, () => a.toggleSwSeason(t.id, 0)); clock(2, () => b.updateSwTitle(t.id, { notes: 'n', seasonCount: 2 })); meet(a, b);
  ok('Star Wars: a season on one, a note on the other', of(a).seasons[0] && of(b).seasons[0] && of(a).notes === 'n');
}
{
  const { a, b, id, of } = pair();
  clock(1, () => a.updateItem(id, { status: 'completed' }));
  const old = JSON.parse(JSON.stringify(b.getState())); // a device that still runs the earlier version
  Object.assign(old.items[0], { notes: 'from the old version', updatedAt: new Date(Date.now() + 9e6).toISOString() }); delete old.items[0].edits;
  const c = device(old); meet(a, c);
  ok('a change made by an earlier version counts as a whole', of(a).notes === 'from the old version' && of(c).notes === 'from the old version');
}
