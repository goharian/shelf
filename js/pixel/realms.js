// Fantasy worlds: a monster hunter's road, a school in a castle, seven kingdoms, a green kingdom, and the land of crystals.
// Original pixel art; shapes and colours only.

import { makeRng, rect, px, sprite, circle, ring } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, dome, pine, flame, burst, lightning } from './art.js';
import { HUNTER, DRAGON, HERO } from './sprites.js';
import { left, egg, person, block, turret, cloud, water, glow, scatter } from './kit.js';

const at = (top, body, speck, x = 0) => ({ at: x, top, body, speck });
const sky = (x, ...c) => ({ at: x, stops: c.map((v, i) => [i / (c.length - 1), v]) });

// ---------------------------------------------------------------------------
// The monster hunter
// ---------------------------------------------------------------------------
function horse(ctx, x, G, f, move) {
  const c = '#6a3f26'; const d = '#2a1a14';
  rect(ctx, x, G - 10, 13, 5, c); rect(ctx, x + 11, G - 14, 3, 6, c); rect(ctx, x + 13, G - 15, 5, 3, c); px(ctx, x + 13, G - 16, c); rect(ctx, x + 10, G - 15, 2, 6, d); rect(ctx, x + 14, G - 13, 2, 3, '#e8dcc8');
  rect(ctx, x - 2, G - 10, 2, 6, d); rect(ctx, x + 4, G - 11, 5, 2, '#8a2a24');
  const s = move && f % 6 < 3 ? 1 : 0; for (const [q, k] of [[0, s], [3, -s], [9, s], [12, -s]]) rect(ctx, x + q + k, G - 5, 1, 5, d);
}
function rider(ctx, x, y, f) { // a pale ghost on a pale horse
  const c = f % 4 < 2 ? '#8ad8f0' : '#5aa8d0';
  rect(ctx, x, y, 9, 3, c); rect(ctx, x - 3, y - 2, 3, 3, c); rect(ctx, x + 3, y - 5, 3, 5, '#d8f4ff'); px(ctx, x + 3, y - 6, '#d8f4ff'); px(ctx, x + 5, y - 6, '#d8f4ff');
  for (let k = 0; k < 9; k += 1) px(ctx, x + 9 + k, y + Math.round(Math.sin((f + k) / 2)), k % 2 ? c : '#2f5a80');
}
function griffin(ctx, x, y, f) {
  const up = f % 10 < 5; const c = '#2a1f2e';
  rect(ctx, x, y, 11, 3, c); rect(ctx, x - 3, y - 2, 4, 3, c); px(ctx, x - 4, y, '#d8a03a'); rect(ctx, x + 11, y + 1, 5, 1, c);
  for (let k = 0; k < 7; k += 1) rect(ctx, x + 3 + k, up ? y - 1 - k : y + 2 + Math.floor(k / 2), 2, up ? 2 : 1, c);
}
export const WITCHER_SCENE = {
  place: 'דרך עפר ולוח מודעות', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14);
    skyZones(ctx, W, G + 1, [sky(0, '#0d1420', '#1c3038', '#46605a'), sky(0.36, '#1a1830', '#5a3048', '#d87a4a'), sky(0.74, '#241c3a', '#7a4258', '#f2a860')], 0.16);
    stars(ctx, 0, fr(W, 0.5), 34, 7, Math.round(W * 0.09));
    g.moon = [fr(W, 0.16), 22]; circle(ctx, ...g.moon, 10, '#e8e4cc'); circle(ctx, g.moon[0] - 3, 20, 2, '#c8c4aa'); circle(ctx, g.moon[0] + 4, 26, 1, '#c8c4aa');
    ridge(ctx, 0, W, G - 24, 7, 0.05, 1, '#2a2c3c', G + 1); ridge(ctx, 0, W, G - 14, 4, 0.09, 3, '#1c2028', G + 1);
    scatter(5, 16, (a, b) => pine(ctx, a * W * 0.36, G - 2 + b * 3, 18 + b * 20, a > 0.5 ? '#0f1c1a' : '#152824'));
    const c = fr(W, 0.88);
    for (const [q, h, w] of [[-22, 26, 8], [-11, 40, 10], [2, 32, 9], [13, 22, 8]]) turret(ctx, c + q, G, w, h, '#5a4a58', '#3a2f40', '#8a3430');
    rect(ctx, c - 26, G - 12, 52, 13, '#4a3c4c'); for (let q = -26; q < 26; q += 4) rect(ctx, c + q, G - 14, 2, 2, '#4a3c4c');
    // The inn.
    const i = (g.inn = fr(W, 0.55)); rect(ctx, i, G - 17, 30, 18, '#8a6a48'); for (let q = 0; q < 30; q += 7) rect(ctx, i + q, G - 17, 1, 17, '#3f2a1c'); rect(ctx, i, G - 9, 30, 1, '#3f2a1c');
    for (let k = 0; k < 11; k += 1) rect(ctx, i - 3 + k, G - 18 - k, 36 - k * 2, 1, k % 3 ? '#6a4028' : '#54301e');
    rect(ctx, i + 12, G - 11, 6, 11, '#2a1a12'); for (const q of [3, 22]) rect(ctx, i + q, G - 14, 4, 4, '#ffcf6a');
    const b = (g.board = fr(W, 0.45)); rect(ctx, b, G - 13, 1, 13, '#4a3220'); rect(ctx, b + 13, G - 13, 1, 13, '#4a3220'); rect(ctx, b - 1, G - 17, 16, 9, '#6a482c'); rect(ctx, b - 2, G - 18, 18, 1, '#8a6038');
    for (const [x, y] of [[1, -15], [6, -16], [10, -14], [4, -12]]) rect(ctx, b + x, G + y, 3, 3, '#f0e4c4');
    groundZones(ctx, W, G, H, [at('#3f5a38', '#141f18', '#243424'), at('#8a6a44', '#2c2018', '#46331f', 0.4)], 0.1);
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G;
    const hunt = left(st, 'hunt'); if (hunt) for (let k = 0; k < 5; k += 1) rider(ctx, W + 40 - (110 - hunt) * (W / 85) + k * 21, 16 + (k % 3) * 9, f + k);
    griffin(ctx, W + 20 - ((f * 0.7) % (W + 60)), 38 + Math.round(Math.sin(f / 12) * 4), f);
    const fire = fr(W, 0.27); flame(ctx, fire, G + 5, f, 1); rect(ctx, fire - 4, G + 6, 9, 1, '#5b3a24');
    sprite(ctx, HUNTER.rows, HUNTER.pal, fire + 10, G - 9);
    if (left(st, 'potion')) { glow(ctx, fire + 15, G - 4, 16, f % 6 < 3 ? '#8af06a' : '#f2d24a'); }
    const up = left(st, 'roof'); if (up) horse(ctx, g.inn + 8, G - 28, f, false); else horse(ctx, fr(W, 0.35), G + 5, f, false);
    if (left(st, 'quest')) { const y = G - 27 + Math.round(Math.sin(f / 3) * 2); rect(ctx, g.board + 6, y, 2, 6, '#f2d24a'); rect(ctx, g.board + 6, y + 7, 2, 2, '#f2d24a'); }
    if (f % 30 < 26) for (const q of [3, 22]) glow(ctx, g.inn + q + 2, G - 12, 7, '#ffcf6a', 0.35);
  },
  eggs: [
    egg('לוח המודעות', (g) => [g.board - 2, g.G - 19, 19, 20], 'quest', 60, 'דרוש: מישהו עם שתי חרבות ובלי שאלות. התשלום בסוף.'),
    egg('הצייד', (g, W) => [fr(W, 0.27) + 7, g.G - 11, 16, 18], 'potion', 60, 'הממ.'),
    egg('הפונדק', (g) => [g.inn - 3, g.G - 29, 36, 29], 'roof', 90, 'הסוסה שלך שוב על הגג. אף אחד לא יודע איך.'),
    egg('הירח', (g) => [g.moon[0] - 11, 11, 23, 23], 'hunt', 110, 'הציד עובר בשמיים. לא להסתכל להם בעיניים.'),
  ],
};
export function witcherCard(ctx, W, H, f) {
  const G = H - 6; skyZones(ctx, W, G + 1, [sky(0, '#121a2a', '#3a3048', '#d87a4a')]);
  circle(ctx, W * 0.22, 10, 6, '#e8e4cc'); ridge(ctx, 0, W, G - 8, 4, 0.12, 2, '#1c2028', G + 1);
  scatter(4, 7, (a, b) => pine(ctx, W * 0.55 + a * W * 0.45, G, 12 + b * 14, '#10201c')); rect(ctx, 0, G, W, H, '#1c2a1c'); rect(ctx, 0, G, W, 1, '#4a6a3a');
  griffin(ctx, W + 10 - ((f * 0.5) % (W + 40)), 9 + Math.round(Math.sin(f / 9) * 2), f); sprite(ctx, HUNTER.rows, HUNTER.pal, W * 0.42, G - 14); horse(ctx, W * 0.14, G + 1, f, false); flame(ctx, Math.round(W * 0.66), G + 2, f, 0.8);
}

