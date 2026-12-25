// The Cosmere: a city of ash and mist, a shattered plain under a storm, and a sea of green spores.
// Original pixel art; shapes and colours only.

import { makeRng, rect, px, circle, bayer } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, flame, lightning } from './art.js';

/** A dark keep with thin spires and tall coloured windows. */
function keep(ctx, x, G, w, h, glass) {
  rect(ctx, x, G - h, w, h + 1, '#120c14'); rect(ctx, x + w - 1, G - h, 1, h, '#33202a');
  for (const [dx, s] of [[0, 9], [w - 3, 13], [Math.floor(w / 2) - 1, 18]]) {
    rect(ctx, x + dx, G - h - s + 5, 3, s, '#120c14'); rect(ctx, x + dx + 1, G - h - s, 1, 5, '#120c14');
  }
  for (let wx = x + 3; wx < x + w - 3; wx += 5) {
    rect(ctx, wx, G - h + 5, 2, 7, glass); px(ctx, wx, G - h + 4, glass); px(ctx, wx, G - h + 7, '#ffe0a0');
    for (let y = G - h + 17; y < G - 3; y += 7) px(ctx, wx, y, '#c8703a');
  }
}

/** A figure in a cloak of ribbons. */
function cloaked(ctx, x, y, f, air) {
  rect(ctx, x, y - 9, 2, 2, '#d8a884'); rect(ctx, x - 1, y - 10, 4, 1, '#1a1822'); px(ctx, x - 1, y - 9, '#1a1822');
  rect(ctx, x - 1, y - 7, 4, 4, '#4a4a5c'); rect(ctx, x, y - 3, 1, 3, '#1a1822'); rect(ctx, x + (air ? 3 : 2), y - 3, 1, 2, '#1a1822');
  for (let k = 0; k < 4; k += 1) for (let q = 0; q < 7; q += 1) {
    const back = air ? q * 0.9 : q * 0.25;
    px(ctx, x - 1 - back + k * 0.7 + Math.sin((f + k * 5 + q * 2) / 4) * 0.7, y - 7 + (air ? q * 0.6 + k : q), k % 2 ? '#6a6a80' : '#8a8aa0');
  }
}

/** A knight in full plate; the blade grows when called. */
function plate(ctx, x, y, f, glow, blade) {
  const c = glow ? '#cfeeff' : '#2a4a80';
  if (glow) for (let k = 0; k < 12; k += 1) px(ctx, x + 2 + Math.cos(k * 2.1 + f / 5) * (5 + (f + k) % 4), y - 8 + Math.sin(k * 2.1 + f / 5) * 9, '#cfeeff');
  rect(ctx, x, y - 5, 2, 5, '#2a4068'); rect(ctx, x + 4, y - 5, 2, 5, '#2a4068'); px(ctx, x, y - 3, c); px(ctx, x + 4, y - 3, c);
  rect(ctx, x, y - 12, 6, 7, '#5a7ab0'); rect(ctx, x - 2, y - 13, 3, 3, '#8aa8d8'); rect(ctx, x + 5, y - 13, 3, 3, '#8aa8d8');
  rect(ctx, x + 1, y - 16, 4, 4, '#8aa8d8'); rect(ctx, x + 1, y - 14, 4, 1, c); rect(ctx, x + 2, y - 11, 2, 4, c);
  for (let k = 0; k < 7; k += 1) px(ctx, x - 2 - k * 0.6 + Math.sin((f + k * 3) / 5), y - 12 + k * 1.6, '#2a5ad0');
  const n = Math.round(blade * 22);
  for (let k = 0; k < n; k += 1) { rect(ctx, x + 8, y - 8 - k, k > n - 4 ? 1 : 2, 1, k % 5 ? '#cfeeff' : '#ffffff'); if (k % 6 === 2) px(ctx, x + 10, y - 8 - k, '#8ad8ff'); }
  if (n) rect(ctx, x + 6, y - 8, 6, 1, '#d8e4f0');
}

