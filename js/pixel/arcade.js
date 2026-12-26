// Worlds from games and animation: four games that went to the screen, pocket creatures, a martial tournament, and a neon city.
// Original pixel art; shapes and colours only.

import { makeRng, rect, px, sprite, circle, ring, text } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, dome, flame, burst } from './art.js';
import { BALL } from './sprites.js';
import { left, egg, person, block, turret, cloud, water, glow, rain, mesa, scatter } from './kit.js';

const at = (top, body, speck, x = 0) => ({ at: x, top, body, speck });
const sky = (x, ...c) => ({ at: x, stops: c.map((v, i) => [i / (c.length - 1), v]) });

// ---------------------------------------------------------------------------
// From the game to the screen
// ---------------------------------------------------------------------------
function giraffe(ctx, x, G, f) { const c = '#d8a04a'; const d = '#8a5a2a'; const n = f % 60 < 20 ? 1 : 0; rect(ctx, x, G - 14, 13, 6, c); for (const q of [0, 3, 9, 12]) rect(ctx, x + q, G - 8, 1, 8, c); for (let k = 0; k < 15; k += 1) rect(ctx, x + 11 + Math.floor(k / 4), G - 15 - k + n, 3, 1, k % 4 === 1 ? d : c); rect(ctx, x + 14, G - 32 + n, 6, 3, c); px(ctx, x + 14, G - 34 + n, d); px(ctx, x + 16, G - 34 + n, d); for (const [a, b] of [[2, -12], [6, -13], [9, -11], [4, -10]]) rect(ctx, x + a, G + b, 2, 1, d); }
export const SCREEN_SCENE = {
  place: 'לוחצים התחלה, ואז מגיע הפופקורן', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14); const rng = makeRng(77); g.z = [0, 0.26, 0.5, 0.76].map((k) => fr(W, k));
    skyZones(ctx, W, G + 1, [sky(0, '#4a7a8a', '#a8c8b0', '#f2e4b0'), sky(0.26, '#4a3a24', '#b8883a', '#f2d88a'), sky(0.5, '#1a0a34', '#5a1a6a', '#f23a8a'), sky(0.76, '#0c0a1a', '#3a1a2a', '#a82a34')], 0.06);
    // A city given back to the plants.
    for (let x = 0; x < g.z[1] - 6;) { const w = 9 + Math.floor(rng() * 7); const h = 20 + rng() * 34; block(ctx, x, G, w, h, '#5a6a64', rng, { edge: '#7a8a80', lights: ['#34443f'], chance: 0.7 }); for (let k = 0; k < 8; k += 1) rect(ctx, x + rng() * w, G - h - 1 + rng() * 5, 2, 3 + rng() * 9, '#5a9a4a'); x += w + 2; }
    // The dust, the round door, the sign that still smiles.
    ridge(ctx, g.z[1], g.z[2], G - 12, 5, 0.08, 1, '#8a6a34', G + 1); const d = (g.door = fr(W, 0.4)); circle(ctx, d, G - 10, 14, '#5a5244'); circle(ctx, d, G - 10, 11, '#2f5a8a'); ring(ctx, d, G - 10, 9, 9, '#f2c14e', 0.06); text(ctx, '42', d - 3, G - 12, '#f2c14e'); for (let a = 0; a < 6.28; a += 0.785) rect(ctx, d + Math.cos(a) * 12 - 1, G - 11 + Math.sin(a) * 12, 3, 3, '#8a8270'); const s = fr(W, 0.3); rect(ctx, s, G - 22, 1, 22, '#4a3a24'); rect(ctx, s - 6, G - 30, 14, 9, '#c84a34'); text(ctx, 'HI!', s - 4, G - 28, '#fff1c0');
    // Neon.
    for (let x = g.z[2]; x < g.z[3] - 4;) { const w = 8 + Math.floor(rng() * 7); const h = 24 + rng() * 38; block(ctx, x, G, w, h, '#160c2a', rng, { edge: '#5a2a8a', lights: ['#f23a8a', '#3af0f0', '#f2e03a'], chance: 0.45 }); x += w + 1; } g.sign = fr(W, 0.61);
    // Somebody's castle.
    const c = (g.castle = fr(W, 0.89)); circle(ctx, c - 6, 25, 12, '#f2d8c0'); circle(ctx, c - 9, 22, 2, '#d8b49a'); for (const [q, h, w] of [[-19, 28, 7], [-9, 44, 8], [1, 58, 8], [11, 36, 7]]) turret(ctx, c + q, G, w, h, '#241a2c', '#17101e', '#3a1a28', '#ff5a4a'); rect(ctx, c - 21, G - 16, 42, 17, '#1f1626');
    groundZones(ctx, W, G, H, [at('#7ab05a', '#34443a', '#4a6a44'), at('#d8b060', '#5a4424', '#80622f', 0.26), at('#f23a8a', '#140a24', '#3a1a54', 0.5), at('#5a2a3a', '#140e1a', '#2c1c2c', 0.76)], 0.03);
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const eat = left(st, 'eat'); giraffe(ctx, fr(W, 0.09) + (eat ? Math.round((90 - eat) / 4) : 0), G + 3, f); if (eat) for (let k = 0; k < 4; k += 1) px(ctx, fr(W, 0.09) + 24 + k * 3, G - 30 + ((f + k * 5) % 14), '#7ad05a'); person(ctx, fr(W, 0.2), G + 7, { hair: '#6a4428', skin: '#e8b48e', top: '#5a7a9a', legs: '#3a4250' }, f); person(ctx, fr(W, 0.2) + 9, G + 8, { hair: '#a8562e', skin: '#f0c4a0', top: '#a84a44', legs: '#3a4250' }, f + 9);
    const boom = left(st, 'boom'); if (boom) { const t = 90 - boom; const x = fr(W, 0.34); const y = G - 8 - Math.min(40, t); for (let k = 0; k < Math.min(40, t); k += 1) rect(ctx, x - 2 - (k % 3), G - 8 - k, 5 + (k % 3) * 2, 1, k % 3 ? '#e8884a' : '#ffd08a'); if (t > 8) for (const [q, r] of [[-7, 5], [0, 8], [7, 5]]) { circle(ctx, x + q, y, r, '#c85a34'); circle(ctx, x + q, y - 1, Math.max(1, r - 2), '#ffb85a'); } } else if (f % 90 < 60) { const x = g.z[1] + ((f * 1.2) % (g.z[2] - g.z[1])); circle(ctx, x, G + 5 - Math.abs(Math.sin(f / 5)) * 4, 3, '#8a6a3a'); circle(ctx, x, G + 5 - Math.abs(Math.sin(f / 5)) * 4, 1, '#c89a5a'); }
    const net = left(st, 'net'); const on = f % 23 > 2; if (on) { rect(ctx, g.sign - 13, 34, 27, 11, '#f23a8a'); rect(ctx, g.sign - 12, 35, 25, 9, '#160c2a'); text(ctx, net ? 'HACK' : 'NOVA', g.sign - 7, 37, net ? '#3af0f0' : '#f2e03a'); } const cx = (f * 2.2) % (g.z[3] - g.z[2] + 20); if (cx < g.z[3] - g.z[2] - 9) { rect(ctx, g.z[2] + cx, 54, 9, 3, '#8a90b0'); px(ctx, g.z[2] + cx + 9, 55, '#ffffff'); px(ctx, g.z[2] + cx - 1, 55, '#ff3a4a'); } if (net) for (let k = 0; k < 40; k += 1) rect(ctx, g.z[2] + ((k * 31 + f * 7) % (g.z[3] - g.z[2] - 6)), (k * 13) % G, 2 + (k % 5), 1, k % 2 ? '#3af0f0' : '#f2e03a');
    const punk = fr(W, 0.7); person(ctx, punk, G + 7, { hair: '#5ab8f0', skin: '#f0c4a0', top: '#4a2a5a', legs: '#24182f' }, f); rect(ctx, punk + 2, G - 3, 1, 5, '#5ab8f0'); if (left(st, 'spark')) for (let k = 0; k < 16; k += 1) { const a = k * 0.4 + f / 3; px(ctx, punk + 2 + Math.cos(a) * (6 + (f % 8)), G + 1 + Math.sin(a) * (5 + (f % 7)), k % 2 ? '#5af0ff' : '#ff6ad0'); }
    const night = left(st, 'night'); for (let k = 0; k < (night ? 26 : 4); k += 1) { const x = g.z[3] + 4 + ((k * 19 + f * (1 + (k % 3) * 0.4)) % (W - g.z[3])); const y = 10 + ((k * 23) % 50) + Math.sin(f / 5 + k) * 4; const u = (f + k) % 6 < 3 ? -1 : 1; px(ctx, x, y, '#05040a'); px(ctx, x - 1, y + u, '#05040a'); px(ctx, x + 1, y + u, '#05040a'); px(ctx, x - 2, y + u, '#05040a'); px(ctx, x + 2, y + u, '#05040a'); }
  },
  eggs: [
    egg('הג׳ירפה', (g, W) => [fr(W, 0.09) - 2, g.G - 32, 26, 36], 'eat', 90, 'רגע אחד שקט. תיהנו ממנו, הוא לא יימשך.'),
    egg('הדלת העגולה', (g) => [g.door - 14, g.G - 24, 28, 28], 'boom', 90, 'בחוץ יפה היום. קצת זוהר.'),
    egg('השלט', (g) => [g.sign - 14, 33, 29, 13], 'net', 60, 'מישהו נכנס לרשת. עכשיו לשלט יש דעות.'),
    egg('השיער הכחול', (g, W) => [fr(W, 0.7) - 4, g.G - 6, 14, 15], 'spark', 60, 'לא לגעת. זה כמעט מוכן. זה כמעט תמיד כמעט מוכן.'),
    egg('הטירה', (g) => [g.castle - 21, g.G - 60, 40, 60], 'night', 80, 'בעל הבית ער רק בלילה, ומצב הרוח בהתאם.'),
  ],
};
export function screenCard(ctx, W, H, f) {
  const G = H - 5; skyZones(ctx, W, G + 1, [sky(0, '#4a7a8a', '#f2e4b0'), sky(0.34, '#1a0a34', '#5a1a6a', '#f23a8a'), sky(0.7, '#0c0a1a', '#a82a34')], 0.1); const rng = makeRng(8);
  for (let x = Math.round(W * 0.36); x < W * 0.66;) { const w = 6 + Math.floor(rng() * 4); block(ctx, x, G, w, 9 + rng() * 17, '#160c2a', rng, { edge: '#5a2a8a', lights: ['#f23a8a', '#3af0f0'] }); x += w + 1; } circle(ctx, W * 0.82, 11, 6, '#f2d8c0'); for (const [q, h] of [[0.74, 13], [0.82, 21], [0.9, 15]]) turret(ctx, Math.round(W * q), G, 6, h, '#241a2c', '#17101e', '#3a1a28', '#ff5a4a'); rect(ctx, 0, G, W, H, '#1c1626'); rect(ctx, 0, G, W * 0.34, H, '#34443a'); rect(ctx, 0, G, W * 0.34, 1, '#7ab05a'); giraffe(ctx, Math.round(W * 0.08), G + 1, f); person(ctx, Math.round(W * 0.5), G + 3, { hair: '#5ab8f0', skin: '#f0c4a0', top: '#4a2a5a', legs: '#24182f' }, f);
}

