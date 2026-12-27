// Merging two versions of the app state (this device and the synced copy). Pure functions, no I/O.
//
// Rules:
//  - Each item / Star Wars title is merged by id, part by part: the later change of each part wins (see edits.js).
//  - A deletion (state.deleted[id] = time) wins over any version of that record that isn't newer.
//  - If the two sides have different `epoch`s, someone reset or imported a backup: the side whose
//    epoch is newer replaces the other entirely.
//  - `media` (posters and episode counts found online) is combined from both sides, always.

import { mergeMedia, normalizeMedia } from './media.js';
import { mergeWorlds } from './franchises.js';
import { mergeRecord } from './edits.js';

const newer = (a, b) => ((a ?? '') > (b ?? '') ? a : b);

function mergeList(local, remote, deleted) {
  const remoteById = new Map(remote.map((x) => [x.id, x]));
  const seen = new Set();
  const out = local.map((x) => {
    seen.add(x.id);
    const y = remoteById.get(x.id);
    return y ? mergeRecord(x, y) : x;
  });
  remote.forEach((y) => { if (!seen.has(y.id)) out.push(y); });
  return out.filter((x) => !(deleted[x.id] && deleted[x.id] >= (x.updatedAt ?? '')));
}

const withMedia = (state, local, remote) => ({ ...state, media: normalizeMedia(mergeMedia(local.media, remote.media), state) });

export function mergeStates(local, remote) {
  if (!remote) return local;
  if (!local) return remote;
  if ((local.epoch ?? '') !== (remote.epoch ?? '')) {
    const order = (s) => `${s.epochAt ?? ''}|${s.epoch ?? ''}`; // the same choice on both devices, also at the same time
    return withMedia(order(remote) > order(local) ? remote : local, local, remote);
  }
  const deleted = { ...(local.deleted ?? {}) };
  for (const [id, at] of Object.entries(remote.deleted ?? {})) deleted[id] = newer(deleted[id], at);
  return withMedia({
    ...local,
    items: mergeList(local.items, remote.items, deleted),
    starWars: mergeList(local.starWars, remote.starWars, deleted),
    worlds: mergeWorlds(local.worlds, remote.worlds),
    deleted,
    updatedAt: newer(local.updatedAt, remote.updatedAt),
  }, local, remote);
}

const plainTitle = (s) => { const t = String(s ?? '').toLowerCase(); return t.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || t.trim(); };

/** One record out of two copies of the same title that were added separately. */
function fuse(a, b, now) {
  const [keep, drop] = (a.updatedAt ?? '') >= (b.updatedAt ?? '') ? [a, b] : [b, a];
  const at = [now, keep.updatedAt ?? ''].sort()[1];
  const { edits: _whole, ...out } = { ...keep, updatedAt: at };
  for (const k of ['rating', 'progress', 'hours', 'release', 'poster']) if (k in drop) out[k] = keep[k] ?? drop[k];
  // Whichever copy got further tells the truth about it (Star Wars titles also carry their seasons along).
  const far = (x) => ({ completed: 2, watched: 2, in_progress: 1, watching: 1 }[x.status] ?? 0);
  if (far(drop) > far(keep)) for (const k of ['status', 'completedAt', 'seasons']) if (k in drop) out[k] = drop[k];
  if (!keep.notes) out.notes = drop.notes;
  else if (drop.notes && !keep.notes.includes(drop.notes)) out.notes = `${keep.notes}\n${drop.notes}`;
  return { out, dropped: drop.id, at };
}

/**
 * The first meeting of a device with the shared copy. Nothing is replaced, even if one side was reset or
 * restored from a backup: both lists are kept, and a title that was added on both sides becomes one item.
 */
export function joinStates(local, remote, at = new Date().toISOString()) {
  if (!remote) return local;
  const merged = mergeStates({ ...local, epoch: remote.epoch, epochAt: remote.epochAt }, remote);
  const deleted = { ...merged.deleted };
  const join = (list, mine, theirs, key) => {
    const mineIds = new Set(mine.map((x) => x.id));
    const theirIds = new Set(theirs.map((x) => x.id));
    const waiting = new Map(list.filter((x) => mineIds.has(x.id) && !theirIds.has(x.id)).map((x) => [key(x), x]));
    const replace = new Map(); // id → record, or null when it was folded into another one
    for (const y of list) {
      if (mineIds.has(y.id)) continue;
      const x = waiting.get(key(y));
      if (!x) continue;
      waiting.delete(key(y));
      const { out, dropped, at: when } = fuse(x, y, at);
      replace.set(x.id, null).set(y.id, null).set(out.id, out);
      deleted[dropped] = when;
    }
    return list.map((x) => (replace.has(x.id) ? replace.get(x.id) : x)).filter(Boolean);
  };
  const items = join(merged.items, local.items, remote.items, (i) => `${i.category}|${plainTitle(i.title)}`);
  const starWars = join(merged.starWars, local.starWars, remote.starWars, (t) => `${t.format}|${plainTitle(t.title)}`);
  return withMedia({ ...merged, items, starWars, deleted }, local, remote);
}

/** Order-independent signature of the synced content, to tell whether two states really differ. */
export function fingerprint(state) {
  if (!state) return '';
  const byId = (a, b) => (a.id < b.id ? -1 : 1);
  const sortKeys = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  return JSON.stringify({
    items: [...state.items].sort(byId).map(sortKeys),
    starWars: [...state.starWars].sort(byId).map(sortKeys),
    worlds: Object.entries(state.worlds ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, w]) => [id, w.on, w.updatedAt]),
    deleted: sortKeys(state.deleted ?? {}),
    epoch: state.epoch ?? '',
    media: normalizeMedia(state.media, state),
  });
}