function ship(ctx, x, y, f) {
  for (let k = 0; k < 6; k += 1) rect(ctx, x - 15 + k, y - 6 + k, 31 - k * 2, 1, k === 0 ? '#c89058' : k % 2 ? '#7a4a2a' : '#8a5a34');
  rect(ctx, x + 11, y - 10, 6, 4, '#8a5a34'); rect(ctx, x + 11, y - 11, 6, 1, '#c89058'); px(ctx, x + 14, y - 8, '#ffe08a');
  for (const [mx, h, w] of [[-6, 25, 6], [5, 30, 7]]) {
    rect(ctx, x + mx, y - 6 - h, 1, h, '#5a3822');
    for (let k = 0; k < h - 8; k += 1) { const b = Math.round(Math.sin((k / (h - 8)) * Math.PI) * w * 0.8 + 2); if (k % 11 < 10) rect(ctx, x + mx - b, y - 4 - h + k, b, 1, k % 11 > 7 ? '#c8bcae' : '#f0e6d4'); }
    for (let k = 0; k < 4; k += 1) px(ctx, x + mx + 1 + k, y - 7 - h + Math.round(Math.sin((f + k * 3) / 4) * 0.6), '#e0506a');
  }
  rect(ctx, x - 20, y - 7, 6, 1, '#5a3822');
}

