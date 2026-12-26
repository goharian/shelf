// Science fiction worlds: a desert planet, a ship that explores, two kinds of monster, three film classics, and a blue box.
// Original pixel art; shapes and colours only.

import { makeRng, rect, px, sprite, circle, ring, bayer, text } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, flame, lightning } from './art.js';
import { POLICE_BOX, TIME_CAR } from './sprites.js';
import { left, egg, person, block, glow, rain, scatter } from './kit.js';

const at = (top, body, speck, x = 0) => ({ at: x, top, body, speck });
const sky = (x, ...c) => ({ at: x, stops: c.map((v, i) => [i / (c.length - 1), v]) });

// ---------------------------------------------------------------------------
// The desert planet
// ---------------------------------------------------------------------------
function worm(ctx, x, G, h) {
  for (let k = 0; k < h; k += 1) { const w = 9 + Math.round(Math.sin(k / 5) * 1); const s = Math.round(Math.sin(k / 16) * 5); rect(ctx, x - w + s, G - k, w * 2, 1, k % 5 === 0 ? '#5a3424' : k % 5 < 3 ? '#a8704a' : '#8a583a'); rect(ctx, x + w - 4 + s, G - k, 4, 1, '#6a4230'); }
  if (h > 8) { const s = Math.round(Math.sin(h / 16) * 5); circle(ctx, x + s, G - h, 11, '#a8704a'); circle(ctx, x + s, G - h, 8, '#2a100e'); for (let a = 0; a < 6.28; a += 0.45) { rect(ctx, x + s + Math.cos(a) * 7, G - h + Math.sin(a) * 7, 1, 2, '#f4e4c4'); px(ctx, x + s + Math.cos(a) * 5, G - h + Math.sin(a) * 5, '#d8b48a'); } }
}
function thopter(ctx, x, y, f) { rect(ctx, x, y, 12, 4, '#3a3a40'); rect(ctx, x + 10, y + 1, 4, 3, '#5a86a0'); rect(ctx, x - 8, y + 1, 8, 2, '#3a3a40'); rect(ctx, x - 9, y - 1, 2, 3, '#3a3a40'); const u = f % 2; for (const s of [-1, 1]) for (let k = 0; k < 11; k += 1) px(ctx, x + 5 + s * k, y - 1 - (u ? Math.round(k * 0.7) : -Math.round(k * 0.2)), '#c8b090'); }
export const DUNE_SCENE = {
  place: 'חול, תבלין ורעש מתחת לאדמה', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 18);
    skyZones(ctx, W, G + 1, [sky(0, '#3a1a2a', '#a84a34', '#f29a4a', '#ffd890'), sky(0.6, '#6a3028', '#d8783a', '#ffc870', '#ffe8b0')], 0.3);
    g.moons = [fr(W, 0.72), 18]; circle(ctx, ...g.moons, 9, '#fff0d0'); circle(ctx, g.moons[0] + 2, 20, 2, '#e8c89a'); circle(ctx, g.moons[0] + 22, 28, 4, '#e8b888');
    ridge(ctx, 0, W, G - 18, 6, 0.04, 0, '#c8744a', G + 1); ridge(ctx, 0, W, G - 9, 5, 0.055, 2, '#d88a50', G + 1);
    // Rocks where people hide from the sun.
    const s = (g.rocks = fr(W, 0.15)); scatter(19, 9, (a, b, c) => { const x = s - 34 + a * 62; const h = 16 + b * 28; const w = 7 + c * 7; rect(ctx, x, G - h, w, h + 1, '#4a2626'); rect(ctx, x, G - h, 2, h, '#7a3e30'); rect(ctx, x, G - h, w, 1, '#a85a3e'); }); rect(ctx, s - 5, G - 8, 7, 9, '#140a0c'); for (const [a, b] of [[-19, -15], [9, -18], [17, -11]]) rect(ctx, s + a, G + b, 1, 2, '#5ab8ff');
    // A machine that eats the sand.
    const m = (g.crawler = fr(W, 0.87)); rect(ctx, m - 16, G - 13, 32, 9, '#4a3a34'); rect(ctx, m - 11, G - 18, 14, 5, '#5e4a40'); rect(ctx, m + 6, G - 24, 3, 11, '#5e4a40'); rect(ctx, m - 18, G - 5, 36, 5, '#241a18'); for (let q = -17; q < 18; q += 4) px(ctx, m + q, G - 3, '#7a6a5a'); for (let q = -9; q < 3; q += 3) rect(ctx, m + q, G - 16, 1, 1, '#ffe08a');
    groundZones(ctx, W, G, H, [at('#ffd890', '#c8783e', '#e09a58')]); for (let y = G + 3; y < H; y += 4) for (let x = 0; x < W; x += 1) if ((x + y * 5) % 23 < 15) px(ctx, x, y + Math.round(Math.sin(x * 0.09 + y)), '#b0642f');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const big = left(st, 'worm'); const t = big ? Math.sin(((110 - big) / 110) * Math.PI) : 0; const x = fr(W, 0.5);
    if (big) { worm(ctx, x, G + 6, Math.round(t * 66)); for (let k = 0; k < 20; k += 1) px(ctx, x - 24 + k * 2.6, G + 3 - Math.abs(Math.sin(f / 2 + k * 1.7)) * 13 * t, '#ffe0a0'); rect(ctx, x - 22, G + 4, 44, 5, '#d88a50'); if (t > 0.8) { person(ctx, x + 3, G - 65 * t - 3, { hair: '#2a1a1a', skin: '#c89070', top: '#4a4038', legs: '#34302c', cape: '#7a5a40' }, f); } } else { const q = ((f * 1.1) % (W + 80)) - 40; for (let k = 0; k < 26; k += 1) { const h = Math.round(Math.sin((k / 26) * Math.PI) * 4); rect(ctx, q + k, G + 4 - h, 1, h + 1, k % 2 ? '#e8a868' : '#c8783e'); } }
    const fly = left(st, 'fly'); for (let k = 0; k < (fly ? 4 : 1); k += 1) thopter(ctx, ((f * (fly ? 3 : 1) + k * 40) % (W + 50)) - 25, 32 + k * 7 + Math.round(Math.sin(f / 10 + k) * 2), f + k);
    const spice = left(st, 'spice'); for (let k = 0; k < (spice ? 60 : 14); k += 1) { const q = (k * 41 + f * 1.4) % W; px(ctx, q, G - 3 - ((k * 17 + f) % (spice ? 50 : 14)), k % 3 ? '#ff9a3a' : '#ffe8a0'); }
    if (left(st, 'eyes')) for (let k = 0; k < 5; k += 1) { const q = g.rocks - 28 + k * 13; person(ctx, q, G + 6, { hair: '#5a4234', skin: '#c89070', top: '#5a4a3a', legs: '#4a3c30', cape: '#7a5a40' }, f + k, true); px(ctx, q + 3, G - 3, f % 6 < 4 ? '#5ad0ff' : '#ffffff'); }
    for (let k = 0; k < 6; k += 1) circle(ctx, g.crawler + 7 + k * 2, G - 26 - k * 3 + (f % 3), 1 + k * 0.4, k < 3 ? '#8a5a48' : '#c88a60');
  },
  eggs: [
    egg('החול', (g, W) => [fr(W, 0.38), g.G - 6, fr(W, 0.26), 20], 'worm', 110, 'ללכת בלי קצב. מאוחר מדי.'),
    egg('הסלעים', (g) => [g.rocks - 34, g.G - 40, 66, 42], 'eyes', 90, 'הם ראו אותך כבר לפני שעה.'),
    egg('המכונה', (g) => [g.crawler - 18, g.G - 26, 36, 27], 'spice', 90, 'מי ששולט בתבלין צריך גם הרבה אנטיהיסטמין.'),
    egg('הירחים', (g) => [g.moons[0] - 10, 8, 38, 26], 'fly', 80, 'אפשר לצאת לטיסה. החול נכנס לכל מקום בכל מקרה.'),
  ],
};
export function duneCard(ctx, W, H, f) {
  const G = H - 8; skyZones(ctx, W, G + 1, [sky(0, '#3a1a2a', '#a84a34', '#f29a4a', '#ffd890')]); circle(ctx, W * 0.8, 9, 5, '#fff0d0'); circle(ctx, W * 0.92, 14, 2, '#e8b888'); ridge(ctx, 0, W, G - 5, 4, 0.08, 1, '#c8744a', G + 1);
  worm(ctx, Math.round(W * 0.32), G + 3, 21 + Math.round(Math.sin(f / 20) * 6)); rect(ctx, 0, G, W, H, '#d88a50'); for (let x = 0; x < W; x += 1) px(ctx, x, G + Math.round(Math.sin(x * 0.2 + f / 14)), '#ffd890'); thopter(ctx, ((f * 0.7) % (W + 40)) - 20, 12, f);
}

