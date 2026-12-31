// The top of the pages of lists and franchises: an animated pixel scene of that world, with easter eggs.
// Franchises and Star Wars have a page head under it (icon, title, progress, buttons).

import { CATEGORY_MAP } from '../data/constants.js';
import { say, chiptune } from '../ui/dialogue.js';
import { SCENES } from '../pixel/scenes.js';
import { mountBanner } from '../pixel/banner.js';
import { TINT, worldLogo, segBar, setSeg } from '../pixel/theme.js';

/** `button` = the HTML of the buttons in the page head. */
export function pagetopHTML(id, { label = CATEGORY_MAP[id]?.label, button }) {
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
          <span class="pagehead__icon" aria-hidden="true">${worldLogo(id, true)}</span>
          <div><p class="eyebrow">${scene.place}</p><h1 class="page-title">${label}</h1></div>
        </div>
        <div class="pagehead__prog">
          <div class="pagehead__nums" data-ref="head-nums"></div>
          ${segBar(0, 30)}
        </div>
        ${button}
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

// ---- The top of a list page: the same scene from edge to edge, and the title in its sky ----
export const headHTML = (id, label) => `
    <header class="world lhead" aria-label="${SCENES[id].place}">
      <canvas data-layer="bg" aria-hidden="true"></canvas>
      <canvas data-layer="front" aria-hidden="true"></canvas>
      <canvas data-layer="ground" aria-hidden="true"></canvas>
      <div class="world__spots banner__spots" aria-hidden="true"></div>
      <div class="world__title"><h1>${label}</h1><p class="world__sub" data-ref="sub"></p></div>
    </header>`;

export const mountHead = (root, id) => mountBanner(root.querySelector('.lhead'), SCENES[id], { say, extras: { chiptune }, scale: 2, ground: '#140f1c' });