export const COSMERE_SCENE = {
  place: 'ערפל, סערה וים של נבגים',
  h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14);
    skyZones(ctx, W, G + 1, [
      { at: 0, stops: [[0, '#140a10'], [0.5, '#3a161a'], [0.85, '#7a3428'], [1, '#a8563a']] },
      { at: 0.35, stops: [[0, '#0a1026'], [0.5, '#1a2c52'], [0.85, '#3a5a80'], [1, '#7a94a8']] },
      { at: 0.7, stops: [[0, '#122a48'], [0.5, '#2a6a7a'], [0.85, '#8ac8a8'], [1, '#f0eab8']] },
    ], 0.12);
    stars(ctx, fr(W, 0.66), W, Math.round(G * 0.4), 71, Math.round(W * 0.1));

    // Ash and mist: a red sun behind the keeps.
    g.sun = [fr(W, 0.09), 26];
    circle(ctx, ...g.sun, 11, '#8a2a22'); circle(ctx, ...g.sun, 9, '#d84a32'); circle(ctx, g.sun[0] - 2, g.sun[1] - 2, 5, '#f07a4a');
    ridge(ctx, 0, fr(W, 0.34), G - 20, 5, 0.16, 1, '#2a141a', G + 1);
    const rng = makeRng(29);
    for (let x = 0; x < fr(W, 0.33);) { const w = 5 + Math.floor(rng() * 6); const h = 7 + Math.floor(rng() * 12); rect(ctx, x, G - h, w, h + 1, '#1a1018'); px(ctx, x + Math.floor(w / 2), G - h - 1, '#1a1018'); if (rng() < 0.5) px(ctx, x + 2, G - h + 4, '#e0904a'); x += w; }
    keep(ctx, fr(W, 0.04), G, 22, 32, '#c04a5a');
    keep(ctx, fr(W, 0.25), G, 19, 27, '#4a7ac0');
    const p = (g.palace = fr(W, 0.165));
    for (const [dx, h] of [[-9, 30], [-6, 42], [-3, 52], [0, 62], [3, 50], [6, 44], [9, 28]]) for (let y = 0; y < h; y += 1) { const w = y < 7 ? 0 : y < h * 0.55 ? 1 : 2; rect(ctx, p + dx - w, G - h + y, w * 2 + 1, 1, '#0b070d'); if (y > 8) px(ctx, p + dx + w, G - h + y, '#2c1a24'); }

    // The storm wall over broken plateaus.
    const s0 = fr(W, 0.36); const s1 = fr(W, 0.7);
    g.storm = [s0, s1];
    for (let x = s0; x < s1; x += 1) {
      const t = (x - s0) / (s1 - s0);
      const d = Math.round(20 + Math.sin(x * 0.13) * 4 + Math.sin(x * 0.31) * 3 + 16 * (1 - t));
      const edge = Math.min(1, t * 6, (1 - t) * 5);
      for (let y = 0; y < d; y += 1) if (bayer(x, y) < edge) px(ctx, x, y, bayer(x + 2, y + 1) < y / d ? '#2c4468' : '#121b34');
    }
    ridge(ctx, s0, s1, G - 12, 3, 0.11, 0, '#4a6078', G + 1);
    g.plateaus = [];
    const n = W > 260 ? 5 : 3;
    for (let k = 0; k < n; k += 1) {
      const x = Math.round(s0 + ((s1 - s0) * k) / n) + 2; const w = Math.round((s1 - s0) / n) - 5; const h = 10 + ((k * 7) % 9);
      for (let y = 0; y < h + 1; y += 1) rect(ctx, x + (y > h * 0.6 ? 1 : 0), G - h + y, w - (y > h * 0.6 ? 2 : 0), 1, y === 0 ? '#c8a880' : y < 3 ? '#8a6a5a' : y % 4 ? '#4a3a44' : '#5a4650');
      for (let q = 2; q < w - 2; q += 5) { px(ctx, x + q, G - h - 1, '#5a9a6a'); if (q % 2) px(ctx, x + q + 1, G - h - 1, '#c85a6a'); }
      g.plateaus.push([x + Math.floor(w / 2), G - h, w]);
    }

    // The green sea, fed from the moon above.
    const m = (g.moon = [fr(W, 0.84), 16]);
    circle(ctx, ...m, 13, '#2a7a5a'); circle(ctx, ...m, 12, '#5ac88a'); circle(ctx, m[0] - 3, m[1] - 3, 7, '#8ae8aa'); circle(ctx, m[0] + 5, m[1] + 4, 2, '#3a9a6a'); circle(ctx, m[0] - 4, m[1] + 6, 1, '#3a9a6a');
    for (let y = m[1] + 13; y < G; y += 1) { const w = 2 + (y - m[1]) * 0.09; for (let x = -w; x <= w; x += 1) if (bayer(m[0] + x, y) < 0.42) px(ctx, m[0] + x, y, '#8ae8aa'); }
    const isle = fr(W, 0.965);
    for (let k = 0; k < 16; k += 1) rect(ctx, isle - 5 - Math.round(k * 0.4), G - 16 + k, 11 + Math.round(k * 0.8), 1, k === 0 ? '#7a8a8a' : '#4a5660');
    rect(ctx, isle - 4, G - 22, 5, 6, '#c87a5a'); rect(ctx, isle - 5, G - 23, 7, 1, '#7a3a34'); px(ctx, isle - 2, G - 19, '#ffe08a'); rect(ctx, isle + 3, G - 21, 4, 5, '#d8c8a0'); rect(ctx, isle + 2, G - 22, 6, 1, '#4a6a9a');

    groundZones(ctx, W, G, H, [
      { at: 0, top: '#5a4a50', body: '#1a1218', speck: '#332830' },
      { at: 0.35, top: '#a88a70', body: '#2c2430', speck: '#4a3c46' },
      { at: 0.71, top: '#8ae8aa', body: '#1f7a56', speck: '#4ac088' },
    ], 0.04);
    g.fire = fr(W, 0.655);
    rect(ctx, g.fire - 4, G + 7, 9, 1, '#5a3a2a'); rect(ctx, g.fire - 3, G + 6, 7, 1, '#7a4a2e');
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G;
    // Ash falls, mist creeps.
    for (let k = 0; k < Math.round(W / 9); k += 1) { const y = (f * 0.4 + k * 17) % G; px(ctx, ((k * 29 + Math.sin((f + k * 7) / 14) * 4) % fr(W, 0.35) + fr(W, 0.35)) % fr(W, 0.35), y, k % 3 ? '#6a5a5e' : '#9a8a8a'); }
    const thick = st.mist > 0 ? 26 : 9;
    if (st.mist > 0) st.mist -= 1;
    for (let x = 0; x < fr(W, 0.37); x += 1) { const top = thick + Math.sin(x * 0.12 + f / 18) * 3 + Math.sin(x * 0.05 - f / 25) * 4; for (let y = 0; y < top; y += 1) if (bayer(x + Math.floor(f / 5), y) < 0.5 * (1 - y / top) * Math.min(1, (fr(W, 0.37) - x) / 14)) px(ctx, x, G - y, '#b8b0bc'); }
    px(ctx, g.palace, G - 63, f % 40 < 20 ? '#e0506a' : '#5a1a2a');

    // The one in the cloak, pushing off coins from roof to roof.
    const period = st.leap > 0 ? 70 : 150; const run = f % period; const jump = Math.min(1, run / (period * 0.6));
    const side = Math.floor(f / period) % 2; const a = fr(W, 0.055) + 8; const b = fr(W, 0.29);
    const u = side ? 1 - jump : jump; const x = Math.round(a + (b - a) * u);
    const y = Math.round(G - 33 + 4 * u - Math.sin(jump * Math.PI) * (st.leap > 0 ? 44 : 30));
    const air = jump < 1;
    if (air) for (const dx of [-16, 5, 20]) for (let k = 0; k < 40; k += 1) if ((k + f) % 4 < 2) px(ctx, x + (dx * k) / 40, y - 5 + ((G - y + 5) * k) / 40, '#6ab8ff');
    cloaked(ctx, x, y, f, air);
    if (st.leap > 0) { for (let k = 0; k < 8; k += 1) { const q = (f * 1.5 + k * 11) % 40; px(ctx, x + Math.cos(k * 0.8) * q, y - 4 + Math.abs(Math.sin(k * 0.8)) * q, k % 2 ? '#f2d24a' : '#d8d8e0'); } st.leap -= 1; }

    // Rain and lightning.
    const [s0, s1] = g.storm; const wild = st.storm > 0;
    if (wild) st.storm -= 1;
    for (let k = 0; k < (wild ? 90 : 26); k += 1) { const q = (f * 3 + k * 23) % (G - 18); const rx = s0 + ((k * 31 + q * (wild ? 1.1 : 0.5)) % (s1 - s0)); px(ctx, rx, 18 + q, '#7aa0c8'); px(ctx, rx + 1, 19 + q, '#5a80a8'); }
    if (f % (wild ? 11 : 64) < 3) { const at = Math.floor(f / (wild ? 11 : 64)); lightning(ctx, s0 + 12 + ((at * 47) % Math.max(1, s1 - s0 - 24)), 14, G - 22, at + 4); }
    if (wild) for (let k = 0; k < 9; k += 1) { const q = (f * 3 + k * 41) % (s1 - s0); rect(ctx, s0 + q, 38 + ((k * 13) % 34) + Math.sin(q / 8) * 3, 3, 2, k % 2 ? '#6a5a5a' : '#4a3a44'); }

    // Gems on the plateaus, full of light, and a ribbon that never stays still.
    g.plateaus.forEach(([px0, py], i) => { if (i === 1) return; const c = ['#8ad8ff', '', '#ff8a9a', '#8af0b0', '#ffe08a'][i]; const on = wild || (f + i * 13) % 50 < 40; rect(ctx, px0 + 6, py - 3, 2, 3, on ? c : '#5a5a6a'); if (on) { px(ctx, px0 + 5, py - 2, c); px(ctx, px0 + 8, py - 2, c); px(ctx, px0 + 6, py - 4, '#ffffff'); } });
    const [kx, ky] = g.plateaus[1];
    const call = st.blade > 0 ? Math.min(1, (90 - st.blade) / 10, st.blade / 8) : 0;
    if (st.blade > 0) st.blade -= 1;
    plate(ctx, kx - 3, ky, f, call > 0 || wild, call);
    for (let k = 0; k < 9; k += 1) { const q = (f - k) / 9; px(ctx, kx + Math.cos(q) * 15, ky - 13 + Math.sin(q * 1.7) * 9, k < 2 ? '#ffffff' : k < 5 ? '#aee4ff' : '#5a9ad0'); }

    // A storyteller by the fire.
    const h = g.fire;
    flame(ctx, h, G + 6, f, st.tale > 0 ? 1.1 : 0.55);
    rect(ctx, h - 12, G + 1, 4, 6, '#2a2a38'); rect(ctx, h - 11, G - 2, 3, 3, '#e0ab84'); rect(ctx, h - 12, G - 3, 4, 1, '#f0ece4'); px(ctx, h - 12, G - 2, '#f0ece4'); rect(ctx, h - 8, G + 1, 5, 1, '#c89058');
    if (st.tale > 0) {
      const e = 100 - st.tale;
      for (let k = 0; k < 46; k += 1) { const v = Math.min(1, e / 40) * k; px(ctx, h + Math.sin(v / 5 + f / 8) * (2 + v * 0.18), G - 4 - v, ['#ff9a5a', '#8ad8ff', '#8af0b0', '#d8a0ff'][Math.floor((k + f / 3) / 4) % 4]); }
      st.tale -= 1;
    }

    // Spores drift down, the ship rides the green.
    const [mx, my] = g.moon;
    for (let k = 0; k < 22; k += 1) { const q = (f * 0.9 + k * 7) % (G - my - 12); px(ctx, mx + Math.sin(k * 2.3) * (2 + q * 0.12), my + 12 + q, k % 3 ? '#c8ffd0' : '#ffffff'); }
    const sea = fr(W, 0.715);
    for (let x = sea; x < W; x += 1) { const y = Math.round(Math.sin(x * 0.22 + f / 11) * 1.2); px(ctx, x, G + y, '#b8ffc8'); if ((x + Math.floor(f / 4)) % 13 < 5) px(ctx, x, G + 5 + (x % 3), '#5ad89a'); if ((x * 3 + Math.floor(f / 6)) % 17 < 4) px(ctx, x, G + 10, '#3aa878'); }
    const sx = Math.round(fr(W, 0.79) + Math.sin(f / 70) * fr(W, 0.02)); const bob = Math.round(Math.sin(f / 14) * 1.2);
    g.ship = sx;
    ship(ctx, sx, G + 3 + bob, f);
    if (st.vines > 0) {
      const grow = Math.min(1, (90 - st.vines) / 24, st.vines / 14);
      for (let v = 0; v < 6; v += 1) for (let k = 0; k < 30 * grow; k += 1) { const vx = sx - 24 + v * 10 + Math.sin(k / 4 + v + f / 20) * 3; rect(ctx, vx, G + 2 - k, k < 14 ? 2 : 1, 1, k % 4 ? '#2f9a5a' : '#7af0a0'); if (k % 7 === 3) px(ctx, vx + (v % 2 ? 2 : -1), G + 2 - k, '#b8ffc8'); }
      st.vines -= 1;
    }
  },
  eggs: [
    { label: 'השמש האדומה', rect: (g) => [g.sun[0] - 11, g.sun[1] - 11, 23, 23], hit: (st) => { st.mist = 110; return ['הערפל עולה. בלילה כזה לא יוצאים החוצה.', 'ערפל']; } },
    { label: 'הדמות בגלימה', rect: (g, W) => [fr(W, 0.17) - 12, g.G - 72, fr(W, 0.12), 44], hit: (st) => { st.leap = 140; return ['כמה מטבעות, קצת מתכת, והעיר נראית קטנה.', 'מעל הגגות']; } },
    { label: 'הסערה', rect: (g) => [g.storm[0] + 10, 2, g.storm[1] - g.storm[0] - 20, 34], hit: (st) => { st.storm = 120; return ['סערה גדולה. להוציא את האבנים, הן יתמלאו אור.', 'סערה']; } },
    { label: 'האבירה', rect: (g) => [g.plateaus[1][0] - 12, g.plateaus[1][1] - 26, 26, 27], hit: (st) => { st.blade = 90; return ['עשר פעימות לב, והחרב כאן.', 'נשבעת']; } },
    { label: 'המספר', rect: (g) => [g.fire - 14, g.G - 10, 22, 20], hit: (st) => { st.tale = 100; return ['לכל עולם יש סיפור. לאדם הזה יש את כולם.', 'ליד המדורה']; } },
    { label: 'הספינה', rect: (g, W) => [fr(W, 0.79) - 22, g.G - 34, 44, 40], hit: (st) => { st.vines = 90; return ['טיפת מים נגעה בנבגים. טעות של מתחילים.', 'הים הירוק']; } },
  ],
};