// ---------------------------------------------------------------------------
// Pocket creatures (made up for this page)
// ---------------------------------------------------------------------------
function foxling(ctx, x, G, f) { const h = f % 10 < 5 ? 0 : 1; rect(ctx, x, G - 6 - h, 8, 5, '#e8743a'); rect(ctx, x + 5, G - 11 - h, 7, 6, '#f28a4a'); px(ctx, x + 5, G - 13 - h, '#f28a4a'); px(ctx, x + 11, G - 13 - h, '#f28a4a'); rect(ctx, x + 5, G - 12 - h, 2, 1, '#f28a4a'); rect(ctx, x + 10, G - 12 - h, 2, 1, '#f28a4a'); px(ctx, x + 7, G - 9 - h, '#1a1a22'); px(ctx, x + 10, G - 9 - h, '#1a1a22'); rect(ctx, x + 8, G - 7 - h, 3, 1, '#fff1d8'); for (let k = 0; k < 4; k += 1) px(ctx, x - 1 - k, G - 6 - k - h, k > 1 ? '#ffe08a' : '#f2603a'); rect(ctx, x + 1, G - 1, 2, 1, '#a84a24'); rect(ctx, x + 6, G - 1, 2, 1, '#a84a24'); }
function sprout(ctx, x, G, f) { const h = f % 14 < 7 ? 0 : 1; circle(ctx, x + 4, G - 5 - h, 4, '#5ac07a'); px(ctx, x + 3, G - 6 - h, '#14241a'); px(ctx, x + 6, G - 6 - h, '#14241a'); rect(ctx, x + 4, G - 13 - h, 1, 4, '#2f7a44'); rect(ctx, x + 1, G - 14 - h, 3, 2, '#8af07a'); rect(ctx, x + 5, G - 14 - h, 3, 2, '#8af07a'); }
function puddle(ctx, x, G, f) { const h = f % 12 < 6 ? 0 : 1; rect(ctx, x, G - 6 - h, 10, 5, '#4a9af0'); rect(ctx, x + 1, G - 9 - h, 8, 4, '#7ac0ff'); px(ctx, x + 3, G - 7 - h, '#14142a'); px(ctx, x + 7, G - 7 - h, '#14142a'); rect(ctx, x + 4, G - 11 - h, 2, 2, '#c8ecff'); rect(ctx, x + 1, G - 1, 2, 1, '#2a62b8'); rect(ctx, x + 7, G - 1, 2, 1, '#2a62b8'); }
function sleeper(ctx, x, G, f, awake) { const b = Math.round(Math.sin(f / 12)); dome(ctx, x, 19, G, 21 + b, '#3a6a7a', '#5a94a4'); dome(ctx, x, 13, G, 15 + b, '#f0e4c8'); rect(ctx, x - 6, G - 26 - b, 13, 6, '#3a6a7a'); px(ctx, x - 6, G - 28 - b, '#3a6a7a'); px(ctx, x + 6, G - 28 - b, '#3a6a7a'); for (const q of [-4, 2]) rect(ctx, x + q, G - 23 - b, 3, awake ? 2 : 1, awake ? '#ffffff' : '#14242a'); if (!awake) for (let k = 0; k < 3; k += 1) { const t = (f + k * 14) % 42; text(ctx, 'Z', x + 9 + t / 4, G - 28 - t / 2, '#d8ecff'); } }
function sunbird(ctx, x, y, f) { const u = f % 8 < 4; for (let k = 0; k < 12; k += 1) { const c = k < 4 ? '#ffe08a' : k < 8 ? '#f2a03a' : '#e0525b'; rect(ctx, x + 4 + k, y - (u ? k * 0.6 : -k * 0.4), 1, 3, c); rect(ctx, x - k, y - (u ? k * 0.6 : -k * 0.4), 1, 3, c); } rect(ctx, x, y, 5, 4, '#ffe08a'); rect(ctx, x + 1, y - 3, 3, 3, '#ffe08a'); for (let k = 0; k < 9; k += 1) px(ctx, x + 2 + Math.sin((f + k) / 4) * 2, y + 4 + k, ['#ffe08a', '#7ed37a', '#5ab0ff'][k % 3]); }
export const CREATURES_SCENE = {
  place: 'שלושה כדורים ודרך עפר אחת', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 18);
    skyZones(ctx, W, G + 1, [sky(0, '#4a9ae8', '#8ad0f4', '#e4f8f0'), sky(0.72, '#5a7ad0', '#f2a8b0', '#ffe4b0')], 0.3); cloud(ctx, fr(W, 0.18), 20, 5, '#ffffff', '#d0ecf8'); cloud(ctx, fr(W, 0.55), 30, 4, '#ffffff', '#d0ecf8');
    ridge(ctx, 0, W, G - 20, 7, 0.045, 1, '#7ab8d8', G + 1); ridge(ctx, 0, W, G - 10, 4, 0.08, 0, '#5ab07a', G + 1);
    const house = (x, w, h, roof) => { rect(ctx, x, G - h, w, h + 1, '#f4ecdc'); rect(ctx, x + w - 3, G - h, 3, h, '#d8ccb8'); for (let k = 0; k < 9; k += 1) rect(ctx, x - 3 + Math.floor(k / 2), G - h - k, w + 6 - Math.floor(k / 2) * 2, 1, k % 3 ? roof[0] : roof[1]); rect(ctx, x + w / 2 - 3, G - 8, 6, 8, '#6ab0d8'); rect(ctx, x + 3, G - h + 4, 4, 4, '#6ab0d8'); rect(ctx, x + w - 8, G - h + 4, 4, 4, '#6ab0d8'); };
    g.h = fr(W, 0.1); house(g.h, 30, 18, ['#e0525b', '#b83a44']); rect(ctx, g.h + 11, G - 24, 8, 5, '#ffffff'); rect(ctx, g.h + 14, G - 24, 2, 5, '#e0525b'); rect(ctx, g.h + 12, G - 22, 6, 1, '#e0525b'); house(fr(W, 0.3), 25, 15, ['#5a8af0', '#3a62b8']);
    const l = (g.light = fr(W, 0.93)); for (let k = 0; k < 40; k += 1) rect(ctx, l - 3 - k * 0.08, G - 40 + k, 6 + k * 0.16, 1, Math.floor(k / 6) % 2 ? '#e0525b' : '#fffaf0'); rect(ctx, l - 4, G - 47, 9, 7, '#ffe08a'); rect(ctx, l - 5, G - 49, 11, 2, '#b83a44');
    scatter(12, 9, (a, b) => { const x = fr(W, 0.44) + a * W * 0.12; circle(ctx, x, G - 13 - b * 4, 6, '#3f9a4a'); circle(ctx, x - 2, G - 15 - b * 4, 3, '#6ac85a'); rect(ctx, x - 1, G - 8, 3, 8, '#7a5a34'); });
    groundZones(ctx, W, G, H, [at('#a8e06a', '#5ab04a', '#7ac85a'), at('#fff1c0', '#e8d090', '#f4e0a8', 0.78)], 0.04); g.path = [fr(W, 0.05), fr(W, 0.4)]; for (let x = 0; x < fr(W, 0.8); x += 1) rect(ctx, x, G + 9 + Math.round(Math.sin(x * 0.05) * 1.5), 1, 5, '#e8cf94');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const s = fr(W, 0.8); water(ctx, s + 4, W, G + 8, H, f, '#4a9ad8', '#a8e4f8');
    const bx = fr(W, 0.44); const wild = left(st, 'wild'); const kind = [foxling, sprout, puddle][st.kind ?? 0]; if (wild) { const t = 80 - wild; kind(ctx, bx + 12, G + 6 - Math.max(0, Math.round(Math.sin(Math.min(1, t / 16) * 3.14) * 12)), f); if (t < 18) { rect(ctx, bx + 17, G - 17, 2, 6, '#e0525b'); rect(ctx, bx + 17, G - 10, 2, 2, '#e0525b'); } } else if (!st.set || f % 80 === 0) { st.set = 1; st.kind = Math.floor(f / 80) % 3; }
    for (let k = 0; k < 13; k += 1) { const x = bx + k * 3; const w = Math.round(Math.sin(f / 7 + k)); rect(ctx, x, G + 1, 1, 6, '#2f8a3a'); px(ctx, x + w, G, '#7ae05a'); px(ctx, x + 1 + w, G + 2, '#7ae05a'); px(ctx, x - 1, G + 3, '#3fa04a'); }
    const kid = fr(W, 0.34) + Math.round(Math.sin(f / 60) * 8); person(ctx, kid, G + 13, { hair: '#e0525b', skin: '#e8b48e', top: '#3a62b8', legs: '#3a4250' }, f, Math.abs(Math.cos(f / 60)) > 0.3); foxling(ctx, kid - 16, G + 14, f);
    const cat = left(st, 'catch'); const ox = kid + 14; if (cat) { const t = 70 - cat; const x = ox + Math.min(24, t * 2); const y = G + 4 - Math.max(0, Math.sin(Math.min(1, t / 12) * 3.14) * 18) + (t > 24 && t < 54 ? Math.round(Math.sin(f) * 1) : 0); sprite(ctx, BALL.rows, BALL.pal, x, y); if (t > 54) for (let k = 0; k < 3; k += 1) px(ctx, x + k * 3, y - 3 - (t - 54) / 2, '#ffe08a'); } else sprite(ctx, BALL.rows, BALL.pal, ox + 6, G + 8);
    const flute = left(st, 'wake'); sleeper(ctx, fr(W, 0.68), G + 8 - (flute && f % 6 < 3 ? 2 : 0), f, flute > 0);
    const sky2 = left(st, 'bird'); if (sky2) sunbird(ctx, W + 20 - (90 - sky2) * (W / 70), 24 + Math.round(Math.sin(f / 7) * 5), f); else if (f % 400 < 60) sunbird(ctx, W - (f % 400) * 1.6, 13, f);
    const beam = Math.sin(f / 10); if (beam > 0) for (let k = 0; k < 34; k += 2) rect(ctx, g.light - 5 - k, G - 44 + Math.round(k * 0.15) - k / 9, 1, 2 + k / 5, '#fff1b0');
  },
  eggs: [
    egg('העשב הגבוה', (g, W) => [fr(W, 0.44) - 3, g.G - 3, 44, 12], 'wild', 80, 'משהו קפץ מהעשב! הוא נראה מרוצה מעצמו.'),
    egg('הכדור', (g, W) => [fr(W, 0.34) + 10, g.G + 2, 24, 14], 'catch', 70, 'זז פעם אחת... פעמיים... שלוש...'),
    egg('הישן', (g, W) => [fr(W, 0.68) - 20, g.G - 22, 40, 30], 'wake', 80, 'הוא חוסם את הדרך. ננסה עם מוזיקה.'),
    egg('השמיים', (g, W) => [fr(W, 0.3), 6, fr(W, 0.34), 28], 'bird', 90, 'מישהו צבעוני עבר מעל. עוד אף אחד לא יודע את השם שלו.', 'מבט למעלה'),
  ],
};
export function creaturesCard(ctx, W, H, f) {
  const G = H - 9; skyZones(ctx, W, G + 1, [sky(0, '#4a9ae8', '#8ad0f4', '#e4f8f0')]); cloud(ctx, (f * 0.2 + 20) % (W + 30) - 12, 9, 3, '#ffffff'); ridge(ctx, 0, W, G - 5, 3, 0.09, 0, '#5ab07a', G + 1); rect(ctx, 0, G, W, H, '#5ab04a'); rect(ctx, 0, G, W, 1, '#a8e06a'); const x = Math.round(W * 0.7); rect(ctx, x, G - 13, 20, 14, '#f4ecdc'); for (let k = 0; k < 6; k += 1) rect(ctx, x - 2 + Math.floor(k / 2), G - 13 - k, 24 - Math.floor(k / 2) * 2, 1, '#e0525b'); rect(ctx, x + 8, G - 7, 4, 7, '#6ab0d8');
  foxling(ctx, Math.round(W * 0.12), G + 4, f); sprout(ctx, Math.round(W * 0.34), G + 5, f); puddle(ctx, Math.round(W * 0.5), G + 4, f); sprite(ctx, BALL.rows, BALL.pal, W * 0.27, G + 1); sunbird(ctx, W + 10 - ((f * 0.9) % (W + 40)), 12, f);
}

