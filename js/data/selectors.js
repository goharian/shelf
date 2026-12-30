// Pure, derived-data functions. No DOM, no storage.

import { displayTitle } from './titles.js';
import { nameKey } from './wiki.js';
import { CATEGORIES, PRIORITY_MAP, STATUS_ORDER } from './constants.js';
import { isListOn, isWorldOn, swStarted } from './franchises.js';

const collator = new Intl.Collator('he', { sensitivity: 'base', numeric: true });
const pct = (done, total) => (total ? Math.round((done / total) * 100) : 0);

function tally(list, isDone, isActive) {
  const total = list.length;
  const completed = list.filter(isDone).length;
  const inProgress = list.filter(isActive).length;
  return { total, completed, inProgress, percent: pct(completed, total) };
}

const itemDone = (i) => i.status === 'completed';
const itemActive = (i) => i.status === 'in_progress';
const swDone = (t) => t.status === 'watched';
const swActive = (t) => t.status === 'watching';

export function categoryStats(state, categoryId) {
  if (categoryId === 'starwars') return tally(state.starWars, swDone, swActive);
  return tally(state.items.filter((i) => i.category === categoryId), itemDone, itemActive);
}

/** The Star Wars titles in the user's list. Once it was removed, only what was watched still counts, as with any franchise. */
export const swTitles = (state) => (isWorldOn(state, 'starwars') ? state.starWars : state.starWars.filter(swDone));

/** The lists to show in the menus and on the home page. */
export const shownCategories = (state) => CATEGORIES.filter((c) => isListOn(state, c.id));

/** The items of those lists. Of a list that was taken out, only what was completed still counts. */
export const listItems = (state) => state.items.filter((i) => itemDone(i) || isListOn(state, i.category));

export function overallStats(state) {
  const a = tally(listItems(state), itemDone, itemActive);
  const b = tally(swStarted(state) ? swTitles(state) : [], swDone, swActive);
  const total = a.total + b.total;
  const completed = a.completed + b.completed;
  return { total, completed, inProgress: a.inProgress + b.inProgress, percent: pct(completed, total) };
}

// ---------- Star Wars ----------
export const swSection = (t) => (t.format === 'film' && !t.animated ? 'films' : 'series');

export function sortSwByRelease(list) {
  return [...list].sort((a, b) => a.released.localeCompare(b.released) || a.order - b.order);
}

export function starWarsStats(state) {
  const films = state.starWars.filter((t) => swSection(t) === 'films');
  const series = state.starWars.filter((t) => swSection(t) === 'series');
  return {
    films: tally(films, swDone, swActive),
    series: tally(series, swDone, swActive),
    all: tally(state.starWars, swDone, swActive),
  };
}

// ---------- Items: filter & sort ----------
export const SORTS = {
  // Ties keep insertion order (Array#sort is stable), so series like Witcher 1→2→3 stay in sequence.
  status:   { label: 'סטטוס',          cmp: (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || prio(b) - prio(a) },
  priority: { label: 'עדיפות',         cmp: (a, b) => prio(b) - prio(a) || STATUS_ORDER[a.status] - STATUS_ORDER[b.status] },
  title:    { label: 'שם',             cmp: (a, b) => title(a, b) },
  recent:   { label: 'נוסף לאחרונה',   cmp: (a, b) => b.createdAt.localeCompare(a.createdAt) || title(a, b) },
};
function prio(i) { return PRIORITY_MAP[i.priority]?.rank ?? 0; }
function title(a, b) { return collator.compare(displayTitle(a), displayTitle(b)); }

/** Every typed word is somewhere in the text. Accents, punctuation and spaces don't count: "pokemon", "spider man", "walle". */
export function matchesQuery(text, query) {
  const raw = query.trim().toLocaleLowerCase();
  const q = nameKey(query);
  if (!q) return text.toLocaleLowerCase().includes(raw); // nothing typed, or only signs
  const t = nameKey(text);
  return q.split(' ').every((w) => t.includes(w)) || t.replaceAll(' ', '').includes(q.replaceAll(' ', ''));
}

export function filterItems(items, { category, query = '', status = 'all', priority = 'all', sort = 'status' }) {
  return items
    .filter((i) => (!category || i.category === category)
      && (status === 'all' || i.status === status)
      && (priority === 'all' || i.priority === priority)
      && (matchesQuery(displayTitle(i), query) || matchesQuery(i.title, query)))
    .sort((SORTS[sort] ?? SORTS.status).cmp);
}

/** Everything currently in progress across the app, for the dashboard: what was changed last comes first. */
export function nowPlaying(state) {
  const items = listItems(state).filter(itemActive).map((i) => ({ kind: 'item', ...i }));
  const sw = swTitles(state).filter(swActive).map((t) => ({ kind: 'sw', ...t, category: 'starwars' }));
  return [...items, ...sw].map((e, n) => ({ e, n })).sort((a, b) => (b.e.updatedAt ?? '').localeCompare(a.e.updatedAt ?? '') || a.n - b.n).map((x) => x.e);
}

/** What was added last and not started yet, for when nothing is in progress. */
export function upNext(state, count = 4) {
  return listItems(state).filter((i) => ['to_watch', 'planned', 'considering'].includes(i.status))
    .map((i, n) => ({ i, n })).sort((a, b) => b.i.createdAt.localeCompare(a.i.createdAt) || b.n - a.n)
    .slice(0, count).map(({ i }) => ({ kind: 'item', ...i }));
}

// ---------- Activity ----------
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export { dayKey };

/** Completions grouped by local day: Map<'YYYY-MM-DD', {title, category}[]>. */
export function completionsByDay(state) {
  const map = new Map();
  const add = (iso, title, category) => {
    if (!iso) return;
    const key = dayKey(new Date(iso));
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({ title, category });
  };
  state.items.forEach((i) => { if (i.status === 'completed') add(i.completedAt, displayTitle(i), i.category); });
  state.starWars.forEach((t) => { if (t.status === 'watched') add(t.completedAt, t.title, 'starwars'); });
  return map;
}
