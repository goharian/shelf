// New versions of the site. The service worker keeps a saved copy, so a page can be older than the last deploy, most of
// all an installed app that was left open for days: coming back to it is not a page load. So the page asks whenever it
// returns to the screen, and moves to the new version by itself when nothing would be interrupted.

import { toast } from './toast.js';

const EVERY = 60 * 1000; // not more than one check a minute
const DEPLOY_MS = 30 * 1000; // one deploy's files are stamped over a few seconds (see sw.js)
const RELOADED = 'shelf.reloaded'; // the version we already reloaded for: never twice, whatever the browser says

/** When the version on the screen was deployed (GitHub Pages stamps every file with it). */
const built = () => Date.parse(document.lastModified);
export const versionLabel = () => new Date(built()).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

let touched = false; // the user did something since the page came up
let waiting = null; // a newer version that is saved and ready
let last = 0;

const worker = () => navigator.serviceWorker?.controller ?? null;
const busy = () => Boolean(document.querySelector('dialog[open]')) || Boolean(document.activeElement?.matches('input, textarea, select, [contenteditable]'));

function ask() {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => resolve(e.data);
    setTimeout(() => resolve({ ok: false }), 25000);
    worker().postMessage({ type: 'check' }, [port2]);
  });
}

function reload() {
  try {
    if (sessionStorage.getItem(RELOADED) === waiting) return false;
    sessionStorage.setItem(RELOADED, waiting);
  } catch { return false; }
  location.reload();
  return true;
}

/** Looks for a newer version. Returns 'new', 'latest' or 'offline'. */
async function check() {
  if (!worker()) return 'offline';
  last = Date.now();
  const { ok, saved } = await ask();
  if (!saved || Date.parse(saved) - built() <= DEPLOY_MS) return ok ? 'latest' : 'offline';
  const known = waiting === saved;
  waiting = saved;
  if (!touched && !busy() && reload()) return 'new';
  if (!known) toast('יש גרסה חדשה של האתר', { duration: 60000, actionLabel: 'רענון', onAction: () => location.reload() });
  return 'new';
}

/** The button in the menu. */
export async function checkNow() {
  if (!worker()) { location.reload(); return; }
  toast('בודקים אם יש גרסה חדשה…', { duration: 1500 });
  const found = await check();
  if (found === 'new') location.reload();
  else if (found === 'latest') toast(`זו הגרסה האחרונה, מ־${versionLabel()}`, { tone: 'success' });
  else toast('לא הצלחנו לבדוק. כדאי לנסות שוב כשיש חיבור.', { tone: 'error' });
}

export function setupUpdates() {
  if (!('serviceWorker' in navigator)) return;
  for (const type of ['pointerdown', 'keydown', 'input']) addEventListener(type, () => { touched = true; }, { capture: true, passive: true });
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data?.type === 'updated') check(); });
  const back = () => { touched = false; if (Date.now() - last > EVERY) check(); };
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) back();
    else if (waiting && !busy()) reload(); // the app was put away: a good moment
  });
  addEventListener('pageshow', (e) => { if (e.persisted) back(); });
  addEventListener('online', back);
}
