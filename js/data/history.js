// History: what was finished and what is open, with its dates, how long it took, and what else was going on. Nothing here is saved.

import { evaluate, levelOf } from './achievements.js';
import { listItems, overallStats, swTitles } from './selectors.js';

/** The local day of a moment: 'YYYY-MM-DD'. */
export const dayKey = (at) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const dayBefore = (day, n) => new Date(Date.parse(day) - n * 864e5).toISOString().slice(0, 10);

const isDone = (e) => e.status === 'completed' || e.status === 'watched';
const isOpen = (e) => e.status === 'in_progress' || e.status === 'watching';

/**
 * { titles, undated }. A title is { entity, start, end, days, dropped, level, trophies }: days as 'YYYY-MM-DD' or null, `days` null when
 * one of the ends is unknown, `level` and `trophies` are what its completion brought. What is open comes first, then the latest.
 * `undated`: how many were finished before dates were kept.
 */
export function historyOf(state, today = dayKey(Date.now())) {
  const titles = [];
  let undated = 0;
  for (const entity of [...listItems(state), ...swTitles(state).map((t) => ({ ...t, category: 'starwars' }))]) {
    const done = isDone(entity);
    const open = isOpen(entity);
    if (done && !entity.completedAt) undated += 1;
    if (done ? !entity.completedAt : !open && !entity.startedAt) continue;
    const end = done ? dayKey(entity.completedAt) : null;
    let start = entity.startedAt ? dayKey(entity.startedAt) : null;
    if (start && start > (end ?? today)) start = null; // a device with a wrong clock
    if (!done && !open && !start) continue;
    titles.push({ entity, start, end, dropped: !done && !open, days: start && (end || open) ? daysBetween(start, end ?? today) : null, level: 0, trophies: [] });
  }
  const when = (t) => (t.end ? Date.parse(t.entity.completedAt) : Date.parse(t.entity.startedAt) || 0);
  const first = (t) => (!t.end && !t.dropped ? 0 : 1);
  titles.sort((a, b) => first(a) - first(b) || when(b) - when(a));
  mark(state, titles);
  return { titles, undated };
}

/** Levels and trophies stand on the completion that brought them, by the same dates as in the trophy room. */
function mark(state, titles) {
  const done = titles.filter((t) => t.end).reverse();
  const before = overallStats(state).completed - done.length; // finished without a date, so they come first
  done.forEach((t, i) => { const now = levelOf(before + i + 1); if (now > levelOf(before + i)) t.level = now; });
  for (const a of evaluate(state)) if (a.at) done.find((t) => t.entity.completedAt === a.at)?.trophies.push(a);
}

/** The last day of a title on the line of time: the day it ended, or today while it is open. */
export const lastDay = (t, today) => t.end ?? (t.dropped ? t.start : today);

/** What else was going on: `behind` was still open on the day this one ended, `during` counts what was finished while it was open. */
export function alongside(titles, t, today) {
  const last = lastDay(t, today);
  return {
    behind: t.end ? titles.filter((o) => o !== t && o.start && !o.dropped && o.start <= last && (o.end ?? '9') > last) : [],
    during: t.days === null ? 0 : titles.filter((o) => o !== t && o.end && o.end >= t.start && o.end <= last).length,
  };
}