// ---------------------------------------------------------------------------
// The school in the castle
// ---------------------------------------------------------------------------
const STONE = ['#4a4664', '#312e48', '#1f2038'];
function school(ctx, c, G, k = 1) {
  const s = (n) => Math.round(n * k);
  for (const [q, h, w] of [[-34, 30, 8], [-22, 46, 9], [-8, 38, 14], [8, 60, 9], [22, 42, 10], [33, 26, 8]]) turret(ctx, c + s(q), G, s(w), s(h), ...STONE);
  rect(ctx, c - s(36), G - s(20), s(76), s(20) + 1, STONE[0]); for (let q = -34; q < 38; q += 5) rect(ctx, c + s(q), G - s(15), s(2), s(5), '#ffd27a');
}
function train(ctx, x, y, f) {
  rect(ctx, x, y - 5, 12, 5, '#b8242c'); rect(ctx, x + 8, y - 8, 4, 3, '#8a1a22'); rect(ctx, x + 1, y - 8, 2, 3, '#1a1a22'); rect(ctx, x, y - 1, 12, 1, '#f2c14e');
  for (let k = 1; k < 4; k += 1) { rect(ctx, x + k * 13, y - 6, 12, 6, '#8a1a22'); for (let q = 2; q < 11; q += 3) rect(ctx, x + k * 13 + q, y - 4, 2, 2, '#ffe08a'); }
  for (let k = 0; k < 7; k += 1) circle(ctx, x + 2 + k * 4, y - 11 - k + Math.round(Math.sin((f + k) / 4)), 1 + Math.floor(k / 3), k < 3 ? '#d8d4e4' : '#7a7890');
}
function owl(ctx, x, y, f) { const u = f % 8 < 4; rect(ctx, x, y, 5, 3, '#f4f0e8'); px(ctx, x, y + 1, '#1a1a22'); for (let k = 0; k < 4; k += 1) { px(ctx, x + 1 - k + 1, y - (u ? k + 1 : -k), '#d8d4cc'); px(ctx, x + 3 + k, y - (u ? k + 1 : -k), '#f4f0e8'); } rect(ctx, x + 1, y + 3, 3, 2, '#e8d8a8'); }
function broom(ctx, x, y, f, robe) { rect(ctx, x - 4, y + 2, 13, 1, '#a8743a'); rect(ctx, x - 7, y + 1, 4, 3, '#c89a4a'); rect(ctx, x, y - 2, 4, 4, robe); rect(ctx, x + 1, y - 5, 3, 3, '#e8b48e'); rect(ctx, x + 1, y - 6, 3, 1, '#2a1a14'); for (let k = 0; k < 5; k += 1) rect(ctx, x - 1 - k, y - 1 + Math.round(Math.sin((f + k) / 3)), 1, 2, robe); }
export const POTTER_SCENE = {
  place: 'רציף אחד, בין שניים אחרים', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 16);
    skyZones(ctx, W, G + 1, [sky(0, '#080a1e', '#1a1c48', '#4a3a78'), sky(0.6, '#0a0a20', '#241c50', '#6a3f78')], 0.2);
    stars(ctx, 0, W, 52, 31, Math.round(W * 0.2)); circle(ctx, fr(W, 0.9), 18, 9, '#f4f0d8'); circle(ctx, fr(W, 0.9) + 4, 16, 8, '#1a1840');
    ridge(ctx, 0, W, G - 18, 8, 0.045, 0.5, '#1c1c3c', G + 1);
    g.c = fr(W, 0.56); dome(ctx, g.c, Math.max(52, fr(W, 0.2)), G, 22, '#1a1a30', '#34345a'); school(ctx, g.c, G - 17);
    // A viaduct for the train.
    g.rail = G - 18; const e = fr(W, 0.3); rect(ctx, 0, g.rail, e, 4, '#5a546c'); for (let x = 0; x < e; x += 11) { rect(ctx, x, g.rail, 4, 19, '#4a445c'); for (let k = 0; k < 4; k += 1) { px(ctx, x + 4 + k, g.rail + 4, '#4a445c'); px(ctx, x + 10 - k, g.rail + 4, '#4a445c'); } }
    const t = (g.tree = fr(W, 0.86)); rect(ctx, t - 2, G - 16, 5, 17, '#2a2028'); for (let k = 0; k < 9; k += 1) for (const s of [-1, 1]) px(ctx, t + s * (2 + k), G - 16 - Math.round(k * 0.9), '#3a2c34');
    const h = (g.hoops = fr(W, 0.74)); [[0, 26], [8, 34], [16, 26]].forEach(([q, y]) => { rect(ctx, h + q, G - y, 1, y, '#c89a3a'); ring(ctx, h + q, G - y - 4, 3, 4, '#f2c14e', 0.1); });
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; water(ctx, 0, W, G, H, f, '#141a3c', '#34407a'); for (let q = -30; q < 34; q += 7) if ((f + q) % 9) rect(ctx, g.c + q, G + 2 + ((q + 60) % 5), 2, 1, '#c89a4a');
    const run = left(st, 'train') ? 3 : 1; g.tx = ((g.tx ?? 0) + run * 0.6) % (fr(W, 0.3) + 130);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, fr(W, 0.3), G); ctx.clip(); train(ctx, fr(W, 0.3) + 20 - g.tx, g.rail, f); ctx.restore();
    const mail = left(st, 'mail'); for (let k = 0; k < (mail ? 9 : 1); k += 1) { const x = ((f * 1.3 + k * 31) % (W + 30)) - 15; owl(ctx, x, 14 + ((k * 13) % 34) + Math.round(Math.sin(f / 6 + k) * 3), f + k); }
    const a = f / 16; const hx = g.hoops + 8; broom(ctx, hx + Math.round(Math.cos(a) * 24), G - 46 + Math.round(Math.sin(a * 2) * 8), f, '#a8242e'); broom(ctx, hx + Math.round(Math.cos(a + 2.4) * 26), G - 40 + Math.round(Math.sin(a * 2 + 1) * 9), f, '#2a7a4a');
    const s = f * 0.31; px(ctx, hx + Math.cos(s) * 18, G - 48 + Math.sin(s * 1.7) * 12, '#fff1b0'); if (left(st, 'snitch')) glow(ctx, Math.round(hx + Math.cos(s) * 18), Math.round(G - 48 + Math.sin(s * 1.7) * 12), 7, '#ffe27a', 0.9);
    const magic = left(st, 'magic'); if (magic) ['#f2c14e', '#e0525b', '#6ad0f0', '#7ed37a'].forEach((c, k) => burst(ctx, g.c - 36 + k * 24, 16 + (k % 2) * 8, (100 - magic - k * 10) % 40, c));
    if (left(st, 'tree')) { for (let k = 0; k < 12; k += 1) for (const q of [-1, 1]) px(ctx, g.tree + q * (3 + k), G - 17 - Math.round(Math.sin(f / 2 + k / 4) * k * 0.6), '#5a4650'); }
  },
  eggs: [
    egg('הטירה', (g) => [g.c - 38, g.G - 78, 78, 60], 'magic', 100, 'המדרגות זזו שוב. גם השיעור.'),
    egg('הרכבת', (g, W) => [0, g.rail - 14, fr(W, 0.3), 20], 'train', 90, 'הרציף נמצא. צריך רק לרוץ לתוך הקיר בביטחון.'),
    egg('העץ', (g) => [g.tree - 11, g.G - 28, 23, 29], 'tree', 50, 'העץ הזה מחזיר.'),
    egg('המגרש', (g) => [g.hoops - 14, g.G - 60, 46, 58], 'snitch', 90, 'משהו קטן ומוזהב עבר לך ליד האוזן.'),
    egg('השמיים', (g, W) => [fr(W, 0.33), 2, fr(W, 0.12), 22], 'mail', 90, 'דואר! המכתב שלך רק קצת מאחר.', 'דואר ינשופים'),
  ],
};
export function potterCard(ctx, W, H, f) {
  const G = H - 6; skyZones(ctx, W, G + 1, [sky(0, '#080a1e', '#241c50', '#6a3f78')]); stars(ctx, 0, W, 24, 5, 16); circle(ctx, W * 0.14, 9, 5, '#f4f0d8');
  school(ctx, Math.round(W * 0.58), G + 1, 0.56); water(ctx, 0, W, G, H, f, '#141a3c', '#3a4888'); owl(ctx, ((f * 0.8) % (W + 20)) - 10, 7, f); broom(ctx, Math.round(W * 0.18 + Math.cos(f / 14) * 8), 20 + Math.round(Math.sin(f / 7) * 3), f, '#a8242e');
}

