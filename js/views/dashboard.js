// The home page: the world at the hour it is now, what is in progress, what comes out soon and a row for every world.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP } from '../data/constants.js';
import { shownCategories } from '../data/selectors.js';
import { quoted, renderInto } from '../ui/dom.js';
import { hydratePosters } from '../ui/components.js';
import { itemDialog } from '../ui/dialogs.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';
import { say } from '../ui/dialogue.js';
import { mountWorld } from '../pixel/world.js';
import { pixelIcon } from '../pixel/theme.js';
import { buildSoon } from '../data/releases.js';
import { soonBlock, waitFor } from './soon.js';
import { mountContinue } from './homeContinue.js';
import { mountWorldRows } from './homeWorlds.js';

const NOTE_KEY = 'shelf.syncnote.off';

/** For whoever opens the site for the first time: until something is in the list. */
const isNew = (state) => !state.items.length && state.starWars.every((t) => t.status === 'unwatched');
function welcomeHTML(state, status) {
  if (!isNew(state)) return '';
  const step = (id, title, text) => `<li><img src="${pixelIcon(id, 3)}" alt="" width="27" height="27"><p><b>${title}</b>${text}</p></li>`;
  return `<div class="welcome px-frame">
      <h2>ברוכים הבאים ל-Baklo</h2>
      <p>כאן מנהלים את כל מה שרוצים לשחק, לראות ולקרוא, ולא זוכרים איפה רשמנו. חינם ובלי פרסומות.</p>
      <ul class="welcome__steps">
        ${step('games', 'מוסיפים', 'כותבים שם של משחק, סרט, סדרה או ספר. הפוסטר והפרטים מגיעים לבד.')}
        ${step('movies', 'עוקבים', 'מסמנים מה בתהליך ומה הושלם, איפה עצרנו ואיזה ציון זה קיבל.')}
        ${step('soon', 'מגלים', 'מה עומד לצאת, באיזה סדר רואים פרנצ׳ייז, והגרלה כשלא יודעים מה לבחור.')}
      </ul>
      <div class="welcome__acts">
        <button type="button" class="px-btn px-btn--primary" data-action="add">+ פריט ראשון</button>
        <a class="px-btn" href="#/worlds">לפרנצ׳ייזים</a>
        <a class="px-btn" href="#/soon">מה יוצא בקרוב</a>
        ${status.available && !status.connected ? '<button type="button" class="px-btn" data-action="sync">כבר יש לי רשימה</button>' : ''}
      </div>
      <p class="welcome__note">הרשימה נשמרת בדפדפן הזה, בלי הרשמה. ${status.available ? 'מי שרוצה אותה גם בטלפון וגם במחשב מתחבר עם Google. ' : ''}<a href="#/privacy">מה נשמר ואיפה</a></p>
    </div>`;
}

const template = () => `
    <header class="world" data-ref="world" aria-label="העולם">
      <canvas data-layer="far" aria-hidden="true"></canvas>
      <canvas data-layer="mid" aria-hidden="true"></canvas>
      <canvas data-layer="front" aria-hidden="true"></canvas>
      <div class="world__spots" aria-hidden="true"></div>
      <div class="world__title">
        <h1>הבקלוג שלי</h1>
        <p class="world__sub">מה לשחק, לקרוא ולראות. בקצב שלי.</p>
      </div>
      <canvas data-layer="fx" aria-hidden="true"></canvas>
    </header>
    <section data-ref="welcome" aria-label="ברוכים הבאים"></section>
    <section data-ref="continue" aria-label="ממשיכים מכאן"></section>
    <div data-ref="syncnote"></div>
    <section data-ref="soon" aria-label="יוצאים בקרוב"></section>
    <section class="hworlds" data-ref="worlds" aria-label="העולמות"></section>`;

