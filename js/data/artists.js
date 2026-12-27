// Artists and their albums, for the album form. From MusicBrainz; only the typed text is sent.

import { musicbrainz, rememberAlbum } from './covers.js';
import { plain, splitName, startsWords } from './wiki.js';
import { suggest } from './suggest.js';

const quoted = (s) => `"${s.replace(/["\\]/g, ' ').trim()}"`;

/** "OK Computer – Radiohead" → { album, artist } and back. */
export function splitAlbum(title) {
  const [album, artist] = splitName(title);
  return { album, artist };
}
export const joinAlbum = (album, artist) => (album.trim() && artist.trim() ? `${album.trim()} – ${artist.trim()}` : album.trim());

/** The better known first, with a head start for the exact name and for names that start with the text. */
export function rankArtists(list, q) {
  const key = plain(q);
  const bare = (a) => plain(a.name).replace(/^the /, '');
  const score = (a) => Math.log2(1 + a.known) + (plain(a.name) === key || bare(a) === key ? 3 : bare(a).startsWith(key) || plain(a.name).startsWith(key) ? 1.5 : 0);
  const fits = list.filter((a) => startsWords(a.name, q));
  return (fits.length ? fits : list).slice().sort((a, b) => score(b) - score(a));
}

const artistCache = new Map();
async function findArtists(text, signal) {
  const key = plain(text);
  if (artistCache.has(key)) return artistCache.get(key);
  const w = key.split(' ');
  const any = w.map((x, i) => (i === w.length - 1 ? `(${x}* OR ${x})` : x)).join(' AND ');
  const j = await musicbrainz('artist', { limit: '100', query: `artist:${quoted(text)}^3 OR alias:${quoted(text)}^2 OR artist:(${any}) OR alias:(${any})` }, signal);
  const list = rankArtists((j.artists ?? []).map((a) => ({
    id: a.id, name: a.name, title: a.name, about: a.disambiguation ?? '', country: a.country ?? '',
    known: (a.tags ?? []).reduce((n, t) => n + t.count, 0), poster: null,
  })), text).slice(0, 7).map((a) => ({ ...a, sub: [a.about, a.country].filter(Boolean).join(' · ') }));
  artistCache.set(key, list);
  return list;
}

export async function suggestArtists(text, { signal, onList }) {
  try { onList(await findArtists(text.trim(), signal), true); } catch { if (!signal?.aborted) onList([], true, true); }
}

const NOT = 'secondarytype:(live OR compilation OR remix OR "dj-mix" OR demo OR interview OR "mixtape/street" OR spokenword OR audiobook)';
const albumCache = new Map();
/** Full albums, newest first, then EPs. */
async function albumsOf(id, signal) {
  if (albumCache.has(id)) return albumCache.get(id);
  const all = [];
  for (let offset = 0; offset < 300; offset += 100) {
    const j = await musicbrainz('release-group', { limit: '100', offset: String(offset), query: `arid:${id} AND primarytype:(album OR ep) AND status:official AND NOT ${NOT}` }, signal);
    all.push(...(j['release-groups'] ?? []));
    if (all.length >= (j.count ?? 0)) break;
  }
  const list = all.map((g) => ({
    id: g.id, name: g.title, year: (g['first-release-date'] ?? '').slice(0, 4), sub: g['primary-type'] === 'EP' ? 'EP' : '', ep: g['primary-type'] === 'EP',
    poster: null, thumb: `https://coverartarchive.org/release-group/${g.id}/front-250`,
  })).sort((a, b) => a.ep - b.ep || b.year.localeCompare(a.year));
  albumCache.set(id, list);
  return list;
}

/** Full albums by an artist, by name: { name, year, thumb }. Null when MusicBrainz doesn't know that exact name. */
export async function albumsBy(name) {
  const found = (await findArtists(name)).find((a) => plain(a.name) === plain(name));
  return found ? (await albumsOf(found.id)).filter((a) => !a.ep) : null;
}

/** Albums by the chosen artist that fit the text (all of them when it is empty). */
export async function suggestAlbumsOf(artist, text, { signal, onList }) {
  const q = text.trim();
  try {
    onList([], false);
    const found = artist.id ? artist : (await findArtists(artist.name, signal)).find((a) => plain(a.name) === plain(artist.name));
    const list = found ? (await albumsOf(found.id, signal)).filter((a) => !q || startsWords(a.name, q)) : [];
    if (signal?.aborted) return;
    for (const a of list) rememberAlbum(a.name, artist.name, a.id);
    if (list.length || !q) onList(list.slice(0, 80).map((a) => ({ ...a, title: a.name, author: artist.name })), true);
    else await suggest('albums', q, { signal, onList }); // someone else's, a live record or an unusual spelling
  } catch { if (!signal?.aborted) onList([], true, true); }
}