/** The card: mist on one side, storm in the middle, the green sea on the other. */
export function cosmereDiorama(ctx, W, H, f) {
  const G = H - 7;
  skyZones(ctx, W, G + 1, [
    { at: 0, stops: [[0, '#1a0c12'], [0.6, '#5a2420'], [1, '#a8563a']] },
    { at: 0.36, stops: [[0, '#0a1026'], [0.6, '#22406a'], [1, '#6a88a0']] },
    { at: 0.72, stops: [[0, '#122a48'], [0.6, '#2a6a7a'], [1, '#a8dcb0']] },
  ], 0.16);
  const sx = Math.round(W * 0.08);
  circle(ctx, sx, 10, 5, '#d84a32'); circle(ctx, sx - 1, 9, 2, '#f07a4a');
  for (const [k, h] of [[0.03, 14], [0.09, 12], [0.15, 18], [0.19, 28], [0.23, 22], [0.29, 13]]) { const x = Math.round(W * k); rect(ctx, x - 3, G - h * 0.6, 7, h * 0.6 + 1, '#140c14'); rect(ctx, x, G - h, 1, h, '#140c14'); px(ctx, x + 1, G - 5, '#e0904a'); }
  for (let x = 0; x < W * 0.36; x += 1) { const t = 6 + Math.sin(x * 0.2 + f / 14) * 2; for (let y = 0; y < t; y += 1) if (bayer(x + Math.floor(f / 5), y) < 0.5 * (1 - y / t)) px(ctx, x, G - y, '#b8b0bc'); }
  const s0 = Math.round(W * 0.38); const s1 = Math.round(W * 0.68);
  for (let x = s0; x < s1; x += 1) { const d = 8 + Math.sin(x * 0.3) * 2; for (let y = 0; y < d; y += 1) if (bayer(x, y) < Math.min(1, (x - s0) / 8, (s1 - x) / 8)) px(ctx, x, y, y > d - 3 ? '#2c4468' : '#121b34'); }
  for (let k = 0; k < 12; k += 1) { const q = (f * 2 + k * 11) % (G - 8); px(ctx, s0 + ((k * 17 + q * 0.5) % (s1 - s0)), 8 + q, '#7aa0c8'); }
  if (f % 46 < 3) lightning(ctx, s0 + 6 + ((Math.floor(f / 46) * 13) % Math.max(1, s1 - s0 - 12)), 7, G - 12, Math.floor(f / 46) + 2);
  const mid = Math.round(W * 0.52);
  rect(ctx, mid - 13, G - 7, 27, 8, '#4a3a44'); rect(ctx, mid - 13, G - 7, 27, 1, '#c8a880');
  plate(ctx, mid - 3, G - 7, f, f % 120 < 40, f % 120 < 40 ? Math.min(1, (f % 120) / 6, (40 - (f % 120)) / 6) * 0.7 : 0);
  const mx = Math.round(W * 0.9);
  circle(ctx, mx, 8, 6, '#5ac88a'); circle(ctx, mx - 1, 7, 3, '#8ae8aa');
  for (let k = 0; k < 9; k += 1) px(ctx, mx + Math.round(Math.sin(k * 2.3) * 2), 14 + ((f * 0.7 + k * 5) % (G - 14)), '#c8ffd0');
  rect(ctx, 0, G, W, H - G, '#2c2430'); rect(ctx, 0, G, W, 1, '#8a7064');
  const bx = Math.round(W * 0.79); const by = G + 1 + Math.round(Math.sin(f / 12));
  rect(ctx, bx - 7, by - 3, 15, 1, '#c89058'); rect(ctx, bx - 6, by - 2, 13, 2, '#8a5a34'); rect(ctx, bx - 4, by, 9, 1, '#7a4a2a'); rect(ctx, bx, by - 17, 1, 14, '#5a3822');
  for (let k = 0; k < 10; k += 1) rect(ctx, bx - 2 - Math.round(Math.sin((k / 10) * Math.PI) * 4), by - 15 + k, 2 + Math.round(Math.sin((k / 10) * Math.PI) * 4), 1, k % 4 === 3 ? '#c8bcae' : '#f0e6d4');
  for (let k = 0; k < 3; k += 1) px(ctx, bx + 1 + k, by - 17 + Math.round(Math.sin((f + k * 3) / 4) * 0.6), '#e0506a');
  for (let x = Math.round(W * 0.68); x < W; x += 1) { rect(ctx, x, G + 1, 1, H - G - 1, '#1f7a56'); px(ctx, x, G + 1 + Math.round(Math.sin(x * 0.3 + f / 9)), '#8ae8aa'); }
}
