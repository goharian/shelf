// The titles with posters on top of "coming soon" and on the home page.
import { ok } from './ok.mjs';
import { highlights, tabsOf, timeline } from '../js/data/releases.js';

const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const e = (key, type, rank, inDays, o = {}) => ({ key, type, rank, poster: 'https://x/p.jpg', release: { date: day(inDays), precision: 'day' }, ...o });
const all = [e('m1', 'movies', 1, 30), e('m2', 'movies', 2, 3), e('m3', 'movies', 3, 5), e('t1', 'tv', 4, 10), e('t2', 'tv', 5, 11), e('g1', 'games', 9, 20), e('g2', 'games', 12, 21),
  e('far', 'games', 1, 100), e('bare', 'games', 1, 9, { poster: null }), e('month', 'games', 1, 9, { release: { date: day(9), precision: 'month' } })];
const keys = (...a) => highlights(...a).map((x) => x.key).join();
ok('two of each type, by date; no far, undated or pictureless ones', keys({ all }) === 'm2,t1,t2,g1,g2,m1');
ok('a type with too few leaves its place to the others', keys({ all: all.filter((x) => x.key !== 'g2') }) === 'm2,m3,t1,t2,g1,m1');
ok('what the user waits for stays out of the row', !keys({ all: all.map((x) => (x.key === 'm2' ? { ...x, item: { status: 'future' } } : x)) }).includes('m2'));
ok('an item with another status may show', keys({ all: all.map((x) => (x.key === 'm2' ? { ...x, item: { status: 'planned' } } : x)) }).includes('m2'));
const month = ['a', 'b', 'c'].map((k, i) => e(k, 'movies', i + 1, 30 + i, { top: true }));
const week = ['x', 'y'].map((k, i) => e(k, 'movies', 20 + i, 2 + i, { top: true }));
ok('the next two weeks come before better known titles that are further away', keys({ all: [...month, ...week] }, 3) === 'x,y,a');
ok('but not titles that few people know', keys({ all: [...month, e('tiny', 'movies', 300, 1, { top: false })] }, 3) === 'a,b,c');

const stops = timeline([...all, e('later', 'movies', 9, 700), e('none', 'games', 2, 0, { release: { date: '9999-12-31', precision: 'none' } }), e('today', 'tv', 7, 0)]);
const flat = stops.flatMap((s) => s.list);
ok('timeline: every title once, this week first and undated ones last', flat.length === new Set(flat).size && flat.length === all.length + 3 && stops[0].id === 'week' && stops[0].list[0].key === 'today' && stops.at(-1).id === 'none');
const exact = flat.filter((x) => x.release.precision === 'day').map((x) => x.release.date);
ok('timeline: exact dates never go back', exact.every((d, i) => !i || exact[i - 1] <= d));
ok('timeline: stops have different names', new Set(stops.map((s) => s.short)).size === stops.length);

const at = (ids) => tabsOf(ids.map((id) => ({ id, short: id }))).map((t) => `${t.label}:${t.first}-${t.last}`).join(' ');
ok('tabs: six months, the rest of the year, one year, all later ones', at(['week', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-10', '2027-rest', '2028', '2029', '2030', 'none'])
  === 'week:0-0 2027-01:1-1 2027-02:2-2 2027-03:3-3 2027-04:4-4 2027-05:5-5 2027-06:6-6 המשך 2027:7-9 2028:10-10 2029 והלאה:11-12 none:13-13');
ok('tabs: a single stop keeps its name', at(['2027-01', '2027-rest', '2028', '2029']) === '2027-01:0-0 2027-rest:1-1 2028:2-2 2029:3-3');
