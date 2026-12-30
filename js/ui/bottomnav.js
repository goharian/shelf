// The bar at the bottom on phones and tablets, where the sidebar is behind a button: five places within reach of the thumb.

import { CATEGORIES, OPTIONAL_CATEGORIES } from '../data/constants.js';
import { isListOn } from '../data/franchises.js';
import { categoryStats, shownCategories } from '../data/selectors.js';
import { pixelIcon, TINT } from '../pixel/theme.js';
import { icon } from './icons.js';
import { openDialog } from './dialogs.js';
import { renderInto } from './dom.js';
import { worldButtonText } from './markTitle.js';

const href = (id) => (id === 'starwars' ? '#/star-wars' : `#/c/${id}`);
const isList = (key) => CATEGORIES.some((c) => c.id === key);
let shown = null;

export function renderBottomNav(el, activeKey) {
  if (!el || shown === activeKey) return;
  shown = activeKey;
  const inside = (img, label) => `<img src="${pixelIcon(img)}" alt="" width="18" height="18"><span>${label}</span>`;
  const link = (key, to, label) => `<a class="botnav__it ${activeKey === key ? 'is-on' : ''}" href="${to}" ${activeKey === key ? 'aria-current="page"' : ''} style="--tint:${TINT[key]}">${inside(key, label)}</a>`;
  const lists = isList(activeKey);
  el.innerHTML = `
    ${link('dashboard', '#/', 'בית')}
    <button type="button" class="botnav__it ${lists ? 'is-on' : ''}" data-action="lists" aria-haspopup="dialog" style="--tint:${TINT[lists ? activeKey : 'books']}">${inside(lists ? activeKey : 'books', 'הרשימות שלי')}</button>
    <button type="button" class="botnav__add" data-action="quick-add" aria-label="פריט חדש">${icon('plus', { size: 24 })}</button>
    ${link('soon', '#/soon', 'בקרוב')}
    ${link('franchises', '#/worlds', 'פרנצ׳ייזים')}`;
}

const count = (n) => (n === 1 ? 'פריט אחד שמור' : `${n} פריטים שמורים`);

function listsHTML(state, activeKey) {
  return `
      <nav class="lists__grid" aria-label="רשימות">
        ${shownCategories(state).map((c) => {
    const s = categoryStats(state, c.id);
    return `<a class="lists__it ${activeKey === c.id ? 'is-on' : ''}" href="${href(c.id)}" ${activeKey === c.id ? 'aria-current="page" data-dialog="close"' : ''} style="--tint:${TINT[c.id]}">
          <img src="${pixelIcon(c.id)}" alt="" width="27" height="27"><b>${c.label}</b><span class="num">${s.completed}/${s.total}</span></a>`;
  }).join('')}
      </nav>
      <section class="lists__more" aria-label="עוד רשימות">
        <h3>עוד רשימות</h3>
        <ul>${OPTIONAL_CATEGORIES.map((c) => {
    const on = isListOn(state, c.id);
    const { total } = categoryStats(state, c.id);
    return `<li><img src="${pixelIcon(c.id)}" alt="" width="18" height="18"><b>${c.label}</b><span>${total ? count(total) : ''}</span>
          <button type="button" class="px-btn px-btn--sm" data-list="${c.id}" data-focus-key="list-${c.id}" aria-label="${on ? 'הסרה מהבקלוג' : 'הוספה לבקלוג'}: ${c.label}">${worldButtonText(on)}</button></li>`;
  }).join('')}</ul>
        <p>הסרה של רשימה רק מסתירה אותה. כל מה שיש בה נשמר.</p>
      </section>`;
}

/** Every list in one sheet, with the optional ones to add or take out. Choosing a list changes the address, which closes the sheet. */
export function openLists(store, activeKey) {
  return openDialog(`
    <div class="modal__card lists">
      <header class="modal__head"><h2 class="modal__title">הרשימות שלי</h2>
        <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button></header>
      <div class="modal__body" data-ref="lists">${listsHTML(store.getState(), activeKey)}</div>
    </div>`, {
    onReady(dialog) {
      const body = dialog.querySelector('[data-ref="lists"]');
      body.addEventListener('click', (e) => {
        const id = e.target.closest('[data-list]')?.dataset.list;
        if (!id) return;
        store.setWorld(id, !isListOn(store.getState(), id));
        renderInto(body, listsHTML(store.getState(), activeKey));
      });
    },
  });
}
