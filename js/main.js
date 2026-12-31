// App bootstrap: wires the data layer to the UI and runs a tiny hash router.

import { displayTitle } from './data/titles.js';
import { CATEGORY_MAP, statusLabel } from './data/constants.js';
import { createLocalStorageAdapter } from './data/storage.js';
import { createStore } from './data/store.js';
import { createSync } from './data/sync.js';
import { createCloud } from './data/cloud.js';
import { FIREBASE_CONFIG } from './data/firebase-config.js';
import { syncDialog } from './ui/syncDialog.js';
import { quoted } from './ui/dom.js';
import { renderSidebar } from './ui/sidebar.js';
import { renderBottomNav, openLists } from './ui/bottomnav.js';
import { exportBackup, importBackup, resetData } from './ui/backup.js';
import { toast } from './ui/toast.js';
import { installPosterListeners, swapPosters } from './ui/components.js';
import { createPalette, MOD_LABEL } from './ui/palette.js';
import { itemDialog, shortcutsDialog } from './ui/dialogs.js';
import { mountDashboard } from './views/dashboard.js';
import { mountCategory } from './views/category.js';
import { mountStarWars } from './views/starwars.js';
import { say, hideDialogue } from './ui/dialogue.js';
import { mountTrophies } from './views/trophies.js';
import { mountHistory } from './views/history.js';
import { mountCredits } from './views/credits.js';
import { mountPrivacy } from './views/privacy.js';
import { mountSoon } from './views/soon.js';
import { mountFranchises, mountFranchise } from './views/franchises.js';
import { FRANCHISE_MAP, isWorldOn } from './data/franchises.js';
import { mountItem, findEntity, categoryHref } from './views/item.js';
import { calendarDialog } from './ui/calendar.js';
import { createReleases } from './data/releases.js';
import { openPicker } from './ui/picker.js';
import { levelUp, achievementUnlocked } from './ui/celebrate.js';
import { progressDialog } from './ui/progressDialog.js';
import { progressView } from './data/progress.js';
import { connectPosters, recheckPosters, upgradeGamePosters } from './data/posters.js';
import { connectEpisodes, lookupEpisodes } from './data/episodes.js';
import { setupInstall, installApp } from './ui/install.js';
import { setupUpdates, checkNow } from './ui/updates.js';
import { createLengthFinder } from './data/lengths.js';
import { createDetailsFinder } from './data/details.js';
import { evaluate, levelOf } from './data/achievements.js';
import { overallStats, shownCategories } from './data/selectors.js';

const store = createStore(createLocalStorageAdapter());
const releases = createReleases(store);
connectPosters(store);
connectEpisodes(store);
const sync = createSync({ store, cloud: createCloud(FIREBASE_CONFIG) });
installPosterListeners();

const el = {
  app: document.getElementById('app'),
  sidebar: document.getElementById('sidebar'),
  view: document.getElementById('view'),
  bottomNav: document.getElementById('botnav'),
  importInput: document.getElementById('import-input'),
};

let current = null; // { key, view }
const scrolls = new Map(); // where each page was, for coming back from an item
const href = categoryHref;

function renderNav(state) {
  // Without its own link in the menu, Star Wars is found under the franchises.
  const nav = current?.nav === 'starwars' && !isWorldOn(state, 'starwars') ? 'franchises' : current?.nav;
  renderSidebar(el.sidebar, state, nav, sync.getStatus());
  renderBottomNav(el.bottomNav, nav);
}

function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'i') {
    let id = parts[1] ?? '';
    try { id = decodeURIComponent(id); } catch { /* not one of ours */ }
    const entity = findEntity(store.getState(), id);
    if (entity) return { key: `i:${id}`, nav: entity.category, mount: mountItem, params: { id }, title: displayTitle(entity) };
  }
  if (parts[0] === 't') { // a franchise title, in the list or not
    const w = Object.hasOwn(FRANCHISE_MAP, parts[1] ?? '') ? FRANCHISE_MAP[parts[1]] : null;
    const t = w?.titles.find((x) => x.id === parts[2]);
    if (t) return { key: `t:${w.id}/${t.id}`, nav: 'franchises', mount: mountItem, params: { world: w.id, title: t.id }, title: displayTitle(t) };
    location.replace(w ? `#/worlds/${w.id}` : '#/worlds'); return null;
  }
  if (parts[0] === 'trophies') return { key: 'trophies', mount: mountTrophies, title: 'חדר הגביעים' };
  if (parts[0] === 'history') return { key: 'history', mount: mountHistory, title: 'היסטוריה' };
  if (parts[0] === 'soon') return { key: 'soon', mount: mountSoon, title: 'בקרוב' };
  if (parts[0] === 'worlds') {
    const w = Object.hasOwn(FRANCHISE_MAP, parts[1] ?? '') ? FRANCHISE_MAP[parts[1]] : null;
    if (w) return { key: `worlds:${w.id}`, nav: 'franchises', mount: mountFranchise, params: { id: w.id }, title: w.label };
    if (parts[1]) { location.replace('#/worlds'); return null; }
    return { key: 'franchises', mount: mountFranchises, title: 'פרנצ׳ייזים' };
  }
  if (parts[0] === 'privacy') return { key: 'privacy', mount: mountPrivacy, title: 'פרטיות ויצירת קשר' };
  if (parts[0] === 'credits') return { key: 'credits', mount: mountCredits, title: 'קרדיטים' };
  if (parts[0] === 'star-wars') return { key: 'starwars', mount: mountStarWars, title: CATEGORY_MAP.starwars.label };
  if (parts[0] === 'c' && parts[1] === 'starwars') { location.replace('#/star-wars'); return null; }
  if (parts[0] === 'c' && Object.hasOwn(CATEGORY_MAP, parts[1] ?? '')) {
    return { key: parts[1], mount: mountCategory, params: { id: parts[1] }, title: CATEGORY_MAP[parts[1]].label };
  }
  if (parts.length) { location.replace('#/'); return null; }
  return { key: 'dashboard', mount: mountDashboard, title: 'נקודת השמירה' };
}

