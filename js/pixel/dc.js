// DC: a gothic city in the rain, a bright city of tomorrow, and an island above a sunken kingdom.
// Original pixel art; shapes and colours only.

import { makeRng, rect, px, sprite, circle, ring, bayer } from './pixel.js';
import { fr, skyZones, groundZones, stars, ridge, dome, lightning } from './art.js';
import { VIGILANTE, BAT } from './sprites.js';

/** A stone tower: stepped top, buttresses, narrow windows. */
function gothic(ctx, x, G, w, h, rng) {
  rect(ctx, x, G - h, w, h + 1, '#0d0f18'); rect(ctx, x + w - 1, G - h, 1, h, '#252a3e');
  const c = x + Math.floor(w / 2);
  for (let k = 0; k < 9; k += 1) { const q = Math.max(0, Math.round((k / 9) * (w / 2 - 1))); rect(ctx, c - q, G - h - 9 + k, q * 2 + 1, 1, '#0d0f18'); }
  rect(ctx, c, G - h - 14, 1, 6, '#0d0f18');
  for (const q of [x, x + w - 1]) rect(ctx, q, G - h - 4, 1, 5, '#0d0f18');
  for (let wy = G - h + 4; wy < G - 3; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 3) if (rng() < 0.42) { rect(ctx, wx, wy, 1, 2, rng() < 0.7 ? '#d89a3a' : '#5a7a9a'); }
}

/** A light, stepped tower with a needle. */
function deco(ctx, x, G, w, h) {
  [[0, 1], [2, 0.82], [4, 0.6]].forEach(([inset, part], i) => {
    const top = G - Math.round(h * (1 + i * 0.16)); const ww = w - inset * 2; if (ww < 2) return;
    rect(ctx, x + inset, top, ww, Math.round(h * part) + (G - top - Math.round(h * part)) + 1, i ? '#7ab4d8' : '#5a94c0');
    rect(ctx, x + inset, top, Math.ceil(ww * 0.4), G - top + 1, '#a8d8ee'); rect(ctx, x + inset, top, ww, 1, '#f0faff');
  });
  for (let y = G - h + 3; y < G - 2; y += 4) rect(ctx, x + 1, y, w - 2, 1, '#3f74a0');
  rect(ctx, x + Math.floor(w / 2), G - Math.round(h * 1.32) - 7, 1, 8, '#dff2fa');
}

/** The caped flyer, heading right. */
function flyer(ctx, x, y, f, fast) {
  rect(ctx, x, y, 7, 2, '#2f62c8'); rect(ctx, x - 3, y + 1, 3, 1, '#d8343c'); rect(ctx, x + 2, y + 1, 1, 1, '#f2c94a');
  rect(ctx, x + 7, y - 1, 2, 2, '#e8b48e'); px(ctx, x + 7, y - 2, '#1a1a28'); px(ctx, x + 8, y - 2, '#1a1a28');
  rect(ctx, x + 9, y + 1, 4, 1, '#2f62c8'); px(ctx, x + 13, y + 1, '#e8b48e');
  for (let k = 0; k < 9; k += 1) rect(ctx, x + 4 - k, y - 1 - Math.round(Math.abs(Math.sin((f + k * 2) / 5)) * (k / 4)), 1, 2, k % 3 ? '#d8343c' : '#a8242e');
  if (fast) for (let k = 0; k < 20; k += 1) px(ctx, x - 7 - k * 2, y + (k % 3) - 1, k < 8 ? '#ffffff' : '#a8d8ee');
}

/** A swimmer with a fish tail and a trident. */
function swimmer(ctx, x, y, f) {
  rect(ctx, x, y - 6, 3, 3, '#d8a07a'); rect(ctx, x, y - 7, 3, 1, '#e8c25a'); rect(ctx, x - 1, y - 6, 1, 3, '#e8c25a');
  rect(ctx, x - 1, y - 3, 5, 4, '#e8892e'); px(ctx, x, y - 2, '#ffc05a'); px(ctx, x + 2, y - 2, '#ffc05a');
  for (let k = 0; k < 6; k += 1) rect(ctx, x + Math.round(Math.sin((f + k * 3) / 6)), y + 1 + k, 3 - Math.floor(k / 3), 1, k % 2 ? '#2f8a5a' : '#4ab87a');
  rect(ctx, x + 6, y - 11, 1, 16, '#f2d05a'); for (const d of [-2, 0, 2]) rect(ctx, x + 6 + d, y - 14, 1, 3, '#fff1b0'); rect(ctx, x + 4, y - 11, 5, 1, '#f2d05a');
}

