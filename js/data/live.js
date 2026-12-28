// Details of a film, series or game that the collected lists (screen.js, games.js) don't have, looked up when its page is
// opened: series at TVmaze, everything else (and series TVmaze doesn't know) at Wikidata, through the Wikipedia article.
// Both are free and need no key. They know less than the lists, so they are asked only when the lists know nothing.

import { findArticle } from './about.js';
import { cleanDetails } from './title-details.js';
import { parseSeriesTitle } from './episodes.js';
import { getJSON, isHebrew, plain } from './wiki.js';

const GENRES = {
  Action: 'פעולה', Adventure: 'הרפתקה', Anime: 'אנימה', Children: 'ילדים', Comedy: 'קומדיה', Crime: 'פשע', Drama: 'דרמה', Espionage: 'ריגול', Family: 'משפחה',
  Fantasy: 'פנטזיה', Food: 'אוכל', History: 'היסטוריה', Horror: 'אימה', Legal: 'משפט', Medical: 'רפואה', Music: 'מוזיקה', Mystery: 'מסתורין', Nature: 'טבע',
  Romance: 'רומנטי', 'Science-Fiction': 'מדע בדיוני', Sports: 'ספורט', Supernatural: 'על-טבעי', Thriller: 'מותחן', Travel: 'טיולים', War: 'מלחמה', Western: 'מערבון',
};

/** Does the page know something about it already? */
export const isKnown = (d) => Boolean(d.released || d.genres.length || d.by.length);

async function fromTvmaze(title) {
  const { name, year } = parseSeriesTitle(title);
  const shows = (await getJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(name)}`)).map((x) => x.show);
  const show = shows.find((s) => plain(s.name) === plain(name) && (!year || s.premiered?.startsWith(year)));
  if (!show) return null;
  const episodes = await getJSON(`https://api.tvmaze.com/shows/${Number(show.id)}/episodes`);
  return { r: show.premiered, g: show.genres?.slice(0, 3).map((g) => (Object.hasOwn(GENRES, g) ? GENRES[g] : g)), s: Math.max(0, ...episodes.map((e) => e.season).filter((n) => n < 1000)), e: episodes.length };
}

const MINUTES = { Q7727: 1, Q25235: 60 };
const wikidata = (params) => getJSON(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ action: 'wbgetentities', format: 'json', origin: '*', ...params })}`);
/** Values of a property: the preferred ones when there are such, never the ones known to be wrong. */
function values(claims, property) {
  const list = (claims[property] ?? []).filter((c) => c.rank !== 'deprecated' && c.mainsnak?.datavalue);
  const best = list.filter((c) => c.rank === 'preferred');
  return (best.length ? best : list).map((c) => c.mainsnak.datavalue.value);
}
/** "+2010-07-16T…", or "+2010-00-00T…" when only the year is known. The first one: countries have dates of their own. */
const firstDate = (list) => list.map((v) => v.time?.match(/^\+(\d{4})-(\d\d)-(\d\d)/)).filter(Boolean)
  .map(([, y, m, d]) => `${y}-${m === '00' ? '01' : m}-${d === '00' ? '01' : d}`).sort()[0];

const MAKERS = { games: 'P178', books: 'P50', albums: 'P162', podcasts: 'P371' };
/** Also for books, albums and podcasts (facts.js). Null when there is no article about it. */
export async function fromWikidata(e) {
  const id = (await findArticle(e)).page?.pageprops?.wikibase_item;
  if (!id) return null;
  const claims = (await wikidata({ ids: id, props: 'claims' })).entities?.[id]?.claims;
  if (!claims) return null;
  const series = e.category === 'tv' || e.format === 'series';
  const ids = (property, n) => [...new Set(values(claims, property).map((v) => v.id).filter(Boolean))].slice(0, n);
  const [genres, makers, platforms] = [ids('P136', 3), ids(MAKERS[e.category] ?? (series ? 'P170' : 'P57'), 3), e.category === 'games' ? ids('P400', 20) : []];
  const [label, set] = [e.category === 'albums' ? ids('P264', 1) : [], e.category === 'books' ? ids('P179', 1) : []];
  const all = [...new Set([...genres, ...makers, ...platforms, ...label, ...set])];
  const { entities = {} } = all.length ? await wikidata({ ids: all.join('|'), props: 'labels', languages: 'he|en|mul' }) : {};
  const names = (list, first = 'he') => list.map((x) => entities[x]?.labels).map((l) => (l?.[first] ?? l?.en ?? l?.mul ?? l?.he)?.value).filter(Boolean);
  // "סרט דרמה" → "דרמה"; names in English only when there is none in Hebrew.
  const short = (list) => {
    const all = [...new Set(list.map((g) => g.replace(/^(סרט|סדרת טלוויזיה|סדרת|מוזיקת|הסכת)\s+/, '').replace(/\s+podcast$/i, '')))];
    return all.some(isHebrew) ? all.filter(isHebrew) : all;
  };
  const number = (property) => Math.max(0, ...values(claims, property).map((v) => Number(v.amount)).filter(Number.isInteger));
  const [length] = values(claims, 'P2047');
  return {
    r: ((series || e.category === 'podcasts') && firstDate(values(claims, 'P580'))) || firstDate(values(claims, 'P577')), g: short(names(genres)), by: names(makers), on: names(platforms, 'en'),
    m: ['movies', 'starwars'].includes(e.category) && !series && length ? Math.round(Number(length.amount) * (MINUTES[length.unit?.split('/').pop()] ?? 0)) : 0,
    ...(e.category === 'books' && { p: number('P1104'), in: names(set)[0] }), ...(e.category === 'albums' && { l: names(label)[0] }),
    ...(series && { s: number('P2437'), e: number('P1113') }),
  };
}

const asked = new Map(); // answers of this visit
/** Rejects when there is no answer. */
export function liveDetails(e) {
  const key = [e.category, e.format, e.title].join('|');
  if (!asked.has(key)) {
    const series = e.category === 'tv' || e.format === 'series';
    asked.set(key, (async () => cleanDetails((series ? await fromTvmaze(e.title) : null) ?? await fromWikidata(e)))().catch((err) => { asked.delete(key); throw err; }));
  }
  return asked.get(key);
}