/** `replaced`: the whole data was swapped (reset, backup), so the old view must not save anything. */
function navigate({ replaced = false } = {}) {
  const route = parseRoute();
  if (!route) return;
  const from = current?.key;
  if (from) scrolls.set(from, window.scrollY);
  current?.view.destroy?.({ replaced });
  hideDialogue();
  el.view.classList.remove('view--enter');
  void el.view.offsetWidth; // restart the enter animation
  el.view.classList.add('view--enter');
  const view = route.mount(el.view, { store, params: route.params ?? {}, toggleDone, openEntity, pick, progress: itemProgress, releases, sync });
  current = { key: route.key, nav: route.nav ?? route.key, view };
  document.title = `${route.title} · Baklo`;
  renderNav(store.getState());
  setNavOpen(false);
  if (from && from !== route.key) focusPage(route.key);
  window.scrollTo({ top: /^[it]:/.test(from ?? '') && !/^[it]:/.test(route.key) ? scrolls.get(route.key) ?? 0 : 0 });
}

/** A new page starts at its heading, for the keyboard and for screen readers. A dialog that is closing gives the focus back first. */
function focusPage(key) {
  const dialog = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (dialog) { dialog.addEventListener('close', () => setTimeout(() => { if (current?.key === key && !document.querySelector('dialog[open]')) focusPage(key); }), { once: true }); return; }
  const heading = el.view.querySelector('h1');
  heading?.setAttribute('tabindex', '-1');
  (heading ?? el.view).focus({ preventScroll: true });
}

// ---- Achievements & levels: celebrate what this device just did (not syncs or imports) ----
const progressOf = (state) => ({
  level: levelOf(overallStats(state).completed),
  done: overallStats(state).completed,
  ach: new Map(evaluate(state).map((a) => [a.id, a])),
});
let lastProgress = progressOf(store.getState());
function celebrate(state, meta) {
  const next = progressOf(state);
  if (!meta?.replaced && !meta?.external && !meta?.undo) {
    if (next.level > lastProgress.level) levelUp(next.level, next.done);
    for (const [id, a] of next.ach) if (a.unlocked && !lastProgress.ach.get(id)?.unlocked) achievementUnlocked(a);
  }
  lastProgress = next;
}

// ---- Progress inside an item (page / episode / percent) ----
const itemProgress = {
  save(id, progress) {
    const item = store.updateItem(id, { progress });
    if (item && item.status !== 'completed' && progressView(item)?.atEnd) {
      toast(`הגעת לסוף של ${quoted(item.title)}`, { tone: 'success', duration: 8000, actionLabel: 'סימון כהושלם', onAction: () => store.updateItem(id, { status: 'completed' }) });
    }
  },
  async bump(id) {
    const item = store.getState().items.find((i) => i.id === id);
    if (item) this.save(id, { total: null, ...item.progress, cur: (item.progress?.cur ?? 0) + 1 });
    if (item?.category !== 'tv' || item.progress?.total) return;
    // First "+1" on a series: fill in how many episodes there are.
    const show = await lookupEpisodes(item.title);
    const now = store.getState().items.find((i) => i.id === id);
    if (show && now?.progress && !now.progress.total) store.updateItem(id, { progress: { ...now.progress, total: show.total, seasons: show.seasons } });
  },
  async edit(id) {
    const item = store.getState().items.find((i) => i.id === id);
    if (!item) return;
    const res = await progressDialog(item);
    if (res === true) toggleDone('item', id);
    else if (res?.action === 'save') this.save(id, res.progress);
  },
};

