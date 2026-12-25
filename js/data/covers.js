// Covers and suggestions for albums and podcasts. Free, no keys; only the title is sent.
//   albums   → Wikipedia, then MusicBrainz with the Cover Art Archive (the less known ones)
//   podcasts → gpodder.net, then Wikipedia

import { bareTitle, getJSON, isHebrew, plain, titleSearch, wikiQuery } from './wiki.js';

const words = (s) => plain(s).split(' ').filter(Boolean);
const hasAll = (text, part) => { const t = ` ${plain(text)} `; return words(part).every((w) => t.includes(` ${w} `)); };
/** "Interstellar OST" → "Interstellar" */
const withoutOst = (t) => t.replace(/\s*[([]?\b(OST|original (motion picture |game )?soundtrack|soundtrack|פסקול)\b[)\]]?\s*/i, ' ').trim() || t;

/** Is there really a picture at this address? */
export function loads(url) {
  if (typeof Image === 'undefined') return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(false), 9000);
    img.onload = () => { clearTimeout(timer); resolve(img.naturalWidth > 60); };
    img.onerror = () => { clearTimeout(timer); resolve(false); };
    img.src = url;
  });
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
  const [name, artist = ''] = String(fullTitle).split(/\s+[–—-]\s+/);
  return albumsNamed(withoutOst(name.trim()), artist.trim());
}

async function fromMusicBrainz(title, artist, limit) {
  const out = [];
  for (const g of (await albumsNamed(title, artist)).slice(0, limit === 1 ? 3 : 6)) {
    const url = `https://coverartarchive.org/release-group/${g.id}/front-500`;
    if (await loads(url)) out.push({ url, label: `${g.name} · ${g.artist}`, source: 'Cover Art Archive' });
    if (out.length >= limit) break;
  }
  return out;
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

export const albumSources = (title, artist, limit) => {
  const name = withoutOst(title);
  return [() => fromWikipedia('albums', name, artist), () => fromMusicBrainz(name, artist, limit)];
};

// ---------- gpodder.net ----------
async function gpodder(q, signal) {
  const list = await getJSON(`https://gpodder.net/search.json?${new URLSearchParams({ q })}`, signal);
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
export const podcastSources = (title, limit) => [() => fromGpodder(title, limit), () => fromWikipedia('podcasts', title)];

// ---------- Suggestions while typing (same shape as in suggest.js) ----------
export async function suggestPodcasts(q, signal) {
  let list = await gpodder(q, signal);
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
    .map((g) => ({ name: g.name, title: g.artist ? `${g.name} – ${g.artist}` : g.name, sub: g.artist, year: g.year, poster: null }));
}