// ---------------------------------------------------------------------------
// Seven kingdoms
// ---------------------------------------------------------------------------
function wolf(ctx, x, G, c) { rect(ctx, x, G - 6, 10, 4, c); rect(ctx, x + 8, G - 9, 5, 4, c); px(ctx, x + 9, G - 10, c); px(ctx, x + 11, G - 10, c); rect(ctx, x + 13, G - 7, 1, 1, '#1a1a22'); px(ctx, x + 11, G - 8, '#e0525b'); rect(ctx, x - 3, G - 7, 3, 2, c); for (const q of [0, 3, 7, 9]) rect(ctx, x + q, G - 2, 1, 2, c); }
export const WESTEROS_SCENE = {
  place: 'חומה, כס ודרקון אחד', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14);
    skyZones(ctx, W, G + 1, [sky(0, '#1c2a40', '#4a6a8a', '#b8d0dc'), sky(0.38, '#2a2c44', '#7a6a80', '#e8b890'), sky(0.72, '#3a1c2c', '#a8483a', '#ffb45a')], 0.14);
    const w = (g.wall = fr(W, 0.3)); scatter(3, Math.round(w / 3), (a, b) => rect(ctx, a * w, G - 58 + b * 8, 5, 60, a > 0.5 ? '#a8c8dc' : '#90b4cc'));
    rect(ctx, 0, G - 52, w, 53, '#a0c0d4'); scatter(8, w, (a, b, c) => rect(ctx, a * w, G - 52 + b * 50, 1, 3 + c * 8, c > 0.5 ? '#d4ecf6' : '#7a9ebc')); rect(ctx, 0, G - 54, w, 3, '#eef8fc'); rect(ctx, w * 0.6, G - 9, 8, 9, '#1a2430'); rect(ctx, w * 0.6 + 2, G - 60, 5, 7, '#4a3a30');
    ridge(ctx, w - 4, W, G - 16, 7, 0.06, 2, '#4a4458', G + 1);
    const c = (g.keep = fr(W, 0.5)); for (const [q, h, z] of [[-24, 30, 9], [-12, 44, 10], [0, 54, 11], [13, 36, 9]]) turret(ctx, c + q, G, z, h, '#9a5a48', '#6e3a34', '#4a2628'); rect(ctx, c - 28, G - 14, 56, 15, '#84493e'); for (let q = -28; q < 28; q += 4) rect(ctx, c + q, G - 16, 2, 2, '#84493e');
    // A chair made of swords.
    const t = (g.chair = fr(W, 0.68)); for (let k = -9; k <= 9; k += 1) rect(ctx, t + k, G - 15 - Math.round(9 - Math.abs(k) * 0.8 + (k % 2 ? 3 : 0)), 1, 22 - Math.abs(k), k % 2 ? '#8a94a4' : '#565e70'); rect(ctx, t - 6, G - 7, 13, 7, '#3a4050'); rect(ctx, t - 7, G - 8, 15, 2, '#aab4c4');
    groundZones(ctx, W, G, H, [at('#eef6fa', '#8aa4b8', '#b8d0dc'), at('#6a7a48', '#2c3024', '#424a30', 0.32), at('#c88a4a', '#4a2c22', '#6a4430', 0.74)], 0.05);
    for (const k of [0.79, 0.965]) { const x = fr(W, k); for (let q = 0; q < 14; q += 1) rect(ctx, x - q, G - 28 + q * 2, q * 2 + 1, 2, q % 3 ? '#b8743a' : '#d8984a'); }
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const w = g.wall;
    for (let k = 0; k < W / 7; k += 1) px(ctx, (k * 23 + f * 0.4) % (w * 1.3), (f * 0.7 + k * 17) % G, '#ffffff');
    const x = fr(W, 0.88) + Math.round(Math.cos(f / 34) * W * 0.07); const y = 26 + Math.round(Math.sin(f / 17) * 6); const d = DRAGON[Math.floor(f / 5) % DRAGON.length];
    const pal = d.pal; sprite(ctx, d.rows, pal, x - 11, y - 6);
    const hot = left(st, 'fire'); if (hot) for (let k = 0; k < 34; k += 1) circle(ctx, x - 12 - k, y + 1 + k * 0.7 + Math.sin(f + k) * 2, 1 + Math.floor(k / 9), k < 12 ? '#fff1b0' : k < 24 ? '#ffad42' : '#e0525b');
    const dead = left(st, 'dead'); if (dead) for (let k = 0; k < 7; k += 1) { const q = 6 + k * 9 + Math.round((120 - dead) * 0.15); person(ctx, q, G + 6 + (k % 2) * 4, { hair: '#d8e8f0', skin: '#7ab0c8', top: '#4a5a6a', legs: '#34404c' }, f + k, true); px(ctx, q + 3, G - 3 + (k % 2) * 4, '#5af0ff'); }
    const pack = left(st, 'wolf'); for (let k = 0; k < (pack ? 3 : 1); k += 1) wolf(ctx, w + 8 + k * 17, G + 8 - k * 2, ['#d8dce4', '#8a8e9c', '#4a4854'][k]); if (pack && f % 10 < 6) for (let k = 0; k < 3; k += 1) ring(ctx, w + 22, G - 2, 4 + k * 4, 3 + k * 3, '#ffffff', 0.4);
    const sit = left(st, 'sit'); if (sit) { person(ctx, g.chair - 2, G - 6, { hair: '#e8dcb0', skin: '#e8b48e', top: '#a8242e', legs: '#3a1a22' }, f); rect(ctx, g.chair - 2, G - 19, 5, 1, '#f2c14e'); }
    for (const [q, w2, y] of [[-24, 4, 48], [0, 5, 74], [13, 4, 54]]) rect(ctx, g.keep + q + w2, G - y, 1, 7, '#4a2628');
    for (const q of [-24, 0, 13]) for (let k = 0; k < 6; k += 1) rect(ctx, g.keep + q + 5 + k, G - (q === 0 ? 74 : q < 0 ? 48 : 54) + Math.round(Math.sin((f + k * 2) / 3)), 1, 3, '#c8303a');
  },
  eggs: [
    egg('החומה', (g) => [0, g.G - 60, g.wall - 2, 56], 'dead', 120, 'החורף הגיע. שוב לא הביאו מעיל.'),
    egg('הזאב', (g) => [g.wall, g.G - 6, 24, 18], 'wolf', 60, 'הלהקה נשארת ביחד.'),
    egg('הכס', (g) => [g.chair - 11, g.G - 30, 23, 31], 'sit', 90, 'לא נוח בכלל. מוזר שכולם רבים עליו.'),
    egg('הדרקון', (g, W) => [fr(W, 0.76), 10, fr(W, 0.23), 34], 'fire', 60, 'מילה אחת, והכול נהיה חם.'),
  ],
};
export function westerosCard(ctx, W, H, f) {
  const G = H - 5; skyZones(ctx, W, G + 1, [sky(0, '#2a3a54', '#6a8aa4', '#c8dce4'), sky(0.45, '#3a1c2c', '#a8483a', '#ffb45a')], 0.2);
  const w = Math.round(W * 0.34); rect(ctx, 0, G - 25, w, 26, '#a0c0d4'); scatter(8, 40, (a, b, c) => rect(ctx, a * w, G - 25 + b * 22, 1, 2 + c * 4, c > 0.5 ? '#d4ecf6' : '#7a9ebc')); rect(ctx, 0, G - 26, w, 2, '#eef8fc');
  for (const [q, h] of [[0.5, 14], [0.6, 20], [0.7, 13]]) turret(ctx, Math.round(W * q), G, 6, h, '#84493e', '#5e302c', '#3a2024'); rect(ctx, 0, G, W, H, '#33291f'); rect(ctx, 0, G, w, 2, '#ffffff');
  const d = DRAGON[Math.floor(f / 5) % DRAGON.length]; sprite(ctx, d.rows, d.pal, Math.round(W * 0.66 + Math.cos(f / 26) * W * 0.1), 3 + Math.round(Math.sin(f / 12) * 2)); for (let k = 0; k < 9; k += 1) px(ctx, (k * 13 + f * 0.4) % w, (f * 0.6 + k * 11) % G, '#ffffff');
}

