// The "more" menu of a title on a list page: its status, and what is done less often.
// Beside its button on a wide screen, and a sheet from the bottom on a phone.

import { STATUSES, statusLabel } from '../data/constants.js';
import { PROGRESS_UNITS } from '../data/progress.js';
import { isOut } from '../data/releases.js';
import { displayTitle } from '../data/titles.js';
import { calendarDialog } from './calendar.js';
import { esc } from './dom.js';
import { icon } from './icons.js';

const DOTS = '<svg class="icon" width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><rect x="2" y="7.5" width="3" height="3"/><rect x="7.5" y="7.5" width="3" height="3"/><rect x="13" y="7.5" width="3" height="3"/></svg>';
export const moreButton = (item) => `<button type="button" class="lmore" data-action="more" data-id="${esc(item.id)}" data-focus-key="more-${esc(item.id)}" aria-haspopup="menu" aria-label="עוד פעולות: ${esc(displayTitle(item))}" title="עוד פעולות">${DOTS}</button>`;

/** `on` = { status(id), progress(), edit(), remove() }. Returns a function that closes the menu. */
export function openItemMenu(button, item, on) {
  const name = esc(displayTitle(item));
  const act = (key, ic, label, cls = '') => `<button type="button" role="menuitem" data-do="${key}" class="${cls}">${icon(ic, { size: 17 })}<span>${label}</span></button>`;
  const menu = document.createElement('dialog'); // so the page behind can't be pressed by mistake, and Escape closes it
  menu.className = 'lmenu';
  menu.innerHTML = `<div role="menu" aria-label="${name}"><p dir="auto">${name}</p>
    ${STATUSES.map((s) => `<button type="button" role="menuitemradio" aria-checked="${s.id === item.status}" data-status="${s.id}">${icon(s.icon, { size: 17 })}<span>${statusLabel(s.id, item.category)}</span>${s.id === item.status ? icon('check', { size: 16 }) : ''}</button>`).join('')}
    <hr>
    ${PROGRESS_UNITS[item.category] && item.status !== 'completed' ? act('progress', 'bookmark', 'איפה עצרתי?') : ''}
    ${item.status === 'future' && item.release?.precision === 'day' && !isOut(item.release) ? act('remind', 'calendar', 'תזכורת ביומן') : ''}
    ${act('edit', 'pencil', 'עריכה')}${act('remove', 'trash', 'הסרה מהרשימה', 'is-danger')}</div>`;
  document.body.append(menu);
  menu.showModal();
  button.setAttribute('aria-expanded', 'true');

  const sheet = window.matchMedia('(max-width: 720px)').matches;
  menu.classList.toggle('lmenu--sheet', sheet);
  if (!sheet) {
    const r = button.getBoundingClientRect();
    const below = r.bottom + 6;
    menu.style.left = `${Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, r.left))}px`;
    const lowest = innerHeight - menu.offsetHeight - 8;
    menu.style.top = `${Math.max(8, below <= lowest ? below : Math.min(lowest, r.top - menu.offsetHeight - 6))}px`;
  }
  const buttons = [...menu.querySelectorAll('button')];
  (menu.querySelector('[aria-checked="true"]') ?? buttons[0]).focus({ preventScroll: true });

  const close = () => menu.close(); // the browser gives the focus back to the button
  const at = scrollY;
  const onScroll = () => { if (Math.abs(scrollY - at) > 8) close(); }; // it would stay behind
  menu.addEventListener('close', () => {
    menu.remove();
    button.setAttribute('aria-expanded', 'false');
    removeEventListener('resize', close);
    removeEventListener('scroll', onScroll);
  });
  addEventListener('resize', close);
  if (!sheet) addEventListener('scroll', onScroll, { passive: true });
  menu.addEventListener('keydown', (e) => {
    const i = buttons.indexOf(document.activeElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    buttons[(to + buttons.length) % buttons.length].focus();
  });
  menu.addEventListener('click', (e) => {
    if (e.target === menu) { close(); return; } // beside the menu
    const b = e.target.closest('button');
    if (!b) return;
    close();
    if (b.dataset.status) { if (b.dataset.status !== item.status) on.status(b.dataset.status); }
    else if (b.dataset.do === 'remind') calendarDialog({ title: displayTitle(item), date: item.release.date, id: item.id });
    else on[b.dataset.do]();
  });
  return close;
}
