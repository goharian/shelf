// One list on every device. Each device signs in once with Google; after that, changes travel by themselves.
//
// On each sync this device reads the shared copy, merges it with local data (see merge.js), writes the result
// if the shared copy is behind, and applies it locally. localStorage stays the working copy, so the app keeps
// working offline. `cloud` is the storage (see cloud.js).

import { normalizeState } from './schema.js';
import { mergeStates, joinStates, fingerprint } from './merge.js';

const CONFIG_KEY = 'shelf.sync.v2';
const PUSH_DELAY = 1200;       // after a local change
const REFOCUS_GAP = 60 * 1000;

export class SyncError extends Error {
  constructor(kind, message) { super(message); this.kind = kind; }
}

function explain(err) {
  if (err instanceof SyncError) return err;
  const code = String(err?.code ?? '').replace(/^\w+\//, '');
  if (['popup-closed-by-user', 'cancelled-popup-request', 'user-cancelled'].includes(code)) return new SyncError('cancel', 'ההתחברות בוטלה');
  if (code === 'user-mismatch') return new SyncError('error', 'זה חשבון Google אחר. צריך לבחור את החשבון שמחובר כאן');
  if (code === 'popup-blocked') return new SyncError('error', 'הדפדפן חסם את החלון של Google. צריך לאפשר חלונות קופצים לאתר ולנסות שוב');
  if (code === 'unauthorized-domain') return new SyncError('error', 'כתובת האתר לא מאושרת בהגדרות של Firebase');
  if (code === 'permission-denied') return new SyncError('auth', 'לחשבון הזה אין גישה לרשימה');
  if (['unauthenticated', 'user-token-expired', 'user-disabled', 'invalid-user-token'].includes(code)) return new SyncError('auth', 'צריך להתחבר שוב');
  if (['unavailable', 'network-request-failed', 'deadline-exceeded'].includes(code) || globalThis.navigator?.onLine === false) return new SyncError('offline', 'אין חיבור לאינטרנט');
  if (code === 'resource-exhausted') return new SyncError('error', 'נגמרה המכסה היומית. הסנכרון ימשיך מחר');
  if (code === 'list-too-large') return new SyncError('error', 'הרשימה גדולה מדי לסנכרון. היא שמורה במכשיר הזה, ואפשר למחוק פריטים ישנים או לקצר הערות');
  if (code === 'old-browser') return new SyncError('error', 'הדפדפן ישן מדי בשביל רשימה גדולה כזו. צריך לעדכן אותו');
  return new SyncError('error', `הסנכרון נכשל${code ? ` (${code})` : ''}`);
}

export function createSync({ store, cloud, storage = globalThis.localStorage, now = () => Date.now() }) {
  let config = loadConfig(); // { uid, name, lastSyncAt, join? }
  let status = { state: config ? 'idle' : 'off', lastSyncAt: config?.lastSyncAt ?? null, error: null };
  let signedIn = false;   // confirmed in this visit
  let running = null;     // the sync in flight
  let again = false;      // another sync was requested while one was running
  let pushTimer = null;
  let unwatch = null;
  const listeners = new Set();

  function loadConfig() {
    try {
      storage.removeItem('shelf.sync.v1'); // the earlier GitHub sync, which kept an access token here
      const c = JSON.parse(storage.getItem(CONFIG_KEY));
      return cloud.available && c?.uid ? c : null;
    } catch { return null; }
  }
  function saveConfig() {
    try { if (config) storage.setItem(CONFIG_KEY, JSON.stringify(config)); else storage.removeItem(CONFIG_KEY); } catch { /* ignore */ }
  }
  function setStatus(patch) {
    status = { ...status, ...patch };
    listeners.forEach((fn) => fn(getStatus()));
  }
  function getStatus() {
    return { ...status, available: cloud.available, connected: Boolean(config), login: config?.name ?? null };
  }

  async function runOnce() {
    const mine = config;
    if (!signedIn) {
      const user = await cloud.restore();
      if (user?.uid !== mine.uid) throw new SyncError('auth', 'צריך להתחבר שוב');
      signedIn = true;
    }
    const merge = mine.join ? joinStates : mergeStates;
    let shared = null;
    await cloud.transact(mine.uid, (raw) => {
      // This device already synced, so a missing list means the account was deleted elsewhere. Don't bring it back.
      if (!raw && mine.lastSyncAt) throw new SyncError('gone', 'החשבון נמחק');
      const remote = raw && normalizeState(raw);
      if (raw && !remote) throw new SyncError('error', 'הרשימה השמורה לא קריאה, אז לא נגענו בה');
      shared = merge(store.getState(), remote);
      return fingerprint(shared) === fingerprint(remote) ? null : shared;
    });
    if (config !== mine) return; // disconnected meanwhile
    // The user may have changed something while we waited, so merge again with the list as it is now.
    const local = store.getState();
    const merged = merge(local, shared);
    if (fingerprint(merged) !== fingerprint(local)) store.applyRemote(merged);
    if (fingerprint(merged) !== fingerprint(shared)) again = true;
    delete mine.join;
    if (!unwatch) {
      unwatch = () => {};
      const stop = await cloud.watch(mine.uid, () => syncNow(), (err) => { unwatch = null; const e = explain(err); if (config) setStatus({ state: e.kind, error: e.message }); });
      if (config === mine) unwatch = stop; else stop();
    }
  }

  async function syncNow() {
    if (!config) return;
    if (running) { again = true; return running; }
    clearTimeout(pushTimer);
    setStatus({ state: 'syncing', error: null });
    running = (async () => {
      try {
        do { again = false; await runOnce(); } while (again && config);
        if (!config) return;
        config.lastSyncAt = new Date(now()).toISOString();
        saveConfig();
        setStatus({ state: 'ok', lastSyncAt: config.lastSyncAt, error: null });
      } catch (err) {
        const e = explain(err);
        if (e.kind === 'auth') signedIn = false;
        if (e.kind === 'gone') await disconnect();
        else if (config) setStatus({ state: e.kind, error: e.message });
      } finally {
        running = null;
      }
    })();
    return running;
  }

  /** Sign this device in. The first time, its list is joined with the shared one; nothing is replaced. */
  async function connect() {
    let user;
    try { user = await cloud.signIn(); } catch (err) { throw explain(err); }
    await running;
    stopWatching();
    signedIn = true;
    config = { uid: user.uid, name: user.name, lastSyncAt: null, ...(config?.uid === user.uid && !config.join ? {} : { join: true }) };
    saveConfig();
    await syncNow();
    if (status.error) {
      const failed = new SyncError(status.state, status.error);
      if (failed.kind === 'auth') await disconnect(); // an account without access: don't stay half connected
      throw failed;
    }
    return getStatus();
  }

  function stopWatching() { unwatch?.(); unwatch = null; }

  async function disconnect() {
    config = null;
    signedIn = false;
    saveConfig();
    clearTimeout(pushTimer);
    stopWatching();
    setStatus({ state: 'off', lastSyncAt: null, error: null });
    await cloud.signOut().catch(() => {});
  }

  /** Delete the account and its shared list. The list on this device stays. */
  async function erase() {
    const mine = config;
    try {
      await cloud.confirmUser();
      stopWatching();
      clearTimeout(pushTimer);
      await running;
      await cloud.erase(mine.uid);
    } catch (err) {
      syncNow(); // still connected: listen again
      throw explain(err);
    }
    await disconnect();
  }

  // Local edits are sent shortly after they happen (sync's own writes are ignored).
  store.subscribe((_state, meta) => {
    if (!config || meta?.fromSync || meta?.external) return;
    clearTimeout(pushTimer);
    setStatus({ state: 'pending' });
    pushTimer = setTimeout(syncNow, PUSH_DELAY);
  });

  /** Browser wiring: sync on start, when the page comes back into view and when back online. Changes from other devices arrive live. */
  function start() {
    if (typeof document === 'undefined') return;
    const stale = () => status.error || !status.lastSyncAt || now() - Date.parse(status.lastSyncAt) > REFOCUS_GAP;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { if (stale()) syncNow(); } else if (status.state === 'pending') syncNow();
    });
    window.addEventListener('online', () => syncNow());
    syncNow();
  }

  return {
    start, connect, disconnect, erase, syncNow, getStatus, prepare: () => cloud.prepare(),
    onStatus(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