// ---------------------------------------------------------------------------
// The green kingdom
// ---------------------------------------------------------------------------
function hen(ctx, x, G, f) { rect(ctx, x, G - 5, 6, 4, '#fffaf0'); rect(ctx, x + 5, G - 8, 3, 4, '#fffaf0'); px(ctx, x + 8, G - 7, '#f29a42'); px(ctx, x + 6, G - 9, '#e0525b'); px(ctx, x + 7, G - 7, '#1a1a22'); px(ctx, x - 1, G - 6, '#e8e0d0'); rect(ctx, x + 1 + (f % 4 < 2), G - 1, 1, 1, '#f29a42'); rect(ctx, x + 4, G - 1, 1, 1, '#f29a42'); }
function isle(ctx, x, y, w) { for (let k = 0; k < w * 0.5; k += 1) rect(ctx, x - w / 2 + k, y + k, w - k * 2, 1, k < 1 ? '#8ae05a' : k < 3 ? '#4a9a3f' : k % 3 ? '#a88a6a' : '#8a6e54'); rect(ctx, x - 3, y - 6, 2, 6, '#e8e0c8'); rect(ctx, x + 2, y - 6, 2, 6, '#c8c0a8'); rect(ctx, x - 4, y - 7, 9, 1, '#fffaf0'); }
export const ZELDA_SCENE = {
  place: 'שדה פתוח אחרי מערה חשוכה', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 16);
    skyZones(ctx, W, G + 1, [sky(0, '#2a6ac0', '#6ab4e8', '#e0f6f0'), sky(0.7, '#3a4a8a', '#c87a7a', '#ffd89a')], 0.3);
    cloud(ctx, fr(W, 0.13), 34, 5, '#ffffff', '#c8e4f4'); cloud(ctx, fr(W, 0.62), 40, 4, '#fff4e4');
    isle(ctx, fr(W, 0.26), 18, 26); isle(ctx, fr(W, 0.52), 12, 18);
    const v = (g.v = fr(W, 0.87)); for (let k = 0; k < 52; k += 1) rect(ctx, v - 5 - k * 0.75, G - 52 + k, 10 + k * 1.5, 1, k < 4 ? '#ffb347' : k % 5 ? '#5a3a44' : '#6e4650');
    ridge(ctx, 0, W, G - 16, 6, 0.05, 0, '#5a9ab0', G + 1); ridge(ctx, 0, W, G - 9, 4, 0.07, 2, '#4a9a5a', G + 1);
    const c = (g.c = fr(W, 0.6)); for (const [q, h, w] of [[-20, 22, 7], [-11, 34, 8], [-1, 46, 9], [9, 32, 8], [18, 20, 7]]) turret(ctx, c + q, G - 4, w, h, '#e4dccc', '#b0a89c', '#3a6ab0', '#5a6a8a'); rect(ctx, c - 22, G - 16, 48, 14, '#d4ccbc'); rect(ctx, c - 2, G - 12, 9, 9, '#4a3a34');
    groundZones(ctx, W, G, H, [at('#a8e05a', '#3f8a34', '#6ab84a'), at('#c8d05a', '#5a7a30', '#8aa048', 0.72)], 0.1);
    dome(ctx, fr(W, 0.12), Math.max(18, fr(W, 0.09)), G, 13, '#4a9a3a', '#a8e05a');
    const s = (g.stone = fr(W, 0.37)); rect(ctx, s - 6, G - 3, 13, 4, '#8a8e98'); rect(ctx, s - 4, G - 5, 9, 2, '#a8acb8');
    const o = (g.shrine = fr(W, 0.745)); rect(ctx, o - 6, G - 12, 13, 13, '#4a3c34'); rect(ctx, o - 4, G - 15, 9, 3, '#5a4a40'); rect(ctx, o - 2, G - 8, 5, 8, '#1a1414');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; for (let x = 0; x < W; x += 3) { const s = Math.round(Math.sin(x * 0.2 + f / 8)); rect(ctx, x + s, G - 2, 1, 2, '#a8e05a'); }
    for (let k = 0; k < 26; k += 1) { const a = k / 26 * 6.28 + f / 40; circle(ctx, g.v + Math.cos(a) * 17, G - 46 + Math.sin(a) * 4, 2, k % 2 ? '#7a4458' : '#94586a'); }
    const pull = left(st, 'pull'); const y = pull ? Math.round(Math.sin((pull / 70) * Math.PI) * 14) : 0; const s = g.stone;
    rect(ctx, s, G - 14 - y, 1, 10, '#dfe9f4'); rect(ctx, s + 1, G - 14 - y, 1, 10, '#9ab4cc'); rect(ctx, s - 2, G - 15 - y, 6, 1, '#4a5ac0'); rect(ctx, s, G - 19 - y, 2, 4, '#4a5ac0'); px(ctx, s, G - 15 - y, '#f2d24a'); if (pull) glow(ctx, s, G - 12 - y, 15, '#fff6c8', 0.8);
    sprite(ctx, HERO.rows, HERO.pal, s - 20, G + 6 - HERO.rows.length);
    const mad = left(st, 'hens'); const hx = fr(W, 0.12); if (mad) for (let k = 0; k < 14; k += 1) hen(ctx, ((f * 5 + k * 29) % (W + 20)) - 10, 20 + ((k * 23) % (G - 16)), f + k); else hen(ctx, hx + Math.round(Math.sin(f / 20) * 6), G - 11, f);
    const lit = left(st, 'shrine'); const c = lit ? '#5af0ff' : '#ff9a3a'; for (const [a, b] of [[-5, -10], [5, -10], [0, -14], [-1, -3], [1, -3]]) px(ctx, g.shrine + a, G + b, f % 10 < 8 ? c : '#ffffff'); if (lit) { for (let k = 0; k < G - 14; k += 1) if ((k + f) % 3) rect(ctx, g.shrine, k, 1, 1, '#8af4ff'); glow(ctx, g.shrine, G - 8, 14, '#5af0ff', 0.6); }
    const a = f / 7; const fx = s + 10 + Math.cos(a) * 14; const fy = G - 26 + Math.sin(a * 1.4) * 8; circle(ctx, fx, fy, 1, '#e8f8ff'); px(ctx, fx - 2, fy - 1 - (f % 2), '#9ad8ff'); px(ctx, fx + 2, fy - 1 - (f % 2), '#9ad8ff'); if (left(st, 'fairy')) glow(ctx, Math.round(fx), Math.round(fy), 9, '#9ad8ff', 1);
  },
  eggs: [
    egg('התרנגולת', (g, W) => [fr(W, 0.12) - 12, g.G - 22, 28, 14], 'hens', 90, 'לא היית צריך לעשות את זה. עכשיו הן כולן כאן.'),
    egg('החרב שבאבן', (g) => [g.stone - 7, g.G - 21, 15, 22], 'pull', 70, 'היא מחכה למישהו ששבר מספיק כדים.'),
    egg('הפיה', (g) => [g.stone + 9, g.G - 40, 22, 24], 'fairy', 60, 'היי! תקשיבו! היי!'),
    egg('המקדש', (g) => [g.shrine - 8, g.G - 17, 17, 18], 'shrine', 80, 'חידה אחת קטנה. נתראה בעוד שעה.'),
  ],
};
export function zeldaCard(ctx, W, H, f) {
  const G = H - 7; skyZones(ctx, W, G + 1, [sky(0, '#2a6ac0', '#6ab4e8', '#e0f6f0')]); isle(ctx, Math.round(W * 0.24), 10, 18); cloud(ctx, (f * 0.2) % (W + 30) - 10, 17, 3, '#ffffff'); ridge(ctx, 0, W, G - 5, 3, 0.09, 1, '#4a9a5a', G + 1);
  const c = Math.round(W * 0.66); for (const [q, h] of [[-11, 13], [-4, 21], [4, 15]]) turret(ctx, c + q, G, 6, h, '#e4dccc', '#b0a89c', '#3a6ab0', null); rect(ctx, 0, G, W, H, '#3f8a34'); rect(ctx, 0, G, W, 1, '#a8e05a');
  sprite(ctx, HERO.rows, HERO.pal, Math.round(W * 0.28), G + 3 - HERO.rows.length); hen(ctx, Math.round(W * 0.88 + Math.sin(f / 14) * 3), G + 4, f); const a = f / 7; circle(ctx, W * 0.46 + Math.cos(a) * 5, G - 13 + Math.sin(a * 1.4) * 4, 1, '#e8f8ff');
}

