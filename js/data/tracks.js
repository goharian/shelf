// The songs of an album and how long each one is, from MusicBrainz. Looked up once and kept in state.media.tracks:
//   { list: [[song, seconds], …], t }      seconds is 0 when unknown; an empty list means nothing was found

import { posterKey, readMedia } from './media.js';
import { musicbrainz, findAlbums } from './covers.js';

export const savedTracks = (state, item) => (item.category === 'albums' ? readMedia(state.media, 'tracks', posterKey(item)) : undefined);

const VIDEO = /dvd|blu-?ray|vhs|laserdisc|data/i;
const audio = (release) => (release.media ?? []).filter((m) => !VIDEO.test(m.format ?? '') && m['track-count'] > 0);
const size = (release) => audio(release).reduce((n, m) => n + m['track-count'], 0);

/** Albums come in many editions: the usual one has the most common number of songs. Best candidates first. */
export function usualEditions(releases) {
  const counts = new Map();
  for (const r of releases) if (size(r)) counts.set(size(r), (counts.get(size(r)) ?? 0) + 1);
  const usual = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0];
  const digital = (r) => (audio(r).every((m) => /cd|digital/i.test(m.format ?? '')) ? 0 : 1); // song lengths are most often filled in there
  return releases.filter((r) => size(r) === usual).sort((a, b) => digital(a) - digital(b) || (a.date || '9').localeCompare(b.date || '9'));
}

export async function albumTracks(title) {
  const [album] = await findAlbums(title);
  if (!album) return [];
  const { releases = [] } = await musicbrainz('release', { 'release-group': album.id, inc: 'media', status: 'official', limit: '100' });
  let best = [];
  let bestKnown = -1;
  for (const { id } of usualEditions(releases).slice(0, 3)) {
    const release = await musicbrainz(`release/${id}`, { inc: 'recordings' });
    const list = audio(release).flatMap((m) => m.tracks ?? []).map((t) => [t.title, Math.round((t.length ?? t.recording?.length ?? 0) / 1000)]);
    const known = list.filter(([, s]) => s > 0).length;
    if (known > bestKnown) { best = list; bestKnown = known; }
    if (list.length && known === list.length) break;
  }
  return best;
}

const inflight = new Map();
/** Saves the answer. Throws when there is no connection. */
export function lookupTracks(store, item) {
  const key = posterKey(item);
  if (!inflight.has(key)) {
    inflight.set(key, albumTracks(item.title)
      .then((list) => store.putMedia('tracks', key, { list, t: Date.now() }))
      .finally(() => inflight.delete(key)));
  }
  return inflight.get(key);
}