// ---------------------------------------------------------------------------
// The ship that explores
// ---------------------------------------------------------------------------
function explorer(ctx, x, y, f, k = 1) {
  const s = (n) => Math.max(1, Math.round(n * k)); const c = '#c4ccd8'; const l = '#f4f8fc'; const d = '#7a8698';
  for (let q = 0; q < s(3); q += 1) rect(ctx, x + s(20) + q * 3, y + q, s(34) - q * 6, 1, q ? c : l); rect(ctx, x + s(31), y - s(2), s(12), s(2), l);
  rect(ctx, x + s(14), y + s(3), s(20), s(2), c); rect(ctx, x + s(4), y + s(5), s(24), s(4), c); rect(ctx, x + s(4), y + s(5), s(24), 1, l); rect(ctx, x + s(26), y + s(6), s(3), s(2), '#5ab8ff');
  rect(ctx, x + s(9), y - s(2), s(2), s(7), d); rect(ctx, x - s(4), y - s(4), s(25), s(3), c); rect(ctx, x - s(4), y - s(4), s(25), 1, l); rect(ctx, x + s(19), y - s(4), s(3), s(3), '#e0525b'); rect(ctx, x + s(1), y - s(2), s(13), 1, f % 6 < 3 ? '#5ab8ff' : '#9ad8ff');
}
export const TREK_SCENE = {
  place: 'אל המקום שבו אף סימנייה עוד לא הייתה', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 12);
    skyZones(ctx, W, H, [sky(0, '#04050f', '#0a1230', '#1a2450'), sky(0.55, '#060616', '#1c1440', '#4a2a68')], 0.4); stars(ctx, 0, W, H, 71, Math.round(W * 0.45));
    scatter(23, 260, (a, b, c) => { const x = fr(W, 0.42) + (a + b - 1) * W * 0.2; const y = 42 + (b + c - 1) * 26; if (bayer(Math.round(x), Math.round(y)) < 0.5) px(ctx, x, y, c > 0.5 ? '#5a3a8a' : '#3a4a9a'); });
    // A world to beam down to.
    const p = (g.planet = fr(W, 0.86)); circle(ctx, p, H + 18, 58, '#2a6a8a'); scatter(7, 90, (a, b, c) => { const an = a * 3.14 + 3.14; const r = b * 54; const x = p + Math.cos(an) * r; const y = H + 18 + Math.sin(an) * r; rect(ctx, x - 3, y, 4 + c * 7, 2, c > 0.5 ? '#5aa86a' : '#7ac8d8'); }); for (let a = 3.2; a < 6.2; a += 0.01) px(ctx, p + Math.cos(a) * 59, H + 18 + Math.sin(a) * 59, '#9ae8f8');
    // The station: a ring around a core.
    const s = (g.station = fr(W, 0.17)); const y = (g.sy = 40); ring(ctx, s, y, 23, 7, '#5a5f70', 0.02); ring(ctx, s, y + 1, 23, 7, '#8a90a4', 0.02); ring(ctx, s, y, 13, 4, '#5a5f70', 0.03); rect(ctx, s - 23, y, 47, 1, '#5a5f70'); rect(ctx, s - 4, y - 8, 9, 17, '#747a8e'); rect(ctx, s - 2, y - 12, 5, 4, '#9aa0b4'); for (const q of [-20, -7, 7, 20]) for (const u of [-1, 1]) for (let k = 0; k < 11; k += 1) px(ctx, s + q - Math.sign(q) * Math.floor(k * k / 24), y + u * (5 + k), '#747a8e'); for (let q = -20; q < 22; q += 5) px(ctx, s + q, y + 1, '#ffd27a');
  },
  fx(ctx, W, H, f, g, st) {
    const warp = left(st, 'warp'); const cx = fr(W, 0.44);
    if (warp && warp < 70) for (let k = 0; k < 46; k += 1) { const a = k * 2.4; const r = ((f * 9 + k * 23) % 150); rect(ctx, cx + Math.cos(a) * r, 52 + Math.sin(a) * r * 0.5, 2 + r / 9, 1, k % 3 ? '#9ad8ff' : '#ffffff'); }
    const go = warp > 70 ? (90 - warp) ** 2 * 1.1 : 0; if (!warp || warp > 70 || warp < 14) explorer(ctx, cx - 28 + go, 52 + Math.round(Math.sin(f / 16) * 2), f);
    const beam = left(st, 'beam'); const p = g.planet; if (beam) for (let k = 0; k < 3; k += 1) { const x = p - 14 + k * 11; const y = H - 34; const solid = beam < 50; if (solid) person(ctx, x, y + 4, { hair: ['#3a2418', '#1a1a22', '#c8803a'][k], skin: '#e8b48e', top: ['#e8b83a', '#3a7ad8', '#c8303a'][k], legs: '#1a1a22' }, f); for (let q = 0; q < 16; q += 1) if (!solid || beam > 38) px(ctx, x + ((q * 7 + f * 3) % 5), y - 8 + ((q * 5 + f) % 13), q % 2 ? '#ffe8a0' : '#9ad8ff'); }
    const cube = left(st, 'cube'); const bx = fr(W, 0.68); const w = cube ? 13 : 5; const by = 20; rect(ctx, bx - w, by - w, w * 2, w * 2, '#1c241f'); for (let k = 0; k < w * 3; k += 1) px(ctx, bx - w + ((k * 7) % (w * 2)), by - w + ((k * 11) % (w * 2)), (k + Math.floor(f / 6)) % 5 ? '#3a4a3e' : '#7af08a'); if (cube && f % 4 < 2) for (let k = 0; k < 40; k += 1) px(ctx, bx - k * ((bx - cx) / 40), by + k * 0.8, '#7af08a');
    const wor = left(st, 'worm'); const s = g.station; if (wor) { const r = Math.min(1, (90 - wor) / 20, wor / 20); for (let k = 0; k < 90; k += 1) { const a = k * 0.5 + f / 8; const q = (k / 90) * 24 * r; px(ctx, s + 38 + Math.cos(a) * q, g.sy + 26 + Math.sin(a) * q * 0.7, k % 4 === 0 ? '#ffffff' : k < 40 ? '#9ad8ff' : '#4a6af0'); } }
    if (f % 40 < 20) px(ctx, s, g.sy - 13, '#e0525b');
  },
  eggs: [
    egg('הספינה', (g, W) => [fr(W, 0.44) - 34, 44, 62, 20], 'warp', 90, 'קדימה, במלוא המהירות.', 'הגשר'),
    egg('הכוכב', (g, W, H) => [g.planet - 28, 72, 56, 34], 'beam', 90, 'שלושה יורדים לכוכב. מי שלובש אדום מתבקש להיפרד יפה.'),
    egg('הקובייה', (g, W) => [fr(W, 0.68) - 8, 12, 16, 16], 'cube', 60, 'הם אומרים שאין טעם להתנגד. נתנגד קצת בכל זאת.'),
    egg('התחנה', (g) => [g.station - 24, g.sy - 14, 48, 30], 'worm', 90, 'מישהו פתח חור בחלל. שוב בלי לשאול.'),
  ],
};
export function trekCard(ctx, W, H, f) { skyZones(ctx, W, H, [sky(0, '#04050f', '#0a1230', '#2a2050')]); stars(ctx, 0, W, H, 71, 40); circle(ctx, W * 0.9, H + 9, 26, '#2a6a8a'); scatter(7, 24, (a, b, c) => rect(ctx, W * 0.72 + a * W * 0.3, H - 14 + b * 12, 4 + c * 5, 1, '#5aa86a')); for (let k = 0; k < 9; k += 1) rect(ctx, W - ((f * 3 + k * 37) % (W + 20)), (k * 17) % H, 5, 1, '#3a5a9a'); explorer(ctx, W * 0.24, 20 + Math.round(Math.sin(f / 16) * 2), f, 0.85); }

