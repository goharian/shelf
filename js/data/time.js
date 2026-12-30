// How long things take. Pure functions: an estimate per item and the time left in the whole backlog.
//
// Best source first: hours typed by the user → what was found online (state.media: film length, game length, book pages,
// episodes × episode length) → typical length for that kind of thing (`rough: true`).

import { listItems, swTitles } from './selectors.js';
import { swStarted } from './franchises.js';
import { CATEGORIES } from './constants.js';
import { posterKey, showKey } from './media.js';

const MIN_PER_PAGE = 1.7; // about 35 pages an hour
const EPISODE = { tv: 45, podcasts: 45, starwars: 40 };
const TYPICAL = { games: 25 * 60, books: 350 * MIN_PER_PAGE, movies: 120, tv: 10 * EPISODE.tv, albums: 45 };
const SW_FILM = 130;
const SW_SEASON = 8 * EPISODE.starwars;

// For games whose length wasn't found: approximate hours for a normal playthrough with some side content.
const GAMES = [
  [/witcher\s*(1\b|:? enhanced)/i, 45], [/witcher\s*2/i, 35], [/witcher\s*3/i, 100], [/baldur.?s gate\s*(3|iii)/i, 110],
  [/god of war.*ragnar/i, 40], [/god of war/i, 32], [/^hades(?!\s*(2|ii))/i, 45], [/outer wilds/i, 22], [/assassin.?s creed:? origins/i, 50],
];

export function normalizeHours(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(v) * 10) / 10;
  return Number.isFinite(n) && n > 0 && n <= 9999 ? n : null;
}

const get = (map, key) => (map && Object.hasOwn(map, key) ? map[key] : undefined);
const show = (media, title) => { const s = get(media?.shows, showKey(title)); return s && !s.miss ? s : null; };

function itemTotal(item, media) {
  const { category, progress } = item;
  if (item.hours) return [item.hours * 60, false];
  if (category === 'tv') {
    const s = show(media, item.title);
    const episodes = progress?.total ?? s?.total;
    return episodes ? [episodes * (s?.runtime || EPISODE.tv), !s?.runtime] : [TYPICAL.tv, true];
  }
  if (category === 'podcasts') return progress?.total ? [progress.total * EPISODE.podcasts, true] : null; // open-ended
  const found = get(media?.lengths, posterKey(item))?.n;
  if (category === 'games') {
    if (found) return [found, true]; // an average of what players reported
    const known = GAMES.find(([re]) => re.test(item.title));
    return [known ? known[1] * 60 : TYPICAL.games, true];
  }
  if (category === 'books') {
    const pages = progress?.total ?? found;
    return pages ? [pages * MIN_PER_PAGE, false] : [TYPICAL.books, true];
  }
  if (category === 'movies' && found) return [found, false];
  if (category === 'albums') {
    const list = get(media?.tracks, posterKey(item))?.list ?? [];
    const known = list.filter(([, s]) => s > 0);
    const minutes = known.reduce((a, [, s]) => a + s, 0) / 60;
    // A few songs without a length: assume they are average ones.
    if (known.length * 2 > list.length) return [(minutes / known.length) * list.length, known.length < list.length];
  }
  return TYPICAL[category] ? [TYPICAL[category], true] : null;
}

/** { total, left, rough } in minutes, or null when a length makes no sense (open-ended podcasts). */
export function itemTime(item, media) {
  const t = itemTotal(item, media);
  if (!t) return null;
  const p = item.progress;
  const done = item.status === 'completed' ? 1 : p?.total ? Math.min(1, p.cur / p.total) : 0;
  return { total: t[0], left: t[0] * (1 - done), rough: t[1] };
}

export function swTime(t, media) {
  let total;
  let left;
  let rough = false;
  if (t.format === 'film') {
    const found = get(media?.lengths, posterKey({ ...t, category: 'starwars' }))?.n;
    total = left = found ?? SW_FILM;
    rough = !found;
  } else {
    const s = show(media, t.title);
    const per = t.seasons.map((_, i) => (s?.seasons?.[i] ? s.seasons[i] * (s.runtime || EPISODE.starwars) : SW_SEASON));
    rough = !s?.runtime;
    total = per.reduce((a, b) => a + b, 0);
    left = per.reduce((a, b, i) => a + (t.seasons[i] ? 0 : b), 0);
  }
  return { total, left: t.status === 'watched' ? 0 : left, rough };
}

/** Minutes left overall and per world (abandoned items don't count), longest first. */
export function backlogTime(state) {
  const by = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0]));
  for (const i of listItems(state)) if (i.status !== 'abandoned') by[i.category] += itemTime(i, state.media)?.left ?? 0;
  if (swStarted(state)) for (const t of swTitles(state)) by.starwars += swTime(t, state.media).left;
  const worlds = Object.entries(by).map(([id, left]) => ({ id, left })).filter((w) => w.left > 0).sort((a, b) => b.left - a.left);
  return { left: worlds.reduce((a, w) => a + w.left, 0), worlds };
}

/** To the minute, for things whose length is known: "53 דק׳", "שעה ו-14 דק׳" */
export function formatExact(minutes) {
  const all = Math.max(1, Math.round(minutes));
  const h = Math.floor(all / 60);
  const m = all % 60;
  return h ? `${h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : `${h} שעות`}${m ? ` ו-${m} דק׳` : ''}` : `${m} דק׳`;
}

/** Time left as text: to the minute for an album whose songs are known, rounded for everything else. */
export const timeText = (category, t) => (category === 'albums' && !t.rough ? formatExact : formatTime)(t.left);

/** "45 דק׳", "2.5 ש׳", "110 ש׳" */
export function formatTime(minutes) {
  if (minutes < 55) return `${Math.max(5, Math.round(minutes / 5) * 5)} דק׳`;
  const h = minutes / 60;
  return `${h < 10 ? Math.round(h * 2) / 2 : Math.round(h)} ש׳`;
}
