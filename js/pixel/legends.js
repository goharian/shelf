// Six more worlds: a mansion at night, a ring in the sky, a relay between stars, a forest with someone in it,
// the roofs of an old city, and a snowy base with a cardboard box. Original pixel art; shapes and colours only.

import { makeRng, rect, px, circle, ring } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, dome, pine, haloArc, burst } from './art.js';
import { left, egg, person, block, cloud, water, glow, rain, scatter } from './kit.js';

const at = (top, body, speck, x = 0) => ({ at: x, top, body, speck });
const sky = (x, ...c) => ({ at: x, stops: c.map((v, i) => [i / (c.length - 1), v]) });

// ---------------------------------------------------------------------------
// The mansion
// ---------------------------------------------------------------------------
/** Arms out, one foot dragging. */
function shambler(ctx, x, G, f, shirt = '#5a6a52') {
  const s = Math.floor(f / 7) % 2;
  rect(ctx, x, G - 11 + s, 4, 4, '#8a9a78'); rect(ctx, x, G - 11 + s, 4, 1, '#3a3a34'); px(ctx, x + 3, G - 9 + s, '#d8483a');
  rect(ctx, x, G - 7 + s, 4, 5 - s, shirt); rect(ctx, x + 4, G - 6 + s, 3, 1, '#8a9a78'); rect(ctx, x, G - 2, 1, 2, '#2c2c34'); rect(ctx, x + 2 + s, G - 2, 1, 2, '#2c2c34');
}
/** The house; returns where its windows are. */
function mansion(ctx, c, G, k = 1) {
  const w = Math.round(38 * k); const h = Math.round(27 * k); const wall = '#2c2a3a'; const dark = '#1f1d2b'; const edge = '#4a465c'; const windows = [];
  for (const s of [-1, 1]) { // the wings
    const x = s < 0 ? c - w - 1 : c + w - Math.round(15 * k) + 2; const q = Math.round(15 * k); rect(ctx, x, G - h - 5 * k, q, h + 5 * k + 1, dark); rect(ctx, x, G - h - 5 * k, 1, h + 5 * k, edge);
    for (let j = 0; j < 9 * k; j += 1) rect(ctx, x - 1 + (j * (q / 2 + 1)) / (9 * k), G - h - 5 * k - j, q + 2 - (j * (q + 2)) / (9 * k), 1, '#15131f');
    windows.push([x + Math.round(q / 2) - 1, G - h], [x + Math.round(q / 2) - 1, G - Math.round(h * 0.45)]);
  }
  const m = w - Math.round(15 * k) + 1; rect(ctx, c - m, G - h, m * 2 + 2, h + 1, wall); for (let j = 0; j < 8 * k; j += 1) rect(ctx, c - m + j, G - h - j, m * 2 + 2 - j * 2, 1, '#191725');
  rect(ctx, c - m, G - Math.round(h * 0.52), m * 2 + 2, 1, edge); for (let q = -m + 4; q < m - 3; q += 7) if (Math.abs(q + 1) > 5) windows.push([c + q, G - h + 4], [c + q, G - Math.round(h * 0.42)]);
  for (let j = 0; j < 7 * k; j += 1) rect(ctx, c - 7 * k + j, G - 14 * k - j, 14 * k + 2 - j * 2, 1, '#15131f'); // the porch
  for (const q of [-6 * k, 6 * k]) rect(ctx, c + q, G - 14 * k, 2, 14 * k, '#5c586e');
  return windows;
}
export const MANSION_SCENE = {
  place: 'אחוזה בסוף היער, והאור דולק', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 15); skyZones(ctx, W, G + 1, [sky(0, '#07060f', '#17132a', '#3a2438'), sky(0.6, '#07060f', '#1c1430', '#4a2a38')], 0.3); stars(ctx, 0, W, 40, 61, Math.round(W / 9));
    const m = fr(W, 0.8); glow(ctx, m, 24, 24, '#6a4a5a', 0.6); circle(ctx, m, 24, 11, '#e8dcc0'); circle(ctx, m - 3, 21, 2, '#cfc0a0'); circle(ctx, m + 4, 27, 3, '#d8caa8');
    ridge(ctx, 0, W, G - 18, 6, 0.05, 1, '#110f1c', G + 1); scatter(31, Math.round(W / 9), (a, b) => pine(ctx, Math.round(a * W), G, 16 + b * 20, '#0c0b15'));
    g.c = fr(W, 0.44); g.windows = mansion(ctx, g.c, G, 1.5); rect(ctx, 0, G - 6, g.c - 66, 1, '#3a3648'); rect(ctx, g.c + 66, G - 6, W, 1, '#3a3648'); for (let x = 0; x < W; x += 5) if (Math.abs(x - g.c) > 66) { rect(ctx, x, G - 9, 1, 9, '#3a3648'); }
    groundZones(ctx, W, G, H, [at('#3a4a3a', '#161a1c', '#222a28')]); for (let y = G; y < H; y += 1) rect(ctx, g.c - 6 - (y - G), y, 14 + (y - G) * 2, 1, (y - G) % 4 ? '#3a3640' : '#4a4652');
    g.herb = fr(W, 0.17); rect(ctx, g.herb - 3, G + 1, 7, 5, '#a8583a'); rect(ctx, g.herb - 4, G + 1, 9, 1, '#c8744a');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const off = left(st, 'dark'); const storm = f % 170 < 3;
    if (storm) { ctx.globalAlpha = 0.25; rect(ctx, 0, 0, W, G, '#c8d0f0'); ctx.globalAlpha = 1; }
    g.windows.forEach(([x, y], k) => { const lit = !off && (k * 7) % 5 !== 1 && (f + k * 31) % 230 > 5; rect(ctx, x, y, 3, 6, lit ? '#f2b84a' : '#0c0b14'); if (lit) rect(ctx, x + 1, y, 1, 6, '#a86a2a'); if (off && f % 12 < 9 && k % 2) { px(ctx, x, y + 2, '#e83a34'); px(ctx, x + 2, y + 2, '#e83a34'); } });
    const door = left(st, 'door'); const o = Math.min(4, door ? Math.min(90 - door, door) / 4 : 0); rect(ctx, g.c - 3, G - 13, 8, 13, door ? '#f2c86a' : '#5a3424'); if (!door) { rect(ctx, g.c + 1, G - 13, 1, 13, '#2c1810'); px(ctx, g.c, G - 6, '#f2c14e'); } else { rect(ctx, g.c - 3, G - 13, 4 - o, 13, '#5a3424'); rect(ctx, g.c + 1 + o, G - 13, 4 - o, 13, '#5a3424'); if (door > 20 && door < 70) shambler(ctx, g.c - 1, G, f, '#2c1c1c'); }
    const run = left(st, 'run'); g.zx = ((g.zx ?? 20) + (run ? 1.6 : 0.16)) % (W + 80); [[0, '#5a6a52'], [23, '#6a4a4a'], [37, '#4a5468']].forEach(([d, c], k) => shambler(ctx, g.zx - 40 + d, G + 5 + k * 3, f + k * 5, c));
    const heal = left(st, 'heal'); const h = g.herb; for (const [a, b] of [[-4, -4], [-2, -7], [0, -9], [2, -7], [4, -4], [0, -5]]) { rect(ctx, h + a - 1, G + b + 1, 3, 2, '#3f9a4a'); px(ctx, h + a, G + b, '#8ae07a'); } if (heal) for (let k = 0; k < 9; k += 1) { const y = G - 8 - ((f + k * 5) % 24); px(ctx, h - 8 + ((k * 7) % 17), y, '#a8ffa0'); rect(ctx, h - 9 + ((k * 7) % 17), y + 1, 3, 1, '#5ad06a'); }
    // Two of the team, with a flashlight.
    const t = fr(W, 0.72); for (let k = 0; k < 34; k += 1) for (let y = 0; y < 2 + k / 4; y += 1) if ((k + y + Math.floor(f / 3)) % 3 === 0) px(ctx, t - 4 - k, G + 1 + y - k / 9, '#c8b878'); person(ctx, t, G + 7, { hair: '#6a4428', skin: '#e8b890', top: '#3a5a8a', legs: '#24304a' }, f); person(ctx, t + 11, G + 8, { hair: '#2c2420', skin: '#e0b088', top: '#4a6a4a', legs: '#2c342c' }, f);
    const fly = left(st, 'crow'); for (let k = 0; k < 4; k += 1) { const x = g.c + 72 + k * 9; if (!fly) { rect(ctx, x, G - 12, 3, 2, '#050409'); px(ctx, x + 3, G - 12 + ((f + k * 9) % 40 < 4), '#8a7a4a'); } else { const q = 90 - fly; const y = G - 12 - q * (0.7 + k * 0.12); const s = (f + k) % 4 < 2 ? -1 : 1; rect(ctx, x + q * 0.8, y, 3, 1, '#050409'); px(ctx, x + q * 0.8 - 1, y + s, '#050409'); px(ctx, x + q * 0.8 + 3, y + s, '#050409'); } }
    for (let x = 0; x < W; x += 2) if ((x * 13 + Math.floor(f / 2)) % 17 < 5) px(ctx, x, G + 3 + ((x * 7) % 9), '#4a4a5c');
  },
  eggs: [
    egg('הדלת', (g) => [g.c - 6, g.G - 17, 14, 18], 'door', 90, 'הדלת נפתחת לאט, כי מאחוריה עוד טוענים את החדר.'),
    egg('החלונות', (g) => [g.c - 40, g.G - 48, 80, 26], 'dark', 60, 'מישהו כיבה את האור. מישהו שלא גר כאן.'),
    egg('העציץ', (g) => [g.herb - 8, g.G - 12, 17, 20], 'heal', 60, 'צמח ירוק. לערבב עם אדום, ולא לשאול איך זה עובד.'),
    egg('העורבים', (g) => [g.c + 68, g.G - 18, 42, 14], 'crow', 90, 'שישה עורבים יושבים בשקט. ארבעה. עכשיו אפס.'),
  ],
};
export function mansionCard(ctx, W, H, f) {
  const G = H - 7; skyZones(ctx, W, G + 1, [sky(0, '#07060f', '#1c1430', '#4a2a38')]); circle(ctx, W * 0.82, 10, 6, '#e8dcc0'); circle(ctx, W * 0.82 - 2, 8, 1, '#cfc0a0'); scatter(8, Math.round(W / 8), (a, b) => pine(ctx, Math.round(a * W), G, 9 + b * 10, '#0c0b15'));
  const c = Math.round(W * 0.42); mansion(ctx, c, G, 0.75).forEach(([x, y], k) => rect(ctx, x, y, 2, 3, (k * 7) % 5 !== 1 && (f + k * 31) % 190 > 5 ? '#f2b84a' : '#0c0b14')); rect(ctx, c - 1, G - 7, 4, 7, '#6a3c28'); rect(ctx, 0, G, W, H, '#161a1c'); rect(ctx, 0, G, W, 1, '#3a4a3a'); shambler(ctx, ((f * 0.2) % (W + 20)) - 10, G + 5, f); shambler(ctx, ((f * 0.2 + W * 0.45) % (W + 20)) - 10, G + 4, f + 4, '#6a4a4a');
}