// ---------------------------------------------------------------------------
// Two kinds of monster
// ---------------------------------------------------------------------------
function lurker(ctx, x, G, f) { // a long skull and a longer tail, mostly shadow
  const c = '#10151a'; const l = '#4a6a70'; rect(ctx, x, G - 23, 15, 5, c); rect(ctx, x + 2, G - 24, 11, 1, l); rect(ctx, x - 3, G - 21, 4, 4, c); px(ctx, x - 3, G - 18, '#e8f0f0'); px(ctx, x - 1, G - 18, '#e8f0f0'); rect(ctx, x + 3, G - 18, 8, 10, c); for (let k = 0; k < 4; k += 1) rect(ctx, x + 4, G - 16 + k * 2, 5, 1, l); rect(ctx, x - 3, G - 14, 7, 1, c); rect(ctx, x - 4, G - 14, 1, 4, c); rect(ctx, x + 3, G - 8, 2, 8, c); rect(ctx, x + 9, G - 8, 2, 8, c); for (let k = 0; k < 20; k += 1) rect(ctx, x + 11 + k, G - 8 - Math.round(Math.sin(k / 6 + f / 14) * 4 + k * 0.3), 1, 2, k > 17 ? l : c);
}
function trophyHunter(ctx, x, G, f, seen) {
  const c = seen ? '#4a5238' : null; const parts = [[1, -21, 6, 5], [0, -16, 8, 7], [1, -9, 2, 9], [5, -9, 2, 9], [-2, -16, 2, 7], [8, -16, 2, 7]];
  for (const [a, b, w, h] of parts) for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { if (c) px(ctx, x + a + i, G + b + j, (i + j) % 3 ? c : '#6a744a'); else if ((i * 3 + j * 5 + f) % 9 === 0) px(ctx, x + a + i, G + b + j, '#a8e8d0'); }
  if (seen) { rect(ctx, x + 1, G - 21, 6, 3, '#9aa3ae'); px(ctx, x + 2, G - 19, '#1a1a1a'); px(ctx, x + 5, G - 19, '#1a1a1a'); for (let k = 0; k < 4; k += 1) px(ctx, x + k * 2, G - 17, '#1a1a1a'); rect(ctx, x + 8, G - 19, 5, 2, '#9aa3ae'); }
}
export const HUNT_SCENE = {
  place: 'ספינה שקטה מדי, ג׳ונגל רועש מדי', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14); const m = (g.m = fr(W, 0.5));
    skyZones(ctx, W, G + 1, [sky(0, '#06090c', '#0c1518', '#14262a'), sky(0.5, '#0c1c1c', '#1f4a3a', '#8a9a4a')], 0.02);
    // The corridor: ribs, pipes, lamps.
    for (let x = 4; x < m; x += 24) { rect(ctx, x, 0, 5, G, '#1c2a30'); rect(ctx, x, 0, 1, G, '#34484e'); for (let k = 0; k < 9; k += 1) { rect(ctx, x + 5 + k, 8 - k + 6, 1, 3, '#1c2a30'); rect(ctx, x - k, 14 - k, 1, 3, '#1c2a30'); } for (let y = 22; y < G; y += 9) rect(ctx, x + 1, y, 3, 1, '#34484e'); }
    for (const y of [26, 31, 58]) { rect(ctx, 0, y, m, 2, '#17242a'); rect(ctx, 0, y, m, 1, '#2c4046'); } g.win = fr(W, 0.29); circle(ctx, g.win, 44, 11, '#2c4046'); circle(ctx, g.win, 44, 9, '#04060c'); circle(ctx, g.win + 3, 46, 4, '#c87a4a'); px(ctx, g.win - 4, 41, '#ffffff'); px(ctx, g.win - 1, 38, '#8a90b0'); rect(ctx, m - 2, 0, 5, G, '#2c4046'); rect(ctx, m + 2, 0, 1, G, '#0c1518');
    // The jungle.
    scatter(41, 13, (a, b, c) => { const x = m + 6 + a * (W - m); rect(ctx, x, 0, 3 + c * 4, G, b > 0.5 ? '#142a22' : '#1c3a2c'); }); scatter(44, 90, (a, b, c) => circle(ctx, m + 6 + a * (W - m), b * 26 - 3, 3 + c * 4, c > 0.6 ? '#2a5a3a' : c > 0.3 ? '#1f4830' : '#163626')); rect(ctx, m + 3, 0, 1, G, '#0c1518');
    scatter(46, 26, (a, b) => { const x = m + 6 + a * (W - m); for (let k = 0; k < 7; k += 1) { px(ctx, x + k, G - 3 - b * 7 + k * k * 0.12, '#3a7a48'); px(ctx, x - k, G - 3 - b * 7 + k * k * 0.12, '#2f6a3e'); } });
    groundZones(ctx, W, G, H, [at('#4a646a', '#101a1e', '#1f2f34'), at('#4a7a3a', '#14241a', '#24402a', 0.5)], 0.01);
    g.eggs = [0.07, 0.13, 0.19].map((k) => fr(W, k)); g.eggs.forEach((x, k) => { const y = G + 3 + (k % 2) * 3; for (let q = 0; q < 11; q += 1) { const w = Math.round(Math.sin(((q + 2) / 14) * Math.PI) * 5); rect(ctx, x - w, y - 11 + q, w * 2, 1, q % 3 ? '#5a6a4a' : '#6e7e58'); } rect(ctx, x - 1, y - 12, 3, 1, '#a87a6a'); });
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const m = g.m; const lit = f % 47 > 3; if (lit) for (let x = 16; x < m - 6; x += 24) { rect(ctx, x, 17, 5, 1, '#e8d08a'); if (x % 48 < 24) glow(ctx, x + 2, 24, 10, '#5a6a4a', 0.4); }
    const hatch = left(st, 'hatch'); if (hatch) g.eggs.forEach((x, k) => { const y = G - 8 + (k % 2) * 3; rect(ctx, x - 4, y - 2, 2, 3, '#a87a6a'); rect(ctx, x + 3, y - 2, 2, 3, '#a87a6a'); const j = Math.sin(((80 - hatch + k * 6) / 24) * Math.PI); const q = y - 6 - Math.max(0, j) * 16; rect(ctx, x - 2, q, 5, 2, '#d8b48a'); for (const s of [-1, 1]) for (let u = 0; u < 3; u += 1) px(ctx, x + s * (3 + u) + (s > 0 ? 0 : 0), q - 1 + u + (f % 2), '#c89a70'); }); else if (f % 50 < 8) px(ctx, g.eggs[1], G - 7, '#e8c8a8');
    const near = left(st, 'near'); lurker(ctx, fr(W, 0.35) + (near ? Math.round(Math.sin(f / 3) * 2) - 8 : Math.round(Math.sin(f / 40) * 6)), G + 4, f); if (near) { ring(ctx, fr(W, 0.1), 74, 8, 8, '#5af08a', 0.1); ring(ctx, fr(W, 0.1), 74, (f * 1.5) % 9, (f * 1.5) % 9, '#5af08a', 0.15); px(ctx, fr(W, 0.1) + 4, 71, '#ffffff'); }
    const cat = fr(W, 0.45); rect(ctx, cat, G + 3, 7, 4, '#d8883a'); rect(ctx, cat + 5, G - 1, 4, 4, '#e89a4a'); px(ctx, cat + 5, G - 2, '#e89a4a'); px(ctx, cat + 8, G - 2, '#e89a4a'); px(ctx, cat + 7, G, '#1a2a1a'); rect(ctx, cat - 2, G + 1 - (f % 12 < 6), 2, 3, '#d8883a'); if (left(st, 'cat')) text(ctx, 'MEOW', cat - 5, G - 12, '#ffe8c0');
    const seen = left(st, 'seen'); const hx = fr(W, 0.78); trophyHunter(ctx, hx, G + 2, f, seen > 0); const ax = fr(W, 0.62) + Math.round(Math.sin(f / 9) * 5); const ay = G - 16 + Math.round(Math.cos(f / 7) * 4); for (const [a, b] of [[0, -2], [-2, 1], [2, 1]]) px(ctx, ax + a, ay + b, '#ff3a3a'); if (seen) for (let k = 0; k < 30; k += 2) px(ctx, hx + 6 + ((ax - hx - 6) * k) / 30, G - 17 + ((ay - G + 17) * k) / 30, '#ff3a3a');
    const boom = left(st, 'heat'); if (boom) for (let x = m + 4; x < W; x += 1) for (let y = f % 2; y < G; y += 2) if (bayer(x, y) < 0.42) px(ctx, x, y, ['#2a1a8a', '#8a1a8a', '#e0423a', '#f2c14e'][Math.floor((Math.sin(x / 9 + f / 9) + Math.cos(y / 8)) + 2) % 4]);
  },
  eggs: [
    egg('הביצים', (g, W) => [fr(W, 0.03), g.G - 12, fr(W, 0.2), 22], 'hatch', 80, 'לא להתקרב. לא להציץ. טוב, מאוחר מדי.'),
    egg('הצל', (g, W) => [fr(W, 0.32), g.G - 24, 34, 28], 'near', 80, 'הגלאי מצפצף. זה בטח רק החתול.'),
    egg('החתול', (g, W) => [fr(W, 0.45) - 4, g.G - 3, 14, 12], 'cat', 40, 'היחיד בספינה שמקבל החלטות נכונות.'),
    egg('השיחים', (g, W) => [fr(W, 0.78) - 4, g.G - 22, 20, 25], 'seen', 80, 'אם רואים אותו, זה סימן שהוא רוצה שתראו.'),
    egg('הצמרות', (g, W) => [fr(W, 0.55), 2, fr(W, 0.4), 28], 'heat', 60, 'ככה הוא רואה אותך. כדאי למצוא קצת בוץ.'),
  ],
};
export function huntCard(ctx, W, H, f) {
  const G = H - 5; const m = Math.round(W * 0.52); skyZones(ctx, W, G + 1, [sky(0, '#06090c', '#14262a'), sky(0.52, '#0c1c1c', '#2f6a4a', '#8a9a4a')], 0.02); for (let x = 3; x < m; x += 14) { rect(ctx, x, 0, 3, G, '#1c2a30'); rect(ctx, x, 0, 1, G, '#34484e'); } rect(ctx, 0, 12, m, 1, '#2c4046');
  scatter(44, 40, (a, b, c) => circle(ctx, m + 4 + a * (W - m), b * 11 - 2, 2 + c * 3, c > 0.5 ? '#2a5a3a' : '#163626')); rect(ctx, m - 1, 0, 3, G, '#34484e'); rect(ctx, 0, G, W, H, '#14201c'); rect(ctx, 0, G, W, 1, '#4a646a'); lurker(ctx, Math.round(W * 0.14), G + 1, f); trophyHunter(ctx, Math.round(W * 0.76), G + 1, f, f % 90 < 50); for (const [a, b] of [[0, -2], [-2, 1], [2, 1]]) px(ctx, W * 0.6 + a + Math.sin(f / 9) * 3, 24 + b, '#ff3a3a');
}

