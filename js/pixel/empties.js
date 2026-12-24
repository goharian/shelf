// Small animated scenes for pages with nothing on them: one per world, plus "search" for no results.
// Each is a pure draw(ctx, W, H, frame), like the dioramas.

import { setup, animate, rect, px as dot, circle, ring, sprite, text, textWidth, makeRng, bayer } from './pixel.js';
import * as S from './sprites.js';

const px = (ctx, x, y, c) => dot(ctx, Math.round(x), Math.round(y), c);
const W = 96;
const H = 44;
const room = (ctx, wall, floor, y = H - 8) => { rect(ctx, 0, 0, W, H, wall); rect(ctx, 0, y, W, H - y, floor); };

const DRAW = {
  // A dark cinema: the projector runs, the screen is blank, every seat is free.
  movies(ctx, f) {
    room(ctx, '#160d16', '#241019', 30);
    rect(ctx, 0, 0, 10, 30, '#5e1a26'); rect(ctx, W - 10, 0, 10, 30, '#5e1a26');
    for (let x = 1; x < 10; x += 3) { rect(ctx, x, 0, 1, 30, '#7d2734'); rect(ctx, W - 1 - x, 0, 1, 30, '#7d2734'); }
    rect(ctx, 21, 3, 54, 22, '#4a4454');
    rect(ctx, 22, 4, 52, 20, f % 17 === 0 ? '#c9c2ae' : '#d8d1bd');
    const rng = makeRng(f + 3);
    for (let i = 0; i < 5; i += 1) px(ctx, 22 + Math.floor(rng() * 52), 4 + Math.floor(rng() * 20), '#8a8474');
    const n = 3 - (Math.floor(f / 10) % 3); // film-leader countdown
    ring(ctx, 48, 14, 8, 8, '#8a8474');
    const a = ((f % 10) / 10) * Math.PI * 2 - Math.PI / 2;
    for (let r = 0; r < 8; r += 1) px(ctx, 48 + Math.cos(a) * r, 14 + Math.sin(a) * r, '#a8a08c');
    text(ctx, String(n), 47, 12, '#2a2430');
    for (const [y, o, c] of [[31, 4, '#6e2230'], [37, 0, '#8e2c3c']]) {
      for (let x = o; x < W; x += 11) { rect(ctx, x + 1, y, 8, 1, c); rect(ctx, x, y + 1, 10, 5, c); rect(ctx, x + 1, y + 2, 8, 1, '#a83c4c'); }
    }
  },

  // An arcade cabinet in attract mode.
  games(ctx, f) {
    room(ctx, '#0f0d1e', '#1c1730');
    for (let x = 0; x < W; x += 8) rect(ctx, x, H - 8, 4, 2, '#2a2246');
    for (const x of [10, 68]) { rect(ctx, x, 10, 18, 26, '#191430'); rect(ctx, x + 3, 14, 12, 9, '#0b0916'); }
    rect(ctx, 34, 2, 28, 35, '#4a2f86'); rect(ctx, 34, 2, 2, 35, '#6a48b4'); rect(ctx, 60, 2, 2, 35, '#33205e');
    rect(ctx, 37, 4, 22, 5, '#f2c14e'); text(ctx, 'PLAY', 41, 4, '#3a2408');
    rect(ctx, 37, 11, 22, 14, '#07101c');
    const inv = S.INVADER[Math.floor(f / 5) % S.INVADER.length];
    if (Array.isArray(inv)) sprite(ctx, inv, Object.fromEntries([...new Set(inv.join(''))].filter((c) => c !== '.').map((c) => [c, '#7ed37a'])), 48 - Math.floor(inv[0].length / 2), 12);
    if (Math.floor(f / 6) % 2) rect(ctx, 42, 22, 12, 1, '#f2c14e');
    rect(ctx, 36, 26, 24, 3, '#2c1c52'); px(ctx, 41, 25, '#e0525b'); px(ctx, 41, 26, '#8a8296'); px(ctx, 51, 26, '#74a7e6'); px(ctx, 54, 26, '#e0525b');
    rect(ctx, 45, 31, 6, 4, '#1a1130'); rect(ctx, 47, 32, 2, 2, Math.floor(f / 6) % 2 ? '#ffe08a' : '#a8761a');
    const c = f % 34; // a coin flips towards the slot
    if (c < 14) { const w = [3, 2, 1, 2][c % 4]; rect(ctx, 66 - c * 1.2 - w / 2, 20 + ((c - 5) ** 2) / 6, w, 3, '#f2c14e'); }
  },

  // Bare shelves, a cobweb and its owner.
  books(ctx, f) {
    room(ctx, '#1a1326', '#120c1c', H - 3);
    rect(ctx, 14, 2, 68, 39, '#2a1a14'); rect(ctx, 16, 4, 64, 35, '#140e1a');
    for (const y of [14, 26, 38]) { rect(ctx, 14, y, 68, 2, '#6b4430'); rect(ctx, 14, y + 2, 68, 1, '#2a1a14'); }
    rect(ctx, 14, 2, 2, 39, '#6b4430'); rect(ctx, 80, 2, 2, 39, '#6b4430'); rect(ctx, 14, 1, 68, 2, '#84583e');
    for (let k = 0; k < 9; k += 1) { px(ctx, 79 - k, 4 + k * 0.4, '#5a5268'); px(ctx, 79 - k * 0.4, 4 + k, '#5a5268'); px(ctx, 79 - k * 0.7, 4 + k * 0.7, '#5a5268'); }
    for (const r of [4, 7]) for (let k = 0; k <= r; k += 1) px(ctx, 79 - k, 4 + r - k, '#6a6278');
    const d = Math.round(9 + Math.sin(f / 9) * 4);
    rect(ctx, 66, 4, 1, d, '#6a6278'); rect(ctx, 65, 4 + d, 3, 2, '#0a0610'); px(ctx, 64, 3 + d, '#0a0610'); px(ctx, 68, 3 + d, '#0a0610'); px(ctx, 66, 5 + d, '#e0525b');
    rect(ctx, 24, 34, 11, 2, '#7d3b4f'); rect(ctx, 25, 36, 10, 2, '#3b5a7d'); rect(ctx, 24, 35, 11, 1, '#c9b98a');
    rect(ctx, 44, 21, 2, 5, '#e9e0c8'); // candle
    px(ctx, 44 + (f % 2), 19, '#ffad42'); px(ctx, 44, 20, '#fff1b0'); px(ctx, 45, 20, '#ffd27a');
    const m = makeRng(8); for (let i = 0; i < 7; i += 1) { const x = 18 + m() * 60; const y = (m() * 36 + f * 0.15) % 36; px(ctx, x, 3 + y, '#4a4058'); }
  },

  // No signal.
  tv(ctx, f) {
    room(ctx, '#151a2a', '#221a24');
    rect(ctx, 24, 34, 48, 3, '#6b4430'); rect(ctx, 28, 37, 3, 5, '#4a2f22'); rect(ctx, 65, 37, 3, 5, '#4a2f22');
    for (let k = 0; k < 7; k += 1) { px(ctx, 46 - k, 7 - k, '#8a8296'); px(ctx, 49 + k, 7 - k, '#8a8296'); }
    rect(ctx, 30, 8, 36, 26, '#7a4a30'); rect(ctx, 30, 8, 36, 1, '#9a6242'); rect(ctx, 32, 10, 25, 21, '#0a0a10');
    const rng = makeRng(f * 13 + 7);
    for (let y = 11; y < 30; y += 1) for (let x = 33; x < 56; x += 1) { const v = rng(); if (v > 0.45) px(ctx, x, y, v > 0.8 ? '#e4e0ea' : v > 0.62 ? '#8c889a' : '#4a4658'); }
    rect(ctx, 33, 11 + ((f * 2) % 19), 23, 1, '#f3ecdc');
    circle(ctx, 61, 14, 2, '#d8c8a0'); circle(ctx, 61, 21, 2, '#d8c8a0'); px(ctx, 61, 13, '#3a2418'); px(ctx, 62, 21, '#3a2418');
    for (let y = 26; y < 31; y += 2) rect(ctx, 59, y, 5, 1, '#3a2418');
    rect(ctx, 6, 26, 14, 10, '#3b5a7d'); rect(ctx, 4, 29, 3, 8, '#4a6d94'); rect(ctx, 19, 29, 3, 8, '#4a6d94'); rect(ctx, 7, 31, 12, 3, '#4a6d94');
  },

  // A silent studio: the sign is off and the meter is flat.
  podcasts(ctx, f) {
    room(ctx, '#122024', '#0c1518');
    for (let y = 2; y < 34; y += 8) for (let x = (y / 8) % 2 ? -4 : 0; x < W; x += 8) { rect(ctx, x, y, 7, 7, '#17292e'); rect(ctx, x + 2, y + 2, 3, 3, '#101d21'); }
    const w = textWidth('ON AIR') + 6; const x0 = 48 - Math.round(w / 2);
    const flicker = f % 60 < 2;
    rect(ctx, x0, 3, w, 9, '#0a0a0e'); rect(ctx, x0 + 1, 4, w - 2, 7, flicker ? '#a82a34' : '#2e1a20'); text(ctx, 'ON AIR', x0 + 3, 5, flicker ? '#ffe0d0' : '#5e3a42');
    rect(ctx, 10, 36, 76, 3, '#5b3a24'); rect(ctx, 10, 39, 76, 1, '#3a2418');
    rect(ctx, 47, 28, 2, 8, '#6a7480'); rect(ctx, 43, 35, 10, 1, '#8a93a3');
    rect(ctx, 44, 16, 8, 12, '#8a93a3'); rect(ctx, 45, 15, 6, 14, '#8a93a3');
    for (let y = 16; y < 24; y += 1) for (let x = 45; x < 51; x += 1) if ((x + y) % 2) px(ctx, x, y, '#4a525e');
    rect(ctx, 44, 24, 8, 1, '#4fc8b5');
    rect(ctx, 64, 28, 16, 8, '#1e2a30'); for (let i = 0; i < 6; i += 1) rect(ctx, 66 + i * 2, 33 - (f % 40 === i ? 1 : 0), 1, 1, '#4fc8b5');
    ring(ctx, 24, 30, 6, 6, '#3a4a50'); rect(ctx, 17, 30, 3, 5, '#4fc8b5'); rect(ctx, 28, 30, 3, 5, '#4fc8b5');
  },

  // The platter spins with no record on it.
  albums(ctx, f) {
    room(ctx, '#1e1226', '#140b1a');
    rect(ctx, 16, 14, 64, 24, '#5b3a24'); rect(ctx, 16, 14, 64, 2, '#7a5030'); rect(ctx, 18, 16, 60, 18, '#2a1c30');
    for (let y = -7; y <= 7; y += 1) { const w = Math.floor(Math.sqrt(49 - y * y) * 2.3); rect(ctx, 42 - w, 25 + y, w * 2, 1, Math.abs(y) > 5 ? '#6a6278' : '#8a8296'); }
    for (let k = 0; k < 4; k += 1) { const a = f * 0.18 + (k * Math.PI) / 2; for (let r = 6; r < 14; r += 1) px(ctx, 42 + Math.cos(a) * r, 25 + Math.sin(a) * r * 0.45, '#a49cb4'); }
    circle(ctx, 42, 25, 1, '#f3ecdc');
    rect(ctx, 70, 18, 3, 3, '#d8c8a0'); for (let k = 0; k < 13; k += 1) px(ctx, 70 - k * 0.5, 20 + k, '#d8c8a0'); rect(ctx, 62, 32, 3, 2, '#e0525b');
    px(ctx, 21, 31, f % 12 < 6 ? '#d98ae6' : '#5a3a64');
    for (let i = 0; i < 2; i += 1) { const t = (f + i * 22) % 44; if (t < 30) sprite(ctx, S.NOTE, { c: t < 18 ? '#7a5a88' : '#4a3654' }, 34 + i * 16 + Math.sin(t / 4) * 2, 13 - t * 0.35); }
    rect(ctx, 4, 24, 9, 14, '#3a2648'); rect(ctx, 6, 24, 1, 14, '#d98ae6'); rect(ctx, 9, 24, 1, 14, '#74a7e6');
  },

  // A crossroads whose sign has nothing written on it yet.
  experiences(ctx, f) {
    for (let y = 0; y < 32; y += 1) for (let x = 0; x < W; x += 1) px(ctx, x, y, y / 32 > bayer(x, y) * 0.9 + 0.1 ? '#f0a868' : '#5a4a86');
    circle(ctx, 70, 25, 6, '#ffe2a0');
    for (let x = 0; x < W; x += 1) { const a = Math.round(27 - Math.sin(x * 0.07) * 4); rect(ctx, x, a, 1, H - a, '#4a6a3a'); const b = Math.round(33 - Math.sin(x * 0.05 + 2) * 2); rect(ctx, x, b, 1, H - b, '#35522c'); }
    for (let y = 32; y < H; y += 1) { const w = 2 + (y - 32) * 0.9; rect(ctx, 50 - (y - 32) * 0.5 - w / 2, y, w, 1, '#c9a870'); }
    rect(ctx, 31, 12, 2, 26, '#6b4430');
    rect(ctx, 33, 14, 15, 5, '#a8764a'); rect(ctx, 48, 15, 2, 3, '#a8764a'); rect(ctx, 16, 21, 15, 5, '#946440'); rect(ctx, 14, 22, 2, 3, '#946440');
    text(ctx, Math.floor(f / 12) % 2 ? '?' : '...', 37, 14, '#3a2418');
    const x = (f * 0.5) % (W + 20) - 10; const up = Math.floor(f / 3) % 2;
    for (const [dx, dy] of [[0, 6], [7, 9]]) { px(ctx, x + dx, dy, '#2a2040'); px(ctx, x + dx - 1, dy - up, '#2a2040'); px(ctx, x + dx + 1, dy - up, '#2a2040'); }
  },

  // An empty stretch of space with two moons.
  starwars(ctx, f) {
    rect(ctx, 0, 0, W, H, '#07060f');
    const rng = makeRng(5); for (let i = 0; i < 46; i += 1) { const x = rng() * W; const y = rng() * 34; px(ctx, x, y, (f + i * 5) % 40 < 3 ? '#ffffff' : '#6a6490'); }
    circle(ctx, 24, 13, 5, '#e8c88a'); circle(ctx, 36, 19, 3, '#d88a5a');
    for (let x = 0; x < W; x += 1) { const y = Math.round(36 - Math.sin(x * 0.06) * 3); rect(ctx, x, y, 1, H - y, '#8a6a42'); px(ctx, x, y, '#b48e5a'); }
    const d = S.DROID(Math.floor(f / 14) % 3 - 1); sprite(ctx, d.rows, d.pal, 60, 37 - d.rows.length);
  },

  // Nothing matched: a lantern searches a dark cave.
  search(ctx, f) {
    rect(ctx, 0, 0, W, H, '#0a0810');
    const cx = 48 + Math.sin(f / 14) * 28; const cy = 22 + Math.sin(f / 9) * 4;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const d = Math.hypot(x - cx, (y - cy) * 1.15);
      if (d < 19 && d / 19 < bayer(x, y) + 0.35) px(ctx, x, y, y > 34 ? '#4a3a2e' : (x + (Math.floor(y / 5) % 2) * 5) % 10 === 0 || y % 5 === 0 ? '#241c30' : '#3a3048');
    }
    for (const [x, y] of [[12, 12], [80, 17], [66, 30]]) if (Math.hypot(x - cx, y - cy) > 20 && f % 50 > 4) { px(ctx, x, y, '#f2c14e'); px(ctx, x + 3, y, '#f2c14e'); }
    rect(ctx, cx - 1, cy - 5, 3, 1, '#a8761a'); rect(ctx, cx - 2, cy - 3, 5, 6, '#a8761a'); rect(ctx, cx - 1, cy - 2, 3, 4, f % 3 ? '#ffe08a' : '#ffc85a');
  },
};