// ---------------------------------------------------------------------------
// The ring
// ---------------------------------------------------------------------------
function jeep(ctx, x, y, f) { rect(ctx, x, y - 6, 20, 4, '#6a7a4a'); rect(ctx, x + 14, y - 7, 6, 2, '#7c8c58'); rect(ctx, x + 9, y - 10, 1, 4, '#4a5638'); rect(ctx, x + 9, y - 10, 5, 1, '#4a5638'); rect(ctx, x + 1, y - 9, 2, 3, '#3a4430'); rect(ctx, x - 1, y - 11, 6, 2, '#5a6070'); rect(ctx, x + 6, y - 9, 3, 3, '#4a7a4a'); px(ctx, x + 8, y - 8, '#f2a93a'); for (const q of [4, 16]) { circle(ctx, x + q, y - 2, 2, '#1c1c22'); px(ctx, x + q + (f % 2), y - 2, '#7a808c'); } px(ctx, x + 20, y - 5, '#fff1b0'); }
function dropship(ctx, x, y, f) { for (const s of [-1, 1]) for (let k = 0; k < 22; k += 1) rect(ctx, x + k, y + s * (3 + Math.round(Math.sin((k / 22) * Math.PI) * 2)) - 1, 1, 3, k % 6 ? '#6a3fa0' : '#8a5ac8'); circle(ctx, x + 22, y, 4, '#5a2f8a'); circle(ctx, x + 23, y - 1, 1, '#c8a0ff'); if (f % 6 < 3) rect(ctx, x - 2, y - 1, 3, 2, '#7af0ff'); }
function tower(ctx, x, G, h) { for (let k = 0; k < h; k += 1) { const w = 3 + (k / h) * 7; rect(ctx, x - w, G - h + k, w * 2, 1, k % 9 === 8 ? '#4a5a68' : '#7c8c98'); rect(ctx, x + w - 3, G - h + k, 3, 1, '#56646f'); } rect(ctx, x - 9, G - h * 0.55, 18, 3, '#93a4b0'); rect(ctx, x - 1, G - h + 4, 2, h - 8, '#7af0ff'); for (const s of [-1, 1]) for (let k = 0; k < 9; k += 1) rect(ctx, x + s * (4 + Math.floor(k / 3)) - 1, G - h - 9 + k, 2, 1, '#93a4b0'); }
function walker(ctx, x, G, f) { const s = f % 6 < 3; rect(ctx, x, G - 6, 4, 4, '#c87a3a'); circle(ctx, x + 1, G - 8, 1, '#5a4a6a'); for (let k = 0; k < 4; k += 1) rect(ctx, x + 4 + (k > 1 ? 1 : 0), G - 9 + k, 2 + (k < 2 ? 0 : 1), 1, '#e8984a'); px(ctx, x, G - 8, '#ffe08a'); rect(ctx, x + (s ? 0 : 1), G - 2, 1, 2, '#5a4a6a'); rect(ctx, x + (s ? 3 : 2), G - 2, 1, 2, '#5a4a6a'); }
export const RING_SCENE = {
  place: 'טבעת שלמה תלויה בשמיים', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 17); skyZones(ctx, W, G + 1, [sky(0, '#0c1c3a', '#2a6a9a', '#a8dcd8'), sky(0.65, '#101a3a', '#3a7aa8', '#f0e4b8')], 0.35); stars(ctx, 0, W, 26, 14, Math.round(W / 10));
    circle(ctx, fr(W, 0.16), 24, 13, '#3a5a8a'); circle(ctx, fr(W, 0.16) - 3, 21, 9, '#5a84b0'); rect(ctx, fr(W, 0.16) - 11, 25, 17, 1, '#86aacb');
    g.r = [fr(W, 0.52), G + 8, W * 0.43, G + 2]; haloArc(ctx, W, ...g.r); cloud(ctx, fr(W, 0.32), 42, 4, '#dcf0ee'); cloud(ctx, fr(W, 0.72), 36, 5, '#e8f4ec');
    ridge(ctx, 0, W, G - 14, 7, 0.035, 2, '#4a8a8a', G + 1); ridge(ctx, 0, W, G - 6, 5, 0.06, 0.4, '#2f6a58', G + 1);
    g.t = fr(W, 0.76); g.th = 46; tower(ctx, g.t, G, g.th); const c = (g.cliff = fr(W, 0.08)); for (let k = 0; k < 42; k += 1) { const w = 22 + Math.round(Math.sin(k * 0.6) * 2 + k * 0.25); rect(ctx, c - w, G - 42 + k, w * 2, 1, k % 6 === 5 ? '#4a4a52' : '#6a6a70'); } rect(ctx, c - 24, G - 44, 48, 3, '#6ab04a');
    scatter(41, 9, (a, b) => pine(ctx, Math.round(W * (0.24 + a * 0.4)), G + 1, 9 + b * 12, '#1f4a38')); groundZones(ctx, W, G, H, [at('#8ad06a', '#3f8a48', '#56a254')]); rect(ctx, 0, G + 8, W, 3, '#b8a070'); rect(ctx, 0, G + 8, W, 1, '#d8c490');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; for (let k = 0; k < 40; k += 1) for (let q = 0; q < 6; q += 1) px(ctx, g.cliff + 4 + q, G - 41 + k, (k * 3 + q * 5 - f * 2 + 9000) % 7 < 3 ? '#ffffff' : '#a8dcec'); for (let k = 0; k < 8; k += 1) px(ctx, g.cliff + ((k * 5 + f) % 14), G - 1 - ((k + f) % 4), '#ffffff');
    const fire = left(st, 'ring'); const [cx, hy, rx, ry] = g.r; const spot = (a, c, n = 1) => rect(ctx, cx + Math.cos(a) * rx, hy + Math.sin(a) * ry + 1, 2, n, c); if (fire) { for (let a = Math.PI; a < Math.PI * 2; a += 0.012) { const y = hy + Math.sin(a) * ry; if (y > 0 && y < G - 12) spot(a, (Math.floor(a * 60) + f) % 5 < 3 ? '#ffffff' : '#7af0ff', 3); } glow(ctx, cx, 30, Math.min(34, 80 - fire), '#c8f8ff', 0.5); } else spot(Math.PI + ((f / 260) % 1) * Math.PI, '#ffffff');
    const beam = left(st, 'beam'); if (beam || f % 130 < 12) { rect(ctx, g.t - 1, 0, 3, G - g.th - 4, beam && f % 4 < 2 ? '#ffffff' : '#7af0ff'); if (beam) for (const q of [-4, 5]) rect(ctx, g.t + q, 0, 1, G - g.th - 6, '#3aa8c8'); } circle(ctx, g.t, G - g.th - 5, 2, '#c8ffff');
    dropship(ctx, ((f * 0.5) % (W + 80)) - 40, 17 + Math.round(Math.sin(f / 14) * 2), f);
    const leap = left(st, 'jeep'); const x = W + 20 - ((f * 1.3) % (W + 70)); const y = G + 10 - (leap ? Math.round(Math.sin(((50 - leap) / 50) * Math.PI) * 26) : (Math.floor(x / 9) % 2)); jeep(ctx, W - 20 - x, y, f); if (!leap) for (let k = 0; k < 4; k += 1) px(ctx, W - 23 - x - k * 2, G + 8 - ((f + k) % 3), '#d8c490');
    const flee = left(st, 'flee'); const w = fr(W, 0.55); for (let k = 0; k < 3; k += 1) { const d = flee ? (70 - flee) * (1.1 + k * 0.2) : 0; walker(ctx, w + k * 9 + d, G + 5 - (flee && (f + k) % 6 < 3 ? 1 : 0), flee ? f + k * 2 : k); if (flee) { px(ctx, w + k * 9 + d + 1, G - 8, '#ffffff'); } }
    person(ctx, fr(W, 0.42), G + 6, { hair: '#4a7a4a', skin: '#f2a93a', top: '#4a7a4a', legs: '#3a5c3a' }, f); px(ctx, fr(W, 0.42) + 1, G - 3, '#4a7a4a');
  },
  eggs: [
    egg('הטבעת', (g, W) => [g.r[0] - 34, 0, 68, 20], 'ring', 80, 'הטבעת נדלקת. זה יפה, וזה רע מאוד.'),
    egg('המגדל', (g) => [g.t - 11, g.G - g.th - 10, 22, g.th + 8], 'beam', 80, 'בן מאה אלף שנה, ועדיין עובד בלי עדכון גרסה.'),
    egg('הדרך', (g, W) => [fr(W, 0.18), g.G + 5, fr(W, 0.2), 10], 'jeep', 50, 'הנהיגה מצוינת. כל השאר אשמת הכביש.'),
    egg('הקטנים', (g, W) => [fr(W, 0.55) - 3, g.G - 7, 32, 14], 'flee', 70, 'הם ראו את החייל הירוק. הישיבה הסתיימה.'),
  ],
};
export function ringCard(ctx, W, H, f) {
  const G = H - 8; skyZones(ctx, W, G + 1, [sky(0, '#0c1c3a', '#2a6a9a', '#a8dcd8')]); haloArc(ctx, W, Math.round(W * 0.6), G + 4, W * 0.34, G); ridge(ctx, 0, W, G - 5, 3, 0.08, 1, '#2f6a58', G + 1); const t = Math.round(W * 0.2); tower(ctx, t, G, 20); if (f % 60 < 24) rect(ctx, t, 0, 1, G - 24, '#7af0ff'); rect(ctx, 0, G, W, H, '#3f8a48'); rect(ctx, 0, G, W, 1, '#8ad06a'); rect(ctx, 0, G + 4, W, 2, '#b8a070'); dropship(ctx, ((f * 0.4 + 20) % (W + 60)) - 30, 9, f); jeep(ctx, ((f * 0.9) % (W + 50)) - 25, G + 5 - (f % 12 < 6 ? 1 : 0), f); walker(ctx, Math.round(W * 0.82), G + 2, 0);
}