// ---------------------------------------------------------------------------
// Three classics: green code, red eyes, a clock at 10:04
// ---------------------------------------------------------------------------
function codeRain(ctx, x0, x1, y1, f) { for (let x = x0; x < x1; x += 4) { const s = Math.floor(Math.abs(Math.sin(x * 12.9898)) * 9973) % 97; const head = (f * (0.7 + (s % 5) * 0.2) + s) % (y1 + 26); for (let k = 0; k < 22; k += 3) { const y = Math.floor((head - k) / 3) * 3; if (y < 0 || y > y1 - 2) continue; const c = k === 0 ? '#e0ffe8' : k < 9 ? '#4af07a' : '#1f7a3a'; const q = (x * 7 + y * 13 + Math.floor(f / 5)) % 4; px(ctx, x, y, c); if (q > 0) px(ctx, x + 1, y + (q > 1), c); if (q > 2) px(ctx, x + 2, y, c); } } }
export const CLASSICS_SCENE = {
  place: 'גלולה, שעון וזוג משקפי שמש', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14); const rng = makeRng(29); g.a = fr(W, 0.33); g.b = fr(W, 0.66);
    skyZones(ctx, W, G + 1, [sky(0, '#020604', '#04140a', '#0a2a16'), sky(0.33, '#0a0c1c', '#1c2040', '#4a3a5a'), sky(0.66, '#0c1430', '#1f2c58', '#5a5a80')], 0.08);
    for (let x = 0; x < g.a - 4;) { const w = 9 + Math.floor(rng() * 7); block(ctx, x, G, w, 14 + rng() * 26, '#06180c', rng, { edge: '#1a5a2c', lights: ['#2f9a4a', '#4af07a'], chance: 0.35 }); x += w + 1; }
    for (let x = g.a + 2; x < g.b - 4;) { const w = 6 + Math.floor(rng() * 8); const h = 8 + rng() * 26; for (let q = 0; q < w; q += 1) rect(ctx, x + q, G - h + rng() * 7, 1, h + 1, '#14162a'); x += w + 2; }
    scatter(9, 9, (a, b) => { const x = g.a + 6 + a * (g.b - g.a - 16); circle(ctx, x, G + 3 + b * 5, 2, '#b8b4a8'); px(ctx, x - 1, G + 3 + b * 5, '#14162a'); px(ctx, x + 1, G + 3 + b * 5, '#14162a'); });
    // The town square.
    const c = (g.clock = fr(W, 0.84)); rect(ctx, c - 22, G - 24, 45, 25, '#8a8494'); for (let q = -19; q < 22; q += 8) rect(ctx, c + q, G - 20, 3, 20, '#c4bccc'); for (let k = 0; k < 9; k += 1) rect(ctx, c - 24 + k * 2.6, G - 25 - k, 49 - k * 5.2, 1, '#a89eb0'); rect(ctx, c - 8, G - 52, 17, 22, '#9a92a4'); circle(ctx, c, G - 42, 7, '#fff6d8'); for (let k = 0; k < 7; k += 1) rect(ctx, c - 9 + k, G - 53 - k, 19 - k * 2, 1, '#6a6478'); rect(ctx, c, G - 68, 1, 9, '#c8c4d0'); rect(ctx, c - 4, G - 42, 5, 1, '#1a1a22'); rect(ctx, c, G - 42, 3, 1, '#1a1a22'); px(ctx, c + 3, G - 41, '#1a1a22');
    groundZones(ctx, W, G, H, [at('#1f7a3a', '#04100a', '#0c2a16'), at('#4a4a6a', '#0f101e', '#24263c', 0.33), at('#6a7090', '#1a1e30', '#2c3248', 0.66)], 0.03);
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const pill = left(st, 'pill'); codeRain(ctx, 0, pill ? W : g.a, G, f); const n = fr(W, 0.16); person(ctx, n, G + 7, { hair: '#0a0a0e', skin: '#e8c4a0', top: '#34343f', legs: '#23232c', cape: '#4a4a58' }, f); rect(ctx, n + 1, G - 2, 3, 1, '#0a0a0e'); rect(ctx, n - 12, G - 1, 2, 2, '#e0404a'); rect(ctx, n + 15, G - 1, 2, 2, '#4a7af0');
    const m = Math.round((g.a + g.b) / 2); const back = left(st, 'back'); // The machine that keeps coming back.
    const x = m + Math.round(Math.sin(f / 50) * 9); rect(ctx, x - 4, G - 16, 9, 7, '#b8c0cc'); rect(ctx, x - 3, G - 9, 7, 3, '#8a92a0'); for (let k = -2; k < 4; k += 2) rect(ctx, x + k, G - 9, 1, 3, '#2a2e3a'); rect(ctx, x - 6, G - 5, 13, 9, '#6a7280'); rect(ctx, x - 1, G - 5, 3, 9, '#9aa3b0'); for (const q of [-2, 2]) { px(ctx, x + q, G - 13, '#ff2a2a'); if (back) glow(ctx, x + q, G - 13, 6, '#ff2a2a', 0.8); } if (back) { ring(ctx, x, G - 6, 17 + (f % 4), 17 + (f % 4), '#9ad8ff', 0.03); for (let k = 0; k < 3; k += 1) lightning(ctx, x - 16 + k * 16, 8 + k * 5, G - 18, f + k * 7, '#9ad8ff'); }
    for (let k = 0; k < 3; k += 1) { const q = (f * 4 + k * 60) % 190; if (q < g.b - g.a - 8) rect(ctx, g.a + 4 + q, 20 + k * 12, 6, 1, k % 2 ? '#ff4a6a' : '#9a6aff'); } const p = (f * 0.8) % (g.b - g.a + 30); if (p < g.b - g.a - 14) { rect(ctx, g.a + p, 13, 14, 3, '#2a2e44'); rect(ctx, g.a + p + 4, 11, 5, 2, '#2a2e44'); px(ctx, g.a + p + 12, 16, f % 4 < 2 ? '#ff4a4a' : '#ffffff'); }
    const bolt = left(st, 'bolt'); if (bolt && bolt % 9 < 5) lightning(ctx, g.clock, 0, G - 68, bolt, '#ffffff'); else if (f % 130 < 3) lightning(ctx, g.clock + 14, 0, 40, 9); if (bolt) for (let k = 0; k < 50; k += 1) px(ctx, g.clock - k, G - 56 + k * 1.1, (k + f) % 3 ? '#9ad8ff' : '#ffffff');
    const drive = left(st, 'drive'); const q = drive ? W - (70 - drive) * 7 : fr(W, 0.72); if (q > fr(W, 0.55)) sprite(ctx, TIME_CAR.rows, TIME_CAR.pal, q, G + 4); if (drive) for (let k = 0; k < Math.min(60, (70 - drive) * 7); k += 4) for (const u of [0, 3]) flame(ctx, Math.round(q + 18 + k), G + 9 + u, f + k, 0.35);
  },
  eggs: [
    egg('הגשם הירוק', (g) => [2, 10, g.a - 8, g.G - 12], 'pill', 80, 'בחרת את האדומה. עכשיו כל האתר ירוק.'),
    egg('המכונה', (g) => [Math.round((g.a + g.b) / 2) - 16, g.G - 18, 32, 24], 'back', 70, 'הבטיח שיחזור. עומד במילה.'),
    egg('השעון', (g) => [g.clock - 11, g.G - 68, 23, 42], 'bolt', 60, 'עשר וארבע דקות. בדיוק בזמן.'),
    egg('המכונית', (g, W) => [fr(W, 0.72) - 2, g.G + 1, 22, 12], 'drive', 70, 'לאן שאנחנו הולכים לא צריך סימניות.'),
  ],
};
export function classicsCard(ctx, W, H, f) {
  const G = H - 6; skyZones(ctx, W, G + 1, [sky(0, '#020604', '#0a2a16'), sky(0.5, '#0c1430', '#1f2c58', '#5a5a80')], 0.14); codeRain(ctx, 0, Math.round(W * 0.44), G, f); const c = Math.round(W * 0.72); rect(ctx, c - 13, G - 11, 27, 12, '#8a8494'); for (let q = -11; q < 13; q += 5) rect(ctx, c + q, G - 9, 2, 9, '#c4bccc'); rect(ctx, c - 6, G - 28, 13, 18, '#9a92a4'); circle(ctx, c, G - 21, 5, '#fff6d8'); rect(ctx, c - 3, G - 21, 6, 1, '#1a1a22'); for (let k = 0; k < 4; k += 1) rect(ctx, c - 7 + k, G - 29 - k, 15 - k * 2, 1, '#6a6478'); if (f % 60 < 8 && f % 3) lightning(ctx, c, 0, G - 32, f); rect(ctx, 0, G, W, H, '#10141f'); rect(ctx, 0, G, W, 1, '#4a5a7a');
  sprite(ctx, TIME_CAR.rows, TIME_CAR.pal, W * 0.4 - ((f % 120) < 40 ? (f % 120) * 3 : 0), G); person(ctx, Math.round(W * 0.16), G + 3, { hair: '#0a0a0e', skin: '#e8c4a0', top: '#14141c', legs: '#0a0a10', cape: '#24243a' }, f);
}

