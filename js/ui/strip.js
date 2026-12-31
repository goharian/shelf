// A row of cards that scrolls sideways, with an arrow only on the side where there is more.

import { esc, prefersReducedMotion } from './dom.js';
import { icon } from './icons.js';

const places = new Map(); // how far each row was scrolled, so drawing it again does not send it back to the start

/** `key` names the row; `items` is the HTML of its <li> elements. */
export const strip = (key, items, cls = '') => `<div class="strip ${cls}" data-strip="${esc(key)}"><ul class="strip__list">${items}</ul>
    <button type="button" class="strip__go strip__go--back" data-go="-1" tabindex="-1" aria-hidden="true" hidden>${icon('chevronRight', { size: 22 })}</button>
    <button type="button" class="strip__go strip__go--on" data-go="1" tabindex="-1" aria-hidden="true" hidden>${icon('chevronLeft', { size: 22 })}</button></div>`;

/** After the rows inside `root` were drawn. The page is right to left, so scrolling onwards is negative. */
export function wireStrips(root) {
  for (const row of root.querySelectorAll('.strip')) {
    const list = row.querySelector('.strip__list');
    const [back, on] = row.querySelectorAll('.strip__go');
    const check = () => {
      const at = Math.abs(list.scrollLeft);
      back.hidden = at < 8;
      on.hidden = at > list.scrollWidth - list.clientWidth - 8;
    };
    const size = () => {
      const picture = list.querySelector('.poster');
      if (picture) row.style.setProperty('--mid', `${Math.round(picture.offsetHeight / 2)}px`); // the arrows are level with the posters
      check();
    };
    list.scrollLeft = places.get(row.dataset.strip) ?? 0;
    list.addEventListener('scroll', () => { places.set(row.dataset.strip, list.scrollLeft); check(); }, { passive: true });
    row.addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]');
      if (!go) return;
      const [a, b] = list.children;
      const step = b ? Math.abs(b.offsetLeft - a.offsetLeft) : list.clientWidth;
      list.scrollBy({ left: -go.dataset.go * Math.max(1, Math.floor(list.clientWidth / step)) * step, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    });
    new ResizeObserver(size).observe(list);
    size();
  }
}
