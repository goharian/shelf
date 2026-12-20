// Persistence adapters. The store only depends on this small interface:
//   load(): object | null
//   save(state): boolean
//   subscribe(cb): unsubscribe   — notified when data changes elsewhere (another tab / remote)
//
// To add cloud sync later, implement the same interface (e.g. a RemoteAdapter that saves to an API
// and keeps localStorage as an offline cache) and pass it to createStore().

const DEFAULT_KEY = 'shelf.entertainment.v1';

export function createLocalStorageAdapter(key = DEFAULT_KEY) {
  return {
    load() {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (err) {
        console.warn('[storage] failed to load', err);
        return null;
      }
    },
    save(state) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
        return true;
      } catch (err) {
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