// ---------------------------------------------------------------------------
// Between the stars
// ---------------------------------------------------------------------------
function relay(ctx, x, y, f, s = 1, hot = false) { // two long arms around a spinning core
  for (let k = 0; k < 46 * s; k += 1) { const u = k / (46 * s); const h = Math.max(1, Math.round((1 - u) * 6 * s)); const gap = Math.round((3 + Math.sin(u * Math.PI) * 3) * s); for (const q of [-1, 1]) { rect(ctx, x + k, y + (q < 0 ? -gap - h : gap), 1, h, k % 8 === 7 ? '#5a6478' : '#8c98ac'); px(ctx, x + k, y + (q < 0 ? -gap : gap), '#4ab8ff'); } }
  circle(ctx, x - 5 * s, y, Math.round(9 * s), '#6c788c'); circle(ctx, x - 5 * s, y, Math.round(6 * s), '#141828'); const r = Math.round(4 * s); glow(ctx, x - 5 * s, y, hot ? r + 8 : r + 4, '#4ab8ff', 1); circle(ctx, x - 5 * s, y, Math.max(1, r - 1), '#c8f0ff'); ring(ctx, x - 5 * s, y, r + 2, Math.max(1, Math.abs(Math.sin(f / 7)) * (r + 2)), '#ffffff', 0.2); ring(ctx, x - 5 * s, y, Math.max(1, Math.abs(Math.cos(f / 9)) * (r + 2)), r + 2, '#7ad0ff', 0.2);
}
function frigate(ctx, x, y, f) { for (let k = 0; k < 24; k += 1) { const h = k < 4 ? 2 : k > 18 ? 1 : 2 + (k < 14 ? 1 : 0); rect(ctx, x + k, y - h, 1, h * 2, k > 6 && k < 16 ? '#e4e8f0' : '#aab4c4'); } rect(ctx, x + 7, y - 1, 11, 1, '#d8483a'); for (const s of [-1, 1]) { rect(ctx, x + 1, y + s * 5 - 1, 8, 2, '#5a6478'); rect(ctx, x - 1 - (f % 3), y + s * 5 - 1, 2 + (f % 3), 2, '#5ac8ff'); rect(ctx, x + 4, y + (s < 0 ? -4 : 2), 3, 3, '#8c98ac'); } px(ctx, x + 21, y - 1, '#7af0ff'); }
function station(ctx, x, y, open, f) { ring(ctx, x, y, 9, 9, '#c8d0e0', 0.05); ring(ctx, x, y, 8, 8, '#8c98ac', 0.05); for (let k = 0; k < 5; k += 1) { const a = -Math.PI / 2 + (k * Math.PI * 2) / 5 + f / 900; for (let q = 0; q < 24; q += 1) { const r = 10 + q * open; const w = q < 4 || q > 19 ? 1 : 2; circle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, w, '#7c88a0'); if (q % 3 === 0) px(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, (q + k) % 2 ? '#ffe0a0' : '#c8e4ff'); } } circle(ctx, x, y, 2, '#ffffff'); }
function leviathan(ctx, x, y, f) { for (let k = 0; k < 34; k += 1) { const w = Math.round(Math.sin(((k + 3) / 40) * Math.PI) * 9); rect(ctx, x - w, y - 34 + k, w * 2 + 1, 1, k % 7 === 6 ? '#24202e' : '#14121c'); } for (let a = 0; a < 6; a += 1) for (let k = 0; k < 22; k += 1) circle(ctx, x - 13 + a * 5 + Math.sin(k / 6 + f / 12 + a) * (k / 5), y + k, k < 14 ? 1 : 0, '#14121c'); rect(ctx, x - 2, y - 7, 5, 4, f % 8 < 5 ? '#ff4a3a' : '#a8241c'); for (const q of [-6, 6]) px(ctx, x + q, y - 14, '#ff4a3a'); }
export const GALAXY_SCENE = {
  place: 'תחנת חלל ענקית, וכל הגזעים בתור', h: 108,
  bg(ctx, W, H, g) {
    g.G = H - 8; skyZones(ctx, W, H, [sky(0, '#04061a', '#0c1236', '#1c2a5c'), sky(0.45, '#080618', '#2a1640', '#7a2c4c'), sky(0.8, '#04061a', '#0c1838', '#1c4a6c')], 0.3); stars(ctx, 0, W, H, 88, Math.round(W * 0.6));
    scatter(52, 40, (a, b, c) => glow(ctx, Math.round(W * (0.36 + a * 0.4)), Math.round(60 + (b - 0.5) * 60 - (a - 0.5) * 34), 5 + Math.round(c * 9), c > 0.5 ? '#a83c54' : '#5a2c6c', 0.35));
    const c = fr(W, 0.16); circle(ctx, c, H + 46, 78, '#2a5a8a'); circle(ctx, c + 5, H + 51, 76, '#1c3c66'); scatter(12, 26, (a, b) => { const x = c + (a - 0.5) * 120; const top = H + 46 - Math.sqrt(Math.max(0, 76 ** 2 - (x - c) ** 2)); if (top + b * 20 < H) rect(ctx, x, top + 2 + b * 18, 5 + b * 8, 1, b > 0.5 ? '#5aa06a' : '#7ab4d8'); }); ring(ctx, c, H + 46, 79, 79, '#8ad0f4', 0.004);
    circle(ctx, fr(W, 0.62), 20, 5, '#c89a6a'); circle(ctx, fr(W, 0.62) + 1, 21, 4, '#8a5a44');
  },
  fx(ctx, W, H, f, g, st) {
    g.s = [fr(W, 0.86), 54]; const shut = left(st, 'shut'); const open = shut ? 0.35 + Math.min(1, Math.abs(45 - shut) / 40) * 0.65 : 1; station(ctx, g.s[0], g.s[1], open, f);
    g.r = [fr(W, 0.44), 66]; const jump = left(st, 'jump'); relay(ctx, g.r[0], g.r[1], f, 1, jump > 0);
    if (jump) { const q = 60 - jump; if (q < 24) frigate(ctx, g.r[0] - 60 + q * 2, g.r[1] - Math.max(0, 16 - q), f); else { rect(ctx, g.r[0] - 6, g.r[1] - 1, Math.min(W, (q - 24) * 40), 2, '#c8f0ff'); rect(ctx, g.r[0] - 6, g.r[1], Math.min(W, (q - 24) * 40), 1, '#ffffff'); if (q < 34) burst(ctx, g.r[0] - 5, g.r[1], q - 18, '#7ad0ff'); } } else frigate(ctx, ((f * 0.7) % (W + 80)) - 40, 30 + Math.round(Math.sin(f / 25) * 5), f);
    const dark = left(st, 'dark'); g.dx = fr(W, 0.28); if (dark) { const y = Math.min(1, (120 - dark) / 40, dark / 25); leviathan(ctx, g.dx, 4 + y * 40, f); if (dark % 30 < 8 && dark > 25) rect(ctx, g.dx, 4 + y * 40 - 4, 2, H, dark % 4 < 2 ? '#ff6a5a' : '#ffd0c0'); } else { px(ctx, g.dx, 14, f % 20 < 10 ? '#ff4a3a' : '#5a1c1c'); px(ctx, g.dx + 1, 14, '#2c1420'); }
    for (let k = 0; k < 7; k += 1) { const a = f / (60 + k * 9) + k; const x = g.s[0] + Math.cos(a) * (32 + k * 2); const y = g.s[1] + Math.sin(a) * (12 + k); px(ctx, x, y, k % 2 ? '#ffe0a0' : '#7af0ff'); }
    const dance = left(st, 'dance'); const b = fr(W, 0.62); if (dance) { rect(ctx, b - 14, H - 7, 34, 2, '#4ab8ff'); for (let k = 0; k < 3; k += 1) person(ctx, b - 11 + k * 10 + (f % 8 < 4 ? k - 1 : 1 - k), H - 7 - (f % 4 < 2 ? 1 : 0), { hair: ['#2c2420', '#5a7ac8', '#a88a6a'][k], skin: ['#e0b088', '#7a9ae0', '#c8a078'][k], top: ['#1c1c24', '#4a3a7a', '#2c4a8a'][k], legs: '#1c1c24' }, f); if (dance % 20 < 14) circle(ctx, b + 2, H - 27, 3, ['#ff6ad0', '#7af0ff', '#ffe04a'][Math.floor(f / 5) % 3]); } else { rect(ctx, b - 14, H - 7, 34, 2, '#2c3a5c'); for (let q = 0; q < 6; q += 1) px(ctx, b - 12 + q * 6, H - 6, (Math.floor(f / 5) + q) % 6 === 0 ? '#7af0ff' : '#5a6478'); }
  },
  eggs: [
    egg('השער', (g, W) => [fr(W, 0.44) - 16, 52, 62, 28], 'jump', 60, 'קפיצה בין כוכבים, בלי תור ובלי דרכון.'),
    egg('התחנה', (g, W) => [fr(W, 0.86) - 26, 28, 52, 52], 'shut', 90, 'הזרועות נסגרות. המעלית עדיין באמצע הדרך.'),
    egg('הנקודה האדומה', (g, W) => [fr(W, 0.28) - 8, 6, 17, 17], 'dark', 120, 'הם מגיעים כל חמישים אלף שנה. תמיד באמצע משהו.'),
    egg('הרחבה', (g, W) => [fr(W, 0.62) - 15, 88, 36, 20], 'dance', 90, 'המפקד מציל גלקסיות. לרקוד הוא לא למד.'),
  ],
};
export function galaxyCard(ctx, W, H, f) {
  skyZones(ctx, W, H, [sky(0, '#04061a', '#1a1640', '#7a2c4c')]); stars(ctx, 0, W, H, 21, Math.round(W * 0.5)); circle(ctx, W * 0.88, H + 9, 20, '#2a5a8a'); circle(ctx, W * 0.88 + 2, H + 11, 19, '#1c3c66'); relay(ctx, Math.round(W * 0.42), Math.round(H * 0.58), f, 0.8, f % 120 > 104); if (f % 120 > 104) rect(ctx, W * 0.42 - 4, H * 0.58, (f % 120 - 104) * 14, 1, '#ffffff'); else frigate(ctx, ((f % 120) / 104) * W * 0.38 - 26, Math.round(10 + ((f % 120) / 104) * (H * 0.58 - 10)), f);
}