export const EMPTY_TEXT = {
  movies: ['הקולנוע ריק', 'המקרן דולק וכל המושבים פנויים. מה מקרינים הערב?'],
  games: ['INSERT COIN', 'המכונה מחכה למשחק הראשון.'],
  books: ['המדף ריק', 'רק עכביש אחד ונר. הגיע הזמן לספר הראשון.'],
  tv: ['אין שידור', 'רק שלג על המסך. מה רואים קודם?'],
  podcasts: ['שקט באולפן', 'נורת ON AIR כבויה. את מי שומעים?'],
  albums: ['חסר תקליט', 'הפטיפון מסתובב על ריק. מה שמים?'],
  experiences: ['לאן יוצאים?', 'השלט בצומת עוד ריק. אפשר לכתוב עליו את היעד הראשון.'],
  starwars: ['אין כאן כלום', 'הרבה חול, אפס כותרים.'],
  search: ['לא נמצא כלום', 'הפנס חיפש בכל המערה. אפשר לנסות מילה אחרת או לנקות את הסינון.'],
};

export function emptyScene(scene, action = '') {
  const [title, sub] = EMPTY_TEXT[scene];
  return `<div class="empty empty--scene">
      <span class="empty__scene"><canvas data-empty="${scene}" aria-hidden="true"></canvas></span>
      <h3>${title}</h3><p>${sub}</p>${action}
    </div>`;
}

/** Start the scene inside `root`, if there is one; returns a disposer. */
export function mountEmpty(root) {
  const cv = root.querySelector('canvas[data-empty]');
  if (!cv) return () => {};
  const ctx = setup(cv, W, H, 3);
  cv.style.width = '100%'; cv.style.height = 'auto';
  return animate((f) => DRAW[cv.dataset.empty](ctx, f), cv);
}
