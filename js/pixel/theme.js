// Shared look for the pixel theme: per-world tints, world names, status colours and small HTML helpers.

import { spriteURL } from './pixel.js';
import { ICONS } from './sprites.js';

// Restrained per-world colours (desaturated versions of the category colours).
export const TINT = {
  games: '#b39af0', books: '#e8a36a', movies: '#e0727a', tv: '#74a7e6', podcasts: '#4fc8b5',
  albums: '#d98ae6', experiences: '#a9d460', starwars: '#ecc94b', marvel: '#e0525b', dashboard: '#f2a541',
};

export const WORLD_NAME = {
  games: 'עולם הטבעת', books: 'הספרייה הקסומה', movies: 'הקולנוע הישן', tv: 'הסלון', podcasts: 'מגדל השידור',
  albums: 'עמדת התקליטים', experiences: 'הגבעות', starwars: 'גלקסיה רחוקה', marvel: 'עיר הגיבורים',
};

export const ST_COLOR = {
  in_progress: '#f2c14e', to_watch: '#74a7e6', planned: '#b4aac6', considering: '#c08ae6', future: '#8a8296',
  completed: '#7ed37a', abandoned: '#e0525b', unwatched: '#8a8296', watching: '#f2c14e', watched: '#7ed37a',
};

const iconCache = new Map();
/** A 9×9 pixel icon for a world, as a data URL. */
export function pixelIcon(id, scale = 2) {
  const key = `${id}:${scale}`;
  if (!iconCache.has(key)) {
    iconCache.set(key, spriteURL(ICONS[id], { c: TINT[id], l: '#f3ecdc', d: '#5a4e6b', m: '#8a93a3' }, scale));
  }
  return iconCache.get(key);
}

/** Segmented pixel progress bar (fills from the right in RTL). */
export function segBar(percent, n = 20) {
  const lit = Math.round((percent / 100) * n);
  return `<span class="seg" style="--n:${n}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < lit ? 'on' : ''}"></i>`).join('')}</span>`;
}

/** Re-light an existing segmented bar in place. */
export function setSeg(el, percent) {
  if (!el) return;
  const cells = el.children;
  const lit = Math.round((percent / 100) * cells.length);
  for (let i = 0; i < cells.length; i += 1) cells[i].classList.toggle('on', i < lit);
}
