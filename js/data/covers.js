// Covers and suggestions for albums and podcasts. Free, no keys; only the title is sent.
//   albums   → TheAudioDB, Wikipedia, then MusicBrainz with the Cover Art Archive (the less known ones, slow)
//   podcasts → Wikipedia, gpodder.net, then the podcast's own picture, found through fyyd

import { bareTitle, getJSON, isHebrew, plain, splitName, titleSearch, wikiQuery } from './wiki.js';

const words = (s) => plain(s).split(' ').filter(Boolean);
const hasAll = (text, part) => { const t = ` ${plain(text)} `; return words(part).every((w) => t.includes(` ${w} `)); };
/** "Interstellar OST" → "Interstellar" */
export const withoutOst = (t) => t.replace(/\s*[([]?\b(OST|original (motion picture |game )?soundtrack|soundtrack|פסקול)\b[)\]]?\s*/i, ' ').trim() || t;

/** Is there really a picture at this address? */
export function loads(url, wait = 9000) {
  if (typeof Image === 'undefined') return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(false), wait);
    img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth > 60); };
    img.onerror = () => { clearTimeout(timer); resolve(false); };
    img.src = url;
  });
}

/** The first `limit` of the pictures that really load. One wanted: tried in turn. A choice of several: all at once. */
async function working(list, limit, wait) {
  if (limit > 1) {
    const good = await Promise.all(list.map((c) => loads(c.url, wait)));
    return list.filter((_, i) => good[i]).slice(0, limit);
  }
  for (const c of list) if (await loads(c.url, wait)) return [c];
  return [];
}

// ---------- MusicBrainz: about one request a second is allowed, and it answers 503 when busy ----------
const GAP = 1100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const queue = [];
let busy = false;
async function pump() {
  if (busy) return;
  busy = true;
  while (queue.length) {
    // Requests with a signal have someone waiting in front of a form; the background ones let them pass.
    const [job] = queue.splice(Math.max(0, queue.findIndex((j) => j.signal)), 1);
    if (job.signal?.aborted) { job.reject(job.signal.reason); continue; }
    try { job.resolve(await getJSON(job.url, job.signal)); } catch (err) {
      job.left -= 1;
      if (job.left <= 0 || job.signal?.aborted || globalThis.navigator?.onLine === false) job.reject(err);
      else queue.push(job);
    }
    await sleep(GAP);
  }
  busy = false;
}
export function musicbrainz(path, params, signal) {
  return new Promise((resolve, reject) => {
    queue.push({ url: `https://musicbrainz.org/ws/2/${path}?${new URLSearchParams({ fmt: 'json', ...params })}`, signal, left: signal ? 5 : 8, resolve, reject });
    pump();
  });
}
const quoted = (s) => `"${s.replace(/["\\]/g, ' ').trim()}"`;
const TYPES = 'primarytype:(album OR ep)';
const group = (g) => ({ id: g.id, name: g.title, artist: (g['artist-credit'] ?? []).map((a) => a.name + (a.joinphrase ?? '')).join(''), year: (g['first-release-date'] ?? '').slice(0, 4), score: g.score, extra: (g['secondary-types'] ?? []).filter((t) => t !== 'Soundtrack').length });

/** Matching albums for "Album – Artist", the plain album before live versions and tributes. */
async function albumsNamed(title, artist) {
  const j = await musicbrainz('release-group', { limit: '10', query: `releasegroup:${quoted(title)}${artist ? ` AND artist:${quoted(artist)}` : ''} AND ${TYPES}` });
  const rank = (g) => (plain(g.name) === plain(title) ? 0 : 1) + (g.extra ? 2 : 0);
  return (j['release-groups'] ?? []).map(group).filter((g) => g.score >= 80 && hasAll(g.name, title)).sort((a, b) => rank(a) - rank(b));
}
export function findAlbums(fullTitle) {
  const [name, artist] = splitName(fullTitle);
  return albumsNamed(withoutOst(name), artist);
}

