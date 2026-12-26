// The top of every category page: an animated pixel banner for that world (with easter eggs) and
// the page head (icon, title, progress, add button).

import { CATEGORY_MAP } from '../data/constants.js';
import { icon } from '../ui/icons.js';
import { say, chiptune } from '../ui/dialogue.js';
import { SCENES } from '../pixel/scenes.js';
import { mountBanner } from '../pixel/banner.js';
import { LOGOS } from '../pixel/sprites.js';
import { TINT, worldLogo, segBar, setSeg } from '../pixel/theme.js';

/** `button` replaces the add button. */
export function pagetopHTML(id, { addLabel, label = CATEGORY_MAP[id]?.label, button }) {
  const scene = SCENES[id];
  return `
    <div class="pagetop reveal" style="--tint:${TINT[id]}">
      <header class="banner" aria-label="${scene.place}">
        <canvas data-layer="bg" aria-hidden="true"></canvas>
        <canvas data-layer="front" aria-hidden="true"></canvas>
        <div class="banner__spots" aria-hidden="true"></div>
      </header>
      <section class="pagehead">
        <div class="pagehead__id">
          <span class="pagehead__icon ${LOGOS[id] ? 'pagehead__icon--logo' : ''}" aria-hidden="true">${worldLogo(id, true)}</span>
          <div><p class="eyebrow">${scene.place}</p><h1 class="page-title">${label}</h1></div>
        </div>
        <div class="pagehead__prog">
          <div class="pagehead__nums" data-ref="head-nums"></div>
          ${segBar(0, 30)}
        </div>
        ${button ?? `<button type="button" class="px-btn px-btn--primary" data-action="add">+ ${addLabel}</button>`}
      </section>
    </div>`;
}

/** Fill the page head's numbers and bar. `s` is { total, completed, inProgress, percent }. */
export function updatePagehead(root, s, { sw = false } = {}) {
  const nums = root.querySelector('[data-ref="head-nums"]');
  if (!nums) return;
  nums.innerHTML = `
    <span><b class="num">${s.completed}/${s.total}</b> ${sw ? 'נצפו' : 'הושלמו'}</span>
    ${s.inProgress ? `<span class="dot-active"><b class="num">${s.inProgress}</b> ${sw ? 'בצפייה' : 'בתהליך'}</span>` : ''}
    <span class="pagehead__pct num">${s.percent}%</span>`;
  setSeg(root.querySelector('.pagehead .seg'), s.percent);
}

/** Start the banner animation; returns a disposer. */
export function mountPagetop(root, id) {
  return mountBanner(root.querySelector('.banner'), SCENES[id], { say, extras: { chiptune } });
}

// ---- On a phone the filters wait behind one button (a wide screen shows them all, and no button) ----
export const filterButton = () => `<button type="button" class="px-btn toolbar__more" data-action="filters" data-ref="filters" aria-expanded="false" aria-controls="filters">${icon('filter', { size: 16 })}<span>סינון</span><b class="num"></b></button>`;
export function updateFilterButton(root, active) {
  const b = root.querySelector('[data-ref="filters"]');
  b.querySelector('b').textContent = active || '';
  b.classList.toggle('is-on', active > 0);
}
export function toggleFilters(root) {
  const b = root.querySelector('[data-ref="filters"]');
  const open = b.getAttribute('aria-expanded') !== 'true';
  b.setAttribute('aria-expanded', String(open));
  b.closest('.toolbar').classList.toggle('is-open', open);
}