function pick(scope = 'all') {
  openPicker({ store, scope, onOpen: openEntity });
}

store.subscribe((state, meta) => {
  if (meta?.media) { current?.view.updateMedia?.(state); return; } // found online: no full render
  celebrate(state, meta);
  if (meta?.replaced) { navigate({ replaced: true }); return; } // full data swap: remount cleanly
  current?.view.update(state, meta);
  const open = current?.key.startsWith('i:') && findEntity(state, current.key.slice(2));
  if (open) document.title = `${displayTitle(open)} · Baklo`; // it may have been renamed
  renderNav(state);
});

// ---- Mobile navigation drawer ----
let navSettle = 0;
function setNavOpen(open) {
  if (open === el.app.classList.contains('nav-open')) return;
  const button = document.querySelector('[data-action="open-nav"]');
  const hadFocus = el.sidebar.contains(document.activeElement);
  el.app.classList.toggle('nav-open', open);
  button?.setAttribute('aria-expanded', String(open));
  // The rest waits until the menu has stopped: restyling the whole page would hold the slide back.
  clearTimeout(navSettle);
  const settle = () => { document.querySelector('.main').inert = open; }; // Tab stays in the menu
  // Something in the menu was pressed: the button gets the focus now, so a dialog that opens next can return to it.
  if (!open && hadFocus) { settle(); button?.focus({ preventScroll: true }); return; }
  navSettle = setTimeout(() => {
    settle();
    if (open) el.sidebar.querySelector('[data-action="close-nav"]')?.focus({ preventScroll: true });
  }, 180);
}
// On a wide window the menu is always shown and has no close button.
matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) setNavOpen(false); });

// ---- Global actions (sidebar, top bar) ----
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-action]');
  if (!a) return;
  switch (a.dataset.action) {
    case 'open-nav': setNavOpen(true); break;
    case 'close-nav': setNavOpen(false); break;
    case 'lists': setNavOpen(false); openLists(store, current?.nav); break;
    case 'quick-add': addNew(); break;
    case 'palette': setNavOpen(false); palette.open(); break;
    case 'shortcuts': setNavOpen(false); shortcutsDialog(MOD_LABEL); break;
    case 'skip': el.view.focus(); break;
    case 'install': setNavOpen(false); installApp(); break;
    case 'update': setNavOpen(false); checkNow(); break;
    case 'remind': calendarDialog({ title: a.dataset.title, date: a.dataset.date, id: a.dataset.uid }); break;
    case 'sync': setNavOpen(false); syncDialog(sync); break;
    default: break;
  }
});

// ---- Command palette ----
function openEntity(category, id) {
  location.hash = findEntity(store.getState(), id) ? `#/i/${encodeURIComponent(id)}` : href(category);
}

let closeDone = null; // ticking a few in a row shows one message, not a pile of them
function toggleDone(kind, id) {
  const state = store.getState();
  closeDone?.();
  if (kind === 'item') {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;
    const next = item.status === 'completed' ? item.statusBefore ?? 'planned' : 'completed';
    store.updateItem(id, { status: next });
    closeDone = toast(next === 'completed' ? `${quoted(displayTitle(item))} סומן כהושלם` : `${quoted(displayTitle(item))} חזר לסטטוס "${statusLabel(next, item.category)}"`,
      { tone: 'success', actionLabel: 'ביטול', onAction: () => store.revertStatus(item) });
  } else {
    const before = state.starWars.find((t) => t.id === id);
    if (!before) return;
    store.toggleSwWatched(id);
    const watched = store.getState().starWars.find((t) => t.id === id)?.status === 'watched';
    closeDone = toast(watched ? `${quoted(before.title)} סומן כנצפה` : `${quoted(before.title)} סומן כלא נצפה`, {
      tone: 'success', actionLabel: 'ביטול',
      onAction: () => store.revertStatus(before),
    });
  }
}

