// The header panorama: one night-time world where every fandom has a corner.
// Right → left (RTL reading order): forest & campfire, castle & wizard tower, a meadow with a chest,
// a neon city with a rooftop vigilante, desert dunes with a sandworm and a droid.
// Three canvases: far (sky) and mid (silhouettes) are static with parallax; front is animated.

import { makeRng, setup, rect, px, sprite, ditherSky, circle, ring, text, animate, reducedMotion } from './pixel.js';
import * as S from './sprites.js';

const H = 116;
const G = H - 13; // ground line

export function mountWorld(host, { onEgg }) {
  const far = host.querySelector('[data-layer="far"]');
  const mid = host.querySelector('[data-layer="mid"]');
  const front = host.querySelector('[data-layer="front"]');
  const fx = host.querySelector('[data-layer="fx"]');
  const spots = host.querySelector('.world__spots');
  let W; let scale; let V; let ctxF; let ctxM; let ctxA; let ctxX; let geo; let groundCache;
  const X = (f) => Math.round(4 + f * V);
  const state = { sparks: [], mimic: false, dragon: -1, burst: 0 };

  function layout() {
    scale = host.clientWidth < 1100 ? 2 : 3;
    V = Math.ceil(host.clientWidth / scale);
    W = V + 8;
    for (const c of [far, mid, front, fx]) c.style.left = `${-4 * scale}px`;
    ctxF = setup(far, W, H, scale);
    ctxM = setup(mid, W, H, scale);
    ctxA = setup(front, W, H, scale);
    ctxX = setup(fx, W, H, scale);
    host.style.height = `${H * scale}px`;
    geo = {};
    drawFar(ctxF);
    drawMid(ctxM);
    groundCache = drawGround();
    placeSpots();
    drawFront(lastFrame);
  }

  // ---------------- far: sky, stars, moon, black hole, mountains ----------------
  function drawFar(ctx) {
    ditherSky(ctx, 0, 0, W, H, [[0, '#0b0916'], [0.32, '#120f26'], [0.58, '#1d1634'], [0.8, '#2c1e3e'], [1, '#3a2443']]);
    const rng = makeRng(7);
    const n = Math.round(W * 0.75);
    geo.twinkle = [];
    for (let i = 0; i < n; i += 1) {
      const x = Math.floor(rng() * W);
      const y = Math.floor(rng() * H * 0.62);
      const r = rng();
      px(ctx, x, y, r < 0.6 ? '#4a4570' : r < 0.9 ? '#9a97c8' : '#fff4d6');
      if (r > 0.97) { px(ctx, x - 1, y, '#4a4570'); px(ctx, x + 1, y, '#4a4570'); px(ctx, x, y - 1, '#4a4570'); px(ctx, x, y + 1, '#4a4570'); }
      if (r > 0.9 && geo.twinkle.length < 14) geo.twinkle.push([x, y]);
    }
    // Moon over the city.
    const mx = X(0.3); const my = 19;
    circle(ctx, mx, my, 7, '#efe4c0');
    circle(ctx, mx - 2, my - 2, 1, '#d6c79c'); circle(ctx, mx + 3, my + 1, 2, '#d6c79c'); px(ctx, mx - 3, my + 3, '#d6c79c'); px(ctx, mx + 1, my - 4, '#d6c79c');
    // A small black hole with its accretion disk (time runs differently here).
    const bx = X(0.5); const by = 24;
    geo.hole = [bx, by];
    ring(ctx, bx, by, 6, 6, '#7a4a2a', 0.08);
    ring(ctx, bx, by, 11, 3, '#c97a2e', 0.03);
    ring(ctx, bx, by, 9, 2, '#ffd27a', 0.03);
    circle(ctx, bx, by, 3, '#040208');
    rect(ctx, bx - 8, by, 17, 1, '#ffe7a8');
    circle(ctx, bx, by - 1, 2, '#040208');
    // Mountains, two ranges.
    for (let x = 0; x < W; x += 1) {
      const y1 = Math.round(H * 0.56 + Math.sin(x * 0.05 + 1) * 5 + Math.sin(x * 0.13) * 2.5);
      rect(ctx, x, y1, 1, H - y1, '#1d1730');
      if (Math.sin(x * 0.05 + 1) > 0.85 && (x & 1)) px(ctx, x, y1, '#3a3356');
    }
    for (let x = 0; x < W; x += 1) {
      const y2 = Math.round(H * 0.68 + Math.sin(x * 0.08 + 3) * 4 + Math.sin(x * 0.021) * 6);
      rect(ctx, x, y2, 1, H - y2, '#17122a');
    }
  }

  // ---------------- mid: forest, castle, tower, city, dunes ----------------
  function pine(ctx, x, base, h, c) {
    for (let k = 0; k < h; k += 1) {
      const w = Math.max(1, Math.floor(((k % 5) + k / 3) * 0.55));
      rect(ctx, x - w, base - h + k, w * 2 + 1, 1, c);
    }
    rect(ctx, x, base - 2, 1, 3, '#0a0d0c');
  }

  function drawMid(ctx) {
    ctx.clearRect(0, 0, W, H);
    const rng = makeRng(42);
    // Desert dunes (left).
    const duneEnd = X(0.21);
    for (let x = 0; x < duneEnd + 6; x += 1) {
      const fade = x > duneEnd ? (x - duneEnd) * 2 : 0;
      const y1 = Math.round(G - 7 + Math.sin(x * 0.09) * 4) + fade;
      rect(ctx, x, y1, 1, G - y1 + 1, '#2b2032');
      const y2 = Math.round(G - 3 + Math.sin(x * 0.14 + 2) * 2.5) + fade;
      rect(ctx, x, y2, 1, G - y2 + 1, '#3a2b3b');
      if (Math.cos(x * 0.14 + 2) > 0.3) px(ctx, x, y2, '#4f3b4d');
    }
    // Neon city.
    const c0 = X(0.215); const c1 = X(0.42);
    let x = c0;
    let tallest = { h: 0 };
    geo.signs = [];
    let idx = 0;
    while (x < c1) {
      const w = 6 + Math.floor(rng() * 8);
      let h = 16 + Math.floor(rng() * 26);
      if (Math.abs(x - X(0.33)) < 6) h = 48;
      const col = ['#15111f', '#1a1528', '#120f1b'][idx % 3];
      rect(ctx, x, G - h, w, h + 1, col);
      for (let wy = G - h + 3; wy < G - 2; wy += 3) {
        for (let wx = x + 1; wx < x + w - 1; wx += 2) {
          const r = rng();
          if (r < 0.26) px(ctx, wx, wy, rng() < 0.75 ? '#e8b44a' : '#5fc8ec');
          else if (r < 0.5) px(ctx, wx, wy, '#231c33');
        }
      }
      if (rng() < 0.4) rect(ctx, x + Math.floor(w / 2), G - h - 4, 1, 4, '#231c33');
      if (h === 48) tallest = { x: x + Math.floor(w / 2), y: G - h };
      if (idx === 2) geo.signs.push({ kind: 'v', x: x + w, y: G - h + 5 });
      if (idx === 5 && w >= 8) geo.signs.push({ kind: 'h', x: x + Math.floor(w / 2) - 8, y: G - h - 8 });
      x += w + (rng() < 0.3 ? 1 : 0);
      idx += 1;
    }
    if (!geo.signs.some((s) => s.kind === 'h')) geo.signs.push({ kind: 'h', x: X(0.27), y: G - 40 });
    geo.roof = tallest;
    // Hill + castle.
    const cx = X(0.565); const hw = Math.round(V * 0.085);
    for (let dx = -hw; dx <= hw; dx += 1) {
      const y = Math.round(G - 11 * (1 - (dx / hw) ** 2));
      rect(ctx, cx + dx, y, 1, G - y + 1, '#161127');
    }
    const by = G - 10;
    const C = '#100c1c';
    rect(ctx, cx - 13, by - 12, 26, 13, C);
    for (let i = 0; i < 26; i += 2) rect(ctx, cx - 13 + i, by - 14, 1, 2, C);
    for (const tx of [cx - 17, cx + 11]) {
      rect(ctx, tx, by - 22, 6, 23, C);
      for (let k = 0; k < 4; k += 1) rect(ctx, tx + 2 - Math.floor(k / 1.4), by - 23 - (4 - k), 2 + Math.floor(k / 1.4) * 2, 1, '#2a1f3d');
      rect(ctx, tx + 2, by - 30, 1, 4, '#3b3150');
      rect(ctx, tx + 3, by - 30, 3, 2, '#c2414b');
      px(ctx, tx + 2, by - 15, '#f2c14e'); px(ctx, tx + 2, by - 14, '#f2c14e');
    }
    rect(ctx, cx - 4, by - 28, 8, 28, C);
    for (let k = 0; k < 9; k += 1) rect(ctx, cx - Math.floor(k / 2), by - 37 + k, Math.floor(k / 2) * 2 + 1, 1, '#2a1f3d');
    px(ctx, cx, by - 38, '#f2c14e');
    px(ctx, cx - 1, by - 22, '#f2c14e'); px(ctx, cx + 1, by - 22, '#f2c14e'); px(ctx, cx - 1, by - 21, '#d99a3a'); px(ctx, cx + 1, by - 21, '#d99a3a');
    px(ctx, cx - 8, by - 8, '#d99a3a'); px(ctx, cx + 7, by - 7, '#f2c14e');
    rect(ctx, cx - 2, by - 5, 4, 6, '#050409'); px(ctx, cx - 1, by - 6, '#050409'); px(ctx, cx, by - 6, '#050409');
    // Wizard tower.
    const wx = X(0.455);
    rect(ctx, wx - 2, G - 34, 5, 35, '#120e1f');
    rect(ctx, wx - 3, G - 35, 7, 3, '#120e1f');
    for (let k = 0; k < 11; k += 1) rect(ctx, wx - Math.floor(k / 3), G - 46 + k, Math.floor(k / 3) * 2 + 1, 1, '#3a2a5c');
    px(ctx, wx, G - 47, '#ffe08a');
    geo.towerWindow = [wx, G - 29];
    px(ctx, wx, G - 18, '#f2c14e');
    // Forest (right edge).
    const f0 = X(0.835);
    const r2 = makeRng(9);
    for (let fx = f0; fx < W + 4; fx += 4 + Math.floor(r2() * 3)) pine(ctx, fx, G, 18 + Math.floor(r2() * 14), '#122420');
    for (let fx = f0 + 2; fx < W + 4; fx += 5 + Math.floor(r2() * 4)) pine(ctx, fx, G + 1, 12 + Math.floor(r2() * 10), '#0c1916');
  }

  // ---------------- front: ground (cached) + everything that moves ----------------
  function drawGround() {
    const c = document.createElement('canvas');
    const ctx = setup(c, W, H, 1);
    const rng = makeRng(5);
    const sandEnd = X(0.205);
    rect(ctx, 0, G, W, H - G, '#140f1c');
    for (let x = 0; x < W; x += 1) {
      const sand = x < sandEnd;
      rect(ctx, x, G, 1, 1, sand ? '#3b2c3a' : '#2c4a2b');
      if (!sand && rng() < 0.18) px(ctx, x, G - 1, '#3e6a37');
      if (!sand && rng() < 0.06) { px(ctx, x, G - 2, '#3e6a37'); }
      if (rng() < 0.12) px(ctx, x, G + 2 + Math.floor(rng() * 9), sand ? '#2a2030' : '#1d1727');
      if (sand) rect(ctx, x, G + 1, 1, 2, '#2a2030');
    }
    // Stones around the campfire, a log seat, a sword planted in the ground.
    const fx = X(0.895);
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
    for (let dx = -10; dx <= 10; dx += 1) {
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
    ctx.drawImage(groundCache, 0, 0);
    // Campfire + sparks + hunter.
    const fx = geo.fire;
    flame(ctx, fx, G - 3, f);
    if (Math.random() < 0.5 || state.burst > 0) {
      const n = state.burst > 0 ? 4 : 1;
      for (let i = 0; i < n; i += 1) state.sparks.push({ x: fx + Math.random() * 4 - 2, y: G - 9, vy: -0.6 - Math.random() * 0.7, vx: Math.random() * 0.6 - 0.3, life: 10 + Math.random() * 10 });
      state.burst = Math.max(0, state.burst - 1);
    }
    state.sparks = state.sparks.filter((p) => (p.life -= 1) > 0);
    state.sparks.forEach((p) => { p.y += p.vy; p.x += p.vx; px(ctx, p.x, p.y, p.life > 8 ? '#ffd27a' : '#ff8a3a'); });
    const hunter = f % 47 === 0 ? S.HUNTER_BLINK : S.HUNTER;
    sprite(ctx, hunter.rows, hunter.pal, fx + 5, G - 16);
    // Chest (sometimes a mimic).
    const chx = geo.chest;
    if (state.mimic) sprite(ctx, S.MIMIC.rows, S.MIMIC.pal, chx, G - 12 - (f % 4 < 2 ? 1 : 0));
    else sprite(ctx, S.CHEST.rows, S.CHEST.pal, chx, G - 8);
    // A capture ball resting in the grass; now and then it wobbles.
    const wob = f % 60 < 9 ? [0, -1, 0, 1][f % 4] : 0;
    sprite(ctx, S.BALL.rows, S.BALL.pal, X(0.66) + wob, G - 7);
    // Droid on the sand.
    const d = S.DROID(Math.floor(f / 20) % 2);
    sprite(ctx, d.rows, d.pal, X(0.14), G - 9 + (f % 30 === 0 ? -1 : 0));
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
      const y = 40 + Math.round(Math.sin(sf / 6) * 1.5);
      const ship = S.STARFIGHTER(f % 2);
      sprite(ctx, ship.rows, ship.pal, x, y);
      px(ctx, x - 2, y + 3, '#ffad42'); px(ctx, x - 5, y + 3, '#7a4a2a');
    }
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
    geo.chest = X(0.735);
    spot('fire', geo.fire - 6, G - 14, 12, 14, 'מדורה');
    spot('chest', geo.chest - 1, G - 12, 12, 12, 'תיבה');
    spot('hole', geo.hole[0] - 11, geo.hole[1] - 6, 23, 12, 'חור שחור');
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

  return { summonDragon() { state.dragon = 0; }, destroy() { stop(); ro.disconnect(); } };
}
