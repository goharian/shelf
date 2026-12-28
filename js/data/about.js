// A short summary for an item's page: Hebrew Wikipedia when there is an article, else English Wikipedia or TVmaze.
// Saved with the app's data (state.media.about), so it is looked up once for all devices.

import { posterKey, readMedia } from './media.js';
import { parseSeriesTitle } from './episodes.js';
import { withoutOst } from './covers.js';
import { WIKI, bareTitle, getJSON, isHebrew, plain, splitName, titleSearch, wikiQuery } from './wiki.js';

const TEXT = { prop: 'extracts|langlinks|description|pageprops', ppprop: 'disambiguation|wikibase_item', exintro: '1', explaintext: '1', exlimit: '10', lllang: 'he', lllimit: '20' };
const articleURL = (lang, title) => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

export function shorten(text, max = 700) {
  const t = String(text ?? '').replace(/\s*\n+\s*/g, ' ').replace(/\(\s*[;,]?\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const end = Math.max(...['. ', '! ', '? '].map((s) => cut.lastIndexOf(s)));
  return end > max * 0.4 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

const bare = (s) => plain(String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, ''));
/** Many albums and books share a name, so the article has to mention who made it where it introduces it. */
function isBy(page, artist, category) {
  const intro = ` ${bare(`${page.title} ${page.description ?? ''} ${page.extract.slice(0, 500)}`)} `;
  const names = bare(artist).split(' ').filter((w) => w !== 'the' && w !== 'jr');
  return (category === 'books' ? names.slice(-1) : names).every( // first names of authors are written in many ways
    (w) => intro.includes(` ${w} `) || (isHebrew(w) && intro.includes(`${w} `))); // "של" and "ו" may be attached
}

async function article(lang, category, name, year, artist = '') {
  const w = WIKI[category];
  const kinds = lang === 'he' ? [w.heKind] : w.kinds;
  const names = [...(artist ? (category === 'books' ? (lang === 'he' ? [] : [`${name} (${artist} novel)`, `${name} (${artist} book)`]) : [lang === 'he' ? `${name} (אלבום של ${artist})` : `${name} (${artist} album)`]) : []), ...(year ? kinds.map((k) => (lang === 'he' ? `${name} (${k}, ${year})` : `${name} (${year} ${k})`)) : []), ...kinds.map((k) => `${name} (${k})`), name];
  const q = await wikiQuery(lang, { ...TEXT, redirects: '1', titles: names.join('|') });
  const follow = (t) => [q.normalized, q.redirects].reduce((x, list) => list?.find((r) => r.from === x)?.to ?? x, t);
  const good = (p) => p?.extract && p.pageprops?.disambiguation === undefined && (!artist || isBy(p, artist, category));
  for (const n of names) {
    const p = Object.values(q.pages ?? {}).find((x) => x.title === follow(n));
    // A plain title may be about something else entirely ("Dark"), so its description has to fit.
    if (good(p) && (n !== name || w.re.test(`${p.description ?? ''} ${p.extract.slice(0, 200)}`))) return p;
  }
  const search = titleSearch(lang, category, name);
  if (!search) return null;
  const { pages = {} } = await wikiQuery(lang, { ...TEXT, generator: 'search', gsrsearch: artist ? `${search} "${artist.replace(/"/g, ' ')}"` : search, gsrlimit: artist ? '10' : '5' });
  return Object.values(pages).sort((a, b) => a.index - b.index).find((p) => good(p) && plain(bareTitle(p.title)) === plain(name) && (!year || `${p.title} ${p.description} ${p.extract.slice(0, 300)}`.includes(year))) ?? null;
}

async function searchArticle({ category, title, format }) {
  const series = category === 'tv' || format === 'series';
  const type = category === 'starwars' ? (series ? 'tv' : 'movies') : category;
  let name; let year = null; let artist = '';
  if (series) ({ name, year } = parseSeriesTitle(title));
  else {
    name = category === 'starwars' || type === 'movies' || type === 'games' ? title : splitName(title)[0];
    year = name.match(/\((\d{4})\)\s*$/)?.[1] ?? null;
    name = bareTitle(name) || name;
    if (type === 'albums' || type === 'books') artist = splitName(title)[1];
    if (type === 'albums') name = withoutOst(name);
    if (artist && isHebrew(name) !== isHebrew(artist)) artist = ''; // the article spells it in the other alphabet
  }
  const lang = isHebrew(name) ? 'he' : 'en';
  return { page: await article(lang, type, name, year, artist), lang, name, year, series };
}

const articles = new Map(); // of this visit: the summary and the details (live.js) of one page need the same article
/** The Wikipedia article about an item: { page, lang, name, year, series }; page is null when there is none. */
export function findArticle(entity) {
  const key = posterKey(entity);
  if (!articles.has(key)) articles.set(key, searchArticle(entity).catch((err) => { articles.delete(key); throw err; }));
  return articles.get(key);
}

async function find(entity) {
  const { page, lang, name, year, series } = await findArticle(entity);
  if (page && lang === 'he') return { text: shorten(page.extract), url: articleURL('he', page.title), src: 'ויקיפדיה' };
  const heTitle = page?.langlinks?.find((l) => l.lang === 'he')?.['*'];
  if (heTitle) {
    const { pages = {} } = await wikiQuery('he', { prop: 'extracts', exintro: '1', explaintext: '1', titles: heTitle });
    const text = shorten(Object.values(pages)[0]?.extract);
    if (text.length >= 80) return { text, url: articleURL('he', heTitle), src: 'ויקיפדיה' };
  }
  if (series) {
    const list = await getJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(name)}`);
    const show = list.map((x) => x.show).find((s) => plain(s.name) === plain(name) && s.summary && (!year || s.premiered?.startsWith(year)));
    if (show) return { text: shorten(new DOMParser().parseFromString(show.summary, 'text/html').body.textContent), url: show.url, src: 'TVmaze' };
  }
  return page ? { text: shorten(page.extract), url: articleURL('en', page.title), src: 'Wikipedia' } : null;
}

const inflight = new Map();
/** Only looks; for a title that isn't in the list, where nothing is saved. */
export const findAbout = find;
export const hasAbout = (entity) => entity.category === 'starwars' || entity.category in WIKI;
export const savedAbout = (state, entity) => readMedia(state.media, 'about', posterKey(entity));

/** Fetches and saves the summary; the store announces it. Rejects when there is no connection. */
export function lookupAbout(store, entity) {
  const key = posterKey(entity);
  if (!inflight.has(key)) {
    inflight.set(key, find(entity).then((a) => store.putMedia('about', key, { ...a, v: 3, t: Date.now() })).finally(() => inflight.delete(key)));
  }
  return inflight.get(key);
}
