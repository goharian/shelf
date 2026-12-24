// Merging two versions of the app state (this device and the synced copy). Pure functions, no I/O.
//
// Rules:
//  - Each item / Star Wars title is merged by id; the one with the newer `updatedAt` wins.
//  - A deletion (state.deleted[id] = time) wins over any version of that record that isn't newer.
//  - If the two sides have different `epoch`s, someone reset or imported a backup: the side whose
//    epoch is newer replaces the other entirely.

//  - `media` (posters and episode counts found online) is combined from both sides, always.

import { mergeMedia, normalizeMedia } from './media.js';

const newer = (a, b) => ((a ?? '') > (b ?? '') ? a : b);

function mergeList(local, remote, deleted) {
  const remoteById = new Map(remote.map((x) => [x.id, x]));
  const seen = new Set();
  const out = local.map((x) => {
    seen.add(x.id);
    const y = remoteById.get(x.id);
    return y && (y.updatedAt ?? '') > (x.updatedAt ?? '') ? y : x;
  });
  remote.forEach((y) => { if (!seen.has(y.id)) out.push(y); });
  return out.filter((x) => !(deleted[x.id] && deleted[x.id] >= (x.updatedAt ?? '')));
}

const withMedia = (state, local, remote) => ({ ...state, media: normalizeMedia(mergeMedia(local.media, remote.media), state) });

export function mergeStates(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  if ((local.epoch ?? '') !== (remote.epoch ?? '')) {
    return withMedia((remote.epochAt ?? '') > (local.epochAt ?? '') ? remote : local, local, remote);
  }
  const deleted = { ...(local.deleted ?? {}) };
  for (const [id, at] of Object.entries(remote.deleted ?? {})) deleted[id] = newer(deleted[id], at);
  return withMedia({
    ...local,
    items: mergeList(local.items, remote.items, deleted),
    starWars: mergeList(local.starWars, remote.starWars, deleted),
    deleted,
    updatedAt: newer(local.updatedAt, remote.updatedAt),
  }, local, remote);
}

/** Order-independent signature of the synced content, to tell whether two states really differ. */
export function fingerprint(state) {
  if (!state) return '';
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  const sortKeys = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  return JSON.stringify({
    items: [...state.items].sort(byId).map(sortKeys),
    starWars: [...state.starWars].sort(byId).map(sortKeys),
    deleted: sortKeys(state.deleted ?? {}),
    epoch: state.epoch ?? '',
    media: normalizeMedia(state.media, state),
  });
}