// ---------------------------------------------------------------------------
// The forest
// ---------------------------------------------------------------------------
function bigTree(ctx, x, G, s, f = 0) { rect(ctx, x - 5 * s, G - 30 * s, 10 * s, 31 * s, '#6a4a34'); rect(ctx, x + 1 * s, G - 30 * s, 4 * s, 31 * s, '#543a2a'); for (let k = 0; k < 7; k += 1) { rect(ctx, x - (5 + k) * s, G - (6 - k) * s, 2 * s, (7 - k) * s, '#6a4a34'); rect(ctx, x + (4 + k) * s, G - (6 - k) * s, 2 * s, (7 - k) * s, '#543a2a'); } const w = Math.round(Math.sin(f / 18)); [[-17, -34, 11, 0], [17, -33, 11, 0], [0, -46, 15, 0], [-9, -40, 12, 1], [11, -43, 12, 1], [0, -34, 12, 0], [-14, -44, 7, 2], [5, -53, 7, 2]].forEach(([a, b, r, c]) => circle(ctx, x + a * s + w, G + b * s, Math.round(r * s), ['#2f7a44', '#3f9450', '#6abf5a'][c])); }
/** A round moss-green forest spirit, asleep most of the day. */
function spirit(ctx, x, G, f, awake) { const b = Math.round(Math.sin(f / 12)); for (let k = 0; k < 17; k += 1) { const w = Math.round(Math.sqrt(1 - ((k - 11) / 12) ** 2) * 11) + (k > 8 ? b : 0); rect(ctx, x - w, G - 18 + k, w * 2 + 1, 1, '#8cae68'); rect(ctx, x + w - 1, G - 18 + k, 2, 1, '#6a8a4c'); } for (let k = 0; k < 9; k += 1) { const w = Math.round(Math.sqrt(1 - ((k - 5) / 6) ** 2) * 7); rect(ctx, x - w, G - 10 + k, w * 2 + 1, 1, '#d8e0a8'); } for (const s of [-1, 1]) { rect(ctx, x + s * 5, G - 21, 1, 5, '#7a5a3c'); px(ctx, x + s * 6, G - 22, '#7a5a3c'); px(ctx, x + s * 7, G - 23, '#7a5a3c'); px(ctx, x + s * 4, G - 22, '#7a5a3c'); px(ctx, x + s * 8, G - 21, '#7a5a3c'); px(ctx, x + s * 7, G - 21, '#7a5a3c'); rect(ctx, x + s * 8 - 1, G - 25, 2, 2, '#a8e06a'); px(ctx, x + s * 9, G - 22, '#a8e06a'); px(ctx, x + s * 3, G - 23, '#a8e06a'); if (awake) { rect(ctx, x + s * 4 - 1, G - 16, 3, 3, '#ffffff'); px(ctx, x + s * 4, G - 15, '#1c241c'); } else rect(ctx, x + s * 4 - 1, G - 14, 3, 1, '#2c3c24'); } rect(ctx, x - 1, G - 13, 3, 1, '#2c3c24'); if (awake) rect(ctx, x - 3, G - 11, 7, 2, '#ffffff'); }
function puff(ctx, x, y, f) { circle(ctx, x, y, 2, '#14121a'); px(ctx, x - 3, y + (f % 4 < 2 ? 1 : -1), '#14121a'); px(ctx, x + 3, y + (f % 4 < 2 ? -1 : 1), '#14121a'); px(ctx, x - 1, y, '#ffffff'); px(ctx, x + 1, y, '#ffffff'); }
function isle(ctx, x, y, f) { const b = Math.round(Math.sin(f / 20)); for (let k = 0; k < 13; k += 1) rect(ctx, x - 17 + k, y + k + b, 34 - k * 2 + (k % 3), 1, k % 4 === 3 ? '#6a6458' : '#8c8474'); rect(ctx, x - 18, y - 2 + b, 37, 3, '#7ac85a'); rect(ctx, x - 10, y - 9 + b, 7, 7, '#c8c0a8'); rect(ctx, x + 5, y - 12 + b, 6, 10, '#c8c0a8'); circle(ctx, x - 1, y - 9 + b, 6, '#4a9a50'); circle(ctx, x + 2, y - 12 + b, 4, '#6abf5a'); for (let k = 0; k < 3; k += 1) rect(ctx, x - 8 + k * 8, y + 13 + b - k, 1, 4 + ((k * 3) % 5), '#5a7a4a'); }
function seaplane(ctx, x, y, f) { rect(ctx, x, y, 17, 3, '#d8483a'); rect(ctx, x + 13, y + 1, 6, 2, '#e8705a'); rect(ctx, x + 4, y - 4, 11, 1, '#e8705a'); rect(ctx, x + 8, y - 3, 1, 3, '#7a4034'); rect(ctx, x - 1, y - 3, 2, 4, '#b8382c'); rect(ctx, x + 5, y + 4, 8, 1, '#f4ecdc'); px(ctx, x + 10, y - 1, '#f0bc94'); rect(ctx, x + 6, y - 6 + (f % 2), 1, 3, '#f4ecdc'); }
export const FOREST_SCENE = {
  place: 'שביל ביער, ועץ גדול מאוד', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 18); skyZones(ctx, W, G + 1, [sky(0, '#3a8ad0', '#8accec', '#e8f4dc'), sky(0.7, '#4a94d8', '#a8d8ec', '#fbe8c0')], 0.3); for (const [x, y, r] of [[0.3, 30, 7], [0.36, 24, 9], [0.42, 31, 7], [0.87, 40, 6], [0.92, 35, 7]]) cloud(ctx, fr(W, x), y, r, '#ffffff', '#d8ecf4');
    ridge(ctx, 0, W, G - 22, 7, 0.03, 1, '#7ab8a0', G + 1); ridge(ctx, 0, W, G - 11, 6, 0.045, 3, '#5aa464', G + 1); g.sea = fr(W, 0.6); rect(ctx, g.sea, G - 12, W, 13, '#5ab0cc');
    groundZones(ctx, W, G, H, [at('#a8dc6a', '#5aa84a', '#78c058')]); for (let y = G; y < H; y += 1) rect(ctx, fr(W, 0.3) + (y - G) * 1.5, y, 13 + (y - G), 1, '#d8c08c');
    g.tree = fr(W, 0.18); bigTree(ctx, g.tree, G + 2, 1.35); scatter(71, 26, (a, b) => { const x = Math.round(a * W); px(ctx, x, G + 3 + b * 13, b > 0.5 ? '#ffffff' : '#f2a0b8'); px(ctx, x + 1, G + 4 + b * 13, '#f2d86a'); });
    const h = (g.house = fr(W, 0.48)); rect(ctx, h - 13, G - 14, 27, 15, '#f4e8d0'); for (let k = 0; k < 9; k += 1) rect(ctx, h - 17 + k, G - 14 - k, 35 - k * 2, 1, k % 3 ? '#c86a4a' : '#a8543a'); rect(ctx, h - 3, G - 9, 6, 10, '#7a5034'); rect(ctx, h + 6, G - 9, 5, 5, '#8accec'); rect(ctx, h - 11, G - 9, 5, 5, '#8accec');
    const s = (g.stop = fr(W, 0.4)); rect(ctx, s, G - 13, 1, 16, '#5a4a3a'); circle(ctx, s, G - 14, 3, '#e8705a'); rect(ctx, s - 2, G - 15, 5, 1, '#ffffff');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; isle(ctx, fr(W, 0.7), 24, f); const rise = left(st, 'rise'); if (rise) for (let k = 0; k < 20; k += 1) px(ctx, fr(W, 0.7) - 18 + ((k * 11) % 37), 42 + ((k * 7 + f) % 26), k % 2 ? '#7af0c8' : '#ffffff');
    // A train on the water: rails just under the surface.
    for (let q = 0; q < 9; q += 3) for (let x = g.sea + ((q * 7 + Math.floor(f / 5)) % 13); x < W; x += 13) rect(ctx, x, G - 10 + q, 4, 1, '#a8dcec'); const tr = left(st, 'train'); g.tx = ((g.tx ?? 0) + (tr ? 2.4 : 0.5)) % (W * 0.4 + 90); const x = W + 20 - g.tx; for (const q of [0, 21]) { const a = x + q; if (a > g.sea - 19) { const w = Math.min(19, a + 19 - g.sea); rect(ctx, a + 19 - w, G - 13, w, 8, '#c8584a'); rect(ctx, a + 19 - w, G - 14, w, 1, '#f0d8a0'); for (let k = 2; k < 17; k += 5) if (a + k > g.sea) rect(ctx, a + k, G - 11, 3, 3, '#ffe8a0'); if (w > 4) rect(ctx, a + 19 - w, G - 4, w, 1, '#8a4a54'); } }
    rect(ctx, g.sea - 1, G - 12, 2, 12, '#5aa464');
    const awake = left(st, 'awake'); const h = g.tree + 24; if (awake && awake % 60 > 30) { const y = Math.round(Math.sin(((awake % 60) - 30) / 30 * Math.PI) * 12); spirit(ctx, h, G + 6 - y, f, true); } else spirit(ctx, h, G + 6, f, awake > 0); if (!awake) { const z = f % 45; if (z < 34) rect(ctx, h + 11 + z / 6, G - 14 - z / 3, 2, 1, '#ffffff'); }
    if (awake) for (let k = 0; k < 9; k += 1) { const x0 = h - 34 + k * 8; const t = Math.min(12, (110 - awake) / 5 - k * 0.6); if (t > 0) { rect(ctx, x0, G + 9 - t, 1, t, '#4a9a50'); if (t > 4) circle(ctx, x0, G + 8 - t, t > 8 ? 2 : 1, '#8ade6a'); } }
    const p = left(st, 'puffs'); for (let k = 0; k < 6; k += 1) { const d = p ? (80 - p) * (0.5 + (k % 3) * 0.3) : 0; puff(ctx, g.house - 24 + k * 10 + (k % 2 ? d : -d), G + 6 + (k % 3) - (p ? Math.abs(Math.sin((f + k * 3) / 4) * 7) : (f + k * 13) % 50 < 4 ? 1 : 0), f + k); }
    const k = left(st, 'plane'); const px0 = ((f * 0.9) % (W + 60)) - 30; const py = 46 + Math.sin(f / 16) * 5; if (k) { const a = ((70 - k) / 70) * Math.PI * 2; seaplane(ctx, fr(W, 0.52) + Math.sin(a) * 26, 38 - Math.cos(a) * 16 + 16, f); } else seaplane(ctx, px0, py, f);
    person(ctx, g.stop - 9, G + 4, { hair: '#5a3424', skin: '#f0bc94', top: '#f2d86a', legs: '#5a6a9a' }, f); person(ctx, g.stop - 15, G + 5, { hair: '#8a4a34', skin: '#f0bc94', top: '#f2a0b8', legs: '#b86a7a' }, f);
    for (let q = 0; q < 6; q += 1) px(ctx, (f * 0.5 + q * 61) % W, 40 + ((q * 17 + f * 0.3) % 50), '#c8f08a');
  },
  eggs: [
    egg('רוח היער', (g) => [g.tree + 11, g.G - 19, 27, 26], 'awake', 110, 'התעורר, מתח את הבטן והצמיח יער. רגיל.'),
    egg('הבית', (g) => [g.house - 17, g.G - 24, 36, 33], 'puffs', 80, 'גושי אבק עם עיניים. לא מנקים אותם, הם שכרו חדר.'),
    egg('הרכבת', (g, W) => [g.sea, g.G - 15, W - g.sea, 14], 'train', 90, 'כרטיס בכיוון אחד בלבד. פעם היו גם חזרות.'),
    egg('המטוס', (g, W) => [fr(W, 0.4), 36, fr(W, 0.2), 22], 'plane', 70, 'הטייס לא מדבר על זה, אבל כן, זה היה בשביל הרושם.'),
  ],
};
export function forestCard(ctx, W, H, f) {
  const G = H - 8; skyZones(ctx, W, G + 1, [sky(0, '#3a8ad0', '#8accec', '#e8f4dc')]); cloud(ctx, (f * 0.12 + W * 0.7) % (W + 30) - 15, 9, 4, '#ffffff'); ridge(ctx, 0, W, G - 6, 3, 0.07, 1, '#5aa464', G + 1); rect(ctx, 0, G, W, H, '#5aa84a'); rect(ctx, 0, G, W, 1, '#a8dc6a'); bigTree(ctx, Math.round(W * 0.24), G + 1, 0.62, f); spirit(ctx, Math.round(W * 0.56), G + 5, f, f % 110 > 80); for (let k = 0; k < 3; k += 1) puff(ctx, Math.round(W * 0.78) + k * 8, G + 3 - ((f + k * 7) % 24 < 4 ? 2 : 0), f + k); seaplane(ctx, ((f * 0.7) % (W + 50)) - 25, 12 + Math.sin(f / 12) * 2, f);
}