// ---------------------------------------------------------------------------
// The land of crystals
// ---------------------------------------------------------------------------
function crystal(ctx, x, y, h, c, l, d) { const w = h * 0.32; for (let k = 0; k < h; k += 1) { const q = Math.round(k < h * 0.3 ? (k / (h * 0.3)) * w : ((h - k) / (h * 0.7)) * w); rect(ctx, x - q, y - h / 2 + k, q + 1, 1, c); rect(ctx, x + 1, y - h / 2 + k, q, 1, d); if (q > 1) px(ctx, x - q + 1, y - h / 2 + k, l); } }
function airship(ctx, x, y, f) { for (let k = 0; k < 7; k += 1) rect(ctx, x + k, y + k, 34 - k * 2, 1, k % 3 ? '#8a5a34' : '#b07a44'); rect(ctx, x - 5, y - 2, 6, 3, '#8a5a34'); rect(ctx, x + 32, y - 4, 4, 5, '#8a5a34'); rect(ctx, x, y - 1, 34, 1, '#f2c14e'); for (const q of [7, 17, 27]) { rect(ctx, x + q, y - 13, 1, 13, '#5a3a24'); rect(ctx, x + q - 5 + (f % 4 < 2 ? 0 : 1), y - 14, f % 4 < 2 ? 11 : 9, 1, '#e8e4d8'); } rect(ctx, x + 10, y - 9, 6, 6, '#e8dcc0'); rect(ctx, x + 20, y - 9, 6, 6, '#e8dcc0'); }
function bird(ctx, x, G, f, move) { const y = move && f % 6 < 3 ? 1 : 0; rect(ctx, x, G - 11 + y, 9, 6, '#f2c94a'); rect(ctx, x + 7, G - 18 + y, 3, 8, '#f2c94a'); rect(ctx, x + 7, G - 20 + y, 4, 4, '#ffe07a'); rect(ctx, x + 11, G - 18 + y, 2, 2, '#e8863a'); px(ctx, x + 9, G - 19 + y, '#1a1a22'); rect(ctx, x - 3, G - 13 + y, 4, 3, '#ffe07a'); rect(ctx, x + 2, G - 9 + y, 5, 2, '#d8a430'); rect(ctx, x + 2 + (y ? 1 : 0), G - 5, 1, 5, '#e8863a'); rect(ctx, x + 6 - (y ? 1 : 0), G - 5, 1, 5, '#e8863a'); }
function mage(ctx, x, G, f) { for (let k = 0; k < 6; k += 1) rect(ctx, x + 3 - k * 0.5, G - 15 + k, 2 + k, 1, '#d8b05a'); rect(ctx, x - 2, G - 9, 12, 1, '#b08a3a'); rect(ctx, x + 1, G - 8, 6, 3, '#0a0a12'); px(ctx, x + 3, G - 7, '#ffe86a'); px(ctx, x + 5, G - 7, '#ffe86a'); rect(ctx, x, G - 5, 8, 5, '#2f4a9a'); rect(ctx, x + 9, G - 12 + (f % 20 < 10), 1, 12, '#8a5a34'); }
export const FANTASY_SCENE = {
  place: 'גביש, ספינת אוויר והרבה מנגינות', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14);
    skyZones(ctx, W, G + 1, [sky(0, '#120c34', '#3a2a7a', '#8a6ac8'), sky(0.38, '#1a3a7a', '#5a9ad0', '#f0d8e8'), sky(0.72, '#0a1c1c', '#1a4a40', '#4aa87a')], 0.16);
    stars(ctx, 0, fr(W, 0.4), 40, 9, Math.round(W * 0.1));
    ridge(ctx, 0, W, G - 15, 7, 0.055, 1, '#3a3a6a', G + 1);
    // A tree as tall as the clouds.
    const t = (g.tree = fr(W, 0.5)); for (let k = 0; k < 46; k += 1) { const w = 5 + Math.round((k / 46) ** 4 * 12); rect(ctx, t - w, G - 46 + k, w * 2, 1, k % 4 ? '#5a4a44' : '#6e5c50'); } for (const [q, y, r] of [[-20, 48, 10], [18, 50, 11], [-8, 60, 12], [9, 62, 10], [0, 50, 11], [-28, 42, 6], [29, 44, 7]]) circle(ctx, t + q, G - y, r, q % 2 ? '#4aa86a' : '#5ab87a'); scatter(6, 60, (a, b) => px(ctx, t - 30 + a * 62, G - 70 + b * 32, '#a8f0b8'));
    // The city that drinks the planet.
    const c = (g.city = fr(W, 0.86)); const rng = makeRng(12); for (let x = fr(W, 0.72); x < W;) { const w = 7 + Math.floor(rng() * 7); block(ctx, x, G, w, 14 + rng() * 22, '#10201f', rng, { edge: '#23423c', lights: ['#7af0b0', '#f2c14e'], chance: 0.3 }); x += w + 1; }
    rect(ctx, c - 9, G - 46, 19, 47, '#1a2c2c'); rect(ctx, c - 12, G - 48, 25, 3, '#34544c'); rect(ctx, c + 5, G - 45, 4, 45, '#2a443e'); for (let y = G - 40; y < G; y += 6) rect(ctx, c - 7, y, 11, 2, '#7af0b0');
    groundZones(ctx, W, G, H, [at('#8a7ad8', '#241c44', '#3f3270'), at('#8ad06a', '#2c5a3a', '#4a8a50', 0.32), at('#4a6a5a', '#14201e', '#243632', 0.72)], 0.05);
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const all = [['#5ab0ff', '#e0f4ff', '#2a62b8'], ['#ff6a5a', '#ffe0d0', '#a82a34'], ['#5ae08a', '#e0ffe8', '#2a8a54'], ['#ffd04a', '#fffbe0', '#b88020']];
    const shine = left(st, 'shine'); all.forEach((c, k) => { const x = fr(W, 0.045 + k * 0.075); const y = G - 26 - (k % 2) * 13 + Math.round(Math.sin(f / 9 + k) * 2); if (shine) glow(ctx, x, y, 13, c[0], 0.9); crystal(ctx, x, y, 20, ...c); if ((f + k * 7) % 30 < 3) px(ctx, x - 2, y - 6, '#ffffff'); });
    const fast = left(st, 'ship') ? 4 : 0.8; g.sx = ((g.sx ?? W * 0.4) + fast) % (W + 80); airship(ctx, g.sx - 40, 24 + Math.round(Math.sin(f / 14) * 2), f);
    const race = left(st, 'race'); const bx = race ? ((90 - race) * 5 + W * 0.36) % (W + 20) : fr(W, 0.36); bird(ctx, bx, G + 7, f, race > 0); if (race && f % 2) px(ctx, bx - 5, G + 5, '#ffffff');
    mage(ctx, fr(W, 0.62), G + 6, f); const cast = left(st, 'cast'); if (cast) { const x = fr(W, 0.62) + 26; if (cast > 40) flame(ctx, x, G + 4, f, 2); else if (cast > 20) crystal(ctx, x, G - 5, 18, '#a8e8ff', '#ffffff', '#5ab0e0'); else lightning(ctx, x, 6, G + 3, f); }
    const mako = left(st, 'mako'); for (let k = 0; k < (mako ? 40 : 10); k += 1) { const y = G - ((f * 0.8 + k * 9) % 74); px(ctx, g.city - 26 + ((k * 17) % 54) + Math.sin(y / 8 + k) * 3, y, k % 3 ? '#7af0b0' : '#e0fff0'); }
  },
  eggs: [
    egg('הגבישים', (g, W) => [fr(W, 0.01), g.G - 52, fr(W, 0.3), 40], 'shine', 80, 'ארבעה גבישים, עולם אחד, ושם של משחק שמבטיח שזה האחרון.'),
    egg('הציפור הצהובה', (g, W) => [fr(W, 0.36) - 5, g.G - 14, 20, 22], 'race', 90, 'קווֶה!'),
    egg('הקוסם', (g, W) => [fr(W, 0.62) - 3, g.G - 11, 15, 18], 'cast', 60, 'אש, קרח, ברק. בסדר הזה.'),
    egg('השמיים', (g, W) => [fr(W, 0.33), 8, fr(W, 0.34), 14], 'ship', 70, 'סוף סוף קיבלת ספינה. עכשיו כל המפה פתוחה.', 'ספינת האוויר'),
    egg('הכור', (g) => [g.city - 12, g.G - 49, 25, 49], 'mako', 80, 'החשמל כאן זול. מישהו אחר משלם.'),
  ],
};
export function fantasyCard(ctx, W, H, f) {
  const G = H - 6; skyZones(ctx, W, G + 1, [sky(0, '#120c34', '#3a2a7a', '#c88ac8')]); stars(ctx, 0, W, 20, 9, 14); ridge(ctx, 0, W, G - 5, 3, 0.1, 1, '#3a3a6a', G + 1); rect(ctx, 0, G, W, H, '#2c5a3a'); rect(ctx, 0, G, W, 1, '#8ad06a');
  crystal(ctx, Math.round(W * 0.2), 17 + Math.round(Math.sin(f / 9)), 19, '#5ab0ff', '#e0f4ff', '#2a62b8'); airship(ctx, ((f * 0.5) % (W + 60)) - 38, 14, f); bird(ctx, Math.round(W * 0.76), G + 3, f, false); mage(ctx, Math.round(W * 0.5), G + 3, f);
}