/** "New item" from anywhere: the page's own button, or the dialog itself where there is none. */
async function addNew() {
  if (current?.view.add) { current.view.add(); return; }
  const button = el.view.querySelector('[data-action="add"]');
  if (button) { button.click(); return; }
  const here = CATEGORY_MAP[current?.nav];
  const res = await itemDialog({ category: here && !here.special ? here.id : 'games', media: store.getState().media, worlds: store.getState().worlds, releases: releases.list(), items: store.getState().items });
  if (res?.action !== 'save') return;
  const item = store.addItem(res.data);
  toast(`${quoted(displayTitle(item))} נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
}

const palette = createPalette({
  store,
  actions: {
    add: addNew,
    openEntity,
    toggleDone,
    showShortcuts: () => shortcutsDialog(MOD_LABEL),
    pick: () => pick(),
    lists: () => openLists(store, current?.nav),
    openSync: () => syncDialog(sync),
    exportData: () => exportBackup(store),
    importData: () => importBackup(store, el.importInput),
    resetData: () => resetData(store),
  },
});

// ---- Keyboard shortcuts ----
// Matched by physical key (e.code) so they also work with a Hebrew keyboard layout.
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.code === 'KeyK') {
    e.preventDefault();
    if (palette.isOpen()) palette.close();
    else if (!document.querySelector('dialog.modal[open]:not(.modal--closing)')) palette.open();
    return;
  }
  if (e.key === 'Escape' && el.app.classList.contains('nav-open')) { setNavOpen(false); return; }
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (document.querySelector('dialog[open]:not(.modal--closing):not(.palette--closing)')) return;
  const target = e.target;
  if (target.closest?.('input, textarea, select, [contenteditable="true"]')) {
    if (e.key === 'Escape' && target.matches('[data-ref="q"]')) target.blur();
    return;
  }

  const search = el.view.querySelector('[data-ref="q"]');
  if (e.key === '?' || (e.code === 'Slash' && e.shiftKey)) { e.preventDefault(); shortcutsDialog(MOD_LABEL); }
  else if (e.code === 'Slash' || e.key === '/') { e.preventDefault(); if (search) { search.focus(); search.select(); } else palette.open(); }
  else if (e.code === 'KeyN' && !e.shiftKey) { e.preventDefault(); addNew(); }
  else if (e.code === 'KeyR' && !e.shiftKey) { e.preventDefault(); pick(current?.key && CATEGORY_MAP[current.nav] ? current.nav : 'all'); }
  else if (e.code === 'Digit8' && !e.shiftKey) location.hash = '#/worlds';
  else if (e.code === 'Digit9' && !e.shiftKey) location.hash = '#/trophies';
  else if (e.code === 'KeyS' && !e.shiftKey) location.hash = '#/soon';
  else if (e.code === 'KeyH' && !e.shiftKey) location.hash = '#/history';
  else if (e.code === 'KeyG' && !e.shiftKey) el.view.querySelector('[data-action="view"][aria-pressed="false"]')?.click();
  else if (/^Digit[0-7]$/.test(e.code) && !e.shiftKey) {
    const n = Number(e.code.slice(5));
    const list = shownCategories(store.getState())[n - 1]; // numbered as in the menu
    if (n === 0) location.hash = '#/';
    else if (list) location.hash = href(list.id);
  }
});

// ---- Konami code: summons a dragon over the save point ----
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
let kpos = 0;
document.addEventListener('keydown', (e) => {
  if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
  kpos = e.code === KONAMI[kpos] ? kpos + 1 : e.code === KONAMI[0] ? 1 : 0;
  if (kpos < KONAMI.length) return;
  kpos = 0;
  if (current?.view.summonDragon) {
    current.view.summonDragon();
    say('דרקון זומן. +30 חיים לכל הבקלוג.', '↑↑↓↓←→←→BA');
  } else {
    say('הדרקון גר בנקודת השמירה. כדאי לחזור לשם ולנסות שוב.', '↑↑↓↓←→←→BA');
  }
});

window.addEventListener('hashchange', () => {
  // Going back closes what is open over the page.
  document.querySelectorAll('dialog[open]').forEach((d) => d.dispatchEvent(new Event('cancel', { cancelable: true })));
  // From the menu: let it start closing first, then build the page.
  if (el.app.classList.contains('nav-open') && !document.hidden) {
    setNavOpen(false);
    requestAnimationFrame(() => setTimeout(navigate));
  } else navigate();
});
navigate();

// ---- Installable app + offline ----
setupUpdates();
setupInstall({ onChange: () => renderNav(store.getState()) });

// ---- Film lengths, book pages and episodes, for the time estimates ----
createLengthFinder(store);

// ---- Details of films, series and games, so their pages open complete ----
createDetailsFinder(store);

// ---- Upcoming releases (after the first paint; the page also asks when opened) ----
setTimeout(() => releases.refresh(), 4000);

// ---- IGDB covers for games added before the site had them ----
setTimeout(upgradeGamePosters, 8000);

// ---- Posters that earlier versions took from an article about something else ----
setTimeout(() => recheckPosters(swapPosters), 10000);

// ---- Cross-device sync ----
sync.onStatus(() => renderNav(store.getState()));
sync.start();

let saving = store.isPersisting();
if (!saving) toast('שימו לב: הדפדפן חוסם שמירה מקומית, שינויים לא יישמרו', { tone: 'error', duration: 8000 });
store.subscribe(() => {
  if (store.isPersisting() === saving) return;
  saving = !saving;
  if (!saving) toast('אין מקום לשמור את השינוי במכשיר הזה. כדאי להוריד גיבוי ולמחוק פריטים ישנים', { tone: 'error', duration: 12000, actionLabel: 'הורדת גיבוי', onAction: () => exportBackup(store) });
});