// ---------------------------------------------------------------------------
// The rooftops
// ---------------------------------------------------------------------------
function hooded(ctx, x, G, f, arms = 0) { rect(ctx, x, G - 7, 5, 5, '#f0ece0'); rect(ctx, x, G - 11, 5, 4, '#ffffff'); rect(ctx, x + 2, G - 9, 3, 2, '#c89a78'); rect(ctx, x + 2, G - 10, 3, 1, '#8a8478'); px(ctx, x + 5, G - 10, '#ffffff'); rect(ctx, x, G - 5, 5, 1, '#b8302c'); rect(ctx, x - 1 - (f % 8 < 4 ? 1 : 0), G - 5, 1, 4, '#b8302c'); rect(ctx, x, G - 2, 1, 2, '#6a5040'); rect(ctx, x + 3, G - 2, 1, 2, '#6a5040'); if (arms) { rect(ctx, x - 4, G - 7, 4, 1, '#f0ece0'); rect(ctx, x + 5, G - 7, 4, 1, '#f0ece0'); } }
function eagle(ctx, x, y, f, c = '#5a4030') { const w = [2, 1, 0, -1, -2, -1][Math.floor(f / 3) % 6]; rect(ctx, x - 1, y, 4, 2, c); px(ctx, x + 3, y, '#f4f0e8'); px(ctx, x + 4, y, '#f2c14e'); for (let k = 1; k < 7; k += 1) { const d = y - Math.round((w * k) / 4); px(ctx, x - k, d, c); px(ctx, x + 1 + k, d, c); } }
function hay(ctx, x, G) { rect(ctx, x, G - 5, 22, 4, '#7a5034'); rect(ctx, x, G - 5, 22, 1, '#9a6c48'); circle(ctx, x + 4, G - 1, 2, '#4a3020'); circle(ctx, x + 17, G - 1, 2, '#4a3020'); for (let k = 0; k < 6; k += 1) rect(ctx, x + 1 + k, G - 5 - k, 20 - k * 2, 1, k % 2 ? '#e8c45a' : '#d0a840'); }
function galleon(ctx, x, y, f) { for (let k = 0; k < 7; k += 1) rect(ctx, x + k, y - 7 + k, 36 - k * 2, 1, k === 2 ? '#c89a5a' : '#6a4430'); rect(ctx, x - 2, y - 10, 8, 4, '#7a5034'); for (const [q, h] of [[9, 26], [20, 31], [29, 23]]) { rect(ctx, x + q, y - 7 - h, 1, h, '#4a3020'); for (let j = 0; j < 2; j += 1) { const w = 5 - j; rect(ctx, x + q - w + 1, y - 12 - j * 11, w * 2 + 1, 1, '#4a3020'); rect(ctx, x + q - w + 2 + (f % 20 < 10 ? 1 : 0), y - 20 - j * 10, w * 2 - 1, 8, '#f0e8d4'); } } rect(ctx, x + 21, y - 39, 5, 3, f % 10 < 5 ? '#14121a' : '#24202c'); }
export const ROOFTOPS_SCENE = {
  place: 'קפיצה אחת, ערמת חציר אחת', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 13); const rng = makeRng(1476); skyZones(ctx, W, G + 1, [sky(0, '#4a88b8', '#a8c8c8', '#f4dca0'), sky(0.55, '#5a90b8', '#d8c8b0', '#f8c888'), sky(0.82, '#3a80b0', '#90c8d0', '#f4e4b8')], 0.2); circle(ctx, fr(W, 0.5), 34, 8, '#fff0c0'); cloud(ctx, fr(W, 0.7), 20, 4, '#fbf0dc'); cloud(ctx, fr(W, 0.28), 14, 3, '#f4ecdc');
    // Far away on one side: a desert with a pyramid.
    for (let k = 0; k < 30; k += 1) { rect(ctx, fr(W, 0.06) - k, G - 44 + k, k * 2, 1, '#d8b070'); rect(ctx, fr(W, 0.06), G - 44 + k, k, 1, '#b88c54'); } ridge(ctx, 0, fr(W, 0.18), G - 16, 3, 0.09, 0, '#cfa468', G + 1);
    g.sea = fr(W, 0.8); rect(ctx, g.sea, G - 16, W, 30, '#3a8aa0');
    for (let x = fr(W, 0.13); x < g.sea - 4;) { const w = 11 + Math.floor(rng() * 9); const h = 18 + rng() * 14; block(ctx, x, G, w, h, '#c8a07c', rng, { lights: ['#7a5a48'], chance: 0.6, dx: 4, dy: 6 }); rect(ctx, x - 1, G - h - 2, w + 2, 2, '#a8604a'); x += w; }
    const d = (g.dome = fr(W, 0.52)); rect(ctx, d - 17, G - 36, 35, 37, '#e0c8a4'); dome(ctx, d, 16, G - 36, 23, '#b85a40', '#d87a5a'); for (const q of [-8, 0, 8]) for (let k = 0; k < 21; k += 1) px(ctx, d + Math.round(q * (1 - (k / 24) ** 2)), G - 37 - k, '#f0e4cc'); rect(ctx, d - 2, G - 65, 5, 7, '#f0e4cc'); rect(ctx, d, G - 70, 1, 5, '#f2c14e'); rect(ctx, d - 17, G - 37, 35, 2, '#f0e4cc'); for (const q of [-11, 0, 11]) circle(ctx, d + q, G - 29, 2, '#7a5a48');
    const t = (g.t = fr(W, 0.34)); rect(ctx, t - 7, G - 72, 15, 73, '#d8b890'); rect(ctx, t + 4, G - 72, 4, 73, '#b89470'); for (let y = G - 60; y < G - 6; y += 13) { rect(ctx, t - 2, y, 4, 6, '#6a4c3c'); rect(ctx, t - 7, y + 9, 15, 1, '#f0e0c0'); } for (let q = -8; q < 9; q += 4) rect(ctx, t + q, G - 77, 3, 3, '#d8b890'); rect(ctx, t - 9, G - 74, 19, 3, '#e8d0a8'); rect(ctx, t + 9, G - 73, 9, 1, '#6a4c3c');
    for (let x = fr(W, 0.12); x < g.sea;) { const w = 17 + Math.floor(rng() * 13); const h = 8 + rng() * 9; if (Math.abs(x + w / 2 - t - 27) > 22) { rect(ctx, x, G - h, w, h + 1, '#e8cca4'); for (let k = 0; k < 5; k += 1) rect(ctx, x - 2 + k, G - h - k, w + 4 - k * 2, 1, k % 2 ? '#b85a40' : '#cf6e50'); for (let q = x + 3; q < x + w - 3; q += 6) rect(ctx, q, G - h + 4, 3, 4, '#6a4c3c'); } x += w + 1; }
    groundZones(ctx, W, G, H, [at('#e8c890', '#c8a068', '#d8b47c', 0), at('#d8c4a4', '#a88c70', '#b89c80', 0.14)], 0.04); rect(ctx, g.sea, G, W, H, '#3a8aa0'); rect(ctx, g.sea - 2, G - 2, 4, H, '#8a6c54');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; water(ctx, g.sea + 2, W, G - 14, H, f, '#3a8aa0', '#7ac4cc'); const fire = left(st, 'fire'); const s = g.sea + 7 + Math.round(Math.sin(f / 40) * 3); const y = G + 1 + Math.round(Math.sin(f / 11)); galleon(ctx, s, y, f); if (fire) for (let k = 0; k < 4; k += 1) { const q = 60 - fire - k * 7; if (q > 0 && q < 26) { circle(ctx, s + 6 + k * 7, y - 2 + Math.floor(q / 6), 2 + Math.floor(q / 7), q < 6 ? '#ffe08a' : q < 14 ? '#e8e4dc' : '#b8b4b0'); } }
    const leap = left(st, 'leap'); const c = g.t + 24; hay(ctx, c, G + 5); const x0 = g.t + 13; const y0 = G - 73; if (leap) { const q = 90 - leap; if (q < 8) hooded(ctx, x0, y0, f, 1); else if (q < 34) { const u = (q - 8) / 26; const x = x0 + u * (c + 8 - x0); const yy = y0 - Math.sin(Math.min(1, u * 3) * Math.PI) * 5 + u * u * (G - y0); rect(ctx, x, yy - 5, 5, 6, '#f0ece0'); rect(ctx, x - 4, yy - 3, 13, 1, '#ffffff'); rect(ctx, x + 1, yy + 1, 3, 2, '#ffffff'); rect(ctx, x, yy - 7, 1, 3, '#b8302c'); } else { if (q < 46) for (let k = 0; k < 12; k += 1) px(ctx, c + 2 + ((k * 7) % 19), G - 5 - ((q - 34) * (1 + (k % 3)) * 0.5) + (q - 34) ** 2 * 0.09, '#f2d86a'); if (q > 55) { rect(ctx, c + 9, G - 6, 4, 3, '#ffffff'); px(ctx, c + 11, G - 5, '#c89a78'); } } } else hooded(ctx, x0, y0, f);
    const dive = left(st, 'eagle'); const a = f / 26; if (dive) { const u = (70 - dive) / 70; eagle(ctx, fr(W, 0.2) + u * W * 0.6, 16 + Math.sin(u * Math.PI) * 44, dive > 20 && dive < 50 ? 12 : f); } else eagle(ctx, g.t + Math.cos(a) * 30, 13 + Math.sin(a) * 6, f);
    const chase = left(st, 'chase'); g.gx = ((g.gx ?? 0) + (chase ? 1.5 : 0.25)) % (W * 0.4); const b = fr(W, 0.42) + g.gx * 0.9; const guard = { hair: '#9aa0ac', skin: '#e0b088', top: '#a83c34', legs: '#4a4a5a' }; if (chase) hooded(ctx, Math.min(g.sea - 12, b + 20), G + 7, f); for (const q of [0, 9]) if (b + q < g.sea - 6) { person(ctx, b + q, G + 8, guard, f, true); rect(ctx, b + q + 5, G - 8, 1, 15, '#7a5a40'); px(ctx, b + q + 5, G - 9, '#e8ecf4'); }
    for (let k = 0; k < 4; k += 1) { const x = ((f * 0.8 + k * 9) % (W + 60)) - 20; px(ctx, x, 28 + (k % 2) * 3, '#f4f0e8'); px(ctx, x + 1, 27 + (k % 2) * 3 + (f % 6 < 3 ? 0 : 1), '#f4f0e8'); }
  },
  eggs: [
    egg('הדמות על המגדל', (g) => [g.t + 7, g.G - 90, 18, 20], 'leap', 90, 'מאה מטרים, ערמת חציר אחת. הרופאים מבולבלים.'),
    egg('הכיפה', (g) => [g.dome - 17, g.G - 70, 35, 50], 'eagle', 70, 'הנשר רואה הכול. בעיקר איפה החניתם את הסוס.'),
    egg('הרחוב', (g, W) => [fr(W, 0.45), g.G - 6, fr(W, 0.33), 18], 'chase', 80, 'השומרים מחפשים איש בחליפה לבנה עם ברדס. אין סיכוי.'),
    egg('הספינה', (g, W) => [g.sea + 2, g.G - 42, W - g.sea - 2, 48], 'fire', 60, 'ארבעה תותחים, ומקהלה שלמה של מלחים.'),
  ],
};
export function rooftopsCard(ctx, W, H, f) {
  const G = H - 6; const rng = makeRng(5); skyZones(ctx, W, G + 1, [sky(0, '#4a88b8', '#d8c8b0', '#f8c888')]); circle(ctx, W * 0.72, 11, 5, '#fff0c0'); const d = Math.round(W * 0.62); rect(ctx, d - 10, G - 15, 21, 16, '#e0c8a4'); dome(ctx, d, 10, G - 15, 12, '#b85a40', '#d87a5a'); rect(ctx, d - 1, G - 31, 3, 4, '#f0e4cc'); for (let x = 0; x < W;) { const w = 9 + Math.floor(rng() * 8); const h = 5 + rng() * 6; rect(ctx, x, G - h, w, h + 1, '#e8cca4'); for (let k = 0; k < 3; k += 1) rect(ctx, x - 1 + k, G - h - k, w + 2 - k * 2, 1, k % 2 ? '#b85a40' : '#cf6e50'); rect(ctx, x + 3, G - h + 3, 2, 2, '#6a4c3c'); x += w; }
  const t = Math.round(W * 0.2); rect(ctx, t - 4, G - 25, 9, 26, '#d8b890'); rect(ctx, t + 2, G - 25, 3, 26, '#b89470'); rect(ctx, t - 5, G - 26, 17, 2, '#e8d0a8'); rect(ctx, 0, G, W, H, '#a88c70'); rect(ctx, 0, G, W, 1, '#d8c4a4'); hay(ctx, t + 14, G + 3); const q = f % 130; if (q < 90) hooded(ctx, t + 6, G - 26, f, q > 82); else if (q < 108) { const u = (q - 90) / 18; const y = G - 28 + u * u * 24; rect(ctx, t + 7 + u * 14, y - 4, 4, 5, '#f0ece0'); rect(ctx, t + 4 + u * 14, y - 2, 10, 1, '#ffffff'); } else if (q > 114) rect(ctx, t + 23, G - 8, 3, 2, '#ffffff'); eagle(ctx, W * 0.55 + Math.cos(f / 20) * W * 0.25, 7 + Math.sin(f / 20) * 3, f);
}

