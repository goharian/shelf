// Release dates that changed: what the collector writes down and what the site shows.
import { ok } from './ok.mjs';
import { moveKind, moveLabel, moveOf, moveKey, readMoves, recentMoves, track } from '../js/data/moves.js';

const D = (date, precision = 'day') => ({ date, precision });
const it = (date, o = {}) => ({ id: 'a', type: 'movies', title: 'A', region: null, ...D(date), ...o });
/** Collects one day after the other; returns the last file. */
const run = (...days) => days.reduce((file, [today, ...items]) => ({ items, ...track(file, items, today) }), null);

ok('kinds', moveKind(D('2027-02-01'), D('2027-03-01')) === 'later' && moveKind(D('2027-03-01'), D('2027-02-01')) === 'earlier' && moveKind(D('2027-12-31', 'year'), D('2027-04-08')) === 'set'
  && moveKind(D('2027-04-08'), D('2027-12-31', 'year')) === 'open' && moveKind(D('2027-04-08'), D('2028-12-31', 'year')) === 'later' && moveKind(D('9999-12-31', 'none'), D('2028-12-31', 'year')) === 'set'
  && moveKind(D('2027-04-08'), D('9999-12-31', 'none')) === 'open' && moveKind(D('2027-06-30', 'quarter'), D('2027-05-10')) === 'set' && moveKind(D('2027-06-30', 'quarter'), D('2027-08-10')) === 'later');
ok('a few days are not news', moveKind(D('2027-02-17'), D('2027-02-15')) === null && moveKind(D('2027-02-17'), D('2027-02-24')) === 'later');
ok('labels', moveLabel({ from: D('2027-01-14'), to: D('2027-02-12') }) === 'נדחה בחודש' && moveLabel({ from: D('2027-01-19'), to: D('2027-01-05') }) === 'הוקדם בשבועיים' && moveLabel({ from: D('2027-12-31', 'year'), to: D('2027-04-08') }) === 'נקבע תאריך');

const first = run(['2027-01-01', it('2027-03-01')], ['2027-01-02', it('2027-05-01')]);
ok('a new date waits', !first.changes.length && first.pending.a.since === '2027-01-02');
const told = run(['2027-01-01', it('2027-03-01')], ['2027-01-02', it('2027-05-01')], ['2027-01-02', it('2027-05-01')], ['2027-01-03', it('2027-05-01')], ['2027-01-04', it('2027-05-01')]);
ok('after two days it is told once', told.changes.length === 1 && told.changes[0].from.date === '2027-03-01' && told.changes[0].at === '2027-01-04' && !told.pending.a);
ok('and not again', { ...track(told, [it('2027-05-01')], '2027-01-05') }.changes.length === 1);
ok('a date that comes back is not told', !run(['2027-01-01', it('2027-01-21')], ['2027-01-02', it('2027-03-05')], ['2027-01-03', it('2027-01-21')], ['2027-01-09', it('2027-01-21')]).changes.length);
ok('two changes in a row: from the first date to the last', run(['2027-01-01', it('2027-03-01')], ['2027-01-02', it('2027-04-01')], ['2027-01-03', it('2027-06-01')], ['2027-01-05', it('2027-06-01')]).changes.map((c) => c.from.date + c.to.date).join() === '2027-03-012027-06-01');
ok('the date of another country is not a change', !run(['2027-01-01', it('2027-03-01')], ['2027-01-02', it('2027-04-01', { region: 'IL' })], ['2027-01-05', it('2027-04-01', { region: 'IL' })]).changes.length);
ok('forgotten after three months', !track(told, [it('2027-05-01')], '2027-04-10').changes.length);

const moves = readMoves([...told.changes, { id: 'b', type: 'tv', title: 'B', from: D('2027-02-01'), to: D('2027-04-01'), at: '2027-01-10' }, { id: 'bad', title: 'x', from: null }, null]);
const show = (today, mine = [], o = {}) => recentMoves(moves, { today, isMine: (id) => mine.includes(id), isTop: () => true, ...o }).map((c) => c.id).join();
ok('broken rows are left out', moves.length === 2 && !readMoves(undefined).length);
ok('shown for a week, newest first', show('2027-01-10') === 'b,a' && show('2027-01-11') === 'b,a' && show('2027-01-12') === 'b' && show('2027-01-18') === '');
ok('what is waited for: two weeks, and first', show('2027-01-11', ['a']) === 'a,b' && show('2027-01-18', ['a']) === 'a' && show('2027-01-19', ['a']) === '');
ok('unknown titles only when waited for', show('2027-01-10', ['a'], { isTop: () => false }) === 'a');
ok('closed ones stay closed', show('2027-01-10', [], { hidden: new Set([moveKey(moves[1])]) }) === 'a');
ok('gone on the day it comes out', recentMoves(moves, { today: '2027-05-01', isMine: () => true, isTop: () => true }).length === 0);
ok('on the card for a month, while the date holds', moveOf(moves, { id: 'a', ...D('2027-05-01') }, '2027-02-03') && !moveOf(moves, { id: 'a', ...D('2027-05-01') }, '2027-02-04') && !moveOf(moves, { id: 'a', ...D('2027-05-02') }, '2027-01-20'));
