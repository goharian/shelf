// Poster / cover-art lookup using free, key-less public APIs:
//   games                          → IGDB covers, from a weekly list (Wikipedia fallback), see games.js
//   movies, Star Wars films        → Wikipedia page images
//   TV series, Star Wars series    → TVmaze (Wikipedia fallback)
//   books                          → Open Library covers (Wikipedia fallback)
//   albums, podcasts               → see covers.js
//
// Lookups run automatically the first time an item is shown, and again whenever its title changes.
// Automatic results are saved with the app's data (`state.media`), so they are synced and backed up and
// never looked up twice. A user-chosen poster is stored on the
// item itself (`poster`: null = automatic, 'none' = no poster, or an image URL).

import { POSTER_CHECK, posterKey, readMedia } from './media.js';
import { WIKI, bareTitle, getJSON, nameKey, splitName, wikiQuery } from './wiki.js';
import { parseSeriesTitle } from './episodes.js';
import { knownYear } from './screen.js';
import { albumSources, fromGpodderSite, podcastSources } from './covers.js';
import { gameCovers, upgradeCovers } from './games.js';

const LEGACY_CACHE_KEY = 'shelf.posters.v1';
const CONCURRENCY = 3;

export const SQUARE_CATEGORIES = new Set(['albums', 'podcasts']);
export const NO_LOOKUP_CATEGORIES = new Set();
export const posterShape = (category) => (SQUARE_CATEGORIES.has(category) ? 'square' : 'portrait');

// Results live in the app's data (state.media, see media.js), so a poster is looked up once for all devices.
let store = null;
const failed = new Set(); // lookups that failed this session (no connection): not saved, retried when back online
const inflight = new Map();

export function connectPosters(appStore) {
  store = appStore;
  globalThis.addEventListener?.('online', () => failed.clear());
  // Move results saved by earlier versions, which kept them outside the app's data.
  try {
    const old = JSON.parse(localStorage.getItem(LEGACY_CACHE_KEY));
    if (old) store.importMedia({ posters: old });
    localStorage.removeItem(LEGACY_CACHE_KEY);
  } catch { /* nothing to move */ }
}

/**
 * Synchronous resolution for rendering.
 * Returns a URL, null (definitely no poster), or undefined (unknown — needs lookup).
 */
export function resolvePoster(entity) {
  if (entity.poster === 'none') return null;
  if (entity.poster) return swapped.get(entity.poster) ?? entity.poster;
  if (NO_LOOKUP_CATEGORIES.has(entity.category)) return null;
  const key = posterKey(entity);
  const hit = readMedia(store?.getState().media, 'posters', key);
  if (hit) return hit.u;
  return failed.has(key) ? null : undefined;
}

/** Every answer is saved with the version of the check it passed, so the ones from before it are looked up again (recheckPosters). */
const save = (entity, url) => store?.putMedia('posters', posterKey(entity), { u: url, v: POSTER_CHECK, t: Date.now() });

const swapped = new Map(); // address that didn't load → what is shown instead, until the page is closed
/** Another picture for a podcast whose saved one is at gpodder.net and doesn't load. Null when there is none. */
export function replacePoster(entity, bad) {
  if (entity.category !== 'podcasts' || !fromGpodderSite(bad)) return Promise.resolve(null);
  if (swapped.has(bad)) return Promise.resolve(swapped.get(bad));
  if (inflight.has(bad)) return inflight.get(bad);
  const p = (async () => {
    const url = await findFirst(entity).catch(() => null);
    if (!url || url === bad) return null;
    swapped.set(bad, url);
    const key = posterKey(entity);
    if (readMedia(store?.getState().media, 'posters', key)?.u === bad) save(entity, url);
    return url;
  })().finally(() => inflight.delete(bad));
  inflight.set(bad, p);
  return p;
}

/** Games from before the IGDB covers get theirs, quietly in the background. */
export const upgradeGamePosters = () => upgradeCovers(store, { resolve: resolvePoster, save });