// Albums that were offered while typing: their number is known, so the cover needs no second search.
const offered = new Map();
const albumKey = (name, artist) => `${plain(name)}|${plain(artist)}`;
export function rememberAlbum(name, artist, id) { offered.set(albumKey(name, artist), id); }

const ARCHIVE_WAIT = 25000; // the archive often takes several seconds to answer
async function fromMusicBrainz(title, artist, limit) {
  const cover = (id, name, by) => ({ url: `https://coverartarchive.org/release-group/${id}/front-500`, label: `${name} · ${by}`, source: 'Cover Art Archive' });
  const id = artist && offered.get(albumKey(title, artist));
  if (id && limit === 1) {
    const known = await working([cover(id, title, artist)], 1, ARCHIVE_WAIT);
    if (known.length) return known;
  }
  const list = (await albumsNamed(title, artist)).slice(0, limit === 1 ? 3 : 6);
  return working(list.map((g) => cover(g.id, g.name, g.artist)), limit, ARCHIVE_WAIT);
}

// ---------- Wikipedia: only articles about an album (or a podcast) ----------
async function fromWikipedia(category, title, artist) {
  const lang = isHebrew(title) ? 'he' : 'en';
  const search = titleSearch(lang, category, title);
  if (!search) return [];
  const { pages = {} } = await wikiQuery(lang, {
    generator: 'search', gsrsearch: search, gsrlimit: '12', gsrsort: 'incoming_links_desc',
    prop: 'pageimages|description', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any', pilimit: '50',
  });
  return Object.values(pages).sort((a, b) => a.index - b.index)
    .filter((p) => p.thumbnail?.source && !/\.svg/i.test(p.thumbnail.source) && plain(bareTitle(p.title)) === plain(title))
    .filter((p) => !artist || hasAll(`${p.description ?? ''} ${p.title}`, artist))
    .map((p) => ({ url: p.thumbnail.source.split('?')[0], label: p.title, source: 'Wikipedia' }));
}

// ---------- TheAudioDB: quick and sharp, 30 searches a minute ----------
const AUDIODB = 'https://www.theaudiodb.com/api/v1/json/123/searchalbum.php'; // 123 is the key it gives everyone
let audioRest = 0;
async function askAudioDb(title, artist) {
  if (!artist) return []; // it only searches by artist and album together
  if (Date.now() < audioRest) throw new Error('TheAudioDB is resting');
  let found;
  try { found = await getJSON(`${AUDIODB}?${new URLSearchParams({ s: artist, a: title })}`, AbortSignal.timeout(4000)); } catch (err) {
    audioRest = Date.now() + 60 * 1000; // over the limit, or down: Wikipedia answers meanwhile
    throw err;
  }
  return (Array.isArray(found?.album) ? found.album : [])
    .filter((a) => hasAll(a.strAlbum ?? '', title) && hasAll(a.strArtist ?? '', artist))
    .sort((a, b) => startsLike(a.strAlbum, title) - startsLike(b.strAlbum, title));
}
const fromAudioDb = async (title, artist) => (await askAudioDb(title, artist)).filter((a) => /^https:\/\/\S+$/.test(a.strAlbumThumb ?? ''))
  .map((a) => ({ url: a.strAlbumThumb, label: `${a.strAlbum} · ${a.strArtist}`, source: 'TheAudioDB' }));

const MUSIC = {
  House: 'האוס', Electronic: 'אלקטרוני', Techno: 'טכנו', Ambient: 'אמביינט', Rock: 'רוק', 'Alternative Rock': 'רוק אלטרנטיבי', 'Progressive Rock': 'רוק מתקדם', Pop: 'פופ', 'Hip-Hop': 'היפ הופ', Jazz: 'ג׳אז', Blues: 'בלוז',
  Soul: 'סול', Folk: 'פולק', Country: 'קאנטרי', Classical: 'קלאסית', Metal: 'מטאל', 'Heavy Metal': 'הבי מטאל', Indie: 'אינדי', Reggae: 'רגאיי', Soundtrack: 'פסקול',
};
/** Year, genre and label of "Album – Artist" (see facts.js); null when it isn't there. */
export async function albumFacts(fullTitle) {
  const [name, artist] = splitName(fullTitle);
  const album = (await askAudioDb(withoutOst(name), artist)).find((a) => plain(a.strAlbum) === plain(name) || plain(a.strAlbum) === plain(withoutOst(name)));
  if (!album) return null;
  const genre = album.strGenre || album.strStyle;
  return { r: /^[12]\d{3}$/.test(album.intYearReleased ?? '') ? `${album.intYearReleased}-01-01` : '', g: genre ? [Object.hasOwn(MUSIC, genre) ? MUSIC[genre] : genre] : [], l: album.strLabel ?? '' };
}