// ---------------------------------------------------------------------------
// The tournament
// ---------------------------------------------------------------------------
function longDragon(ctx, W, f, G, t) { // green, and as long as the sky
  const n = Math.round(W * 1.5 * t); let hx = 0; let hy = 0; const c = W * 0.52;
  for (let k = 0; k < n; k += 1) { const u = k / (W * 1.5); const x = c + Math.sin(u * 13 + f / 40) * W * (0.36 - u * 0.13); const y = G - 10 - u * 66 + Math.cos(u * 26 + f / 22) * 6; circle(ctx, x, y, 3, k % 6 < 3 ? '#3a9a4a' : '#2f8240'); px(ctx, x, y + 2, '#e8e0a0'); if (k % 9 === 0) rect(ctx, x, y - 5, 1, 2, '#c8e07a'); hx = x; hy = y; }
  rect(ctx, hx - 6, hy - 4, 13, 8, '#3a9a4a'); rect(ctx, hx - 11, hy, 6, 4, '#4ab85a'); rect(ctx, hx - 2, hy - 2, 3, 2, '#ff3a3a'); for (let k = 0; k < 6; k += 1) { px(ctx, hx + 3 + k, hy - 5 - k, '#e8d8a0'); px(ctx, hx - 11 - k, hy + 1 + Math.round(Math.sin((f + k) / 3) * 2), '#c8e07a'); }
}
function fighter(ctx, x, G, f, c, power) { if (power) { for (let k = 0; k < 26; k += 1) { const a = (k * 7) % 13; rect(ctx, x - 5 + a + (a > 6 ? 1 : 0), G - 4 - ((f * 3 + k * 5) % 22), 1, 3, k % 3 ? '#ffe04a' : '#ffffff'); } } person(ctx, x, G, { hair: power ? '#ffe04a' : '#14141c', skin: '#f0bc94', top: c, legs: c }, f); const h = power ? '#ffe04a' : '#14141c'; for (const [a, b, l] of [[-1, -12, 3], [1, -13, 2], [2, -14, 3], [4, -13, 3], [-2, -11, 2], [5, -12, 1]]) rect(ctx, x + a, G + b, 1, l, h); rect(ctx, x, G - 4, 4, 1, '#3a62d8'); }
export const TOURNAMENT_SCENE = {
  place: 'שבעה כדורים וענן זהוב', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 15);
    skyZones(ctx, W, G + 1, [sky(0, '#2a8ad8', '#7ad0f0', '#f4f4c8'), sky(0.62, '#3a9ae0', '#a8e4e8', '#ffecb0')], 0.3); cloud(ctx, fr(W, 0.4), 18, 5, '#ffffff', '#c8ecf4'); cloud(ctx, fr(W, 0.84), 30, 4, '#ffffff', '#c8ecf4');
    scatter(15, 7, (a, b, c) => mesa(ctx, Math.round(W * (0.3 + a * 0.68)), G, 9 + c * 9, 14 + b * 22, '#c8a878', '#f0d8a0', '#a88858')); mesa(ctx, fr(W, 0.44), G, 17, 44, '#d8a060', '#8ad05a', '#a87840'); mesa(ctx, fr(W, 0.92), G, 19, 52, '#d8a060', '#8ad05a', '#a87840');
    const h = (g.home = fr(W, 0.12)); circle(ctx, h, G - 5, 15, '#fffaf0'); circle(ctx, h - 5, G - 10, 5, '#ffffff'); rect(ctx, h - 17, G + 1, 35, 14, '#5ab04a'); rect(ctx, h - 3, G - 9, 7, 10, '#8a5a34'); for (const q of [-10, 9]) { circle(ctx, h + q, G - 8, 2, '#5ab0e0'); } rect(ctx, h + 3, G - 27, 1, 8, '#c84a34'); text(ctx, 'HOME', h - 7, G - 17, '#c84a34');
    // The ring.
    const r = (g.ring = fr(W, 0.68)); rect(ctx, r - 27, G - 4, 55, 6, '#e8e0d0'); rect(ctx, r - 27, G - 5, 55, 1, '#ffffff'); for (let q = -27; q < 28; q += 6) rect(ctx, r + q, G - 4, 1, 6, '#b8b0a0');
    groundZones(ctx, W, G, H, [at('#a8e05a', '#5ab04a', '#7ac85a'), at('#f0d8a0', '#c8a068', '#dcb880', 0.28)], 0.06);
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; const wish = left(st, 'wish'); if (wish) { const t = Math.min(1, (130 - wish) / 40, wish / 25); for (let y = 0; y < G; y += 1) for (let x = (y * 3) % 4; x < W; x += t > 0.5 ? 2 : 4) px(ctx, x, y, '#0c1230'); longDragon(ctx, W, f, G, t); }
    const orbs = fr(W, 0.27); [[0, 0], [6, 0], [12, 0], [3, -5], [9, -5], [6, -10], [18, 0]].forEach(([a, b], k) => { circle(ctx, orbs + a, G + 8 + b, 2, wish && f % 6 < 3 ? '#fff1a0' : '#f29a2a'); px(ctx, orbs + a - 1, G + 7 + b, '#ffe8a0'); px(ctx, orbs + a + (k % 2), G + 8 + b, '#c8303a'); });
    const zoom = left(st, 'zoom'); g.nx = ((g.nx ?? 40) + (zoom ? 5 : 0.9)) % (W + 60); const x = g.nx - 30; const y = 34 + Math.round(Math.sin(f / 9) * 4); for (let k = 0; k < 9; k += 1) px(ctx, x - 10 - k * 2, y + 2 + (k % 3), '#ffe88a'); cloud(ctx, x, y + 2, 3, '#ffe04a', '#e8a82a'); fighter(ctx, x - 2, y, f, '#f2803a', false);
    const beam = left(st, 'beam'); const a = g.ring - 23; const b = g.ring + 18; fighter(ctx, a, G - 4, f, '#f2803a', beam > 0 || f % 220 > 180); fighter(ctx, b, G - 4, f, '#3a4ac8', beam > 0); if (beam) { const m = Math.round((a + b) / 2 + Math.sin(f / 5) * 6); rect(ctx, a + 6, G - 13, m - a - 6, 5, '#5ab8ff'); rect(ctx, a + 6, G - 12, m - a - 6, 3, '#e8f8ff'); rect(ctx, m, G - 13, b - m, 5, '#c85af0'); rect(ctx, m, G - 12, b - m, 3, '#fbe8ff'); circle(ctx, m, G - 11, 5 + (f % 3), '#ffffff'); } else if (f % 16 < 8) px(ctx, (a + b) / 2, G - 14, '#ffffff');
    const eat = left(st, 'eat'); if (eat) for (let k = 0; k < 9; k += 1) { rect(ctx, g.home + 20, G + 4 - k * 2, 7, 1, k % 2 ? '#ffffff' : '#c8d8e8'); if (k * 9 > 80 - eat) break; }
    if (f % 90 < 2 && !wish) burst(ctx, fr(W, 0.8), 30, 8, '#ffffff');
  },
  eggs: [
    egg('הכדורים', (g, W) => [fr(W, 0.27) - 3, g.G - 5, 25, 17], 'wish', 130, 'כל השבעה כאן. משאלה אחת, ובלי לבקש עוד משאלות.'),
    egg('הזירה', (g) => [g.ring - 28, g.G - 20, 56, 24], 'beam', 90, 'שלושה פרקים של טעינה, שתי שניות של קרן.'),
    egg('הבית', (g) => [g.home - 16, g.G - 21, 33, 26], 'eat', 80, 'רק ארוחה קלה לפני האימון. ארבעים קערות.'),
    egg('הענן', (g, W) => [fr(W, 0.4) - 24, 26, 60, 22], 'zoom', 70, 'הענן מסיע רק מי שהלב שלו נקי. אפשר גם לקחת אוטובוס.'),
  ],
};
export function tournamentCard(ctx, W, H, f) {
  const G = H - 7; skyZones(ctx, W, G + 1, [sky(0, '#2a8ad8', '#7ad0f0', '#f4f4c8')]); mesa(ctx, Math.round(W * 0.18), G, 13, 25, '#d8a060', '#8ad05a', '#a87840'); mesa(ctx, Math.round(W * 0.88), G, 14, 19, '#d8a060', '#8ad05a', '#a87840'); rect(ctx, 0, G, W, H, '#c8a068'); rect(ctx, 0, G, W, 1, '#f0d8a0'); const y = 15 + Math.round(Math.sin(f / 9) * 2); const x = ((f * 0.8) % (W + 40)) - 16; cloud(ctx, x, y + 2, 3, '#ffe04a', '#e8a82a'); fighter(ctx, x - 2, y, f, '#f2803a', false);
  fighter(ctx, Math.round(W * 0.38), G + 2, f, '#f2803a', f % 100 > 50); fighter(ctx, Math.round(W * 0.64), G + 2, f, '#3a4ac8', f % 100 > 50); if (f % 100 > 70) { rect(ctx, W * 0.45, G - 7, W * 0.18, 3, '#5ab8ff'); rect(ctx, W * 0.45, G - 6, W * 0.18, 1, '#ffffff'); } for (let k = 0; k < 7; k += 1) { circle(ctx, W * 0.42 + k * 4, G + 5, 1, '#f29a2a'); }
}