export function mountDashboard(root, { store, toggleDone, openEntity, pick, progress, releases, sync }) {
  root.classList.add('view--clean');
  root.innerHTML = template();
  const ref = (name) => root.querySelector(`[data-ref="${name}"]`);
  const going = mountContinue(ref('continue'), store);
  const worlds = mountWorldRows(ref('worlds'), store);
  const cast = () => shownCategories(store.getState()).map((c) => c.id);

  const days = Math.max(1, Math.round((Date.now() - new Date('2026-01-01').getTime()) / 864e5));
  const world = mountWorld(ref('world'), {
    cast: cast(),
    onEgg(kind) {
      if (kind === 'fire') say('נקודת שמירה. ההתקדמות נשמרה.', 'מדורה');
      if (kind === 'chest') say('זו לא הייתה תיבה. היא מימיק. בפעם הבאה כדאי לבדוק פעמיים.', 'תיבה?');
      if (kind === 'hole') say(`ליד החור השחור, שעה אחת שווה שבע שנים. כאן הבקלוג חיכה רק <b class="num">${days}</b> ימים.`, 'אופק אירועים');
    },
  });

  async function add(category) {
    const { media, worlds: chosen, items } = store.getState();
    const res = await itemDialog({ category, media, worlds: chosen, releases: releases.list(), items });
    if (res?.action !== 'save') return;
    const item = store.addItem(res.data);
    toast(`${quoted(displayTitle(item))} נוסף ל${CATEGORY_MAP[item.category].label}`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.removeItem(item.id) });
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const { action } = el.dataset;
    if (action === 'hide-syncnote') {
      try { localStorage.setItem(NOTE_KEY, '1'); } catch { /* until the next visit */ }
      renderSyncNote();
    } else if (action === 'add') {
      add('games');
    } else if (action === 'add-to') {
      add(el.dataset.cat);
    } else if (action === 'pick') {
      pick?.();
    } else if (action === 'progress') {
      progress?.edit(el.dataset.id);
    } else if (action === 'progress-bump') {
      progress?.bump(el.dataset.id);
    } else if (action === 'continue-all') {
      going.toggleAll();
    } else if (action === 'quest-done') {
      toggleDone?.(el.dataset.kind, el.dataset.id);
    } else if (action === 'quest-start') {
      const item = store.getState().items.find((i) => i.id === el.dataset.id);
      if (!item) return;
      store.updateItem(item.id, { status: 'in_progress' });
      toast(`${quoted(displayTitle(item))} בתהליך`, { tone: 'success', actionLabel: 'ביטול', onAction: () => store.revertStatus(item) });
    } else if (action === 'wait') {
      waitFor(store, buildSoon(store.getState(), releases.list()), el.dataset.id);
    } else if (action === 'open' && openEntity) {
      e.preventDefault();
      openEntity(el.dataset.cat, el.dataset.id);
    }
  }
  root.addEventListener('click', onClick);
  const renderSoon = () => { renderInto(ref('soon'), soonBlock(store.getState(), releases)); hydratePosters(ref('soon')); };
  renderSoon();
  const stopReleases = releases.subscribe(renderSoon);
  // Without sync every device keeps its own list, which is easy to miss.
  const renderSyncNote = () => {
    const intro = welcomeHTML(store.getState(), sync.getStatus());
    if (ref('welcome').innerHTML === '' || !intro) ref('welcome').innerHTML = intro;
    ref('welcome').hidden = !intro;
    ref('continue').hidden = Boolean(intro); // it would only say that the list is empty
    let hidden = false;
    try { hidden = localStorage.getItem(NOTE_KEY) === '1'; } catch { /* show it */ }
    ref('syncnote').innerHTML = !sync.getStatus().available || sync.getStatus().connected || hidden || intro ? '' : `<aside class="syncnote px-frame">${icon('phone', { size: 20 })}
      <p><b>הרשימה הזו נשמרת רק במכשיר הזה.</b> מתחברים עם Google, והטלפון והמחשב יראו את אותה רשימה.</p>
      <button type="button" class="px-btn px-btn--sm px-btn--primary" data-action="sync">התחברות</button>
      <button type="button" class="icon-btn" data-action="hide-syncnote" aria-label="להסתיר את ההודעה">${icon('x', { size: 15 })}</button></aside>`;
  };
  renderSyncNote();
  const stopSync = sync.onStatus(renderSyncNote);

  return {
    update() {
      renderSyncNote();
      going.update();
      renderSoon();
      worlds.update();
      world.setCast(cast());
    },
    /** Seasons and pictures found online arrived. */
    updateMedia() { going.updateMedia(); },
    summonDragon() { world.summonDragon(); },
    destroy() {
      root.classList.remove('view--clean');
      root.removeEventListener('click', onClick);
      worlds.destroy();
      stopReleases();
      stopSync();
      world.destroy();
    },
  };
}