const CHECKED = new Set(['movies', 'tv', 'books', 'starwars']);
/**
 * Earlier versions took the picture of whatever article had the name: a sand dune for the film "Dune". What they saved is
 * looked up once more, slowly in the background; the old picture stays until there is an answer.
 * `onChange(entity, old address, new address or null)` runs for every picture that was replaced.
 */
export async function recheckPosters(onChange, { wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), gap = 1200 } = {}) {
  const { items, starWars } = store.getState();
  const seen = new Set();
  for (const e of [...items, ...starWars.map((t) => ({ ...t, category: 'starwars' }))]) {
    const key = posterKey(e);
    if (e.poster || !CHECKED.has(e.category) || seen.has(key)) continue;
    seen.add(key);
    const old = readMedia(store.getState().media, 'posters', key);
    if (!old?.u || old.v === POSTER_CHECK) continue;
    let url;
    try { url = await findFirst(e); } catch { return; } // no connection, or too many requests: the next visit goes on
    // A picture from a source of series or books only is of the right kind, so "not found" doesn't remove it.
    if (!url && !WIKI_IMAGE.test(old.u)) url = old.u;
    save(e, url);
    if (url !== old.u) onChange?.(e, old.u, url);
    await wait(gap);
  }
}
const WIKI_IMAGE = /^https?:\/\/[^/]*wikimedia\.org\//i;

/**
 * The same picture, larger, for the page of one item. Null when the source has only the one size.
 * Lists keep the small one, which is enough there.
 */
export function largePoster(url) {
  const [, igdb] = String(url ?? '').match(/^https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_\w+\/(\w+)\.\w+$/) ?? [];
  if (igdb) return `https://images.igdb.com/igdb/image/upload/t_1080p/${igdb}.jpg`;
  const [, tmdb] = String(url ?? '').match(/^https:\/\/image\.tmdb\.org\/t\/p\/w(?:92|154|185|342|500)(\/[\w-]+\.\w+)$/) ?? [];
  if (tmdb) return `https://image.tmdb.org/t/p/w780${tmdb}`;
  return /^https:\/\/[\w.]*steamstatic\.com\/.*\/library_600x900\.jpg$/.test(url ?? '') ? url.replace('library_600x900.jpg', 'library_600x900_2x.jpg') : null;
}

/** Find the best automatic poster for an entity (deduplicated, rate-limited, cached). */
export function lookupPoster(entity) {
  const known = resolvePoster(entity);
  if (known !== undefined) return Promise.resolve(known);
  const key = posterKey(entity);
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    try {
      const url = await findFirst(entity);
      save(entity, url);
      return url;
    } catch {
      failed.add(key);
      return null;
    }
  })().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

/** Runs a few tasks at a time, the rest wait in line. */
function line() {
  const queue = [];
  let running = 0;
  const pump = () => {
    while (running < CONCURRENCY && queue.length) {
      const { task, resolve, reject } = queue.shift();
      running += 1;
      task().then(resolve, reject).finally(() => { running -= 1; pump(); });
    }
  };
  return (task) => new Promise((resolve, reject) => { queue.push({ task, resolve, reject }); pump(); });
}
const schedule = line();
const scheduleSlow = line();

