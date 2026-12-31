// The header panorama: one world where every fandom has a corner, at the hour it is now.
// Right → left (RTL reading order): forest & campfire, castle & wizard tower, a meadow with a chest and the hero who found it,
// a neon city with a rooftop vigilante, a wall-crawler and a blue box, desert dunes with a sandworm and a droid.
// Five canvases: far (sky) and mid (silhouettes) change with the hour and have parallax; clouds, front and fx are animated.

import { makeRng, setup, rect, px, sprite, ditherSky, circle, ring, text, animate, reducedMotion } from './pixel.js';
import * as S from './sprites.js';

const H = 116;
const G = H - 13; // ground line

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const B = rgb(b); return `#${rgb(a).map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
// `sky` from top to bottom; `far` and `near` mountains; the rest: what a colour of the night leans to, and how much.
const NIGHT = { sky: ['#0b0916', '#120f26', '#1d1634', '#2c1e3e', '#3a2443'], far: '#1d1730', near: '#17122a', wall: ['#15111f', 0], tree: ['#122420', 0], sand: ['#3a2b3b', 0], grass: ['#3e6a37', 0], dark: 1 };
const DAWN = { sky: ['#2c2c64', '#5c4c8a', '#a86c94', '#e89c8c', '#ffcb9e'], far: '#8a6690', near: '#5e4a78', wall: ['#5c4a78', 0.6], tree: ['#3c5a5a', 0.6], sand: ['#c08a78', 0.6], grass: ['#7a9a5a', 0.5], dark: 0.35 };
const DAY = { sky: ['#3a7ac8', '#5a9cdc', '#86bcea', '#b2daf2', '#dceff4'], far: '#93b4d0', near: '#6d95ae', wall: ['#5d7f98', 0.78], tree: ['#2f7050', 0.78], sand: ['#d8b27c', 0.8], grass: ['#6cb24c', 0.8], dark: 0 };
const SUNSET = { sky: ['#2c2058', '#602e70', '#a84070', '#e8724e', '#ffb65c'], far: '#74385f', near: '#4c2850', wall: ['#4a2650', 0.62], tree: ['#3a2c48', 0.6], sand: ['#a8604e', 0.6], grass: ['#8a7238', 0.5], dark: 0.5 };
const DUSK = { sky: ['#12102e', '#261c4c', '#4a2a62', '#7e3e6a', '#b0586a'], far: '#3a2450', near: '#281b40', wall: ['#2c1e42', 0.5], tree: ['#1e2a38', 0.5], sand: ['#6a4250', 0.4], grass: ['#4a5a3a', 0.3], dark: 0.85 };
const STOPS = [[0, NIGHT], [5, NIGHT], [6.6, DAWN], [9, DAY], [15.8, DAY], [17.8, SUNSET], [19.2, DUSK], [21, NIGHT], [24, NIGHT]];
const level = (marks, hour) => { let i = 0; while (i < marks.length - 2 && hour >= marks[i + 1][0]) i += 1; const [a, v] = marks[i]; const [b, w] = marks[i + 1]; return v + (w - v) * Math.min(1, (hour - a) / (b - a)); };
// Clouds are rows of [offset, width], flat at the bottom.
const CLOUDS = [[[9, 7], [5, 15], [2, 24], [0, 30]], [[6, 5], [3, 12], [0, 19]], [[14, 8], [10, 16], [3, 29], [0, 38]], [[4, 6], [0, 14]]];
function paletteAt(hour) {
  let i = 0; while (i < STOPS.length - 2 && hour >= STOPS[i + 1][0]) i += 1;
  const [h0, a] = STOPS[i]; const [h1, b] = STOPS[i + 1]; const t = (hour - h0) / (h1 - h0);
  const pair = (k) => [mix(a[k][0], b[k][0], t), a[k][1] + (b[k][1] - a[k][1]) * t];
  return { sky: a.sky.map((c, k) => mix(c, b.sky[k], t)), far: mix(a.far, b.far, t), near: mix(a.near, b.near, t), wall: pair('wall'), tree: pair('tree'), sand: pair('sand'), grass: pair('grass'), dark: a.dark + (b.dark - a.dark) * t };
}

// Where each colour of the sky begins, as a part of the height.
const skyMarks = (P) => [[0, P.sky[0]], [0.2, P.sky[1]], [0.38, P.sky[2]], [0.52, P.sky[3]], [0.66, P.sky[4]], [1, P.sky[4]]];
const RIDGE = 0.5; // the highest the far mountains reach

const luminance = (c) => { const [r, g, b] = rgb(c).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const INKS = ['#fff8e8', '#14111d'];
/**
 * The colour a line of text needs at this hour, and its weakest contrast. The line is between `from` and `to`, parts of the height.
 * `edge`: an outline, for when half of the line is on a bright sky and half on a dark mountain, and no colour suits both.
 */
export function inkAt(hour, from, to) {
  const P = paletteAt(hour); const marks = skyMarks(P); const behind = to > RIDGE ? [P.far] : [];
  for (let k = 0; k <= 4; k += 1) {
    const y = Math.min(1, Math.max(0, from + ((to - from) * k) / 4));
    let i = 0; while (i < marks.length - 2 && y >= marks[i + 1][0]) i += 1;
    behind.push(mix(marks[i][1], marks[i + 1][1], (y - marks[i][0]) / (marks[i + 1][0] - marks[i][0])));
  }
  const [best] = INKS.map((ink) => ({ ink, contrast: Math.min(...behind.map((c) => contrast(ink, c))) })).sort((a, b) => b.contrast - a.contrast);
  return best.contrast < 3 ? { ...best, ink: INKS[0], edge: INKS[1] } : { ...best, edge: null };
}

// Who comes to the fire for each list, and where they stand. The hunter keeps it burning.
const HAT = { rows: S.HAT_MAN.rows, pal: Object.fromEntries(Object.entries(S.HAT_MAN.pal).map(([c, h]) => [c, parseInt(h.slice(1, 3), 16) < 64 ? '#3d3850' : h])) };
const GUESTS = { games: [S.SPARTAN, -27], tv: [HAT, -39], books: [S.OWL, 21], movies: [S.WIZARD, -53], podcasts: [S.GOLD_DROID, -62], albums: [S.DROID(0), -81] };

const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

/**
 * `cast`: the ids of the lists whose characters sit at the fire. `hour`: a fixed hour (0-24) instead of the clock.
 * `scale`: the size of one drawn pixel.
 */
export function mountWorld(host, { onEgg, cast = [], hour = null, scale = 2 }) {
  let clock = hour ?? hourNow(); let P = paletteAt(clock);
  const small = scale === 2; // the text at the top covers more of the drawing
  const tone = (c, kind) => mix(c, ...P[kind]);
  const far = host.querySelector('[data-layer="far"]');
  const mid = host.querySelector('[data-layer="mid"]');
  const front = host.querySelector('[data-layer="front"]');
  const fx = host.querySelector('[data-layer="fx"]');
  const sky = document.createElement('canvas'); // the clouds
  sky.dataset.layer = 'sky';
  sky.setAttribute('aria-hidden', 'true');
  far.after(sky);
  const spots = host.querySelector('.world__spots');
  let W; let V; let ctxF; let ctxM; let ctxA; let ctxX; let ctxS; let geo; let groundCache;
  const X = (f) => Math.round(4 + f * V);
  const state = { sparks: [], mimic: false, dragon: -1, burst: 0 };

  function layout() {
    V = Math.ceil(host.clientWidth / scale);
    W = V + 8;
    for (const c of [far, sky, mid, front, fx]) c.style.left = `${-4 * scale}px`;
    ctxF = setup(far, W, H, scale);
    ctxS = setup(sky, W, H, scale);
    ctxM = setup(mid, W, H, scale);
    ctxA = setup(front, W, H, scale);
    ctxX = setup(fx, W, H, scale);
    host.style.height = `${H * scale}px`;
    geo = {};
    drawFar(ctxF);
    drawMid(ctxM);
    groundCache = drawGround();
    placeSpots();
    inkTitle();
    drawFront(lastFrame);
  }

  // Every line of the title takes the colour that reads best on the sky behind it.
  function inkTitle() {
    const title = host.querySelector('.world__title'); if (!title) return;
    const top = far.getBoundingClientRect().top; const { left } = host.getBoundingClientRect();
    const at = (y) => (y - top) / (H * scale);
    for (const line of title.children) {
      const r = line.getBoundingClientRect(); if (!r.height) continue;
      const { ink, edge } = inkAt(clock, at(r.top), at(r.bottom));
      line.style.color = ink;
      line.style.textShadow = edge ? ['1px 0', '-1px 0', '0 1px', '0 -1px'].map((d) => `${d} ${edge}`).join() : '';
    }
    const box = title.getBoundingClientRect();
    geo.title = [(box.left - left) / scale + 4, (box.right - left) / scale + 4];
  }

  // ---------------- far: sky, stars, moon, black hole, mountains ----------------
  function drawFar(ctx) {
    const marks = skyMarks(P);
    const shades = [];
    for (let k = 0; k < marks.length - 1; k += 1) for (let q = 0; q < 4; q += 1) shades.push([marks[k][0] + ((marks[k + 1][0] - marks[k][0]) * q) / 4, mix(marks[k][1], marks[k + 1][1], q / 4)]);
    ditherSky(ctx, 0, 0, W, H, [...shades, marks.at(-1)]);
    const rng = makeRng(7);
    const n = Math.round(W * 0.75);
    geo.twinkle = [];
    ctx.globalAlpha = Math.max(0, P.dark * 1.5 - 0.5);
    for (let i = 0; i < n; i += 1) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * H * 0.62);
      const r = rng();
      if (V > 260 ? x > V * 0.76 && y < (small ? 50 : 34) : y < 34 && x > V * 0.3) continue; // the greeting
      px(ctx, x, y, r < 0.6 ? '#4a4570' : r < 0.9 ? '#9a97c8' : '#fff4d6');
      if (r > 0.97) { px(ctx, x - 1, y, '#4a4570'); px(ctx, x + 1, y, '#4a4570'); px(ctx, x, y - 1, '#4a4570'); px(ctx, x, y + 1, '#4a4570'); }
      if (r > 0.9 && P.dark > 0.7 && geo.twinkle.length < 14) geo.twinkle.push([x, y]);
    }
    ctx.globalAlpha = 1;
    const way = (q) => (V < 260 ? 0.32 - 0.24 * q : 0.66 - 0.46 * q);
    const p = (clock - 5.6) / 13; // the sun's way across the sky
    if (p > 0 && p < 1) {
      const sx = X(way(p)); const sy = Math.round(72 - Math.sin(Math.PI * p) * 54); const c = mix('#ffd07a', '#fff6cf', Math.sin(Math.PI * p));
      for (const [r, a] of [[17, 0.12], [12, 0.18]]) { ctx.globalAlpha = a; circle(ctx, sx, sy, r, c); }
      ctx.globalAlpha = 1; circle(ctx, sx, sy, 7, c);
    }
    // Moon over the city.
    const m = ((clock + 24 - 18.6) % 24) / 11.4; // the moon rises as the sun is gone
    const mx = X(way(m)); const my = Math.round(70 - Math.sin(Math.PI * m) * 51);
    if (m > 0 && m < 1) {
      circle(ctx, mx, my, 7, '#efe4c0');
      circle(ctx, mx - 2, my - 2, 1, '#d6c79c'); circle(ctx, mx + 3, my + 1, 2, '#d6c79c'); px(ctx, mx - 3, my + 3, '#d6c79c'); px(ctx, mx + 1, my - 4, '#d6c79c');
    }
    // A small black hole with its accretion disk (time runs differently here).
    const bx = X(0.09); const by = 24;
    geo.hole = [bx, by];
    if (P.dark > 0.7 && V > 260) {
      ring(ctx, bx, by, 6, 6, '#7a4a2a', 0.08);
      ring(ctx, bx, by, 11, 3, '#c97a2e', 0.03);
      ring(ctx, bx, by, 9, 2, '#ffd27a', 0.03);
      circle(ctx, bx, by, 3, '#040208');
      rect(ctx, bx - 8, by, 17, 1, '#ffe7a8');
      circle(ctx, bx, by - 1, 2, '#040208');
    }
    // Mountains, two ranges.
    for (let x = 0; x < W; x += 1) {
      const y1 = Math.round(H * 0.56 + Math.sin(x * 0.05 + 1) * 5 + Math.sin(x * 0.13) * 2.5);
      rect(ctx, x, y1, 1, H - y1, P.far);
      if (Math.sin(x * 0.05 + 1) > 0.85 && (x & 1)) px(ctx, x, y1, mix(P.far, '#ffffff', 0.14));
    }
    for (let x = 0; x < W; x += 1) {
      const y2 = Math.round(H * 0.68 + Math.sin(x * 0.08 + 3) * 4 + Math.sin(x * 0.021) * 6);
      rect(ctx, x, y2, 1, H - y2, P.near);
    }
  }

  // ---------------- mid: forest, castle, tower, city, dunes ----------------
  function pine(ctx, x, base, h, c) {
    for (let k = 0; k < h; k += 1) {
      const w = Math.max(1, Math.floor(((k % 5) + k / 3) * 0.55));
      rect(ctx, x - w, base - h + k, w * 2 + 1, 1, c);
    }
    rect(ctx, x, base - 2, 1, 3, tone('#0a0d0c', 'tree'));
  }

  function drawMid(ctx) {
    ctx.clearRect(0, 0, W, H);
    const rng = makeRng(42);
    // Desert dunes (left).
    const duneEnd = X(0.21);
    for (let x = 0; x < duneEnd + 6; x += 1) {
      const fade = x > duneEnd ? (x - duneEnd) * 2 : 0;
      const y1 = Math.round(G - 7 + Math.sin(x * 0.09) * 4) + fade;
      rect(ctx, x, y1, 1, G - y1 + 1, tone('#2b2032', 'sand'));
      const y2 = Math.round(G - 3 + Math.sin(x * 0.14 + 2) * 2.5) + fade;
      rect(ctx, x, y2, 1, G - y2 + 1, tone('#3a2b3b', 'sand'));
      if (Math.cos(x * 0.14 + 2) > 0.3) px(ctx, x, y2, tone('#4f3b4d', 'sand'));
    }
    // Neon city.
    const lamp = makeRng(31); // each window has its own bedtime
    const awake = level([[0, 0.2], [2, 0.07], [5, 0.07], [6.3, 0.26], [8, 0], [16.4, 0], [18, 0.22], [20.5, 0.56], [22.5, 0.44], [24, 0.2]], clock);
    const c0 = X(0.215); const c1 = X(0.42);
    let x = c0;
    let tallest = { h: 0 };
    geo.signs = [];
    let idx = 0;
    while (x < c1) {
      const w = 6 + Math.floor(rng() * 8);
      let h = 16 + Math.floor(rng() * 26);
      if (!tallest.h && x + w >= X(0.33)) h = 48; // exactly one, at every width
      const col = tone(['#15111f', '#1d172c', '#120f1b'][idx % 3], 'wall');
      rect(ctx, x, G - h, w, h + 1, col);
      const inset = Math.floor((w - (Math.floor((w - 2) / 3) * 3 - 1)) / 2);
      for (let wy = G - h + 3; wy < G - 4; wy += 4) for (let wx = x + inset; wx + 2 < x + w; wx += 3) { const q = lamp(); rect(ctx, wx, wy, 2, 2, q < awake ? (q * 97 % 1 < 0.8 ? '#ffc765' : '#8fd6ee') : mix(col, P.dark > 0.4 ? '#4a3f68' : '#cfe4f0', 0.22)); }
      if (rng() < 0.4) rect(ctx, x + Math.floor(w / 2), G - h - 4, 1, 4, tone('#231c33', 'wall'));
      if (h === 48) tallest = { x: x + Math.floor(w / 2), y: G - h, h, end: x + w };
      if (idx === 2) geo.signs.push({ kind: 'v', x: x + w, y: G - h + 5 });
      if (idx === 5 && w >= 8) geo.signs.push({ kind: 'h', x: x + Math.floor(w / 2) - 8, y: G - h - 8 });
      x += w + (rng() < 0.3 ? 1 : 0);
      idx += 1;
    }
    if (!geo.signs.some((s) => s.kind === 'h')) geo.signs.push({ kind: 'h', x: X(0.27), y: G - 40 });
    geo.ledge = [tallest.end, tallest.y + 3];
    geo.roof = tallest;
    if (geo.signs.some((q) => q.kind === 'h' && q.x < tallest.x + 8 && q.x + 17 > tallest.x - 4 && q.y > tallest.y - 14 && q.y < tallest.y)) geo.roof = { x: tallest.x, y: tallest.y - 8 }; // he stands on the sign, not in front of it
    // Hill + castle.
    const cx = X(0.565); const hw = Math.round(V * 0.085);
    for (let dx = -hw; dx <= hw; dx += 1) {
      const y = Math.round(G - 11 * (1 - (dx / hw) ** 2));
      rect(ctx, cx + dx, y, 1, G - y + 1, mix(tone('#251c3a', 'wall'), '#6a5a90', 0.25 * P.dark));
    }
    const lit = (c) => mix(tone('#2a1f3d', 'wall'), c, 0.25 + 0.75 * Math.min(1, P.dark * 1.4));
    const by = G - 10;
    const C = tone('#100c1c', 'wall'); const roof = tone('#2a1f3d', 'wall');
    rect(ctx, cx - 13, by - 12, 26, 13, C);
    for (let i = 0; i < 26; i += 2) rect(ctx, cx - 13 + i, by - 14, 1, 2, C);
    for (const tx of [cx - 17, cx + 11]) {
      rect(ctx, tx, by - 22, 6, 23, C);
      for (let k = 0; k < 4; k += 1) rect(ctx, tx + 2 - Math.floor(k / 1.4), by - 23 - (4 - k), 2 + Math.floor(k / 1.4) * 2, 1, roof);
      rect(ctx, tx + 2, by - 30, 1, 4, tone('#3b3150', 'wall'));
      rect(ctx, tx + 3, by - 30, 3, 2, '#c2414b');
      px(ctx, tx + 2, by - 15, lit('#f2c14e')); px(ctx, tx + 2, by - 14, lit('#f2c14e'));
    }
    rect(ctx, cx - 4, by - 28, 8, 28, C);
    for (let k = 0; k < 9; k += 1) rect(ctx, cx - Math.floor(k / 2), by - 37 + k, Math.floor(k / 2) * 2 + 1, 1, roof);
    px(ctx, cx, by - 38, lit('#f2c14e'));
    px(ctx, cx - 1, by - 22, lit('#f2c14e')); px(ctx, cx + 1, by - 22, lit('#f2c14e')); px(ctx, cx - 1, by - 21, lit('#d99a3a')); px(ctx, cx + 1, by - 21, lit('#d99a3a'));
    px(ctx, cx - 8, by - 8, lit('#d99a3a')); px(ctx, cx + 7, by - 7, lit('#f2c14e'));
    rect(ctx, cx - 2, by - 5, 4, 6, '#050409'); px(ctx, cx - 1, by - 6, '#050409'); px(ctx, cx, by - 6, '#050409');
    // Wizard tower.
    const wx = X(0.455);
    rect(ctx, wx - 2, G - 34, 5, 35, tone('#120e1f', 'wall'));
    rect(ctx, wx - 3, G - 35, 7, 3, tone('#120e1f', 'wall'));
    for (let k = 0; k < 11; k += 1) rect(ctx, wx - Math.floor(k / 3), G - 46 + k, Math.floor(k / 3) * 2 + 1, 1, tone('#4a3672', 'wall'));
    px(ctx, wx, G - 47, lit('#ffe08a'));
    geo.towerWindow = [wx, G - 29];
    px(ctx, wx, G - 18, lit('#f2c14e'));
    // Forest (right edge).
    const f0 = X(0.835);
    const r2 = makeRng(9);
    for (let fx = f0; fx < W + 4; fx += 4 + Math.floor(r2() * 3)) pine(ctx, fx, G, 18 + Math.floor(r2() * 14), tone('#122420', 'tree'));
    for (let fx = f0 + 2; fx < W + 4; fx += 5 + Math.floor(r2() * 4)) pine(ctx, fx, G + 1, 12 + Math.floor(r2() * 10), mix(tone('#0c1916', 'tree'), '#000000', 0.12));
  }

  // ---------------- front: ground (cached) + everything that moves ----------------
  function drawGround() {
    const c = document.createElement('canvas');
    const ctx = setup(c, W, H, 1);
    const rng = makeRng(5);
    const sandEnd = X(0.205);
    ditherSky(ctx, 0, G, W, H - G, [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1].map((q) => [q, mix(mix('#241a2c', '#4a3a36', (1 - P.dark) * 0.6), '#140f1c', q ** 0.8)]));
    for (let x = 0; x < W; x += 1) {
      const sand = x < sandEnd;
      rect(ctx, x, G, 1, 1, sand ? tone('#3b2c3a', 'sand') : tone('#2c4a2b', 'grass'));
      if (!sand && rng() < 0.18) px(ctx, x, G - 1, tone('#3e6a37', 'grass'));
      if (!sand && rng() < 0.06) { px(ctx, x, G - 2, tone('#3e6a37', 'grass')); }
      if (rng() < 0.12) px(ctx, x, G + 2 + Math.floor(rng() * 9), mix('#2a2032', '#5a4a40', (1 - P.dark) * 0.5));
      if (sand) rect(ctx, x, G + 1, 1, 2, mix('#2a2030', P.sand[0], P.sand[1] * 0.5));
    }
    // Stones around the campfire, a log seat, a sword planted in the ground.
    const fx = X(V < 260 ? 0.83 : 0.895);
    geo.fire = fx;
    for (const [dx, c2] of [[-5, '#4a4458'], [-4, '#5c566c'], [4, '#5c566c'], [5, '#4a4458']]) px(ctx, fx + dx, G - 1, c2);
    rect(ctx, fx - 3, G - 2, 7, 1, '#5b3a24');
    rect(ctx, fx - 2, G - 3, 5, 1, '#6b4a2e');
    rect(ctx, fx + 5, G - 2, 9, 2, '#4a2f1d');
    px(ctx, fx + 5, G - 2, '#6b4a2e');
    const sx = fx - 12;
    rect(ctx, sx, G - 9, 1, 9, '#c3ccd6'); px(ctx, sx + 1, G - 8, '#7d8692');
    rect(ctx, sx - 1, G - 10, 3, 1, '#8a5a2e'); rect(ctx, sx, G - 12, 1, 2, '#3b2a1a'); px(ctx, sx, G - 13, '#f2c14e');
    // Warm light on the ground near the fire (dithered, no glow).
    if (P.dark > 0.3) for (let dx = -10; dx <= 10; dx += 1) {
      const k = 1 - Math.abs(dx) / 11;
      for (let dy = 0; dy < 3; dy += 1) if (((fx + dx + dy) & 1) && k > 0.35) px(ctx, fx + dx, G + dy, dy === 0 ? '#5b5a2c' : '#2b2118');
    }
    return c;
  }

  function flame(ctx, fx, base, f, size = 1) {
    const rng = makeRng(f * 13 + 1);
    for (let i = -3; i <= 3; i += 1) {
      const h = Math.max(1, Math.round(((4 - Math.abs(i)) * 2 + Math.floor(rng() * 3) - 1) * size));
      for (let k = 0; k < h; k += 1) {
        const t = k / h;
        px(ctx, fx + i, base - k, t < 0.3 ? '#fff1b0' : t < 0.6 ? '#ffad42' : t < 0.85 ? '#f2603a' : '#a8302a');
      }
    }
  }

  let lastFrame = 0;
  function drawFront(f) {
    lastFrame = f;
    const ctx = ctxA;
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctxS.clearRect(0, 0, W, H);
    const cloud = mix(P.sky[3], P.dark > 0.7 ? '#6a5a90' : '#ffffff', P.dark > 0.7 ? 0.22 : 0.62 - P.dark * 0.5);
    const under = mix(cloud, P.sky[3], 0.45);
    for (let i = 0; i < Math.ceil(V / 90) + 1; i += 1) {
      const rows = CLOUDS[i % CLOUDS.length]; const span = W + 60;
      const x = Math.round((i * 97 + f * (0.03 + (i % 3) * 0.012)) % span) - 45; const y = (V < 260 || small ? 50 : 37) + ((i * 7) % 13);
      // A cloud thins out before it passes behind the title.
      if (geo.title) ctxS.globalAlpha = Math.min(1, Math.max(0, Math.max(geo.title[0] - x - rows.at(-1)[1], x - geo.title[1]) / 24));
      rows.forEach(([o, w], k) => rect(ctxS, x + o, y + k * 2 - rows.length * 2, w, 2, k === rows.length - 1 ? under : cloud));
    }
    ctxS.globalAlpha = 1;
    // A few birds by day, fireflies at the edge of the forest by night.
    if (P.dark < 0.4) for (let i = 0; i < 3; i += 1) {
      const x = ((f * 0.35 + 60) % (W + 160)) - 20 - i * 7; const y = 50 + (i % 2) * 4 + Math.round(Math.sin(f / 30) * 2); const up = Math.floor(f / 4 + i) % 2;
      const c = mix(P.far, '#1b2a3c', 0.5); px(ctxS, x, y, c); px(ctxS, x - 1, y - up, c); px(ctxS, x + 1, y - up, c);
    }
    if (P.dark > 0.8) for (let i = 0; i < 7; i += 1) if (Math.sin(f / 14 + i * 2.1) > 0.35) px(ctx, X(0.79) + i * Math.round(V * 0.028) + Math.sin(f / 40 + i) * 3, G - 7 - ((i * 5) % 13) + Math.cos(f / 33 + i) * 2, '#c9e27a');
    // Twinkling stars.
    geo.twinkle.forEach(([x, y], i) => { if ((f + i * 7) % 23 < 2) { px(ctx, x, y, '#ffffff'); px(ctx, x - 1, y, '#9a97c8'); px(ctx, x + 1, y, '#9a97c8'); } });
    // Wizard tower window pulses with blue magic.
    const [twx, twy] = geo.towerWindow;
    px(ctx, twx, twy, f % 14 < 7 ? '#9fd0ff' : '#5a7ab8'); px(ctx, twx, twy + 1, '#5a7ab8');
    // Neon signs.
    for (const s of geo.signs) {
      const broken = s.kind === 'v' && (f % 41 === 0 || f % 41 === 2);
      if (s.kind === 'v') {
        rect(ctx, s.x, s.y, 3, 11, '#0b0910');
        for (let k = 0; k < 9; k += 2) px(ctx, s.x + 1, s.y + 1 + k, broken ? '#5a1d3e' : '#ff4fa3');
      } else {
        rect(ctx, s.x, s.y, 17, 7, '#0b0910');
        rect(ctx, s.x + 2, s.y + 7, 1, 3, '#231c33'); rect(ctx, s.x + 14, s.y + 7, 1, 3, '#231c33');
        text(ctx, '24/7', s.x + 1, s.y + 1, f % 60 < 57 ? '#39d5ff' : '#1d5a6b');
      }
    }
    // Rooftop vigilante, cape in the wind.
    const v = S.VIGILANTE[Math.floor(f / 6) % 2];
    sprite(ctx, v.rows, v.pal, geo.roof.x - 4, geo.roof.y - 13);
    // A wall-crawler hangs from a ledge of the same building.
    {
      const [lx, ly] = geo.ledge; const long = 9 + Math.round(Math.sin(f / 22) * 2);
      rect(ctx, lx, ly, 5, 1, tone('#231c33', 'wall'));
      rect(ctx, lx + 4, ly + 1, 1, long, '#e9e4f0');
      sprite(ctx, S.SPIDER_HERO.rows, S.SPIDER_HERO.pal, lx + 1, ly + 1 + long);
    }
    ctx.drawImage(groundCache, 0, 0);
    // The blue box has landed at the end of the street.
    if (V > 380) { const b = S.POLICE_BOX(f % 24 < 12); sprite(ctx, b.rows, b.pal, X(0.4375) - 6, G - 19); }
    // Campfire + sparks + hunter.
    const fx = geo.fire;
    const blaze = 0.62 + 0.38 * P.dark;
    flame(ctx, fx, G - 3, f, blaze);
    if (Math.random() < 0.5 || state.burst > 0) {
      const n = state.burst > 0 ? 4 : 1;
      for (let i = 0; i < n; i += 1) state.sparks.push({ x: fx + Math.random() * 4 - 2, y: G - 9, vy: -0.6 - Math.random() * 0.7, vx: Math.random() * 0.6 - 0.3, life: 10 + Math.random() * 10 });
      state.burst = Math.max(0, state.burst - 1);
    }
    state.sparks = state.sparks.filter((p) => (p.life -= 1) > 0);
    state.sparks.forEach((p) => { p.y += p.vy; p.x += p.vx; px(ctx, p.x, p.y, p.life > 8 ? '#ffd27a' : '#ff8a3a'); });
    const hunter = f % 47 === 0 ? S.HUNTER_BLINK : S.HUNTER;
    sprite(ctx, hunter.rows, hunter.pal, fx + 5, G - 16);
    for (const id of cast) {
      const [g, dx] = GUESTS[id] ?? []; if (!g) continue;
      if (id === 'books') { rect(ctx, fx + 21, G - 6, 7, 6, '#4a2f1d'); rect(ctx, fx + 21, G - 6, 7, 1, '#7a5232'); }
      sprite(ctx, g.rows, g.pal, fx + dx, G - g.rows.length - (id === 'books' ? 6 : 0), { flip: id === 'games' });
    }
    // The spirit stands at the edge of the forest, beside the last guest, when there is room.
    const edge = fx + Math.min(-15, ...cast.map((id) => GUESTS[id]?.[1] ?? 0));
    if (edge - 20 > geo.chest + 24) { const g = S.SPIRIT(f % 53 < 2); sprite(ctx, g.rows, g.pal, edge - 20, G - g.rows.length); }
    // Chest (sometimes a mimic), and the hero who found it.
    const chx = geo.chest;
    if (state.mimic) sprite(ctx, S.MIMIC.rows, S.MIMIC.pal, chx, G - 12 - (f % 4 < 2 ? 1 : 0));
    else sprite(ctx, S.CHEST.rows, S.CHEST.pal, chx, G - 8);
    if (geo.chest + 25 < edge) sprite(ctx, S.HERO.rows, S.HERO.pal, geo.chest + 14, G - 13);
    // A capture ball resting in the grass.
    sprite(ctx, S.BALL.rows, S.BALL.pal, X(V < 260 ? 0.42 : 0.615), G - 7);
    // Droid on the sand.
    const d = S.DROID(Math.floor(f / 20) % 2);
    sprite(ctx, d.rows, d.pal, X(0.14), G - 9);
    // Sandworm, now and then.
    const wf = (f + 120) % 320;
    if (wf < 44) {
      const p = Math.sin((Math.PI * wf) / 44);
      const h = Math.round(26 * p);
      const wx = X(0.07);
      for (let k = 0; k < h; k += 1) rect(ctx, wx - 3, G - 2 - k, 7, 1, (Math.floor(k / 2) % 2) ? '#7a5a52' : '#5f443f');
      if (h > 3) {
        rect(ctx, wx - 4, G - 2 - h, 9, 2, '#8a6a5e');
        rect(ctx, wx - 2, G - 2 - h, 5, 1, '#1a0f12');
        for (const tx of [-3, -1, 1, 3]) px(ctx, wx + tx, G - 3 - h, '#e9dccb');
      }
      for (let k = 0; k < 6; k += 1) px(ctx, wx - 6 + Math.floor(Math.random() * 13), G - 1 - Math.floor(Math.random() * 3), '#4f3b4d');
    }
    // Starfighter crossing the sky.
    const sf = f % 260;
    if (sf < 80) {
      const x = -20 + ((W + 40) * sf) / 80;
      const y = (small ? 56 : 40) + Math.round(Math.sin(sf / 6) * 1.5);
      const ship = S.STARFIGHTER(f % 2);
      sprite(ctx, ship.rows, ship.pal, x, y);
      px(ctx, x - 2, y + 3, '#ffad42'); px(ctx, x - 5, y + 3, '#7a4a2a');
    }
    // And a boy on a golden cloud, the other way.
    const cb = f % 260 - 120;
    if (cb >= 0 && cb < 110) sprite(ctx, S.CLOUD_BOY.rows, S.CLOUD_BOY.pal, W + 10 - ((W + 40) * cb) / 110, (small ? 52 : 38) + Math.round(Math.sin(cb / 7) * 2));
    // The hour colours everybody, and the fire warms whoever sits by it.
    ctx.globalCompositeOperation = 'source-atop';
    const [light, much] = P.dark > 0.7 ? ['#120c3a', 0.26] : P.dark > 0.2 ? ['#d0503c', 0.16] : ['#ffffff', 0];
    ctx.globalAlpha = much; rect(ctx, 0, 0, W, G, light);
    for (const [reach, a] of [[34, 0.07], [22, 0.09]]) { ctx.globalAlpha = a * P.dark; rect(ctx, fx - reach, 0, reach * 2, G, '#ff9a3c'); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    flame(ctx, fx, G - 3, f, blaze);
    state.sparks.forEach((p) => px(ctx, p.x, p.y, p.life > 8 ? '#ffd27a' : '#ff8a3a'));
    // Konami dragon (on the fx layer, above the title card).
    ctxX.clearRect(0, 0, W, H);
    if (state.dragon >= 0) {
      const ctx = ctxX;
      const t = state.dragon;
      const dr = S.DRAGON[Math.floor(t / 3) % 2];
      const x = W + 10 - ((W + 40) * t) / 70;
      sprite(ctx, dr.rows, dr.pal, x, 8 + Math.round(Math.sin(t / 5) * 3), { flip: true });
      if (t % 10 < 4) for (let k = 0; k < 6; k += 1) px(ctx, x - 2 - k, 14 + Math.round(Math.sin(t / 5) * 3) + (k % 2), k < 3 ? '#ffe08a' : '#f2603a');
      state.dragon = t >= 70 ? -1 : t + 1;
    }
  }

  // ---------------- interactive hotspots (easter eggs) ----------------
  function spot(name, x, y, w, h, label) {
    let b = spots.querySelector(`[data-spot="${name}"]`);
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'world__spot';
      b.dataset.spot = name;
      b.title = label;
      b.setAttribute('aria-label', label);
      b.tabIndex = -1;
      spots.appendChild(b);
    }
    Object.assign(b.style, { left: `${(x - 4) * scale}px`, top: `${y * scale}px`, width: `${w * scale}px`, height: `${h * scale}px` });
    return b;
  }
  function placeSpots() {
    geo.chest = X(V < 260 ? 0.47 : 0.655);
    spot('fire', geo.fire - 6, G - 14, 12, 14, 'מדורה');
    spot('chest', geo.chest - 1, G - 12, 12, 12, 'תיבה');
    spot('hole', geo.hole[0] - 11, geo.hole[1] - 6, 23, 12, 'חור שחור').hidden = P.dark <= 0.7 || V <= 260;
  }
  spots.addEventListener('click', (e) => {
    const s = e.target.closest('[data-spot]')?.dataset.spot;
    if (s === 'fire') { state.burst = 6; onEgg('fire'); }
    if (s === 'chest') onEgg('chest');
    if (s === 'hole') onEgg('hole');
  });
  spots.addEventListener('mouseover', (e) => { if (e.target.closest('[data-spot="chest"]')) { state.mimic = true; drawFront(lastFrame); } });
  spots.addEventListener('mouseout', (e) => { if (e.target.closest('[data-spot="chest"]')) { state.mimic = false; drawFront(lastFrame); } });

  // Parallax on pointer move (off under reduced motion).
  if (!reducedMotion()) {
    host.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      const k = (e.clientX - r.left) / r.width - 0.5;
      far.style.transform = `translateX(${Math.round(-k * 1.5) * scale}px)`;
      mid.style.transform = `translateX(${Math.round(-k * 3) * scale}px)`;
    });
    host.addEventListener('pointerleave', () => { far.style.transform = ''; mid.style.transform = ''; });
  }

  layout();
  const ro = new ResizeObserver(() => { if (Math.ceil(host.clientWidth / scale) !== V) layout(); });
  ro.observe(host);
  const stop = animate(drawFront, host);

  // The light moves on while the page is open, and catches up when somebody returns to it.
  const follow = () => {
    if (document.hidden || hour !== null || Math.abs(hourNow() - clock) < 0.05) return;
    clock = hourNow(); P = paletteAt(clock);
    layout();
  };
  const timer = setInterval(follow, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', follow);

  return {
    setCast(next) { if (next.join() !== cast.join()) { cast = next; drawFront(lastFrame); } },
    summonDragon() { state.dragon = 0; },
    destroy() { stop(); ro.disconnect(); clearInterval(timer); document.removeEventListener('visibilitychange', follow); },
  };
}