// ---------------------------------------------------------------------------
// The blue box
// ---------------------------------------------------------------------------
function pepper(ctx, x, G, f, c = '#b8863a') { for (let k = 0; k < 9; k += 1) rect(ctx, x - 1 - k * 0.35, G - 9 + k, 9 + k * 0.7, 1, k % 3 === 1 ? '#e8c87a' : c); rect(ctx, x, G - 13, 8, 4, '#6a5a48'); rect(ctx, x + 1, G - 17, 6, 4, c); px(ctx, x, G - 18, '#fff6c8'); px(ctx, x + 7, G - 18, '#fff6c8'); rect(ctx, x - 5, G - 15, 6, 1, '#6a5a48'); px(ctx, x - 6, G - 15, f % 10 < 5 ? '#5ad0ff' : '#ffffff'); rect(ctx, x - 5, G - 11, 5, 1, '#9aa3ae'); }
export const WHO_SCENE = {
  place: 'גדול יותר מבפנים', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14); const rng = makeRng(5);
    skyZones(ctx, W, G + 1, [sky(0, '#0a1024', '#1f2c50', '#5a5a78'), sky(0.4, '#0a0a2a', '#2a1a6a', '#6a2a8a'), sky(0.76, '#3a1420', '#a83a34', '#f2a05a')], 0.14); stars(ctx, 0, fr(W, 0.4), 40, 8, 20);
    // A wet city with a tall clock.
    for (let x = 0; x < fr(W, 0.38);) { const w = 9 + Math.floor(rng() * 6); const h = 13 + rng() * 14; block(ctx, x, G, w, h, '#1c1f30', rng, { edge: '#30364e' }); rect(ctx, x + 2, G - h - 4, 2, 4, '#30364e'); x += w; } const c = (g.big = fr(W, 0.09)); rect(ctx, c - 5, G - 56, 11, 57, '#4a4238'); rect(ctx, c - 5, G - 56, 2, 56, '#6a5e4c'); for (let k = 0; k < 11; k += 1) rect(ctx, c - 6 + k * 0.5, G - 57 - k, 13 - k, 1, '#34302c'); circle(ctx, c, G - 49, 4, '#fff1c0'); rect(ctx, c, G - 52, 1, 4, '#1a1a22'); rect(ctx, c, G - 49, 3, 1, '#1a1a22'); for (let y = G - 40; y < G; y += 5) rect(ctx, c - 2, y, 1, 3, '#2c2822');
    // Another planet's dome, two suns.
    const d = (g.dome = fr(W, 0.88)); circle(ctx, d - 16, 17, 5, '#ffe8a0'); circle(ctx, d + 4, 12, 3, '#ffc070'); circle(ctx, d, G - 1, 21, '#7a3a34'); rect(ctx, d - 24, G, 50, 24, '#7a3a34'); for (const [q, h] of [[-12, 34], [-5, 44], [3, 40], [10, 30]]) { rect(ctx, d + q, G - h, 4, h, '#a85a40'); rect(ctx, d + q, G - h, 1, h, '#e0925a'); } for (let a = 3.14; a < 6.28; a += 0.02) if (a * 50 % 3 > 0.6) px(ctx, d + Math.cos(a) * 24, G + Math.sin(a) * 48, '#ffd8a0');
    groundZones(ctx, W, G, H, [at('#4a5470', '#141826', '#262c40'), at('#6a4aa8', '#140c34', '#2a1a5a', 0.4), at('#c86a44', '#4a1e20', '#7a3430', 0.76)], 0.08);
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const v = fr(W, 0.57); const spin = left(st, 'spin'); // The tunnel through time.
    for (let k = 0; k < 230; k += 1) { const t = ((k / 230) + f * (spin ? 0.03 : 0.008)) % 1; const r = t * t * 46; const a = k * 0.27 + f / (spin ? 6 : 22) + t * 5; px(ctx, v + Math.cos(a) * r, 47 + Math.sin(a) * r * 0.9, k % 5 === 0 ? '#ffffff' : k % 2 ? '#5a8af0' : '#c86af0'); }
    const gone = left(st, 'gone'); const lamp = f % 16 < 8; const b = POLICE_BOX(lamp); const x = fr(W, 0.27); if (!gone || f % (gone > 45 ? 6 : 3) < 2) sprite(ctx, b.rows, b.pal, x, G - 14); if (!gone || gone < 70) { const y = 38 + Math.round(Math.sin(f / 9) * 6); const s = POLICE_BOX(!lamp); sprite(ctx, s.rows, s.pal, v - 5 + Math.round(Math.cos(f / 11) * 5), y - 2, { flip: f % 20 < 10 }); } if (gone) for (let k = 0; k < 5; k += 1) px(ctx, x - 4 + k * 5, G + 4 - (f % 5), '#c8d0e8');
    rain(ctx, 0, fr(W, 0.38), G, f, 26, '#5a6a90');
    const mad = left(st, 'mad'); for (let k = 0; k < 3; k += 1) pepper(ctx, fr(W, 0.76) + k * 15 + (mad ? Math.round(Math.sin(f / 4 + k) * 3) : 0), G + 8 - (mad > 20 ? Math.round(Math.sin((mad / 80) * 3.14) * 24) : 0), f + k * 4, k === 1 ? '#c8a04a' : '#8a92a4'); if (mad && f % 8 < 4) rect(ctx, fr(W, 0.4), G - 3, fr(W, 0.36) - 8, 1, '#7ae0ff');
    const angel = left(st, 'angel'); const q = fr(W, 0.17); const near = angel ? Math.floor((90 - angel) / 22) * 5 : 0; const c = '#a8a8a0'; const shut = angel && angel % 22 > 19; if (!shut) { rect(ctx, q + near, G - 13, 5, 5, c); rect(ctx, q + near - 1, G - 8, 7, 12, c); for (let k = 0; k < 6; k += 1) { rect(ctx, q + near - 2 - k, G - 10 - k, 1, 9, '#8a8a84'); rect(ctx, q + near + 6 + k, G - 10 - k, 1, 9, '#c4c4bc'); } px(ctx, q + near + 1, G - 11, '#4a4a48'); px(ctx, q + near + 3, G - 11, '#4a4a48'); if (angel) rect(ctx, q + near + 1, G - 9, 3, 1, '#2a2a2a'); else rect(ctx, q + near, G - 11, 5, 2, '#c4c4bc'); }
  },
  eggs: [
    egg('התיבה הכחולה', (g, W) => [fr(W, 0.27) - 2, g.G - 15, 15, 21], 'gone', 90, 'הרעש הזה הוא בגלל שמישהו שכח להוריד את בלם היד.'),
    egg('הפסל', (g, W) => [fr(W, 0.17) - 8, g.G - 16, 20, 21], 'angel', 90, 'לא למצמץ.'),
    egg('המנהרה', (g, W) => [fr(W, 0.57) - 30, 14, 60, 62], 'spin', 80, 'חמש דקות, הוא אמר. עברו שתים עשרה שנה.'),
    egg('הרובוטים', (g, W) => [fr(W, 0.76) - 6, g.G - 11, 50, 21], 'mad', 80, 'הם כועסים על כולם באופן שווה. מדרגות כבר לא עוזרות.'),
  ],
};
export function whoCard(ctx, W, H, f) {
  const G = H - 5; skyZones(ctx, W, G + 1, [sky(0, '#0a0a2a', '#2a1a6a', '#6a2a8a')]); const v = Math.round(W * 0.5); for (let k = 0; k < 150; k += 1) { const t = ((k / 150) + f * 0.008) % 1; const r = t * t * W * 0.6; const a = k * 0.27 + f / 22 + t * 5; const y = 20 + Math.sin(a) * r * 0.6; if (y < G) px(ctx, v + Math.cos(a) * r, y, k % 5 === 0 ? '#ffffff' : k % 2 ? '#5a8af0' : '#c86af0'); } const b = POLICE_BOX(f % 16 < 8); sprite(ctx, b.rows, b.pal, v - 5 + Math.round(Math.cos(f / 11) * 5), 9 + Math.round(Math.sin(f / 9) * 3)); rect(ctx, 0, G, W, H, '#140c34'); rect(ctx, 0, G, W, 1, '#6a4aa8'); pepper(ctx, Math.round(W * 0.82), G + 2, f); pepper(ctx, Math.round(W * 0.1), G + 2, f + 5, '#8a92a4');
}