/** The best picture, or null. The slow sources have a line of their own, so nothing else waits for them. */
async function findFirst(entity) {
  const first = async (part) => (await searchPosters(entity, 1, part))[0]?.url ?? null;
  if (!SQUARE_CATEGORIES.has(entity.category)) return schedule(() => first());
  let error = null;
  const quick = await schedule(() => first('quick')).catch((err) => { error = err; return null; });
  const url = quick ?? await scheduleSlow(() => first('slow'));
  if (!url && error) throw error;
  return url;
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------
const PAGE = { prop: 'pageimages|pageprops|description|extracts', ppprop: 'disambiguation', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any', pilimit: '50', exintro: '1', explaintext: '1', exlimit: 'max' };

// People, companies and characters that a description of the right kind also mentions.
const NOT_IT = /franchise|character|\bact(or|ress)\b|(film|television) (director|producer|studio|company|production|festival|score|genre|award|critic)|filmmaker|soundtrack|board game|card game|game show|^list of|דמות|שחקן|שחקנית|במאי/i;
/** Is the article about something of this kind? "Dune" alone is about sand. */
function isAbout(page, category) {
  const { re } = WIKI[category];
  const inside = page.title.match(/\(([^()]*)\)$/)?.[1] ?? '';
  const said = `${inside} ${page.description ?? ''}`;
  // Some descriptions leave the kind out ("Science fiction thriller by …"); then the first sentence tells what it is.
  const text = re.test(said) ? said : String(page.extract ?? '').match(/\b(?:is|was) an? [^.]{0,200}/)?.[0] ?? '';
  if (!re.test(text) || NOT_IT.test(`${page.title} ${text}`)) return false;
  if (category === 'tv') return /television|\btv\b|streaming|sitcom|anime|miniseries/i.test(text) || !/film|novel|book|comic|game/i.test(text);
  if (category === 'books') return /novel|book/i.test(text) || !/film|television|\btv\b|series|game/i.test(text);
  return true;
}
const YEARS = /(?<!\d)(?:19|20)\d{2}(?!\d)/g;
/** Sources differ by a year. */
const isFrom = (page, year) => !year || (`${page.title.match(/\([^()]*\)$/)?.[0] ?? ''} ${page.description ?? ''} ${String(page.extract ?? '').slice(0, 300)}`.match(YEARS) ?? []).some((y) => Math.abs(y - year) <= 1);
const picture = (p) => (p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source) ? { url: p.thumbnail.source.split('?')[0], label: p.title, source: 'Wikipedia' } : null);

const squeezed = (s) => nameKey(s).replaceAll(' ', '');
/** Is this the name that was looked for? The same or a part before or after a colon, all its words, or it with other spaces ("Spiderman"). */
function isNamed(title, name) {
  if (bareTitle(title).split(/:|\s[–—-]\s/).some((part) => nameKey(part) === nameKey(name))) return true;
  const words = new Set(nameKey(title).split(' '));
  const wanted = nameKey(name).split(' ');
  if (wanted.length > 1 && wanted.every((w) => words.has(w))) return true; // one word is in too many names
  const [a, b] = [squeezed(bareTitle(title)), squeezed(name)];
  return a === b || (b.length >= 8 && (a.includes(b) || (b.includes(a) && a.length * 2 > b.length)));
}

/** The first of these articles that is about something of this kind (and year). They are asked for together. */
async function wikipediaPages(titles, category, year) {
  const q = await wikiQuery('en', { ...PAGE, redirects: '1', titles: [...new Set(titles)].join('|') });
  const follow = (t) => [q.normalized, q.redirects].reduce((x, list) => list?.find((r) => r.from === x)?.to ?? x, t);
  const pages = Object.values(q.pages ?? {});
  for (const t of titles) {
    const p = pages.find((x) => x.title === follow(t));
    if (p && p.missing === undefined && !p.pageprops && picture(p) && isAbout(p, category) && isFrom(p, year)) return [picture(p)];
  }
  return [];
}

/** Exact article lookup, trying title variants in order: "X (2018 video game)", "X (video game)", "X". */
const wikipediaExact = (name, category, year) => {
  const { kinds } = WIKI[category];
  return wikipediaPages([...(year ? kinds.map((k) => `${name} (${year} ${k})`) : []), ...kinds.map((k) => `${name} (${k})`), name], category, year);
};

/**
 * Search. One picture is chosen without asking the user, so it has to be of the right kind and name;
 * for the user to choose from, those only come first.
 */
async function wikipedia(name, category, limit, year) {
  const { pages = {} } = await wikiQuery('en', { ...PAGE, generator: 'search', gsrsearch: `${name} ${year ?? ''} ${WIKI[category].kinds[0]}`.replace(/\s+/g, ' '), gsrlimit: String(Math.max(limit + 2, 8)) });
  const rank = (p) => (!isAbout(p, category) || !isNamed(p.title, name) || !isFrom(p, year) ? 2 : nameKey(bareTitle(p.title)) === nameKey(name) ? 0 : 1);
  return Object.values(pages).map((p) => ({ p, rank: rank(p) })).filter((x) => picture(x.p) && (limit > 1 || x.rank < 2))
    .sort((a, b) => a.rank - b.rank || a.p.index - b.p.index).map((x) => picture(x.p));
}

/** A name in Hebrew → the English articles about it ("איש הפלדה" → "Man of Steel (film)"), through Hebrew Wikipedia. */
async function englishTitles(name, kind) {
  if (!/[\u05d0-\u05ea]/.test(name)) return [];
  const { pages = {} } = await wikiQuery('he', { generator: 'search', gsrlimit: '10', gsrsearch: `${name} ${kind}`, prop: 'langlinks', lllang: 'en', lllimit: '20' });
  const bare = (s) => nameKey(bareTitle(s)).replace(/^ה/, ''); // מטריקס is המטריקס there
  const short = (s) => bare(s).replace(/(?<=[א-ת])[אוי](?=[א-ת])/g, ''); // טיטאניק is טיטניק there
  // Of the pages with this name, the one about a film (series, book) before the one about the character.
  const first = (p) => (p.title.includes(`(${kind}`) ? 0 : 1);
  const same = Object.values(pages).sort((a, b) => a.index - b.index).filter((p) => p.langlinks?.[0] && !p.title.includes('(פירושונים)')
    && (bare(p.title) === bare(name) || (!first(p) && short(p.title) === short(name))));
  return same.sort((a, b) => first(a) - first(b)).map((p) => p.langlinks[0]['*']);
}

/** The picture found under the English names of something written in Hebrew. */
async function viaHebrew(name, kind, search) {
  const titles = await englishTitles(name, kind);
  return titles.length ? search(titles) : [];
}

/** The exact name first, and of namesakes the one from that year. */
async function tvmaze(name, year = null) {
  const j = await getJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(name)}`);
  const score = ({ show }) => (nameKey(show.name) === nameKey(name) ? 2 : 0) + (year && Math.abs(Number(show.premiered?.slice(0, 4)) - year) <= 1 ? 3 : 0);
  return j.filter((x) => x.show?.image).sort((a, b) => score(b) - score(a))
    .map((x) => ({
      url: x.show.image.original || x.show.image.medium,
      label: `${x.show.name}${x.show.premiered ? ` (${x.show.premiered.slice(0, 4)})` : ''}`,
      source: 'TVmaze',
    }));
}

async function openLibrary(title, author) {
  const params = new URLSearchParams({ title, limit: '12', fields: 'title,author_name,cover_i' });
  if (author) params.set('author', author);
  const j = await getJSON(`https://openlibrary.org/search.json?${params}`);
  const other = (d) => (nameKey(d.title) === nameKey(title) ? 0 : 1); // the book itself before its sequels and guides
  return (j.docs ?? []).filter((d) => d.cover_i).sort((a, b) => other(a) - other(b))
    .map((d) => ({
      url: `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`,
      label: `${d.title}${d.author_name?.[0] ? ` · ${d.author_name[0]}` : ''}`,
      source: 'Open Library',
    }));
}

