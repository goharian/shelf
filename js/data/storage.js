// Persistence adapters. The store only depends on this small interface:
//   load(): object | null
//   save(state): boolean
//   subscribe(cb): unsubscribe   — notified when data changes elsewhere (another tab / remote)
//
// To add cloud sync later, implement the same interface (e.g. a RemoteAdapter that saves to an API
// and keeps localStorage as an offline cache) and pass it to createStore().

import { makeRoom } from './kept.js';

const DEFAULT_KEY = 'shelf.entertainment.v1';

export function createLocalStorageAdapter(key = DEFAULT_KEY) {
  return {
    load() {
      let raw = null;
      try {
        raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (err) {
        console.warn('[storage] failed to load', err);
        // The starting list is saved over it next, so what could not be read is put aside.
        try { if (raw) localStorage.setItem(`${key}.broken`, raw); } catch { /* no room */ }
        return null;
      }
    },
    save(state) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
        return true;
      } catch (err) {
        // No room. The list itself comes first; what was found online can be found again.
        if (makeRoom()) try { localStorage.setItem(key, JSON.stringify(state)); return true; } catch { /* more has to go */ }
        if (state.media) {
          try { localStorage.setItem(key, JSON.stringify({ ...state, media: { posters: state.media.posters } })); return true; } catch { /* not even that */ }
          try { localStorage.setItem(key, JSON.stringify({ ...state, media: {} })); return true; } catch { /* not even that */ }
        }
        console.error('[storage] failed to save', err);
        return false;
      }
    },
    subscribe(cb) {
      const handler = (e) => {
        if (e.key !== key) return;
        try { cb(e.newValue ? JSON.parse(e.newValue) : null); } catch { /* ignore malformed */ }
      };
      window.addEventListener('storage', handler);
      return () => window.removeEventListener('storage', handler);
    },
  };
}
