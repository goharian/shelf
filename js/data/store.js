// Application store: owns state, exposes intent-level actions, persists through an adapter.
// UI code never touches localStorage directly.

import { createSeedState } from './seed.js';
import { after, stampEdits } from './edits.js';
import { isListOn, isWorldOn } from './franchises.js';
import { mergeMedia, normalizeEntry } from './media.js';
import { normalizeState, normalizeItem, normalizeSwTitle, uid, MAX_SW_SEASONS } from './schema.js';

const withoutKey = (obj, key) => { const { [key]: _drop, ...rest } = obj ?? {}; return rest; };

/** A reset or import replaces the data on every synced device instead of being merged. */
function newEpoch(state, before) {
  const at = after(before.epochAt);
  return { ...state, deleted: {}, epoch: uid('epoch'), epochAt: at };
}

export function createStore(adapter) {
  let state = normalizeState(adapter.load());
  let saveOk = true;
  if (!state) {
    state = normalizeState(createSeedState());
    saveOk = adapter.save(state);
  }

  const listeners = new Set();
  const emit = (meta) => listeners.forEach((fn) => fn(state, meta));

  function commit(next, meta = {}) {
    state = { ...next, updatedAt: new Date().toISOString() };
    saveOk = adapter.save(state);
    emit(meta);
  }

  // Lookups arrive in bursts, so they are readable at once but saved and announced together.
  let mediaTimer = null;
  function setMedia(media) {
    state = { ...state, media };
    clearTimeout(mediaTimer);
    mediaTimer = setTimeout(() => commit(state, { media: true }), 400);
  }

  // Keep tabs in sync.
  adapter.subscribe?.((raw) => {
    const next = normalizeState(raw);
    if (next) { state = next; emit({ external: true }); }
  });

  const now = () => new Date().toISOString();
  const justAfter = (x) => new Date((Date.parse(x.updatedAt) || 0) + 1).toISOString();
  /** Something deleted that returns, as a whole and later than its deletion. */
  const back = ({ edits: _whole, ...x }) => ({ ...x, updatedAt: after([x.updatedAt, state.deleted?.[x.id] ?? ''].sort()[1]) });
  const findSw = (id) => state.starWars.find((t) => t.id === id);

  /** Record when something is started and when it becomes done (the history page); clear it when it's undone. */
  function stamp(prev, next, doneStatus) {
    const wasDone = prev?.status === doneStatus;
    const isDone = next.status === doneStatus;
    if (isDone && !wasDone) next.completedAt = now();
    else if (!isDone) next.completedAt = null;
    else next.completedAt = prev.completedAt ?? next.completedAt ?? now();
    const active = (x) => ['in_progress', 'watching'].includes(x?.status);
    const known = prev?.startedAt ?? null;
    // Something that was in progress before dates were kept has no start date, and does not get today's.
    if (active(next)) next.startedAt = known ?? (active(prev) || prev?.statusBefore === 'in_progress' ? null : now());
    else next.startedAt = isDone || next.status === 'abandoned' ? known : null;
    return next;
  }

  const withWorld = (id, on) => ({ ...state.worlds, [id]: { on, updatedAt: after(state.worlds?.[id]?.updatedAt) } });

  /** Adding to a list that is not shown, or starting something in it, is wanting that list. */
  const withList = (category) => (isListOn(state, category) ? state.worlds : withWorld(category, true));

  function patchSw(id, fn) {
    const t = findSw(id);
    if (!t) return;
    const next = stampEdits(t, stamp(t, fn({ ...t, seasons: [...t.seasons] }), 'watched'));
    // Starting to watch something brings Star Wars back to the list, or it would be in progress and shown nowhere.
    const worlds = next.status === 'watching' && state.worlds?.starwars?.on === false ? withWorld('starwars', true) : state.worlds;
    commit({ ...state, worlds, starWars: state.starWars.map((x) => (x.id === id ? next : x)) });
  }

  return {
    getState: () => state,
    isPersisting: () => saveOk,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    // ---------- Generic items ----------
    addItem(data) {
      const item = normalizeItem({ ...data, id: uid('item'), createdAt: now(), updatedAt: now() });
      if (!item) throw new Error('Invalid item');
      stamp(null, item, 'completed');
      commit({ ...state, worlds: withList(item.category), items: [...state.items, item] });
      return item;
    },
    updateItem(id, patch) {
      const current = state.items.find((i) => i.id === id);
      if (!current || !Object.keys(patch).length) return current ?? null;
      const changed = normalizeItem({ ...current, ...patch, id });
      if (!changed) throw new Error('Invalid item');
      if (changed.status === 'completed' && current.status !== 'completed') changed.statusBefore = current.status;
      const item = stampEdits(current, stamp(current, changed, 'completed'));
      const wanted = item.category !== current.category || (item.status === 'in_progress' && current.status !== 'in_progress');
      commit({ ...state, worlds: wanted ? withList(item.category) : state.worlds, items: state.items.map((i) => (i.id === id ? item : i)) });
      return item;
    },
    /** A better picture found for an item. Hardly touches its time, so a real change on another device still wins. */
    improvePoster(id, poster) {
      const better = (i) => stampEdits(i, { ...i, poster }, justAfter(i));
      if (state.items.some((i) => i.id === id)) commit({ ...state, items: state.items.map((i) => (i.id === id ? better(i) : i)) }, { media: true });
    },
    /** The release date as published, set by the site itself. Its time hardly moves either, for the same reason. */
    linkRelease(id, release) {
      const current = state.items.find((i) => i.id === id);
      const linked = current && normalizeItem({ ...current, release });
      const item = linked && stampEdits(current, linked, justAfter(current));
      if (item) commit({ ...state, items: state.items.map((i) => (i.id === id ? item : i)) });
    },
    /** Undo a change of status: the status as it was, with its original date (and seasons), and nothing else. */
    revertStatus(before) {
      const list = before.category ? 'items' : 'starWars';
      const back = (x) => ({ ...x, status: before.status, startedAt: before.startedAt ?? null, completedAt: before.completedAt, ...(before.seasons ? { seasons: before.seasons } : { statusBefore: before.statusBefore ?? null }) });
      if (state[list].some((x) => x.id === before.id)) commit({ ...state, [list]: state[list].map((x) => (x.id === before.id ? stampEdits(x, back(x)) : x)) }, { undo: true });
    },
    removeItem(id) {
      const index = state.items.findIndex((i) => i.id === id);
      if (index < 0) return null;
      const removed = state.items[index];
      commit({ ...state, items: state.items.filter((i) => i.id !== id), deleted: { ...state.deleted, [id]: after(removed.updatedAt) } });
      return { removed, index };
    },
    restoreItem(item, index) {
      const items = state.items.filter((i) => i.id !== item.id); // it may have come back from another device meanwhile
      items.splice(Math.min(index, items.length), 0, back(item));
      commit({ ...state, items, deleted: withoutKey(state.deleted, item.id) });
    },

    // ---------- Franchises and optional lists ----------
    setWorld(id, on) {
      commit({ ...state, worlds: withWorld(id, on) });
    },

    // ---------- Star Wars ----------
    addSwTitle(data) {
      const order = Math.max(-1, ...state.starWars.map((t) => t.order)) + 1;
      const title = normalizeSwTitle({ ...data, id: uid('sw'), order, status: 'unwatched', createdAt: now(), updatedAt: now() });
      if (!title) throw new Error('Invalid title');
      const worlds = isWorldOn(state, 'starwars') ? state.worlds : withWorld('starwars', true); // adding to it is wanting it
      commit({ ...state, worlds, starWars: [...state.starWars, title] });
      return title;
    },
    updateSwTitle(id, patch) {
      const t = findSw(id);
      if (!t || !Object.keys(patch).length) return t ?? null;
      let seasons = [...t.seasons];
      const count = patch.format === 'film' ? 1 : Math.max(1, Math.min(MAX_SW_SEASONS, Number(patch.seasonCount) || seasons.length));
      if (count > seasons.length) seasons = seasons.concat(Array(count - seasons.length).fill(false));
      else seasons = seasons.slice(0, count);
      let status = t.status;
      if (status === 'watched' && !seasons.every(Boolean)) status = seasons.some(Boolean) ? 'watching' : 'unwatched';
      const { seasonCount, ...rest } = patch;
      const changed = normalizeSwTitle({ ...t, ...rest, seasons, status, id, order: t.order });
      if (!changed) throw new Error('Invalid title');
      const next = stampEdits(t, stamp(t, changed, 'watched'));
      commit({ ...state, starWars: state.starWars.map((x) => (x.id === id ? next : x)) });
      return next;
    },
    removeSwTitle(id) {
      const index = state.starWars.findIndex((t) => t.id === id);
      if (index < 0) return null;
      const removed = state.starWars[index];
      commit({ ...state, starWars: state.starWars.filter((t) => t.id !== id), deleted: { ...state.deleted, [id]: after(removed.updatedAt) } });
      return { removed, index };
    },
    restoreSwTitle(title, index) {
      const list = state.starWars.filter((t) => t.id !== title.id);
      list.splice(Math.min(index, list.length), 0, back(title));
      commit({ ...state, starWars: list, deleted: withoutKey(state.deleted, title.id) });
    },
    /** Toggle "watched". Marking watched completes all seasons; un-marking clears them. */
    toggleSwWatched(id) {
      patchSw(id, (t) => {
        const watched = t.status !== 'watched';
        return { ...t, status: watched ? 'watched' : 'unwatched', seasons: t.seasons.map(() => watched) };
      });
    },
    /** Toggle "currently watching". Season progress is kept as-is. */
    toggleSwWatching(id) {
      patchSw(id, (t) => {
        if (t.status === 'watching') return { ...t, status: 'unwatched' };
        const seasons = t.status === 'watched' && t.seasons.length > 1
          ? t.seasons.map((v, i) => (i === t.seasons.length - 1 ? false : v)) // rewatching the last season
          : t.status === 'watched' ? [false] : t.seasons;
        return { ...t, status: 'watching', seasons };
      });
    },
    toggleSwSeason(id, index) {
      patchSw(id, (t) => {
        if (index < 0 || index >= t.seasons.length) return t;
        t.seasons[index] = !t.seasons[index];
        const all = t.seasons.every(Boolean);
        const any = t.seasons.some(Boolean);
        let status = t.status;
        if (all) status = 'watched';
        else if (any) status = 'watching';
        else if (status === 'watched') status = 'unwatched';
        return { ...t, status };
      });
    },

    // ---------- Found online (posters, episode counts) ----------
    /** Subscribers get `{ media: true }`: nothing the user did, and nothing that needs a re-render. */
    putMedia(kind, key, value) {
      const entry = normalizeEntry(kind, value);
      if (entry) setMedia({ ...state.media, [kind]: { ...state.media[kind], [key]: entry } });
    },
    importMedia(raw) {
      const clean = normalizeState({ ...state, media: raw }).media;
      setMedia(mergeMedia(state.media, clean));
    },

    // ---------- Backup ----------
    exportData() {
      return JSON.stringify({ app: 'shelf-entertainment', exportedAt: now(), ...state }, null, 2);
    },
    /** Parses and validates a backup. Returns the normalized state without applying it. */
    parseBackup(text) {
      let raw;
      try { raw = JSON.parse(text); } catch { throw new Error('הקובץ אינו JSON תקין'); }
      const next = normalizeState(raw);
      if (!next) throw new Error('הקובץ אינו גיבוי תקין של האתר');
      return next;
    },
    applyBackup(next) {
      commit(newEpoch({ ...next, media: mergeMedia(next.media, state.media) }, state), { replaced: true });
    },
    reset() {
      commit(newEpoch({ ...normalizeState(createSeedState()), media: state.media }, state), { replaced: true });
    },

    // ---------- Sync ----------
    /** Replace state with a merged/remote version. Emitted as `fromSync` so the sync engine doesn't echo it. */
    applyRemote(raw) {
      const next = normalizeState(raw);
      if (!next) return;
      state = next;
      saveOk = adapter.save(state);
      emit({ external: true, fromSync: true });
    },
  };
}