/** The runner: a red blur with a yellow trail, the whole width of the ground. */
function runner(ctx, x, y, f, len) {
  for (let k = 0; k < len; k += 1) { px(ctx, x - k * 2, y - 5 + Math.round(Math.sin((k + f) * 0.9) * 2), k % 3 ? '#ffd24a' : '#ffffff'); if (k < len / 2) px(ctx, x - k * 2, y - 2, '#d8343c'); }
  rect(ctx, x, y - 7, 3, 3, '#d8343c'); px(ctx, x + 2, y - 6, '#e8b48e'); px(ctx, x - 1, y - 7, '#ffd24a'); rect(ctx, x - 1, y - 4, 4, 3, '#b8242c'); px(ctx, x, y - 3, '#ffd24a');
  if (f % 4 < 2) { px(ctx, x + 3, y - 1, '#d8343c'); px(ctx, x - 2, y - 1, '#d8343c'); } else rect(ctx, x, y - 1, 2, 1, '#d8343c');
}

export const DC_SCENE = {
  place: 'שתי ערים ואי אחד',
  h: 108,
  bg(ctx, W, H, g) {
    const G = (g.G = H - 14);
    skyZones(ctx, W, G + 1, [
      { at: 0, stops: [[0, '#090b16'], [0.5, '#1a1f38'], [0.85, '#3a3448'], [1, '#6a4a48']] },
      { at: 0.4, stops: [[0, '#2a6ab8'], [0.5, '#5aa4dc'], [0.85, '#b8e0f0'], [1, '#fff0d0']] },
      { at: 0.76, stops: [[0, '#2f7ac0'], [0.5, '#6ab8d8'], [0.85, '#f2d8b0'], [1, '#ffc890']] },
    ], 0.12);
    stars(ctx, 0, fr(W, 0.3), 34, 15, Math.round(W * 0.08));

    // The old city: clouds, towers, a stone beast on a ledge, a lamp on a roof.
    for (let x = 0; x < fr(W, 0.36); x += 1) { const d = 9 + Math.sin(x * 0.11) * 4 + Math.sin(x * 0.27) * 3; const edge = Math.min(1, (fr(W, 0.36) - x) / 24); for (let y = 0; y < d; y += 1) if (bayer(x, y) < edge) px(ctx, x, y + 6, bayer(x + 1, y) < y / d ? '#2c3250' : '#1c2138'); }
    ridge(ctx, 0, fr(W, 0.38), G - 22, 5, 0.23, 2, '#161a2c', G + 1);
    const rng = makeRng(37);
    for (let x = 0; x < fr(W, 0.355);) { const w = 9 + Math.floor(rng() * 6); gothic(ctx, x, G, w, 18 + Math.floor(rng() * 24), rng); x += w + 1; }
    const l = (g.lamp = [fr(W, 0.245), G - 40]);
    rect(ctx, l[0] - 9, l[1] + 2, 19, 39, '#0b0d16'); rect(ctx, l[0] - 10, l[1] + 2, 21, 2, '#2a3046');
    for (let y = l[1] + 8; y < G - 2; y += 6) for (let x = -6; x < 8; x += 4) if (rng() < 0.4) rect(ctx, l[0] + x, y, 2, 2, '#d89a3a');
    rect(ctx, l[0] - 3, l[1] - 3, 6, 4, '#4a5068'); rect(ctx, l[0] - 2, l[1] + 1, 4, 1, '#2a3046');
    g.signal = [fr(W, 0.15), 17];
    const p = (g.perch = [fr(W, 0.075), G - 50]);
    rect(ctx, p[0] - 9, p[1], 15, 51, '#10131f'); rect(ctx, p[0] - 10, p[1], 22, 2, '#2f3650'); rect(ctx, p[0] + 5, p[1] + 2, 1, 48, '#252a3e');
    rect(ctx, p[0] + 9, p[1] - 3, 4, 3, '#3a4058'); px(ctx, p[0] + 13, p[1] - 2, '#3a4058'); px(ctx, p[0] + 9, p[1] - 4, '#3a4058'); px(ctx, p[0] + 12, p[1] - 4, '#3a4058');
    for (let y = p[1] + 7; y < G - 3; y += 7) rect(ctx, p[0] - 5, y, 2, 3, y % 2 ? '#d89a3a' : '#3a4a6a');

    // The bright city, with a globe on the newspaper's roof.
    circle(ctx, fr(W, 0.48), 21, 7, '#fff6c8'); circle(ctx, fr(W, 0.48), 21, 5, '#ffffff');
    for (const [k, y, r] of [[0.55, 14, 4], [0.7, 25, 4], [0.86, 12, 4]]) { const x = fr(W, k); for (let q = -2; q <= 2; q += 1) circle(ctx, x + q * 4, y + Math.abs(q), r - Math.abs(q), '#e8f6ff'); }
    ridge(ctx, fr(W, 0.37), fr(W, 0.74), G - 17, 4, 0.19, 0, '#8ac0dc', G + 1);
    const from = fr(W, 0.385); const to = fr(W, 0.735);
    for (let x = from; x < to;) { const w = 9 + Math.floor(rng() * 6); deco(ctx, x, G, w, 16 + Math.floor(rng() * 20)); x += w + 1 + Math.floor(rng() * 3); }
    const c = (g.globe = [fr(W, 0.575), G - 57]);
    rect(ctx, c[0] - 9, c[1] + 10, 19, 48, '#c8a878'); rect(ctx, c[0] - 9, c[1] + 10, 7, 48, '#f0d8a8'); rect(ctx, c[0] - 11, c[1] + 9, 23, 2, '#fff0c8'); rect(ctx, c[0] - 11, c[1] + 26, 23, 1, '#fff0c8');
    for (let y = c[1] + 15; y < G - 4; y += 5) for (let x = -6; x < 8; x += 4) rect(ctx, c[0] + x, y, 2, 3, '#5a7a9a');
    rect(ctx, c[0] - 2, c[1] + 6, 5, 3, '#a87a3a');

    // The island: cliffs, a white temple, and the sea in front.
    const i = (g.isle = fr(W, 0.9)); const half = Math.max(17, fr(W, 0.075));
    for (let k = 0; k < 22; k += 1) { const w = Math.round(half * (0.6 + k * 0.02)); rect(ctx, i - w, G - 22 + k, w * 2 + 1, 1, k === 0 ? '#8ad05a' : k < 3 ? '#5aa03f' : k % 4 ? '#b89a7a' : '#9a7c62'); }
    rect(ctx, i - 11, G - 25, 23, 3, '#d8d0c8'); for (let q = -9; q <= 9; q += 4) { rect(ctx, i + q, G - 36, 2, 11, '#fffaf0'); px(ctx, i + q + 1, G - 30, '#c8c0c8'); }
    rect(ctx, i - 11, G - 38, 23, 2, '#fffaf0'); for (let k = 0; k < 5; k += 1) rect(ctx, i - 10 + k * 2, G - 39 - k, 21 - k * 4, 1, k % 2 ? '#e8dcd0' : '#fffaf0');
    dome(ctx, i - half + 5, 5, G - 22, 6, '#3f8a4a', '#8ad05a'); dome(ctx, i + half - 5, 5, G - 22, 5, '#3f8a4a', '#8ad05a');

    groundZones(ctx, W, G, H, [
      { at: 0, top: '#3a4058', body: '#0f121e', speck: '#1f2436' },
      { at: 0.38, top: '#dce8ec', body: '#6a8496', speck: '#86a0b0' },
      { at: 0.75, top: '#c8f4f4', body: '#1a6a94', speck: '#3a94b8' },
    ], 0.03);
    // Lights of the kingdom below.
    for (let k = 0; k < 9; k += 1) { const x = fr(W, 0.79) + k * Math.max(4, fr(W, 0.022)); const h = 3 + ((k * 5) % 5); rect(ctx, x, H - h, 3, h, '#0f4a6e'); px(ctx, x + 1, H - h - 1, '#7af0e0'); px(ctx, x + 1, H - h + 1, '#f2e08a'); }
  },
  fx(ctx, W, H, f, g, st) {
    const G = g.G;
    // The light in the clouds.
    const [lx, ly] = g.lamp; const [sx, sy] = g.signal;
    const on = st.bats > 0 || f % 130 < 112;
    if (on) {
      for (let k = 0; k < 40; k += 1) { const t = k / 40; const x = lx + (sx - lx) * t; const y = ly - 3 + (sy - ly + 3) * t; const r = 2 + t * 11; for (let q = -r; q <= r; q += 1) if (bayer(Math.round(x + q), Math.round(y)) < 0.3) px(ctx, x + q * 0.7, y + q * 0.5, '#d8cf8a'); }
      circle(ctx, sx, sy, 11, '#f2e6a0'); circle(ctx, sx, sy, 10, '#fff6c8');
      sprite(ctx, BAT, { k: '#1a1c2c' }, sx - 6, sy - 3);
      rect(ctx, lx - 3, ly - 4, 6, 1, '#fff6c8');
    }
    if (st.bats > 0) {
      const e = 90 - st.bats;
      for (let k = 0; k < 18; k += 1) { const a = k * 1.7; const r = e * (0.5 + (k % 5) * 0.2); const x = sx + Math.cos(a) * r * 1.6; const y = sy + 6 + Math.sin(a) * r * 0.5; if (x < fr(W, 0.45) && y > 0) { const up = (f + k) % 6 < 3; px(ctx, x, y, '#05060c'); for (const d of [-1, 1]) { px(ctx, x + d, y + (up ? -1 : 0), '#05060c'); px(ctx, x + d * 2, y + (up ? -2 : 1), '#05060c'); } } }
      st.bats -= 1;
    }
    // Rain on the old city.
    for (let k = 0; k < Math.round(W / 9); k += 1) { const q = (f * 2.6 + k * 19) % (G - 14); const x = (k * 23 - q * 0.3) % fr(W, 0.36); if (x > 0) { px(ctx, x, 14 + q, '#6a7aa0'); px(ctx, x, 15 + q, '#4a5678'); } }
    if (f % 170 < 4) lightning(ctx, fr(W, 0.32), 12, G - 44, Math.floor(f / 170) + 6);

    // The one on the ledge: watching, or swinging out on a line and back.
    const [hx, hy] = g.perch;
    const v = VIGILANTE[Math.floor(f / 8) % 2];
    if (st.glide > 0) {
      const q = (80 - st.glide) / 80; const x = hx + Math.sin(q * Math.PI) * fr(W, 0.15); const y = hy - 13 + Math.sin(q * Math.PI * 2) ** 2 * 16;
      const ax = hx + fr(W, 0.08); for (let k = 0; k < 24; k += 1) px(ctx, x + 4 + ((ax - x - 4) * k) / 24, y - (y * k) / 24, '#aab4c8');
      sprite(ctx, VIGILANTE[1].rows, VIGILANTE[1].pal, x, y, { flip: q > 0.5 });
      st.glide -= 1;
    } else sprite(ctx, v.rows, { ...v.pal, K: '#04050a' }, hx - 5, hy - 13);

    // A turning globe.
    const [cx, cy] = g.globe; const spin = f * (st.globe > 0 ? 1.4 : 0.18); if (st.globe > 0) st.globe -= 1;
    circle(ctx, cx, cy, 7, '#d89a3a');
    for (let y = -6; y <= 6; y += 1) { const w = Math.floor(Math.sqrt(49 - y * y)); for (let x = -w; x <= w; x += 1) { const u = Math.asin(x / (w + 1)) * 5 + spin; if (Math.sin(u * 0.9 + y * 0.5) + Math.cos(u * 0.5 - y * 0.8) > 0.7) px(ctx, cx + x, cy + y, '#fff0b8'); } }
    ring(ctx, cx, cy, 11, 2, '#f2d27a', 0.04); for (let x = -5; x <= 5; x += 1) px(ctx, cx + x, cy - 2, '#d89a3a');
    if (st.globe > 0) for (let k = 0; k < 8; k += 1) { const a = k * 0.8 + f / 5; px(ctx, cx + Math.cos(a) * 14, cy + Math.sin(a) * 9, '#ffffff'); }

    // The caped flyer over the bright city.
    const span = fr(W, 0.62); const speed = st.fly > 0 ? 6 : 0.9;
    g.fly = ((g.fly ?? 0) + speed) % (span + 60); if (st.fly > 0) st.fly -= 1;
    const bx = fr(W, 0.38) - 20 + g.fly; const by = 30 + Math.round(Math.sin(g.fly / 26) * 7);
    flyer(ctx, bx, by, f, st.fly > 0);
    if (st.fly > 40) { const r = (70 - st.fly) * 0.8; for (let a = 0; a < 6.28; a += 0.2) px(ctx, bx - 8 + Math.cos(a) * r * 0.4, by + Math.sin(a) * r, '#ffffff'); }

    // A green light from space that turns into whatever you think of.
    const ex = fr(W, 0.79); const ey = 24 + Math.round(Math.sin(f / 18) * 2);
    circle(ctx, ex, ey, 6, (f % 8 < 4) ? '#4ae07a' : '#3ac86a');
    rect(ctx, ex - 1, ey - 4, 3, 3, '#e8b48e'); rect(ctx, ex - 1, ey - 5, 3, 1, '#4a3020'); rect(ctx, ex - 1, ey - 3, 3, 1, '#0f6a34'); rect(ctx, ex - 2, ey - 1, 5, 3, '#0f7a3c'); rect(ctx, ex - 1, ey + 2, 1, 3, '#14141c'); rect(ctx, ex + 1, ey + 2, 1, 3, '#14141c');
    if (st.ring > 0) {
      const s = Math.min(1, (80 - st.ring) / 10, st.ring / 8); const hx2 = ex + 22; const c = '#7affa0'; const d = '#2fae5a';
      for (let k = 0; k < 14 * s; k += 1) px(ctx, ex + 4 + k, ey + Math.round(Math.sin(k + f) * 0.7), c);
      if (s > 0.5) { // a hand waving hello
        const w = Math.round(Math.sin(f / 3) * 1.5);
        rect(ctx, hx2 - 4, ey - 4, 10, 9, c); rect(ctx, hx2 - 3, ey - 3, 8, 7, d);
        for (let q = 0; q < 4; q += 1) { rect(ctx, hx2 - 4 + q * 3 + w, ey - 12 + (q === 0 || q === 3 ? 2 : 0), 2, 9, c); }
        rect(ctx, hx2 - 8, ey - 2, 5, 2, c); rect(ctx, hx2 - 2, ey + 5, 6, 3, c);
      }
      st.ring -= 1;
    }

    // The sea, and who lives in it.
    const sea = fr(W, 0.75); const high = st.sea > 0 ? 3 : 1; if (st.sea > 0) st.sea -= 1;
    const mx = fr(W, 0.8); const my = G + 3 - (st.sea > 0 ? Math.round(Math.sin(((80 - st.sea) / 80) * Math.PI) * 16) : 0) + Math.round(Math.sin(f / 12));
    swimmer(ctx, mx, my, f);
    for (let x = sea; x < W; x += 1) { const y = G + Math.round(Math.sin(x * 0.25 + f / 9) * high); rect(ctx, x, y, 1, st.sea > 0 ? 4 : 3, '#2a86b0'); px(ctx, x, y, '#dffcff'); if ((x + Math.floor(f / 5)) % 14 < 5) px(ctx, x, G + 6, '#4ab0cc'); }
    if (st.sea > 0) for (let k = 0; k < 5; k += 1) { const q = (f * 2 + k * 17) % 50; const x = sea + 10 + ((k * 43) % Math.max(1, W - sea - 24)) + q * 0.3; const y = G - Math.sin((q / 50) * Math.PI) * (12 + k * 3); rect(ctx, x, y, 5, 2, '#5a7a9a'); px(ctx, x + 5, y + 1, '#9ac0d8'); px(ctx, x + 2, y - 1, '#5a7a9a'); }
    // A golden rope on the temple steps.
    for (let k = 0; k < 16; k += 1) { const a = k * 0.4 + f / 8; if ((k + Math.floor(f / 3)) % 5) px(ctx, g.isle + Math.cos(a) * 8, G - 47 + Math.sin(a) * 3, '#ffe27a'); }
    rect(ctx, g.isle - 1, G - 45, 3, 2, '#e8b48e'); rect(ctx, g.isle - 2, G - 46, 5, 1, '#2a1a20'); rect(ctx, g.isle - 1, G - 43, 3, 2, '#c8303a');

    // Somebody ran past.
    const run = f % 260;
    if (st.run > 0) { for (const d of [0, 90]) runner(ctx, ((60 - st.run) * W) / 24 - d, G + 9, f, 44); st.run -= 1; } else if (run < 40) runner(ctx, (run / 34) * W, G + 9, f, 26);
    else { const x = fr(W, 0.45); px(ctx, x, G + 8, '#d8343c'); runner(ctx, x, G + 9, 2, 0); if (f % 14 < 3) { px(ctx, x + 4, G + 3, '#ffd24a'); px(ctx, x - 3, G + 5, '#ffd24a'); } }
  },
  eggs: [
    { label: 'האור בעננים', rect: (g) => [g.signal[0] - 12, g.signal[1] - 12, 25, 25], hit: (st) => { st.bats = 90; return ['מישהו קורא לו. כדאי לכסות את השיער.', 'האור בעננים']; } },
    { label: 'הדמות על הכרכוב', rect: (g) => [g.perch[0] - 9, g.perch[1] - 15, 22, 18], hit: (st) => { st.glide = 80; return ['היה כאן רגע. תמיד באמצע המשפט.', 'על הכרכוב']; } },
    { label: 'הגלובוס', rect: (g) => [g.globe[0] - 12, g.globe[1] - 9, 25, 20], hit: (st) => { st.globe = 90; return ['כותרת ראשית: הכתב הביישן שוב נעלם.', 'המערכת']; } },
    { label: 'השמיים', rect: (g, W) => [fr(W, 0.61), 18, fr(W, 0.13), 28], hit: (st) => { st.fly = 70; return ['ציפור? מטוס? טוב, אתם יודעים.', 'מבט למעלה']; } },
    { label: 'האור הירוק', rect: (g, W) => [fr(W, 0.79) - 9, 14, 18, 20], hit: (st) => { st.ring = 80; return ['אפשר ליצור כל דבר שעולה בדמיון. בחרתי לנפנף לשלום.', 'הטבעת']; } },
    { label: 'הים', rect: (g, W) => [fr(W, 0.76), g.G - 12, fr(W, 0.2), 24], hit: (st) => { st.sea = 80; return ['הדגים מבקשים להזכיר שהם מבינים הכול.', 'מתחת לגלים']; } },
    { label: 'הרץ', rect: (g, W) => [fr(W, 0.45) - 8, g.G - 1, 18, 13], hit: (st) => { st.run = 60; return ['כבר חזרתי. הבאתי פיצה.', 'הרץ']; } },
  ],
};

