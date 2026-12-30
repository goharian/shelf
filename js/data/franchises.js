// Franchises: worlds told across books, films and series (the lists are in franchise-lists.js). What was read or watched
// is kept in the user's own list, so a book that is already on the shelf is ticked here too, and the other way round.

import { FRANCHISES } from './franchise-lists.js';
import { CATEGORY_MAP } from './constants.js';
import { plain, splitName } from './wiki.js';
import { parseSeriesTitle } from './episodes.js';

export { FRANCHISES };
export const FRANCHISE_MAP = Object.fromEntries(FRANCHISES.map((w) => [w.id, w]));
export const titleHref = (world, id) => `#/t/${world}/${id}`;
export const franchiseHref = (id) => (id ? `#/worlds/${id}` : '#/worlds');

// ---------- Which list entry is which title ----------
const YEAR = /\s*\((\d{4})(?: [^()]*)?\)\s*$/;
/** "Name (2001)" → its comparable name and the year, when there is one. */
function nameOf(category, title) {
  const series = category === 'tv' ? parseSeriesTitle(title) : null; // it takes the year out of the name
  let name = series ? series.name : category === 'books' ? splitName(title)[0] : title;
  const year = series?.year ?? name.match(YEAR)?.[1] ?? null;
  name = name.replace(/\s*\([^()]*\)\s*$/, '');
  return { key: `${category}|${plain(name)}`, year };
}

/** Per world: name → the titles it stands for. Built once; the lists above never change. */
const lookup = new Map(FRANCHISES.map((w) => {
  const names = new Map();
  const add = (category, title, entry) => {
    const { key } = nameOf(category, title);
    names.set(key, [...(names.get(key) ?? []), entry]);
  };
  for (const t of w.titles) for (const n of [t.title, t.he, ...(t.also ?? [])].filter(Boolean)) add(t.category, n, { ids: [t.id], year: t.date.slice(0, 4), needsYear: t.exact });
  for (const s of w.sets ?? []) for (const n of s.names) add(s.category, n, { ids: s.ids, set: true });
  return [w.id, names];
}));

/** The titles of a world that a list entry stands for: { ids, set }, or null. */
function titlesOf(world, item) {
  const { key, year } = nameOf(item.category, item.title);
  const fits = (lookup.get(world.id).get(key) ?? [])
    .filter((e) => (e.set ? !year : e.needsYear ? year === e.year : !year || Math.abs(year - e.year) <= 1));
  return fits[0] ?? null;
}

/** The world an item belongs to, if any. */
export const worldOf = (item) => FRANCHISES.find((w) => titlesOf(w, item)) ?? null;

/** The one title an item stands for: { world, title }, or null (also when it stands for several). */
export function titleOf(item) {
  for (const world of FRANCHISES) {
    const hit = titlesOf(world, item);
    if (hit && !hit.set) return { world, title: world.titles.find((t) => t.id === hit.ids[0]) };
  }
  return null;
}

/** Where a title is in its world: { stage, n, of, prev, next }, in the recommended order or by release. */
export function placeOf(world, id) {
  const stages = world.path ?? [['', '', [...world.titles].sort((a, b) => a.date.localeCompare(b.date)).map((t) => t.id)]];
  const order = stages.flatMap(([, , ids]) => ids);
  const at = order.indexOf(id);
  const [stage, , ids] = stages.find(([, , list]) => list.includes(id));
  const title = (i) => world.titles.find((t) => t.id === order[i]) ?? null;
  return { stage, n: ids.indexOf(id) + 1, of: ids.length, prev: title(at - 1), next: title(at + 1) };
}

const rank = (item) => ({ completed: 3, in_progress: 2, abandoned: 0 }[item.status] ?? 1);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Every title of a world with the entry that stands for it: { ...title, item, via, done, active, upcoming }. */
export function worldTitles(state, world, day = today()) {
  const own = new Map();
  const shared = new Map();
  const put = (map, id, item) => { if (!map.has(id) || rank(item) > rank(map.get(id))) map.set(id, item); };
  for (const item of state.items) {
    const hit = titlesOf(world, item);
    hit?.ids.forEach((id) => put(hit.set ? shared : own, id, item));
  }
  return world.titles.map((t) => {
    const item = own.get(t.id) ?? shared.get(t.id) ?? null;
    return {
      ...t, item, via: Boolean(item) && !own.has(t.id),
      done: item?.status === 'completed', active: item?.status === 'in_progress', upcoming: t.date > day,
    };
  });
}

/** Progress over the main titles that are out; the bonus ones are counted apart. `part` = only books, films or series. */
export function worldStats(state, world, part = null, day) {
  const all = worldTitles(state, world, day).filter((t) => !t.upcoming && (!part || t.category === part));
  const main = all.filter((t) => !t.bonus);
  const bonus = all.filter((t) => t.bonus);
  const completed = main.filter((t) => t.done).length;
  return {
    total: main.length, completed, inProgress: all.filter((t) => t.active).length,
    percent: main.length ? Math.round((completed / main.length) * 100) : 0,
    bonus: { total: bonus.length, completed: bonus.filter((t) => t.done).length },
  };
}

/** A new list entry for a title. One that isn't out yet waits for its release date. */
export function toListItem(t, status) {
  const base = { category: t.category, title: t.title, status, poster: t.poster ?? null };
  return t.upcoming ? { ...base, status: 'future', release: { id: t.release ?? '', date: t.date, precision: t.precision ?? 'day' } } : base;
}

// ---------- Worlds the user turned on ----------
/** The Star Wars checklist comes with the site. It is part of the user's list once something in it was marked. */
export const swStarted = (state) => state.starWars.some((t) => t.status !== 'unwatched' || t.notes || t.seasons.some(Boolean));

/** Every world waits to be added. Star Wars, which has its own checklist, is also in once something in it was marked, unless it was removed. */
export const isWorldOn = (state, id) => Boolean(state.worlds?.[id]?.on ?? (id === 'starwars' && swStarted(state)));
/** Is a category one of the user's lists? The optional ones and Star Wars wait to be added, and are kept in `worlds` too. */
export const isListOn = (state, id) => !(CATEGORY_MAP[id]?.optional || CATEGORY_MAP[id]?.special) || isWorldOn(state, id);
export const worldsOn = (state) => FRANCHISES.filter((w) => isWorldOn(state, w.id));

/** { [world id]: { on, updatedAt } }. Unknown ids stay: another device may already know that world. */
export function normalizeWorlds(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [id, w] of Object.entries(raw).slice(0, 100)) {
    if (/^[a-z][a-z0-9-]{0,39}$/.test(id) && w && typeof w === 'object') out[id] = { on: Boolean(w.on), updatedAt: typeof w.updatedAt === 'string' ? w.updatedAt.slice(0, 40) : '' };
  }
  return out;
}

export function mergeWorlds(a = {}, b = {}) {
  const out = { ...a };
  for (const [id, w] of Object.entries(b)) if (!out[id] || w.updatedAt > out[id].updatedAt) out[id] = w;
  return out;
}
