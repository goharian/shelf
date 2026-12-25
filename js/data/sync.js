// Cross-device sync through a secret GitHub Gist.
//
// Every device connected with a token for the same GitHub account reads and writes one JSON file
// in one gist. On each sync this device pulls that file, merges it with local data (see merge.js),
// applies the result locally, and pushes it back if the copy on GitHub is behind.
// localStorage stays the working copy, so the app keeps working offline.

import { normalizeState } from './schema.js';
import { mergeStates, joinStates, fingerprint } from './merge.js';

const API = 'https://api.github.com';
const FILE = 'shelf-data.json';
const DESCRIPTION = 'מדף — סנכרון נתונים (נוצר אוטומטית, לא למחוק)';
const CONFIG_KEY = 'shelf.sync.v1';
const PUSH_DELAY = 1500;      // after a local change
const POLL_EVERY = 90 * 1000; // while the page is visible
const REFOCUS_GAP = 15 * 1000;

/** Accepts the token itself or a pairing link that contains it. */
export function readToken(text) {
  const s = String(text || '').trim();
  const m = s.match(/#\/connect\/([^\s/?#]+)/);
  try { return m ? decodeURIComponent(m[1]) : s; } catch { return s; }
}

export class SyncError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

export function createGistSync({ store, fetchImpl = (...a) => fetch(...a), storage = globalThis.localStorage, now = () => Date.now() }) {
  let config = loadConfig();
  let status = { state: config ? 'idle' : 'off', lastSyncAt: config?.lastSyncAt ?? null, error: null };
  let running = null;     // the sync in flight
  let again = false;      // another sync was requested while one was running
  let pushTimer = null;
  const listeners = new Set();

  function loadConfig() {
    try { const c = JSON.parse(storage.getItem(CONFIG_KEY)); return c?.token && c?.gistId ? c : null; } catch { return null; }
  }
  function saveConfig() {
    try { if (config) storage.setItem(CONFIG_KEY, JSON.stringify(config)); else storage.removeItem(CONFIG_KEY); } catch { /* ignore */ }
  }
  function setStatus(patch) {
    status = { ...status, ...patch };
    listeners.forEach((fn) => fn(getStatus()));
  }
  function getStatus() {
    return { ...status, connected: Boolean(config), login: config?.login ?? null, gistId: config?.gistId ?? null };
  }

  async function api(path, { token = config?.token, method = 'GET', body } = {}) {
    let res;
    try {
      // Cache-busting query instead of cache headers, so CORS preflight stays simple.
      const url = `${API}${path}${method === 'GET' ? `${path.includes('?') ? '&' : '?'}_=${now()}` : ''}`;
      res = await fetchImpl(url, {
        method,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${token}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new SyncError('offline', 'אין חיבור לאינטרנט');
    }
    if (res.status === 401) throw new SyncError('auth', 'המפתח לא תקין או שפג תוקפו');
    if (res.status === 403 || res.status === 404) {
      throw new SyncError('auth', res.status === 404 ? 'קובץ הסנכרון לא נמצא או שאין למפתח הרשאת gist' : 'למפתח אין הרשאה מתאימה (נדרשת הרשאת gist)');
    }
    if (!res.ok) throw new SyncError('error', `GitHub החזיר שגיאה (${res.status})`);
    return res.status === 204 ? null : res.json();
  }

  async function readGist(gistId) {
    const gist = await api(`/gists/${gistId}`);
    const file = gist.files?.[FILE];
    if (!file) return null;
    let text = file.content;
    if (file.truncated && file.raw_url) {
      const raw = await fetchImpl(file.raw_url).catch(() => null);
      text = raw?.ok ? await raw.text() : null;
    }
    try { return normalizeState(JSON.parse(text)); } catch { return null; }
  }

  async function writeGist(gistId, state) {
    await api(`/gists/${gistId}`, { method: 'PATCH', body: { files: { [FILE]: { content: JSON.stringify(state) } } } });
  }

  async function findGist(token) {
    for (let page = 1; page <= 5; page += 1) {
      const list = await api(`/gists?per_page=100&page=${page}`, { token });
      const hit = list.find((g) => g.files?.[FILE]);
      if (hit) return hit.id;
      if (list.length < 100) return null;
    }
    return null;
  }

  /** One full round: pull → merge → apply locally → push if GitHub is behind. */
  async function runOnce() {
    const remote = await readGist(config.gistId);
    // Merge against the state as it is *now* (the user may have changed something while we waited).
    const local = store.getState();
    const merged = (config.join ? joinStates : mergeStates)(local, remote);
    if (fingerprint(merged) !== fingerprint(local)) store.applyRemote(merged);
    if (fingerprint(merged) !== fingerprint(remote)) await writeGist(config.gistId, store.getState());
    if (config.join) { delete config.join; saveConfig(); }
  }

  async function syncNow() {
    if (!config) return;
    if (running) { again = true; return running; }
    clearTimeout(pushTimer);
    setStatus({ state: 'syncing', error: null });
    running = (async () => {
      try {
        do { again = false; await runOnce(); } while (again);
        config.lastSyncAt = new Date(now()).toISOString();
        saveConfig();
        setStatus({ state: 'ok', lastSyncAt: config.lastSyncAt, error: null });
      } catch (err) {
        setStatus({ state: err.kind ?? 'error', error: err.message || 'הסנכרון נכשל' });
      } finally {
        running = null;
      }
    })();
    return running;
  }

  /** Connect this device. Finds the existing sync file in the account, or creates one from local data. */
  async function connect(token) {
    const clean = readToken(token);
    if (!clean) throw new SyncError('input', 'הדביקו את המפתח');
    const user = await api('/user', { token: clean });
    let gistId = await findGist(clean);
    if (!gistId) {
      const gist = await api('/gists', {
        token: clean, method: 'POST',
        body: { description: DESCRIPTION, public: false, files: { [FILE]: { content: JSON.stringify(store.getState()) } } },
      });
      gistId = gist.id;
    }
    config = { token: clean, gistId, login: user.login, lastSyncAt: null, join: true };
    saveConfig();
    setStatus({ state: 'idle', error: null });
    await syncNow();
    if (status.error) throw new SyncError(status.state, status.error);
    return getStatus();
  }

  /** Whose account a token belongs to, without connecting. */
  const whoami = async (token) => (await api('/user', { token: readToken(token) })).login;

  /** A link that connects another device. It holds the access token, so it is only made on request. */
  const pairLink = () => (config ? `${location.origin}${location.pathname}#/connect/${encodeURIComponent(config.token)}` : null);

  function disconnect() {
    config = null;
    saveConfig();
    clearTimeout(pushTimer);
    setStatus({ state: 'off', lastSyncAt: null, error: null });
  }

  // Local edits are pushed shortly after they happen (sync's own writes are ignored).
  store.subscribe((_state, meta) => {
    if (!config || meta?.fromSync || meta?.external) return;
    clearTimeout(pushTimer);
    setStatus({ state: 'pending' });
    pushTimer = setTimeout(syncNow, PUSH_DELAY);
  });

  /** Browser wiring: sync on start, when the page comes back into view, when back online, and periodically. */
  function start() {
    if (typeof document === 'undefined') return;
    const stale = () => !status.lastSyncAt || now() - Date.parse(status.lastSyncAt) > REFOCUS_GAP;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && stale()) syncNow(); });
    window.addEventListener('online', () => syncNow());
    setInterval(() => { if (document.visibilityState === 'visible') syncNow(); }, POLL_EVERY);
    syncNow();
  }

  return {
    start, connect, disconnect, syncNow, getStatus, whoami, pairLink,
    onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