// ---------------------------------------------------------------------------
// The snowy base
// ---------------------------------------------------------------------------
function carton(ctx, x, G, moving, f) { const b = moving && f % 4 < 2 ? 1 : 0; rect(ctx, x, G - 9 - b, 15, 9, '#c89a62'); rect(ctx, x, G - 9 - b, 15, 1, '#e0b880'); rect(ctx, x + 12, G - 8 - b, 3, 8, '#a87c4a'); rect(ctx, x + 6, G - 9 - b, 2, 4, '#e8d4a8'); rect(ctx, x + 2, G - 4 - b, 3, 1, '#7a5634'); if (moving) { rect(ctx, x + 3 + (f % 4 < 2 ? 0 : 1), G - 1, 2, 1, '#24302c'); rect(ctx, x + 10 - (f % 4 < 2 ? 0 : 1), G - 1, 2, 1, '#24302c'); } }
function colossus(ctx, x, G, s, eye) { const c = '#2c3444'; const e = '#4a5670'; const r = (a, b, w, h, k = c) => rect(ctx, x + a * s, G + b * s, w * s, h * s, k); r(-12, -14, 6, 14); r(6, -14, 6, 14); r(-15, -2, 11, 2, e); r(4, -2, 11, 2, e); r(-13, -22, 5, 9, e); r(8, -22, 5, 9, e); r(-11, -34, 22, 14); r(-11, -34, 22, 1, e); r(-6, -41, 17, 9); r(9, -38, 7, 4); r(-6, -41, 17, 1, e); r(-17, -47, 5, 20); r(-19, -48, 9, 3, e); r(12, -31, 9, 5, e); r(9, -37, 5, 1, eye); }
export const SNEAK_SCENE = {
  place: 'קופסת קרטון באמצע המסדרון', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 15); const rng = makeRng(98); skyZones(ctx, W, G + 1, [sky(0, '#060c18', '#14283a', '#3a5a68'), sky(0.6, '#060c18', '#182c42', '#4a6478')], 0.3); stars(ctx, 0, W, 36, 5, Math.round(W / 8)); ridge(ctx, 0, W, G - 34, 9, 0.028, 0.5, '#24404c', G + 1); ridge(ctx, 0, W, G - 35, 9, 0.028, 0.5, '#8aa8b4', G - 34); ridge(ctx, 0, W, G - 34, 9, 0.028, 0.5, '#24404c', G + 1);
    const h = (g.hangar = fr(W, 0.74)); rect(ctx, h - 40, G - 62, 80, 63, '#141c28'); rect(ctx, h - 43, G - 65, 86, 4, '#4a5a68'); rect(ctx, h - 43, G - 65, 4, 66, '#3a4854'); rect(ctx, h + 39, G - 65, 4, 66, '#3a4854'); for (let q = -36; q < 38; q += 12) { rect(ctx, h + q, G - 60, 7, 1, '#f2d88a'); } for (let y = G - 48; y < G; y += 12) rect(ctx, h - 39, y, 78, 1, '#1c2836');
    for (let x = fr(W, 0.02); x < fr(W, 0.5);) { const w = 20 + Math.floor(rng() * 17); const b = 13 + rng() * 15; block(ctx, x, G, w, b, '#2c3a48', rng, { edge: '#5a7080', lights: ['#f2d88a', '#7ac8d8'], chance: 0.25, dx: 5, dy: 6 }); rect(ctx, x, G - b - 1, w, 2, '#d8e8f0'); x += w + 6; }
    g.lamps = [fr(W, 0.12), fr(W, 0.46)]; g.lamps.forEach((x) => { for (let k = 0; k < 44; k += 1) { rect(ctx, x - 4 + Math.round(k / 22), G - 44 + k, 1, 1, '#5a7080'); rect(ctx, x + 5 - Math.round(k / 22), G - 44 + k, 1, 1, '#5a7080'); if (k % 7 === 0) rect(ctx, x - 3, G - 44 + k, 8, 1, '#4a5a68'); } rect(ctx, x - 7, G - 50, 16, 7, '#3a4854'); rect(ctx, x - 7, G - 51, 16, 1, '#d8e8f0'); });
    groundZones(ctx, W, G, H, [at('#ffffff', '#c8d8e4', '#e4eef4')]);
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const boss = left(st, 'boss'); g.st = boss; const step = boss ? Math.round(Math.abs(Math.sin(f / 5)) * 2) : 0; colossus(ctx, g.hangar, G - step, 1.15, boss ? (f % 4 < 2 ? '#ffffff' : '#ff4a3a') : f % 50 < 40 ? '#d8483a' : '#5a2420'); if (boss) { const q = 90 - boss; if (q < 30) glow(ctx, g.hangar + 14, G - 42, 6 + (f % 3), '#ff8a6a', 0.9); }
    const alert = left(st, 'alert'); g.lamps.forEach((x, k) => { const a = alert ? Math.sin(f / 7 + k) * 0.5 : Math.sin(f / 32 + k * 2) * 0.7; for (let y = 0; y < 52; y += 1) { const c = x + 1 + a * y; const w = 1 + y * 0.2; for (let q = -w; q <= w; q += 1) if ((Math.round(c + q) + y * 2) % 4 === 0) px(ctx, c + q, G - 47 + y, alert ? '#ff9a8a' : '#e8e4b8'); } circle(ctx, x + 1, G - 47, 2, alert ? '#ff6a5a' : '#fff8d8'); });
    // The guard walks up and down; the box moves only when he looks away.
    const span = fr(W, 0.18); const p = (f * 0.5) % (span * 2); const east = p < span; const gx = fr(W, 0.3) + (east ? p : span * 2 - p); person(ctx, gx, G + 5, { hair: '#e4eef4', skin: '#c89a78', top: '#7a8c98', legs: '#4a5a68' }, f, !alert); rect(ctx, gx + (east ? 3 : -3), G - 1, 5, 1, '#14181c');
    if (alert && alert > 40) { rect(ctx, gx + 1, G - 18, 3, 7, '#ff3a2c'); rect(ctx, gx + 1, G - 9, 3, 2, '#ff3a2c'); }
    const box = left(st, 'box'); g.bx ??= fr(W, 0.16); const sneaks = east && !alert && !box; if (sneaks) g.bx += 0.45; if (g.bx > fr(W, 0.62)) g.bx = -16; if (box) { const u = Math.min(7, box > 45 ? 60 - box : box / 6); person(ctx, g.bx + 5, G + 9, { hair: '#5a4434', skin: '#d8a880', top: '#3a5a5c', legs: '#24383c' }, f); rect(ctx, g.bx + 4, G - 1, 6, 1, '#2c6a5a'); carton(ctx, g.bx, G + 8 - u, false, f); } else carton(ctx, g.bx, G + 8, sneaks, f);
    const heli = left(st, 'heli'); const hx = heli ? fr(W, 0.55) : ((f * 0.7) % (W * 2)) - 30; const hy = heli ? 24 + Math.min(16, (100 - heli) / 2, heli / 2) : 17; rect(ctx, hx, hy, 14, 6, '#24303c'); rect(ctx, hx - 11, hy + 1, 12, 2, '#24303c'); rect(ctx, hx - 12, hy - 2, 2, 5, '#24303c'); rect(ctx, hx + 9, hy + 1, 5, 3, '#7ac8d8'); rect(ctx, hx + 6 - (f % 2 ? 13 : 6), hy - 2, f % 2 ? 27 : 13, 1, '#8aa0ac'); if (f % 10 < 4) px(ctx, hx - 12, hy - 3, '#ff4a3a'); if (heli) { rect(ctx, hx + 7, hy + 6, 1, 26, '#c8b88a'); if (heli > 25 && heli < 75) person(ctx, hx + 5, hy + 40, { hair: '#5a4434', skin: '#d8a880', top: '#3a5a5c', legs: '#24383c' }, f); }
    for (let k = 0; k < W / 5; k += 1) px(ctx, ((k * 41 - f * 1.4) % W + W) % W, (k * 23 + f * (0.8 + (k % 3) * 0.4)) % H, k % 3 ? '#e8f0f6' : '#a8bccc');
  },
  eggs: [
    egg('הקופסה', (g) => [Math.max(0, g.bx ?? 0) - 2, g.G - 4, 20, 16], 'box', 60, 'סתם קופסה. ממשיכים ללכת. אין כאן מה לראות.'),
    egg('השומר', (g, W) => [fr(W, 0.3) - 4, g.G - 14, fr(W, 0.18) + 10, 14], 'alert', 80, 'מה זה היה?! ... כנראה רק הרוח.'),
    egg('המכונה', (g) => [g.hangar - 24, g.G - 56, 50, 56], 'boss', 90, 'היא הולכת על שתיים, והיא ממש לא בתקציב.'),
    egg('השמיים', (g, W) => [fr(W, 0.45), 8, fr(W, 0.22), 24], 'heli', 100, 'הפינוי הגיע. בדיוק כשהתחיל להיות נעים.'),
  ],
};
export function sneakCard(ctx, W, H, f) {
  const G = H - 8; const rng = makeRng(12); skyZones(ctx, W, G + 1, [sky(0, '#060c18', '#182c42', '#4a6478')]); stars(ctx, 0, W, 14, 9, Math.round(W / 6)); for (let x = -3; x < W;) { const w = 14 + Math.floor(rng() * 10); const h = 6 + rng() * 9; block(ctx, x, G, w, h, '#2c3a48', rng, { edge: '#5a7080', lights: ['#f2d88a'], chance: 0.25, dx: 4 }); rect(ctx, x, G - h - 1, w, 1, '#d8e8f0'); x += w + 3; }
  colossus(ctx, Math.round(W * 0.8), G, 0.62, f % 50 < 40 ? '#ff4a3a' : '#5a2420'); const l = Math.round(W * 0.14); rect(ctx, l, G - 25, 1, 25, '#5a7080'); for (let y = 0; y < 25; y += 1) { const c = l + Math.sin(f / 26) * y * 0.8; for (let q = -y / 5; q <= y / 5; q += 1) if ((Math.round(c + q) + y * 2) % 3 === 0) px(ctx, c + q, G - 25 + y, '#e8e4b8'); } rect(ctx, 0, G, W, H, '#c8d8e4'); rect(ctx, 0, G, W, 1, '#ffffff');
  const span = W * 0.2; const p = (f * 0.4) % (span * 2); const east = p < span; const gx = W * 0.42 + (east ? p : span * 2 - p); person(ctx, gx, G + 3, { hair: '#e4eef4', skin: '#c89a78', top: '#7a8c98', legs: '#4a5a68' }, f, true); rect(ctx, gx + (east ? 3 : -3), G - 3, 5, 1, '#14181c'); const lap = Math.floor((f * 0.4) / (span * 2)); carton(ctx, W * 0.16 + (east ? p * 0.3 : span * 0.3) + (lap % 2) * 4, G + 6, east, f); if (!east && p - span < 6) rect(ctx, gx + 1, G - 15, 2, 4, '#ff3a2c'); for (let k = 0; k < W / 5; k += 1) px(ctx, ((k * 41 - f) % W + W) % W, (k * 23 + f * 0.9) % H, '#e8f0f6');
}
