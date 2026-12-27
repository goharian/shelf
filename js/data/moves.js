// Release dates that changed. The daily collector compares today's list with the settled dates (track),
// and the site shows what is new (recentMoves) and what a date used to be (moveOf).
//   move = { id, type, title, from: { date, precision }, to: { date, precision }, at: 'YYYY-MM-DD' }

const DAY = 864e5;
const HOLD = 2;      // days a new date must last: sources sometimes jump and come back
const MIN = 7;       // smaller moves are not news
export const KEEP = 90;
const SHOW = 7;
const SHOW_MINE = 14;
const SHOW_CARD = 30;
const FINE = ['none', 'year', 'quarter', 'month', 'day'];

const ms = (iso) => Date.parse(`${iso}T00:00:00Z`);
const between = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
const pick = ({ date, precision }) => ({ date, precision });
const same = (a, b) => a.date === b.date && a.precision === b.precision;
/** The first and last day a loose date may mean. */
function span({ date, precision }) {
  if (precision === 'none') return ['0000', '9999-99'];
  if (precision === 'day') return [date, date];
  const year = date.slice(0, 4);
  if (precision === 'year') return [`${year}-01-01`, `${year}-12-31`];
  const month = +date.slice(5, 7);
  const first = precision === 'month' ? month : month - ((month - 1) % 3);
  const last = precision === 'month' ? month : first + 2;
  return [`${year}-${String(first).padStart(2, '0')}-01`, `${year}-${String(last).padStart(2, '0')}-31`];
}

/** What happened: 'set' (now known better), 'open' (known less), 'later', 'earlier', or null when it is not worth telling. */
export function moveKind(from, to) {
  if (same(from, to)) return null;
  const [a, z] = span(from);
  const [b, y] = span(to);
  const finer = FINE.indexOf(to.precision) - FINE.indexOf(from.precision);
  if (a <= y && b <= z) return finer > 0 ? 'set' : finer < 0 ? 'open' : null;
  if (from.precision === 'day' && to.precision === 'day' && Math.abs(between(from.date, to.date)) < MIN) return null;
  return b > a ? 'later' : 'earlier';
}

/** "ב-3 שבועות" */
function howMuch(days) {
  if (days < 11) return 'בשבוע';
  if (days < 18) return 'בשבועיים';
  if (days < 26) return 'ב-3 שבועות';
  if (days < 46) return 'בחודש';
  if (days < 76) return 'בחודשיים';
  if (days < 335) return `ב-${Math.round(days / 30.4)} חודשים`;
  return days < 548 ? 'בשנה' : 'ביותר משנה';
}
export function moveLabel({ from, to }) {
  const kind = moveKind(from, to);
  if (kind === 'set') return to.precision === 'day' ? 'נקבע תאריך' : 'התאריך התבהר';
  if (kind === 'open') return 'אין כבר תאריך מדויק';
  const by = from.precision === 'day' && to.precision === 'day' ? ` ${howMuch(Math.abs(between(from.date, to.date)))}` : '';
  return `${kind === 'later' ? 'נדחה' : 'הוקדם'}${by}`;
}

/**
 * Run once a day by the collector. Returns { changes, pending } to be kept in the file next to the items.
 *   pending: { id: { from, seen, since, region } }: dates that differ from the settled one but did not last long enough yet.
 */
export function track(previous, items, today) {
  const before = new Map((previous?.items ?? []).map((x) => [x.id, x]));
  const waiting = previous?.pending ?? {};
  const pending = {};
  const fresh = [];
  for (const x of items) {
    const old = before.get(x.id);
    if (!old) continue;
    const p = waiting[x.id];
    const from = p?.from ?? pick(old);
    const region = p ? p.region : old.region ?? null;
    // The date in another country is not a change of the date.
    // 31 December stands for "some time that year" until it is near: the same date then only looks more exact.
    if (from.date === x.date || region !== (x.region ?? null)) continue;
    const since = p && same(p.seen, x) ? p.since : today;
    if (between(since, today) < HOLD) pending[x.id] = { from, seen: pick(x), since, region };
    else if (moveKind(from, x)) fresh.push({ id: x.id, type: x.type, title: x.title, from, to: pick(x), at: today });
  }
  const kept = (previous?.changes ?? []).filter((c) => between(c.at, today) <= KEEP);
  return { changes: [...fresh, ...kept], pending };
}

const isRelease = (r) => /^\d{4}-\d{2}-\d{2}$/.test(r?.date) && FINE.includes(r.precision);
export const readMoves = (raw) => (Array.isArray(raw) ? raw : [])
  .filter((c) => c && typeof c.id === 'string' && typeof c.title === 'string' && isRelease(c.from) && isRelease(c.to) && isRelease({ date: c.at, precision: 'day' }) && moveKind(c.from, c.to))
  .map((c) => ({ id: c.id.slice(0, 100), type: c.type, title: c.title.slice(0, 300), from: pick(c.from), to: pick(c.to), at: c.at }));

export const moveKey = (c) => `${c.id}@${c.to.date}`;
const age = (c, today) => between(c.at, today);

/** What the coming-soon page tells about: a week, two for what is waited for (and first). `isMine(id)`, `isTop(id)`: is it waited for, well known. */
export const recentMoves = (moves, { today, isMine, isTop, hidden = new Set() }) => moves
  .filter((c) => c.to.date > today && !hidden.has(moveKey(c)) && (isMine(c.id) ? age(c, today) <= SHOW_MINE : isTop(c.id) && age(c, today) <= SHOW))
  .sort((a, b) => isMine(b.id) - isMine(a.id) || b.at.localeCompare(a.at));

/** The last change of one title, to show on its card. Only while the date is still the one it moved to. */
export const moveOf = (moves, release, today) => moves.find((c) => c.id === release.id && same(c.to, release) && age(c, today) <= SHOW_CARD);
