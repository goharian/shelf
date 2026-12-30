// Is a title in the list already? Asked while adding, so nothing is added twice by mistake.

import { parseSeriesTitle } from './episodes.js';
import { bareTitle, nameKey, splitName } from './wiki.js';

const YEAR = /\((\d{4})[^()]*\)\s*$/;

/** What tells one title from another: the name, who made it, the year and the season, as far as they are written. */
function partsOf({ category, title, year }) {
  if (category === 'tv') {
    const s = parseSeriesTitle(title);
    return { name: nameKey(s.name), by: '', year: Number(s.year ?? year) || null, season: s.season };
  }
  const [main, by] = ['books', 'albums'].includes(category) ? splitName(title) : [String(title ?? '').trim(), ''];
  // Only a year in brackets is taken off: "(Live)" or "(Deluxe)" is another album.
  const own = main.match(YEAR)?.[1];
  return { name: nameKey(own ? bareTitle(main) : main), by: nameKey(by), year: Number(own ?? year) || null, season: null };
}

/** The item that is the same as { category, title, year? }, or null. What only one of them says doesn't count as a difference. */
export function findSame(items, entity) {
  const a = partsOf(entity);
  if (!a.name) return null;
  return items.find((i) => {
    if (i.category !== entity.category) return false;
    const b = partsOf(i);
    return a.name === b.name && a.season === b.season && (!a.by || !b.by || a.by === b.by) && (!a.year || !b.year || Math.abs(a.year - b.year) <= 1);
  }) ?? null;
}
