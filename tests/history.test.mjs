// The history page: when something was started and finished, and what happens to the dates when a status changes back.
import { ok } from './ok.mjs';
import { createStore } from '../js/data/store.js';
import { createSeedState } from '../js/data/seed.js';
import { alongside, daysBetween, historyOf } from '../js/data/history.js';
import { joinStates, mergeStates } from '../js/data/merge.js';
import { normalizeState } from '../js/data/schema.js';

const old = '2026-01-05T10:00:00.000Z';
const item = (id, status, more) => ({ id, title: id, category: 'games', status, createdAt: old, updatedAt: old, ...more });
const open = (items) => createStore({ load: () => ({ ...createSeedState(), items }), save: () => true });
const list = (s) => historyOf(s.getState()).titles.map((t) => `${t.end ? 'done' : t.dropped ? 'dropped' : 'open'} ${t.entity.title}`).join();
const of = (s, id) => s.getState().items.find((i) => i.id === id);

{
  const s = open([item('Hades', 'planned')]);
  ok('nothing yet', list(s) === '' && historyOf(s.getState()).undated === 0);
  s.updateItem('Hades', { status: 'in_progress' });
  const { startedAt } = of(s, 'Hades');
  ok('starting is remembered', Boolean(startedAt) && list(s) === 'open Hades');
  s.updateItem('Hades', { notes: 'x' });
  s.updateItem('Hades', { status: 'completed' });
  ok('finishing keeps the start', of(s, 'Hades').startedAt === startedAt && list(s) === 'done Hades' && historyOf(s.getState()).titles[0].days === 0);
  const before = of(s, 'Hades');
  s.updateItem('Hades', { status: 'in_progress' });
  ok('taking the mark off keeps the start', of(s, 'Hades').startedAt === startedAt && list(s) === 'open Hades');
  s.updateItem('Hades', { status: 'abandoned' });
  ok('what was abandoned was still started', list(s) === 'dropped Hades');
  s.updateItem('Hades', { status: 'planned' });
  ok('back to the list: it was not started', list(s) === '');
  s.revertStatus(before);
  ok('undo brings both dates back', of(s, 'Hades').startedAt === startedAt && of(s, 'Hades').completedAt === before.completedAt);
  ok('the date is saved', normalizeState(JSON.parse(s.exportData())).items[0].startedAt === startedAt);
}
{
  const s = open([item('Old', 'in_progress'), item('Older', 'completed')]);
  ok('finished without a date: counted, not listed. Still open: listed, with no length', list(s) === 'open Old' && historyOf(s.getState()).undated === 1 && historyOf(s.getState()).titles[0].days === null);
  s.updateItem('Old', { rating: 7 });
  ok('an edit does not make up a start date', of(s, 'Old').startedAt === null);
  s.updateItem('Old', { status: 'completed' });
  s.updateItem('Old', { status: 'in_progress' });
  ok('nor does taking the mark off', of(s, 'Old').startedAt === null);
  s.addItem({ title: 'New', category: 'books', status: 'in_progress' });
  ok('added as in progress: started now', list(s) === 'open New,open Old');
}
{
  const s = open([item('Early', 'completed', { startedAt: '2026-02-01T10:00:00.000Z', completedAt: '2026-03-01T10:00:00.000Z' }), item('Late', 'in_progress', { startedAt: '2026-02-10T10:00:00.000Z' })]);
  ok('what is open comes first, then the latest', list(s) === 'open Late,done Early');
  s.toggleSwWatching('sw-ahsoka');
  ok('Star Wars is part of it', historyOf(s.getState()).titles[0].entity.id === 'sw-ahsoka' && historyOf(s.getState()).titles[0].entity.category === 'starwars');
  s.toggleSwWatching('sw-ahsoka');
  ok('and taken out again', list(s) === 'open Late,done Early');
}
{
  const a = open([item('Hades', 'planned')]);
  a.updateItem('Hades', { status: 'in_progress' });
  const mine = a.getState();
  const { startedAt } = of(a, 'Hades');
  const both = (x, y) => [mergeStates(x, y), mergeStates(y, x), joinStates(x, y), joinStates(y, x)].every((m) => m.items[0].startedAt === startedAt);
  ok('it travels to another device', both(mine, normalizeState({ ...createSeedState(), items: [item('Hades', 'planned')] })));
  const { startedAt: _dropped, ...without } = mine.items[0];
  ok('a device with an older version of the site does not erase it', both(mine, normalizeState({ ...mine, items: [without] })));
}
{
  // Noon, so that the day is the same in every time zone the tests may run in.
  const at = (day) => `${day}T12:00:00.000Z`;
  const done = (id, from, to, more) => item(id, 'completed', { startedAt: from && at(from), completedAt: at(to), ...more });
  const s = open([
    done('Long', '2026-01-10', '2026-07-10'), done('Inside', '2026-03-01', '2026-03-11', { category: 'movies' }), done('Film', null, '2026-05-02', { category: 'tv' }),
    done('Across', '2026-07-01', '2026-07-20', { category: 'books' }), done('Fifth', null, '2026-08-01'), item('Now', 'in_progress', { startedAt: at('2026-07-05') }),
    done('Backwards', '2026-09-05', '2026-09-01'),
  ]);
  const { titles } = historyOf(s.getState(), '2026-09-30');
  const by = (id) => titles.find((t) => t.entity.id === id);
  ok('how long it took', by('Long').days === 181 && by('Inside').days === 10 && by('Now').days === 87);
  ok('only the day it ended is known', by('Film').start === null && by('Film').days === null);
  ok('a start after the end is not a start', by('Backwards').start === null && by('Backwards').days === null);
  const long = alongside(titles, by('Long'), '2026-09-30');
  ok('a long one: what was finished meanwhile, and what was still open at its end', long.during === 2 && long.behind.map((t) => t.entity.id).join() === 'Now,Across');
  ok('inside it: the long one was in the background', alongside(titles, by('Inside'), '2026-09-30').behind.map((t) => t.entity.id).join() === 'Long');
  ok('the fifth completion brought a level', by('Fifth').level === 2 && titles.filter((t) => t.level).length === 1);
  ok('a trophy stands on the title that won it', by('Across').trophies.some((a) => a.id === 'tour') && !by('Fifth').trophies.some((a) => a.id === 'tour'));
  ok('days are counted over a clock change', daysBetween('2026-03-01', '2026-04-01') === 31 && daysBetween('2026-10-01', '2026-11-01') === 31);
}
