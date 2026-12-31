// When each part of a record was last changed, so that two devices may change the same title and nothing is lost.
//   record.updatedAt   the last change of any kind
//   record.edits       { at: the time of every part not named here, notes: …, rating: … }
// Without `edits` the whole record counts as changed at `updatedAt`. Pure functions, no I/O.

// Parts that only make sense together change together.
const PARTS = {
  title: ['title'], category: ['category'], status: ['status', 'completedAt', 'seasons', 'statusBefore', 'startedAt'], priority: ['priority'],
  notes: ['notes'], rating: ['rating'], progress: ['progress'], hours: ['hours'], release: ['release'], poster: ['poster'],
  format: ['format'], animated: ['animated'], released: ['released'], order: ['order'],
};
const NAMES = Object.keys(PARTS);
// No start date is '' and not null: when two versions have the same time, the larger one is kept, and a date is larger than ''.
// (A device that still runs an older version of the site sends records without it.)
const value = (x, part) => JSON.stringify(PARTS[part].map((k) => x[k] ?? (k === 'startedAt' ? '' : null)));
const timeOf = (x, part) => x.edits?.[part] ?? x.edits?.at ?? x.updatedAt ?? '';

export function normalizeEdits(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.at !== 'string') return null;
  const out = {};
  for (const k of ['at', ...NAMES]) if (Object.hasOwn(raw, k) && typeof raw[k] === 'string' && !Number.isNaN(Date.parse(raw[k]))) out[k] = raw[k].slice(0, 40);
  return out.at ? out : null;
}

/** Now, or just after `since`: another device's clock may run ahead, and this change still comes after what it changes. */
export function after(since) {
  const t = Date.parse(since ?? '');
  return new Date(Math.max(Date.now(), Number.isNaN(t) ? 0 : t + 1)).toISOString();
}

const withTimes = (record, times) => {
  const { edits: _drop, ...out } = record;
  const at = Object.values(times).reduce((a, b) => (b < a ? b : a));
  const late = Object.entries(times).filter(([, t]) => t !== at);
  return at === out.updatedAt && !late.length ? out : { ...out, edits: { at, ...Object.fromEntries(late) } };
};

/** `next` with the time `at` on every part that differs from `prev`. */
export function stampEdits(prev, next, at = after(prev.updatedAt)) {
  const parts = NAMES.filter((p) => PARTS[p][0] in next);
  return withTimes({ ...next, updatedAt: at }, Object.fromEntries(parts.map((p) => [p, value(prev, p) === value(next, p) ? timeOf(prev, p) : at])));
}

/** One record from two versions of it: each part from the side that changed it last. The same whichever side is `a`. */
export function mergeRecord(a, b) {
  const [ta, tb] = [a.updatedAt ?? '', b.updatedAt ?? ''];
  const out = { ...(ta >= tb ? a : b), updatedAt: ta >= tb ? ta : tb };
  if ((a.createdAt ?? '') !== (b.createdAt ?? '')) out.createdAt = [a.createdAt, b.createdAt].filter(Boolean).sort()[0];
  const times = {};
  for (const p of NAMES) {
    if (!(PARTS[p][0] in a) && !(PARTS[p][0] in b)) continue;
    const [x, y] = [timeOf(a, p), timeOf(b, p)];
    const from = x === y ? (value(a, p) >= value(b, p) ? a : b) : x > y ? a : b;
    for (const k of PARTS[p]) if (k in from) out[k] = from[k];
    times[p] = x > y ? x : y;
  }
  return withTimes(out, times);
}

/** `base` with the parts of `other` that were changed after `since` (and later than in `base`). */
export function mergeSince(base, other, since) {
  const out = { ...base };
  const times = {};
  for (const p of NAMES) {
    if (!(PARTS[p][0] in base) && !(PARTS[p][0] in other)) continue;
    const [x, y] = [timeOf(base, p), timeOf(other, p)];
    const take = y > since && y > x;
    if (take) for (const k of PARTS[p]) if (k in other) out[k] = other[k];
    times[p] = take ? y : x;
  }
  const last = Object.values(times).reduce((a, b) => (b > a ? b : a), base.updatedAt ?? '');
  return withTimes({ ...out, updatedAt: last }, times);
}