// ---------------------------------------------------------------------------
// The neon city and the one who isn't quite there
// ---------------------------------------------------------------------------
function tank(ctx, x, G, f) { const c = '#3a5aa8'; const d = '#24386e'; const b = Math.round(Math.sin(f / 6)); circle(ctx, x + 9, G - 10 + b, 6, c); circle(ctx, x + 7, G - 12 + b, 3, '#6a8ad8'); rect(ctx, x + 14, G - 11 + b, 7, 2, d); px(ctx, x + 6, G - 9 + b, '#ffffff'); px(ctx, x + 11, G - 9 + b, '#ffffff'); for (const [q, s] of [[2, -1], [6, -1], [12, 1], [16, 1]]) { for (let k = 0; k < 7; k += 1) rect(ctx, x + q + s * Math.round(Math.sin(k / 2.4) * 4), G - 7 + k + Math.round((b * (6 - k)) / 6), 2, 1, k % 3 ? c : d); } }
export const NEON_SCENE = {
  place: 'עיר רטובה עם יותר מדי כבלים', h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 20); const rng = makeRng(95);
    skyZones(ctx, W, G + 1, [sky(0, '#04101c', '#0c2a3c', '#1f5a64'), sky(0.6, '#0a0c20', '#24204a', '#5a3a6a')], 0.3);
    for (let x = 0; x < W;) { const w = 9 + Math.floor(rng() * 9); block(ctx, x, G, w, 36 + rng() * 40, '#0c1c2a', rng, { lights: ['#1f4a5a', '#2f6a74'], chance: 0.5 }); x += w; }
    for (let x = 0; x < W;) { const w = 13 + Math.floor(rng() * 9); const h = 16 + rng() * 30; block(ctx, x, G, w, h, '#0a1220', rng, { edge: '#24485a', lights: ['#7af0e0', '#f2c86a', '#e86aa8'], chance: 0.35 }); if (rng() < 0.5) { rect(ctx, x + 3, G - h - 9, 1, 9, '#24485a'); rect(ctx, x + 1, G - h - 7, 5, 1, '#24485a'); } x += w + 2; }
    const t = (g.tower = fr(W, 0.23)); rect(ctx, t - 10, G - 66, 21, 67, '#0e1a2c'); rect(ctx, t - 10, G - 66, 1, 66, '#3a6a7a'); rect(ctx, t - 11, G - 67, 23, 2, '#3a6a7a'); for (let y = G - 60; y < G; y += 5) for (let q = -7; q < 9; q += 4) if (rng() < 0.6) rect(ctx, t + q, y, 2, 2, rng() < 0.5 ? '#2f7a84' : '#7af0e0');
    g.signs = [[fr(W, 0.42), 28, '#e86aa8'], [fr(W, 0.58), 34, '#7af0e0'], [fr(W, 0.9), 24, '#f2c86a']]; g.signs.forEach(([x, y, c], k) => { rect(ctx, x - 5, y, 11, 34, '#060c16'); rect(ctx, x - 5, y, 1, 34, c); rect(ctx, x + 5, y, 1, 34, c); for (let q = 0; q < 4; q += 1) { rect(ctx, x - 2, y + 3 + q * 8, 5, 1, c); rect(ctx, x + (q + k) % 3 - 1, y + 3 + q * 8, 1, 6, c); rect(ctx, x - 2, y + 6 + q * 8, (q + k) % 2 ? 5 : 3, 1, c); } });
    for (let k = 0; k < 4; k += 1) for (let x = 0; x < W; x += 1) px(ctx, x, 20 + k * 9 + Math.round(((x % (70 + k * 13)) / (35 + k * 6) - 1) ** 2 * -7 + 7), '#0a1220'); rect(ctx, 0, G, W, 3, '#24485a'); rect(ctx, 0, G, W, 1, '#4a8a94');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G; water(ctx, 0, W, G + 3, H, f, '#081420', '#17384a'); g.signs.forEach(([x, , c], k) => { for (let y = G + 4; y < H; y += 2) rect(ctx, x - 3 + Math.round(Math.sin(y + f / 5 + k) * 2), y, 6, 1, c); if ((f + k * 17) % 61 < 3) rect(ctx, x - 5, 24, 11, 40, '#060c16'); });
    const jump = left(st, 'jump'); const t = g.tower; const ghost = { hair: '#5a3a8a', skin: '#e8c4b0', top: '#8a8ea4', legs: '#5a5e78' }; if (!jump) { person(ctx, t + 5, G - 67, ghost, f); if (f % 24 < 8) for (let k = 0; k < 5; k += 1) px(ctx, t + 4 - k, G - 76 + k, '#5a3a8a'); } else { const q = 80 - jump; const y = G - 67 + q * q * 0.018; const x = t + 9 + q * 1.1; if (y < G) { if (q < 34) person(ctx, x, y, ghost, f); else for (let k = 0; k < 26; k += 1) px(ctx, x + ((k * 7 + f) % 6) - 1, y - ((k * 5 + f) % 12), k % 3 ? '#4a8a94' : '#c8fff4'); } }
    const hide = left(st, 'tank'); const x = fr(W, 0.7) + Math.round(Math.sin(f / 30) * 10); if (hide && f % 5 < 3) for (let k = 0; k < 50; k += 1) px(ctx, x + ((k * 11 + f) % 21), G - ((k * 7) % 16), '#5ad0d8'); else tank(ctx, x, G, f); if (!hide && f % 160 < 50) text(ctx, 'HELLO', x, G - 27, '#a8c8ff');
    const dive = left(st, 'dive'); if (dive) { for (let k = 0; k < 70; k += 1) { const a = (k * 29) % W; const y = (k * 17 + f * 3) % G; text(ctx, String((k * 7 + f) % 10), a, y, k % 4 ? '#1f9a7a' : '#a8ffe0'); } } const v = fr(W, 0.48); ring(ctx, v, 14, 6, 6, '#7af0e0', 0.12); ring(ctx, v, 14, 3, 3, '#e86aa8', 0.2); rect(ctx, v + Math.round(Math.cos(f / 12) * 6), 14 + Math.round(Math.sin(f / 12) * 6), 2, 2, '#ffffff');
    const boat = (f * 0.6) % (W + 50); rect(ctx, W - boat, G + 9, 22, 3, '#14202c'); rect(ctx, W - boat + 6, G + 5, 8, 4, '#24384a'); px(ctx, W - boat + 1, G + 8, '#ffe08a'); rain(ctx, 0, W, G + 3, f, Math.round(W / 8), '#3a7a8a'); if (left(st, 'dog')) { const q = fr(W, 0.35); rect(ctx, q, G - 5, 11, 4, '#c89a6a'); rect(ctx, q + 9, G - 8, 5, 5, '#a87a4a'); rect(ctx, q + 9, G - 7, 1, 5, '#6a4428'); rect(ctx, q + 1, G - 2, 1, 2, '#a87a4a'); rect(ctx, q + 9, G - 2, 1, 2, '#a87a4a'); px(ctx, q + 12, G - 6, '#14141c'); rect(ctx, q - 2, G - 7 + (f % 4 < 2), 2, 2, '#c89a6a'); }
  },
  eggs: [
    egg('הדמות על הגג', (g) => [g.tower - 10, g.G - 80, 26, 24], 'jump', 80, 'קפצה. ובאמצע הדרך פשוט הפסיקה להיות שם.'),
    egg('הטנק', (g, W) => [fr(W, 0.7) - 12, g.G - 18, 46, 19], 'tank', 70, 'יש לו שאלה פילוסופית ושמן לא מסוג פשוט.'),
    egg('העיגול הזוהר', (g, W) => [fr(W, 0.48) - 8, 6, 17, 17], 'dive', 80, 'מחוברים. לא לשכוח להתנתק.'),
    egg('הרציף', (g, W) => [fr(W, 0.33), g.G - 10, 26, 12], 'dog', 80, 'כלב באסט אחד. הוא היחיד כאן שבטוח מי הוא.'),
  ],
};
export function neonCard(ctx, W, H, f) {
  const G = H - 8; const rng = makeRng(9); skyZones(ctx, W, G + 1, [sky(0, '#04101c', '#0c2a3c', '#3a4a74')]); for (let x = 0; x < W;) { const w = 8 + Math.floor(rng() * 6); block(ctx, x, G, w, 9 + rng() * 21, '#0a1220', rng, { edge: '#24485a', lights: ['#7af0e0', '#f2c86a', '#e86aa8'] }); x += w + 1; } const c = Math.round(W * 0.44); rect(ctx, c - 4, 5, 9, 25, '#060c16'); for (const q of [-4, 4]) rect(ctx, c + q, 5, 1, 25, '#e86aa8'); for (let k = 0; k < 3; k += 1) { rect(ctx, c - 2, 8 + k * 7, 5, 1, '#e86aa8'); rect(ctx, c + (k % 3) - 1, 8 + k * 7, 1, 5, '#e86aa8'); }
  water(ctx, 0, W, G, H, f, '#081420', '#24586a'); rect(ctx, 0, G, W, 1, '#4a8a94'); for (let y = G + 1; y < H; y += 2) rect(ctx, c - 3 + Math.round(Math.sin(y + f / 5)), y, 6, 1, '#a84a80'); tank(ctx, Math.round(W * 0.68), G, f); person(ctx, Math.round(W * 0.2), G, { hair: '#5a3a8a', skin: '#e8c4b0', top: '#8a8ea4', legs: '#5a5e78' }, f); rain(ctx, 0, W, G, f, 12, '#3a7a8a');
}