/** Split "Title – Author" and drop parenthetical hints such as "(Film)". */
function parseTitle(title) {
  const [main, extra] = splitName(title);
  return { main, extra };
}

/**
 * Run sources in order until `limit` candidates are collected (limit 1 = first hit wins).
 * Throws if nothing was found and a source failed, so "no connection" isn't mistaken for "no poster".
 */
async function collect(limit, ...tasks) {
  const out = [];
  let error = null;
  for (const task of tasks) {
    try { out.push(...(await task())); } catch (err) { error = err; /* try next source */ }
    if (out.length >= limit) break;
  }
  if (!out.length && error) throw error;
  return out;
}

/** "Dune (1984)", "Dune (2021 film)" → the name, and the year when it is written. */
function nameAndYear(title) {
  const [, inside] = title.match(/\(([^()]*)\)\s*$/) ?? [];
  const known = inside !== undefined && /^(?:(\d{4})\s*)?(film|movie|series|tv series|video game|game|novel|book|סרט|סדרה|משחק|ספר)?$/i.test(inside.trim());
  return known ? { name: bareTitle(title) || title, year: Number(inside.match(/\d{4}/)?.[0]) || null } : { name: title, year: null };
}

/** Films: by the year that was written, else by the year of the best known film of that name, else by the name alone. */
async function filmPosters(title, limit, lookup = knownYear) {
  const { name, year } = nameAndYear(title);
  const guess = year ? null : await lookup({ category: 'movies', title: name }).catch(() => null);
  const find = (y) => [
    () => viaHebrew(name, WIKI.movies.heKind, (titles) => wikipediaPages(titles, 'movies', y)),
    () => wikipediaExact(name, 'movies', y),
    () => wikipedia(name, 'movies', limit, y),
  ];
  return collect(limit, ...find(year ?? guess), ...(guess ? find(null) : []));
}

