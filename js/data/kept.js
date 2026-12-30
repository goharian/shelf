// What item pages show about films, series and games, kept on this device so a page opens complete instead of filling up
// a moment later. Not part of the user's data: it is not synced or backed up, can always be fetched again, and gives
// its room to the list when the browser's storage is full (storage.js).
//   { ['details:' | 'watch:' | 'about:' + key]: { t: time, v: value } }, the oldest first

const KEY = 'shelf.pages.v1';
const MAX = 1600; // three answers for each title the background looks at (details.js), and those of franchise pages
let all = null;
let full = false; // the list needed the room: kept only until the page is closed

function load() {
  if (all) return all;
  try { all = JSON.parse(localStorage.getItem(KEY)); } catch { /* fetched again */ }
  if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
  return all;
}

/** { t, v }, or undefined when it was never found out. */
export const kept = (kind, key) => (Object.hasOwn(load(), `${kind}:${key}`) ? all[`${kind}:${key}`] : undefined);
export const isFresh = (entry, ms) => Boolean(entry) && Math.abs(Date.now() - entry.t) < ms;

export function keep(kind, key, v) {
  const name = `${kind}:${key}`;
  delete load()[name];
  all[name] = { t: Date.now(), v };
  const names = Object.keys(all);
  for (const old of names.slice(0, Math.max(0, names.length - MAX))) delete all[old];
  if (full) return;
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* no room: until the page is closed */ }
}

export function forgetKept() {
  all = {};
  try { localStorage.removeItem(KEY); } catch { /* nothing was saved */ }
}

/** True when there was something to give up. */
export function makeRoom() {
  full = true;
  try {
    if (!localStorage.getItem(KEY)) return false;
    localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}