/** The card: night on one side, day on the other. */
export function dcDiorama(ctx, W, H, f) {
  const G = H - 5;
  skyZones(ctx, W, G + 1, [
    { at: 0, stops: [[0, '#090b16'], [0.6, '#1f2440'], [1, '#5a4248']] },
    { at: 0.56, stops: [[0, '#2a6ab8'], [0.6, '#7ac0e4'], [1, '#fff0d0']] },
  ], 0.18);
  const rng = makeRng(9);
  for (let x = 0; x < W * 0.46;) { const w = 7 + Math.floor(rng() * 4); gothic(ctx, x, G, w, 7 + Math.floor(rng() * 9), rng); x += w + 1; }
  const sx = Math.round(W * 0.2); const lx = Math.round(W * 0.4);
  for (let k = 0; k < 24; k += 1) { const t = k / 24; for (let q = -1 - t * 5; q <= 1 + t * 5; q += 1) if (bayer(Math.round(lx + q + k), k) < 0.3) px(ctx, lx + (sx - lx) * t + q, G - 14 + (10 - G + 14) * t, '#d8cf8a'); }
  circle(ctx, sx, 10, 8, '#fff6c8'); sprite(ctx, BAT, { k: '#1a1c2c' }, sx - 6, 7);
  for (let k = 0; k < 14; k += 1) { const q = (f * 2 + k * 13) % G; px(ctx, (k * 17 + 3) % Math.round(W * 0.5), q, '#5a6a90'); }
  for (let x = Math.round(W * 0.6); x < W;) { const w = 8 + Math.floor(rng() * 4); deco(ctx, x, G, w, 9 + Math.floor(rng() * 8)); x += w + 2; }
  rect(ctx, 0, G, W, H - G, '#1a2030'); rect(ctx, Math.round(W * 0.55), G, W, H - G, '#6a8496'); rect(ctx, 0, G, W, 1, '#aab8c8');
  flyer(ctx, Math.round(W * 0.52 + ((f * 0.6) % (W * 0.6 + 20)) - 10), 11 + Math.round(Math.sin(f / 14) * 2), f, false);
  const run = f % 150; if (run < 26) runner(ctx, (run / 22) * W, G + 4, f, 16);
}