/** Return up to `limit` poster candidates for an entity, best match first. */
export async function searchPosters({ category, title, format }, limit = 8, part = 'all') {
  // Of the sources of albums and podcasts, the first ones are quick and the others are slow.
  const only = (sources, quick) => (part === 'quick' ? sources.slice(0, quick) : part === 'slow' ? sources.slice(quick) : sources);
  // Star Wars titles contain " – " as part of the name ("Episode IV – A New Hope"), so don't split them.
  const { main, extra } = category === 'starwars' ? { main: String(title).trim(), extra: '' } : parseTitle(title);
  if (!main || NO_LOOKUP_CATEGORIES.has(category)) return [];
  const plain = main.replace(/\s*\((film|series|movie)\)/i, '').replace(/[()]/g, '').trim();
  const { name, year } = nameAndYear(main);
  const series = () => { const s = parseSeriesTitle(main); return { name: s.name || main, year: Number(s.year) || null }; };
  let list = [];
  const L = limit;
  switch (category) {
    case 'games':
      list = await collect(L, () => gameCovers(main), () => viaHebrew(name, 'משחק', async (titles) => { for (const en of titles) { const own = await gameCovers(en).catch(() => []); if (own.length) return own; } return wikipediaPages(titles, 'games', year); }), () => wikipediaExact(name, 'games', year), () => wikipedia(name, 'games', L, year));
      break;
    case 'movies':
      // A dash may be part of the name ("Mad Max – Fury Road") or come before the director.
      list = await collect(L, ...(extra ? [() => filmPosters(`${main}: ${extra}`, L)] : []), () => filmPosters(main, L));
      break;
    case 'tv': {
      const s = series();
      list = await collect(L, () => viaHebrew(s.name, WIKI.tv.heKind, (titles) => tvmaze(bareTitle(titles[0]), s.year)), () => tvmaze(s.name, s.year), () => wikipediaExact(s.name, 'tv', s.year), () => wikipedia(s.name, 'tv', L, s.year));
      break;
    }
    case 'books':
      list = await collect(L, () => openLibrary(plain, extra), () => viaHebrew(name, WIKI.books.heKind, (titles) => openLibrary(bareTitle(titles[0]))), () => wikipediaExact(name, 'books', year), () => openLibrary(plain), () => wikipedia(name, 'books', L, year));
      break;
    case 'albums':
      list = await collect(L, ...only(albumSources(plain, extra, L), 2));
      break;
    case 'podcasts':
      list = await collect(L, ...only(podcastSources(plain, L), 1));
      break;
    case 'starwars':
      list = format === 'series'
        ? await collect(L, () => tvmaze(series().name, series().year), () => wikipediaExact(name, 'tv', year), () => wikipedia(name, 'tv', L, year))
        : await collect(L, () => wikipediaExact(name, 'movies', year), () => wikipedia(name, 'movies', L, year));
      break;
    default:
  }
  const seen = new Set();
  return list.filter((c) => !seen.has(c.url) && seen.add(c.url)).slice(0, limit);
}
