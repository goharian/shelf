// Command palette (Ctrl/⌘+K): jump to any page or item, or run any action, from the keyboard.
// It only reads state and calls the callbacks it's given, so it holds no app logic of its own.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP, MARVEL_URL, statusLabel } from '../data/constants.js';
import { matchesQuery, shownCategories, sortSwByRelease, swTitles } from '../data/selectors.js';
import { FRANCHISES, franchiseHref, isListOn } from '../data/franchises.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { poster, hydratePosters } from './components.js';

const href = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const MOD_LABEL = isMac ? '⌘' : 'Ctrl';

/** Score how well `query` matches `text`: prefix > word start > substring > in-order letters. 0 = no match. */
function score(text, query) {
  const t = text.toLocaleLowerCase();
  if (t.startsWith(query)) return 100 - Math.min(t.length, 60) / 10;
  const at = t.indexOf(query);
  if (at > 0) return (/[\s\-–:(]/.test(t[at - 1]) ? 70 : 50) - at / 20;
  // The same words in another order, without accents or punctuation ("pokemon", "spider man").
  if (matchesQuery(text, query)) return 40;
  // Letters in order, but close together (so "wtch" finds Witcher without matching every long title).
  if (query.length < 3) return 0;
  let i = 0;
  let first = -1;
  for (let k = 0; k < t.length && i < query.length; k += 1) {
    if (t[k] === query[i]) { if (first < 0) first = k; i += 1; if (i === query.length && k - first < query.length * 2) return 20; }
  }
  return 0;
}

export function createPalette({ store, actions }) {
  let dialog = null;
  let entries = [];
  let shown = [];
  let active = 0;

  function staticEntries(state) {
    const nav = [
      { group: 'ניווט', label: 'נקודת השמירה', keywords: 'dashboard לוח בקרה', iconHtml: icon('grid', { size: 16 }), kbd: '0', run: () => { location.hash = '#/'; } },
      ...shownCategories(state).map((c, i) => ({
        group: 'ניווט', label: c.label, keywords: c.id, kbd: String(i + 1),
        iconHtml: `<span style="color:${c.color}">${icon(c.icon, { size: 16 })}</span>`,
        run: () => { location.hash = href(c.id); },
      })),
      { group: 'ניווט', label: 'פרנצ׳ייזים', keywords: 'franchises worlds עולמות פרנצייז', iconHtml: icon('layers', { size: 16 }), kbd: '8', run: () => { location.hash = franchiseHref(); } },
      ...FRANCHISES.map((w) => ({ group: 'ניווט', label: w.label, keywords: w.keywords, iconHtml: icon('layers', { size: 16 }), run: () => { location.hash = franchiseHref(w.id); } })),
      { group: 'ניווט', label: 'חדר הגביעים', keywords: 'trophies achievements הישגים גביעים', iconHtml: icon('star', { size: 16 }), kbd: '9', run: () => { location.hash = '#/trophies'; } },
      { group: 'ניווט', label: 'היסטוריה: מה סיימתי ומה התחלתי', keywords: 'history finished started completed הושלם יומן', iconHtml: icon('calendar', { size: 16 }), kbd: 'H', run: () => { location.hash = '#/history'; } },
      { group: 'ניווט', label: 'בקרוב: סרטים, סדרות ומשחקים שעומדים לצאת', keywords: 'soon upcoming releases בקרוב לוח', iconHtml: icon('hourglass', { size: 16 }), kbd: 'S', run: () => { location.hash = '#/soon'; } },
      { group: 'ניווט', label: 'קרדיטים וזכויות', keywords: 'credits sources copyright מקורות', iconHtml: icon('help', { size: 16 }), run: () => { location.hash = '#/credits'; } },
      { group: 'ניווט', label: 'מארוול – רשימת צפייה', keywords: 'marvel mcu', iconHtml: `<span style="color:#f05252">${icon('shield', { size: 16 })}</span>`, hint: 'אתר חיצוני',
        run: () => window.open(MARVEL_URL, '_blank', 'noopener,noreferrer') },
    ];
    const act = [
      { group: 'פעולות', label: 'פריט חדש', keywords: 'add new הוספה', iconHtml: icon('plus', { size: 16 }), kbd: 'N', run: actions.add },
      { group: 'פעולות', label: 'מה עכשיו? הגרלת ההרפתקה הבאה', keywords: 'random pick roll dice הגרלה מה עכשיו', iconHtml: icon('sparkle', { size: 16 }), kbd: 'R', run: actions.pick },
      { group: 'פעולות', label: 'הרשימות שלי: הוספה והסרה', keywords: 'lists albums podcasts אלבומים פודקאסטים פודקסטים מוזיקה רשימות', iconHtml: icon('grid', { size: 16 }), run: actions.lists },
      { group: 'פעולות', label: 'קיצורי מקלדת', keywords: 'shortcuts keyboard help', iconHtml: icon('help', { size: 16 }), kbd: '?', run: actions.showShortcuts },
      { group: 'פעולות', label: 'סנכרון בין מכשירים', keywords: 'sync google cloud login התחברות טלפון', iconHtml: icon('cloud', { size: 16 }), run: actions.openSync },
      { group: 'פעולות', label: 'הורדת גיבוי', keywords: 'export backup json ייצוא', iconHtml: icon('download', { size: 16 }), run: actions.exportData },
      { group: 'פעולות', label: 'שחזור מגיבוי', keywords: 'import restore json ייבוא', iconHtml: icon('upload', { size: 16 }), run: actions.importData },
      { group: 'פעולות', label: 'איפוס הרשימה', keywords: 'reset', iconHtml: icon('reset', { size: 16 }), run: actions.resetData },
    ];
    return [...nav, ...act];
  }

  function itemEntries(state) {
    const items = state.items.filter((i) => isListOn(state, i.category)).map((i) => ({
      group: 'פריטים', entity: i, label: displayTitle(i), kind: 'item',
      meta: `${CATEGORY_MAP[i.category].label} · ${statusLabel(i.status, i.category)}`,
      active: i.status === 'in_progress', done: i.status === 'completed',
      run: () => actions.openEntity(i.category, i.id),
      toggle: () => actions.toggleDone('item', i.id),
    }));
    const sw = sortSwByRelease(swTitles(state)).map((t) => ({
      group: 'פריטים', entity: { ...t, category: 'starwars' }, label: t.title, kind: 'sw',
      meta: `${CATEGORY_MAP.starwars.label} · ${t.status === 'watched' ? 'נצפה' : t.status === 'watching' ? 'צופה עכשיו' : t.format === 'film' ? 'סרט' : 'סדרה'}`,
      active: t.status === 'watching', done: t.status === 'watched',
      run: () => actions.openEntity('starwars', t.id),
      toggle: () => actions.toggleDone('sw', t.id),
    }));
    return [...items, ...sw];
  }

  function filter(query) {
    const q = query.trim().toLocaleLowerCase();
    if (!q) {
      const now = entries.filter((e) => e.group === 'פריטים' && e.active).map((e) => ({ ...e, group: 'בתהליך עכשיו' }));
      return [...now, ...entries.filter((e) => e.group === 'פעולות'), ...entries.filter((e) => e.group === 'ניווט')]; // the long list of worlds comes last
    }
    return entries
      .map((e) => ({ e, s: Math.max(score(e.label, q), e.keywords ? score(e.keywords, q) * 0.9 : 0) }))
      .filter((x) => x.s > 0)
      .map((x) => ({ ...x, s: x.s + (x.e.group === 'פריטים' ? 0 : 5) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, 40)
      .map((x) => x.e);
  }

  function rowHtml(e, i) {
    const lead = e.entity ? poster(e.entity, { cls: 'poster--cmd' }) : `<span class="cmd__icon">${e.iconHtml}</span>`;
    const tail = e.kbd ? `<kbd class="kbd">${e.kbd}</kbd>` : e.hint ? `<span class="cmd__hint">${esc(e.hint)}</span>` : '';
    return `
      <li class="cmd ${e.done ? 'cmd--done' : ''}" role="option" id="cmd-${i}" data-i="${i}" aria-selected="${i === active}">
        ${lead}
        <span class="cmd__text"><span class="cmd__label"><bdi>${esc(e.label)}</bdi></span>${e.meta ? `<span class="cmd__meta">${esc(e.meta)}</span>` : ''}</span>
        ${e.done ? `<span class="cmd__done">${icon('check', { size: 13 })}</span>` : ''}
        ${tail}
      </li>`;
  }

  function render(query) {
    shown = filter(query);
    active = Math.min(active, Math.max(0, shown.length - 1));
    const list = dialog.querySelector('.palette__list');
    if (!shown.length) {
      list.innerHTML = `<li class="palette__empty">אין תוצאות עבור "<bdi>${esc(query.trim())}</bdi>"</li>`;
      return;
    }
    let html = '';
    let group = null;
    shown.forEach((e, i) => {
      if (e.group !== group) { group = e.group; html += `<li class="palette__group" role="presentation">${group}</li>`; }
      html += rowHtml(e, i);
    });
    list.innerHTML = html;
    hydratePosters(list);
    syncActive();
  }

  function syncActive() {
    dialog.querySelectorAll('.cmd').forEach((el) => el.setAttribute('aria-selected', String(Number(el.dataset.i) === active)));
    const el = dialog.querySelector(`#cmd-${active}`);
    dialog.querySelector('.palette__input').setAttribute('aria-activedescendant', el ? el.id : '');
    el?.scrollIntoView({ block: 'nearest' });
  }

  function close() {
    if (!dialog) return;
    const d = dialog;
    dialog = null;
    d.classList.add('palette--closing');
    setTimeout(() => { d.close(); d.remove(); }, 110);
  }

  function runEntry(e, { secondary = false } = {}) {
    if (!e) return;
    close();
    // Let the palette close before the action opens its own dialog or navigates.
    setTimeout(() => (secondary && e.toggle ? e.toggle() : e.run()), 0);
  }

  function open() {
    if (dialog) return;
    entries = [...staticEntries(store.getState()), ...itemEntries(store.getState())];
    active = 0;
    dialog = document.createElement('dialog');
    dialog.className = 'palette';
    dialog.setAttribute('aria-label', 'חיפוש ופקודות');
    dialog.innerHTML = `
      <div class="palette__card">
        <div class="palette__search">
          ${icon('search', { size: 18 })}
          <input class="palette__input" type="text" aria-label="חיפוש ופקודות" placeholder="חיפוש פריט, עמוד או פעולה…" autocomplete="off" spellcheck="false" dir="auto"
            role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list">
          <button type="button" class="palette__close" data-close aria-label="סגירה"><kbd class="kbd">esc</kbd>${icon('x', { size: 20 })}</button>
        </div>
        <ul class="palette__list" id="palette-list" role="listbox"></ul>
        <footer class="palette__foot">
          <span><span class="kbds"><kbd class="kbd">↑</kbd><kbd class="kbd">↓</kbd></span>מעבר</span>
          <span><span class="kbds"><kbd class="kbd">↵</kbd></span>פתיחה</span>
          <span><span class="kbds"><kbd class="kbd">${MOD_LABEL}</kbd><kbd class="kbd">↵</kbd></span>סימון כהושלם</span>
        </footer>
      </div>`;
    document.body.appendChild(dialog);
    const input = dialog.querySelector('.palette__input');
    const d = dialog;

    input.addEventListener('input', () => { active = 0; render(input.value); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % Math.max(1, shown.length); syncActive(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + shown.length) % Math.max(1, shown.length); syncActive(); }
      else if (e.key === 'Home' && !input.value) { e.preventDefault(); active = 0; syncActive(); }
      else if (e.key === 'Enter') { e.preventDefault(); runEntry(shown[active], { secondary: e.ctrlKey || e.metaKey }); }
    });
    d.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    d.addEventListener('mousedown', (e) => { if (e.target === d) close(); });
    d.addEventListener('mousemove', (e) => {
      const li = e.target.closest('.cmd');
      if (li && Number(li.dataset.i) !== active) { active = Number(li.dataset.i); syncActive(); }
    });
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) { close(); return; }
      const li = e.target.closest('.cmd');
      if (li) runEntry(shown[Number(li.dataset.i)]);
    });

    d.showModal();
    render('');
    input.focus();
  }

  return { open, close, isOpen: () => Boolean(dialog) };
}
