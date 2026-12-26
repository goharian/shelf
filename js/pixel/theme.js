// Shared look for the pixel theme: per-world tints, world names, status colours and small HTML helpers.

import { spriteURL } from './pixel.js';
import { ICONS, LOGOS, HUD, DICE } from './sprites.js';
import { TIERS } from '../data/achievements.js';

// Restrained per-world colours (desaturated versions of the category colours).
export const TINT = {
  games: '#b39af0', books: '#e8a36a', movies: '#e0727a', tv: '#74a7e6', podcasts: '#4fc8b5',
  albums: '#d98ae6', starwars: '#ecc94b', marvel: '#e0525b', dashboard: '#f2a541',
  trophies: '#f2c14e', soon: '#5fc7d8', franchises: '#8f9cf0', 'middle-earth': '#9ac25a', dc: '#5b8cf5',
  'the-witcher': '#c9b48a', 'dune': '#e8984a', 'star-trek': '#7ab4f0', 'harry-potter': '#d8a84a', 'westeros': '#a8c4d8', 'alien-predator': '#8ac04a', 'sci-fi-classics': '#4ae08a', 'doctor-who': '#5a7af0', 'game-to-screen': '#f26aa8', 'zelda': '#6ac85a', 'final-fantasy': '#8ac8f0', 'pokemon': '#f2645a', 'dragon-ball': '#f29a3a', 'ghost-in-the-shell': '#5ad8c8',
  'resident-evil': '#d8544a', 'halo': '#6ab8c8', 'mass-effect': '#6a94f0', 'ghibli': '#8ac86a', 'assassins-creed': '#e0c89a', 'metal-gear': '#8ab0a0',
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

/** A world's picture beside its name: its logo in pixels when there is one, else its icon. `big` = for the head of its page. */
export function worldLogo(id, big = false) {
  const logo = LOGOS[id];
  if (!logo) return `<img src="${pixelIcon(id, big ? 4 : 2)}" alt="" ${big ? '' : 'width="18" height="18"'}>`;
  const rows = big ? logo.rows : logo.small ?? logo.rows;
  const k = big ? 2 : 1; // CSS pixels per dot; the picture itself has three times that, for sharp screens
  const key = `logo:${id}:${big}`;
  if (!iconCache.has(key)) iconCache.set(key, spriteURL(rows, logo.pal, k * 3));
  return `<img class="px-logo" src="${iconCache.get(key)}" alt="" width="${rows[0].length * k}" height="${rows.length * k}" style="--w:${rows[0].length * k}px;--h:${rows.length * k}px">`;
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

const TROPHY_DARK = { bronze: '#8a4e22', silver: '#7d8796', gold: '#a8761a', legendary: '#6a3aa8' };
/** A 12×12 trophy in a tier's colours, or a dark silhouette while locked. */
export function trophyIcon(tier, unlocked = true, scale = 3) {
  const key = `trophy:${tier}:${unlocked}:${scale}`;
  if (!iconCache.has(key)) {
    const pal = unlocked
      ? { y: TIERS[tier].color, Y: '#fffbe8', o: TROPHY_DARK[tier], w: '#5b3a1e' }
      : { y: '#2c2540', Y: '#3a3150', o: '#251f36', w: '#1f1a2c' };
    iconCache.set(key, spriteURL(HUD.trophy.rows, pal, scale));
  }
  return iconCache.get(key);
}

export const diceIcon = (scale = 2) => {
  const key = `dice:${scale}`;
  if (!iconCache.has(key)) iconCache.set(key, spriteURL(DICE.rows, DICE.pal, scale));
  return iconCache.get(key);
};