export const albumSources = (title, artist, limit) => {
  const name = withoutOst(title);
  // It has soundtracks by either name: "Interstellar", "Undertale Soundtrack".
  const audio = async () => { const list = await fromAudioDb(name, artist); return list.length || name === title ? list : fromAudioDb(title, artist); };
  return [audio, () => fromWikipedia('albums', name, artist), () => fromMusicBrainz(name, artist, limit)];
};

// ---------- gpodder.net ----------
// It is closed for maintenance at times, or very slow. Then it is left alone for a while and the others are asked.
export const fromGpodderSite = (url) => /^https?:\/\/gpodder\.net\//.test(url ?? '');
const REST_MS = 5 * 60 * 1000;
let restUntil = 0;
async function gpodder(q, signal) {
  if (Date.now() < restUntil) throw new Error('gpodder.net is resting');
  const slow = AbortSignal.timeout(4000);
  let list;
  try {
    list = await getJSON(`https://gpodder.net/search.json?${new URLSearchParams({ q })}`, signal && AbortSignal.any ? AbortSignal.any([signal, slow]) : signal ?? slow);
  } catch (err) {
    if (!signal?.aborted) restUntil = Date.now() + REST_MS;
    throw err;
  }
  const best = new Map(); // the same podcast is often listed several times
  for (const p of list) {
    const key = plain(p.title);
    // The site's own resized copy: the originals are often 3000 pixels wide.
    const poster = p.logo_url && p.scaled_logo_url ? p.scaled_logo_url.replace(/^http:/, 'https:').replace(/\/logo\/\d+\//, '/logo/400/') : null;
    const seen = best.get(key);
    if (!key) continue;
    if (!seen) best.set(key, { name: p.title.trim(), author: p.author ?? '', subscribers: p.subscribers ?? 0, posters: poster ? [poster] : [] });
    else { if (poster) seen.posters.push(poster); seen.subscribers = Math.max(seen.subscribers, p.subscribers ?? 0); }
  }
  return [...best.values()];
}
const startsLike = (name, q) => (plain(name) === plain(q) ? 0 : plain(name).startsWith(plain(q)) ? 1 : 2);

async function fromGpodder(title, limit) {
  const list = (await gpodder(title)).filter((p) => hasAll(p.name, title))
    .sort((a, b) => startsLike(a.name, title) - startsLike(b.name, title) || b.subscribers - a.subscribers);
  const out = [];
  for (const p of list.slice(0, 8)) {
    for (const url of [...new Set(p.posters)].slice(0, 3)) {
      if (await loads(url)) { out.push({ url, label: p.name, source: 'gpodder.net' }); break; }
    }
    if (out.length >= limit) break;
  }
  return out;
}

// ---------- fyyd: knows many podcasts, and where each one publishes its picture ----------
async function fyyd(title, signal) {
  const { data } = await getJSON(`https://api.fyyd.de/0.2/search/podcast?${new URLSearchParams({ title, count: '12' })}`, signal);
  const names = new Set();
  return (Array.isArray(data) ? data : []).filter((p) => p.title && plain(p.title) && !names.has(plain(p.title)) && names.add(plain(p.title)))
    .map((p) => ({ name: p.title.trim(), author: p.author ?? '', poster: /^https?:\/\//.test(p.imgURL ?? '') ? p.imgURL.replace(/^http:/, 'https:') : null, episodes: p.episode_count, latest: p.lastpub, language: p.language, topics: p.categories }));
}
/** The picture as its makers publish it, often large, so it comes last. */
async function fromFyyd(title, limit) {
  const list = (await fyyd(title)).filter((p) => p.poster && hasAll(p.name, title)).sort((a, b) => startsLike(a.name, title) - startsLike(b.name, title));
  return working(list.slice(0, limit === 1 ? 3 : 6).map((p) => ({ url: p.poster, label: p.name, source: 'fyyd' })), limit, 15000);
}
// The first number of every subject there; its parts follow it.
const TOPICS = [[100, 'אמנות'], [108, 'עסקים'], [115, 'קומדיה'], [119, 'חינוך'], [124, 'סיפורת'], [128, 'ממשל'], [129, 'היסטוריה'], [130, 'בריאות וכושר'], [137, 'ילדים ומשפחה'], [142, 'פנאי'], [151, 'מוזיקה'], [155, 'חדשות'],
  [163, 'דת ורוחניות'], [171, 'מדע'], [181, 'חברה ותרבות'], [187, 'ספורט'], [203, 'טכנולוגיה'], [204, 'פשע אמיתי'], [205, 'טלוויזיה וקולנוע'], [211, '']];
/** Makers, subjects, language and episodes of the podcast with exactly this name (see facts.js); null when it isn't there. */
export async function podcastFacts(title) {
  const p = (await fyyd(title)).find((x) => plain(x.name) === plain(title));
  if (!p) return null;
  const topics = (Array.isArray(p.topics) ? p.topics : []).map((n) => TOPICS.findLast(([from]) => n >= from)?.[1]).filter(Boolean);
  return { by: p.author ? [p.author] : [], g: [...new Set(topics)].slice(0, 3), la: String(p.language ?? '').toLowerCase().split(/[-_]/)[0], e: p.episodes, z: String(p.latest ?? '').slice(0, 10) };
}
export const podcastSources = (title, limit) => [() => fromWikipedia('podcasts', title), () => fromGpodder(title, limit), () => fromFyyd(title, limit)];

// ---------- Suggestions while typing (same shape as in suggest.js) ----------
export async function suggestPodcasts(q, signal) {
  let list;
  try { list = await gpodder(q, signal); } catch (err) {
    if (signal?.aborted) throw err;
    // The pictures are large there: the chosen one is looked up afterwards.
    return (await fyyd(q, signal)).map((p) => ({ name: p.name, title: p.name, sub: p.author, year: '', poster: null }));
  }
  // It only knows whole words, and the last one may still be half typed.
  const w = q.trim().split(/\s+/);
  if (!list.some((p) => hasAll(p.name, w.slice(0, -1).join(' ') || q)) && w.length > 1) list = await gpodder(w.slice(0, -1).join(' '), signal);
  return list.sort((a, b) => b.subscribers - a.subscribers).slice(0, 12)
    .map((p) => ({ name: p.name, title: p.name, sub: p.author, year: '', poster: p.posters[0] ?? null }));
}
export async function suggestAlbums(q, signal) {
  const w = words(q);
  const any = w.map((x, i) => (i === w.length - 1 ? `(${x}* OR ${x})` : x)).join(' AND ');
  const j = await musicbrainz('release-group', { limit: '40', query: `(releasegroup:(${any}) OR artist:${quoted(q)}^2 OR (${w.map((x) => `(releasegroup:${x} OR artist:${x})`).join(' AND ')})) AND ${TYPES} AND status:official` }, signal);
  // No picture yet: it is looked up once the album is chosen.
  return (j['release-groups'] ?? []).map(group).filter((g) => !g.extra) // no live recordings, remixes or compilations
    .map((g) => { rememberAlbum(g.name, g.artist, g.id); return g; })
    .map((g) => ({ name: g.name, title: g.artist ? `${g.name} – ${g.artist}` : g.name, sub: g.artist, year: g.year, poster: null }));
}
