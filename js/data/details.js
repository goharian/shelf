// The details and the places to watch on the page of a film, a series or a game. They are kept on the device (kept.js):
// the page shows the kept ones at once and asks again when they are a day old. In the background the ones of everything
// in the list are found ahead of time, so also the first visit to a page has them.

import { titleOf } from './franchises.js';
import { gameDetails } from './games.js';
import { isKnown, liveDetails } from './live.js';
import { screenDetails } from './screen.js';
import { cleanDetails, mergeDetails, titleDetails } from './title-details.js';
import { hasWatch, whereToWatch } from './watch.js';
import { forgetKept, isFresh, keep, kept } from './kept.js';

export const DAY = 864e5; // the lists are collected once a day
const AHEAD_MS = 7 * DAY; // in the background a week is enough: opening the page asks again anyway
const NONE = cleanDetails(null);

/** `at`: { world, title } when it is a franchise title. */
const detailsKey = (e, at) => (at ? `${at.world.id}/${at.title.id}` : [e.category, e.title, e.category === 'games' ? e.poster ?? '' : '', e.release?.id ?? '', e.release?.date ?? ''].join('|'));

/** The kept details: { details, fresh }, or null. */
export function savedDetails(e, at) {
  const hit = kept('details', detailsKey(e, at));
  return hit ? { details: { ...NONE, ...hit.v }, fresh: isFresh(hit, DAY) } : null;
}

/**
 * Finds the details and keeps them. Never rejects: { details, whole }, where `whole` is false when a source didn't
 * answer; then nothing is kept. `onPart` gets what the world's own file says, when the rest takes longer.
 */
export async function findDetails(e, at, onPart) {
  let whole = true;
  const missed = () => { whole = false; return NONE; };
  const own = at ? titleDetails(at.world.id, at.title.id).catch(missed) : NONE;
  const listed = e.category === 'games' ? gameDetails(e, at?.title.date ?? e.release?.date) : at ? Promise.resolve(NONE) : screenDetails(e);
  const catalog = listed.catch(missed).then((d) => (at || isKnown(d) ? d : liveDetails(e))).catch(missed);
  if (at && onPart) own.then((d) => { if (isKnown(d)) onPart(d); });
  const details = mergeDetails(await own, await catalog);
  if (whole) keep('details', detailsKey(e, at), details);
  return { details, whole };
}

/** A franchise title is looked for with its year, which tells namesakes apart. */
const watchEntity = (e, at) => (at ? { category: e.category, title: /\(\d{4}\)$/.test(at.title.title) ? at.title.title : `${at.title.title} (${at.title.date.slice(0, 4)})` } : e);
const watchKey = (e, at) => { const w = watchEntity(e, at); return `${w.category}|${w.title}`; };

/** The kept answer: { found, fresh } (found is null when no service has it), or null when it was never looked up. */
export function savedWatch(e, at) {
  const hit = kept('watch', watchKey(e, at));
  return hit ? { found: hit.v, fresh: isFresh(hit, DAY) } : null;
}
/** Rejects when there is no answer. */
export async function findWatch(e, at) {
  const found = await whereToWatch(watchEntity(e, at));
  keep('watch', watchKey(e, at), found);
  return found;
}

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Finds what is missing for the films, series and games in the list, quietly and one at a time. */
export function createDetailsFinder(store, { delay = 6000, gap = 1500 } = {}) {
  const MOST = 400; // titles; the device keeps two answers for each
  const seen = new Set(); // looked at in this visit
  let running = false;
  let timer = null;

  const nameOf = (e) => [e.id, e.title, e.poster, e.release?.id, e.release?.date].join('|');
  /** What will probably be opened comes first. */
  function next() {
    const { items, starWars } = store.getState();
    const all = [...items.filter((i) => i.category === 'games' || hasWatch(i)), ...starWars.map((t) => ({ ...t, category: 'starwars' }))];
    const ended = (e) => ['completed', 'watched', 'abandoned'].includes(e.status);
    return [...all.filter((e) => !ended(e)), ...all.filter(ended)].slice(0, MOST).find((e) => !seen.has(nameOf(e)));
  }

  async function run() {
    const net = globalThis.navigator;
    if (running || net?.onLine === false || net?.connection?.saveData) return;
    running = true;
    let refused = 0;
    try {
      for (let e = next(); e && refused < 3; e = next()) {
        seen.add(nameOf(e));
        const at = e.category === 'starwars' ? null : titleOf(e);
        const jobs = [];
        if (!isFresh(kept('details', detailsKey(e, at)), AHEAD_MS)) jobs.push(findDetails(e, at).then((r) => r.whole));
        if (hasWatch(e) && !isFresh(kept('watch', watchKey(e, at)), AHEAD_MS)) jobs.push(findWatch(e, at).then(() => true, () => false));
        const answers = await Promise.all(jobs);
        if (answers.length) refused = answers.every(Boolean) ? 0 : refused + 1;
        await wait(jobs.length ? gap : 0);
      }
    } finally { running = false; }
  }

  const soon = () => { clearTimeout(timer); timer = setTimeout(run, delay); };
  store.subscribe((_s, meta) => {
    if (meta?.media) return;
    if (meta?.replaced) { forgetKept(); seen.clear(); } // a reset leaves no trace of the old list
    soon();
  });
  globalThis.addEventListener?.('online', () => { seen.clear(); soon(); });
  soon();
  return { run };
}
