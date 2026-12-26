// One small living diorama per category card. Each is a pure draw(ctx, W, H, frame) function.
// Static parts use a fixed seed so they don't shimmer; only the "alive" details change per frame.

import { animate, setup, makeRng, rect, px, sprite, ditherSky, circle, ring, text, textWidth, bayer } from './pixel.js';
import * as S from './sprites.js';
import { haloArc, cruiser, lightning } from './art.js';
import { middleEarthDiorama } from './middle-earth.js';
import { dcDiorama } from './dc.js';
import { witcherCard, potterCard, westerosCard, zeldaCard, fantasyCard } from './realms.js';
import { duneCard, trekCard, huntCard, classicsCard, whoCard } from './cosmos.js';
import { screenCard, creaturesCard, tournamentCard, neonCard } from './arcade.js';
import { mansionCard, ringCard, galaxyCard, forestCard, rooftopsCard, sneakCard } from './legends.js';

function flame(ctx, x, y, f, seed = 0) {
  const k = (f + seed) % 3;
  px(ctx, x, y, '#fff1b0');
  px(ctx, x, y - 1, k === 0 ? '#ffad42' : '#ffd27a');
  px(ctx, x + (k === 1 ? 1 : -1), y - 1, '#f2603a');
  if (k !== 2) px(ctx, x, y - 2, '#f2603a');
  px(ctx, x, y - 3 + (k === 2 ? 1 : 0), '#a8302a');
}

export const DIORAMAS = {
  'middle-earth': middleEarthDiorama,
  dc: dcDiorama,
  'the-witcher': witcherCard,
  'dune': duneCard,
  'star-trek': trekCard,
  'harry-potter': potterCard,
  'westeros': westerosCard,
  'alien-predator': huntCard,
  'sci-fi-classics': classicsCard,
  'doctor-who': whoCard,
  'game-to-screen': screenCard,
  'zelda': zeldaCard,
  'final-fantasy': fantasyCard,
  'pokemon': creaturesCard,
  'dragon-ball': tournamentCard,
  'ghost-in-the-shell': neonCard,
  'resident-evil': mansionCard,
  'halo': ringCard,
  'mass-effect': galaxyCard,
  'ghibli': forestCard,
  'assassins-creed': rooftopsCard,
  'metal-gear': sneakCard,

  // Ringworld: the ring arcs up into the sky, an armoured soldier keeps watch from a rock,
  // an alien cruiser drifts past and a nav marker bobs over the objective.
  games(ctx, W, H, f) {
    const G = H - 7;
    ditherSky(ctx, 0, 0, W, G, [[0, '#0b1222'], [0.5, '#1a2c4a'], [0.85, '#3a5a70'], [1, '#6a8a7a']]);
    const rng = makeRng(14);
    for (let i = 0; i < W / 6; i += 1) px(ctx, Math.floor(rng() * W), Math.floor(rng() * G * 0.5), '#6a74a0');
    haloArc(ctx, W, Math.round(W * 0.38), G - 3, W * 0.78, G - 7);
    for (let x = 0; x < W; x += 1) {
      const y = Math.round(G - 5 - Math.sin(x * 0.06 + 1) * 3 - Math.sin(x * 0.17) * 1.2);
      rect(ctx, x, y, 1, G - y, '#22402e');
    }
    rect(ctx, 0, G, W, H - G, '#1a2816');
    for (let x = 0; x < W; x += 1) px(ctx, x, G, (x * 7) % 5 ? '#5a9a3e' : '#3e7a30');
    cruiser(ctx, Math.round(W + 30 - ((f * 0.4) % (W + 90))), 11, f);
    // Nav marker over the objective.
    const mx = Math.round(W * 0.3); const my = 17 + (Math.floor(f / 4) % 4 === 1 ? 1 : 0);
    for (let k = 0; k < 3; k += 1) rect(ctx, mx - 2 + k, my + k, 5 - k * 2, 1, '#7af0ff');
    text(ctx, '120M', mx - 7, my + 5, '#7af0ff');
    // The soldier on a rock.
    const sx = Math.round(W * 0.74);
    for (let k = 0; k < 5; k += 1) rect(ctx, sx - 8 + k, G - 1 - k, 16 - k * 2, 1, k === 4 ? '#7a808c' : '#4a4f5a');
    const sp = Math.floor(f / 40) % 6 === 0 && f % 2 ? S.SPARTAN_FLASH : S.SPARTAN;
    sprite(ctx, sp.rows, sp.pal, sx - 6, G - 21);
    // Plasma bolts from the far side now and then.
    const b = f % 30;
    if (b < 10) rect(ctx, Math.round(W * 0.12) + b * 6, G - 12 + (b % 2), 3, 1, '#9a6aff');
  },

  // Library: shelves of colourful spines, a candle, a floating open book.
  books(ctx, W, H, f) {
    const rng = makeRng(11);
    rect(ctx, 0, 0, W, H, '#1a1326');
    const x1 = Math.round(W * 0.7);
    const spines = ['#7d3b4f', '#3b5a7d', '#5b7d3b', '#a8873b', '#5a3b7d', '#2f6b6b', '#8a4a2a', '#c9b98a'];
    for (const y of [2, 15, 28]) {
      rect(ctx, 2, y + 11, x1 - 2, 2, '#4a2f22');
      let x = 3;
      while (x < x1 - 2) {
        const bw = 2 + Math.floor(rng() * 2);
        const bh = 6 + Math.floor(rng() * 5);
        if (rng() < 0.08) { x += 2; continue; }
        const c = spines[Math.floor(rng() * spines.length)];
        rect(ctx, x, y + 11 - bh, bw, bh, c);
        px(ctx, x, y + 12 - bh + 1, '#efe6d233');
        x += bw;
      }
    }
    const wx = Math.round(W * 0.87);
    circle(ctx, wx, 9, 6, '#2b2140');
    rect(ctx, wx - 6, 9, 13, 14, '#2b2140');
    circle(ctx, wx, 9, 5, '#10203a');
    rect(ctx, wx - 5, 9, 11, 13, '#10203a');
    circle(ctx, wx + 2, 8, 2, '#efe4c0');
    px(ctx, wx - 3, 14, '#9a97c8'); px(ctx, wx - 1, 18, '#9a97c8');
    rect(ctx, wx, 4, 1, 18, '#2b2140'); rect(ctx, wx - 5, 14, 11, 1, '#2b2140');
    rect(ctx, wx - 9, H - 9, 18, 2, '#4a2f1d'); rect(ctx, wx - 8, H - 7, 1, 7, '#3a2416'); rect(ctx, wx + 7, H - 7, 1, 7, '#3a2416');
    rect(ctx, wx + 3, H - 14, 2, 5, '#efe6d2'); px(ctx, wx + 3, H - 12, '#d8cdb4');
    flame(ctx, wx + 3, H - 15, f);
    const bx = Math.round(W * 0.78) - 4;
    const by = 20 + (Math.floor(f / 4) % 4 === 0 ? 0 : Math.floor(f / 4) % 4 === 2 ? 2 : 1);
    rect(ctx, bx - 5, by + 1, 11, 5, '#7d3b4f');
    rect(ctx, bx - 4, by, 4, 5, '#efe6d2'); rect(ctx, bx + 1, by, 4, 5, '#efe6d2');
    px(ctx, bx, by + 1, '#a99f8a'); px(ctx, bx, by + 3, '#a99f8a');
    for (let k = 0; k < 4; k += 1) {
      const a = (f / 6) + k * 1.6;
      px(ctx, bx + Math.round(Math.cos(a) * 9), by - 3 + Math.round(Math.sin(a) * 4), k % 2 ? '#f2c14e' : '#9fd0ff');
    }
  },

  // Old cinema: marquee with chasing bulbs, posters, red carpet.
  movies(ctx, W, H, f) {
    rect(ctx, 0, 0, W, H, '#120e1a');
    rect(ctx, 0, 3, W, H - 3, '#24161f');
    for (let x = 0; x < W; x += 2) px(ctx, x, 3, '#3a2430');
    const m0 = Math.round(W * 0.14); const m1 = Math.round(W * 0.86);
    rect(ctx, m0, 6, m1 - m0, 17, '#3a2430');
    rect(ctx, m0 + 2, 8, m1 - m0 - 4, 13, '#0d0a10');
    let i = 0;
    const bulb = (x, y) => { px(ctx, x, y, (i + f) % 3 === 0 ? '#ffe08a' : '#6b4a2e'); i += 1; };
    for (let x = m0 + 1; x < m1 - 1; x += 3) bulb(x, 7);
    for (let y = 10; y < 21; y += 3) bulb(m1 - 2, y);
    for (let x = m1 - 2; x > m0; x -= 3) bulb(x, 21);
    for (let y = 18; y > 8; y -= 3) bulb(m0 + 1, y);
    const l1 = 'NOW SHOWING'; const l2 = 'TONIGHT';
    text(ctx, l1, Math.round((m0 + m1 - textWidth(l1)) / 2), 10, '#efe6d2');
    text(ctx, l2, Math.round((m0 + m1 - textWidth(l2)) / 2), 16, '#f2a541');
    const dx = Math.round(W * 0.5);
    rect(ctx, dx - 9, 26, 18, H - 26, '#3a1d24');
    rect(ctx, dx - 7, 28, 6, H - 28, '#5a3418'); rect(ctx, dx + 1, 28, 6, H - 28, '#5a3418');
    for (let y = 28; y < H; y += 1) for (let x = dx - 7; x < dx + 7; x += 1) if (bayer(x, y) < 0.3) px(ctx, x, y, '#7a4a1e');
    rect(ctx, dx - 1, 28, 2, H - 28, '#3a1d24');
    for (const [pxl, col] of [[Math.round(W * 0.2), '#2c4a6b'], [Math.round(W * 0.7), '#5a2c4a']]) {
      rect(ctx, pxl, 26, 11, 14, '#c9a24a'); rect(ctx, pxl + 1, 27, 9, 12, col);
      circle(ctx, pxl + 5, 31, 2, '#efe6d2'); rect(ctx, pxl + 2, 35, 7, 1, '#efe6d2');
    }
    rect(ctx, dx - 6, H - 3, 12, 3, '#8a2430');
    for (const sx of [dx - 14, dx + 13]) { rect(ctx, sx, H - 7, 1, 7, '#c9a24a'); px(ctx, sx, H - 8, '#f2c14e'); }
    for (let x = dx - 13; x < dx - 9; x += 1) px(ctx, x, H - 6 + (x === dx - 11 || x === dx - 12 ? 1 : 0), '#c2414b');
    for (let x = dx + 10; x < dx + 13; x += 1) px(ctx, x, H - 6 + (x === dx + 11 ? 1 : 0), '#c2414b');
  },

  // Living room with a CRT that switches between colour bars, static and a tiny show.
  tv(ctx, W, H, f) {
    rect(ctx, 0, 0, W, H, '#141a20');
    for (let x = 1; x < W; x += 4) rect(ctx, x, 0, 1, H - 8, '#18202a');
    rect(ctx, 0, H - 8, W, 8, '#1b1410');
    for (let x = Math.round(W * 0.25); x < Math.round(W * 0.75); x += 1) px(ctx, x, H - 3, (x & 1) ? '#4a2f3d' : '#5a3a4a');
    const cx = Math.round(W * 0.5);
    rect(ctx, cx - 16, H - 15, 32, 8, '#4a2f1d'); rect(ctx, cx - 15, H - 12, 30, 1, '#3a2416'); px(ctx, cx, H - 13, '#c9a24a');
    rect(ctx, cx - 13, H - 35, 26, 20, '#3a3842'); rect(ctx, cx - 12, H - 34, 20, 18, '#22212a');
    rect(ctx, cx + 9, H - 32, 3, 2, '#8a8a96'); rect(ctx, cx + 9, H - 28, 3, 2, '#8a8a96');
    for (let k = 1; k < 7; k += 1) { px(ctx, cx - k, H - 35 - k, '#8a8a96'); px(ctx, cx + k, H - 35 - k, '#8a8a96'); }
    const sx = cx - 11; const sy = H - 33; const sw = 18; const sh = 16;
    const mode = Math.floor(f / 30) % 3;
    if (mode === 0) {
      ['#e9e4da', '#f2c14e', '#39d5ff', '#7ed37a', '#e84a8a', '#e0525b', '#3d5ad6'].forEach((c, k) => rect(ctx, sx + Math.round((k * sw) / 7), sy, Math.ceil(sw / 7), sh - 3, c));
      rect(ctx, sx, sy + sh - 3, sw, 3, '#14121a');
    } else if (mode === 1) {
      const rng = makeRng(f * 31 + 3);
      for (let y = 0; y < sh; y += 1) for (let x = 0; x < sw; x += 1) { const v = rng(); px(ctx, sx + x, sy + y, v < 0.33 ? '#2a2a30' : v < 0.66 ? '#8a8a96' : '#d8d8e0'); }
    } else {
      rect(ctx, sx, sy, sw, sh, '#1c2a4a');
      circle(ctx, sx + 13, sy + 4, 2, '#efe4c0');
      for (let x = 0; x < sw; x += 1) { const y = Math.round(sh - 4 - Math.abs(Math.sin((x + f * 0.3) * 0.35)) * 4); rect(ctx, sx + x, sy + y, 1, sh - y, '#0f1830'); }
      px(ctx, sx + 4 + (f % 10), sy + sh - 6, '#f2c14e');
    }
    if (f % 9 === 0) rect(ctx, sx, sy + ((f * 3) % sh), sw, 1, '#ffffff22');
    const pl = Math.round(W * 0.86);
    rect(ctx, pl - 3, H - 14, 7, 6, '#8a4a2a'); rect(ctx, pl - 3, H - 14, 7, 1, '#a85a32');
    [[-4, -6], [-2, -9], [0, -11], [2, -9], [4, -6], [-1, -7], [1, -7]].forEach(([dx2, dy]) => { for (let k = 0; k < -dy; k += 1) px(ctx, pl + Math.round((dx2 * k) / -dy), H - 14 - k, k % 3 ? '#3e6a37' : '#5a9a4a'); });
    const lx = Math.round(W * 0.12);
    rect(ctx, lx, H - 30, 1, 22, '#5a4f6a'); rect(ctx, lx - 2, H - 9, 5, 1, '#5a4f6a');
    rect(ctx, lx - 4, H - 34, 9, 4, '#c9a24a'); rect(ctx, lx - 3, H - 30, 7, 1, '#a8873b');
    for (let y = H - 29; y < H - 8; y += 1) for (let x = lx - 6; x <= lx + 6; x += 1) if (Math.abs(x - lx) < (y - (H - 29)) / 3 && bayer(x, y) < 0.12) px(ctx, x, y, '#3a3428');
  },

  // A radio tower on a hill at dusk, blinking, broadcasting rings.
  podcasts(ctx, W, H, f) {
    ditherSky(ctx, 0, 0, W, H, [[0, '#15102a'], [0.55, '#2e1c44'], [1, '#5a2f4f']]);
    const rng = makeRng(4);
    for (let i = 0; i < W / 6; i += 1) px(ctx, Math.floor(rng() * W), Math.floor(rng() * H * 0.5), '#6a66a0');
    for (let x = 0; x < W; x += 1) { const y = Math.round(H - 7 - Math.sin(x * 0.05 + 1) * 3); rect(ctx, x, y, 1, H - y, '#1d1426'); }
    const cx = Math.round(W * 0.5);
    for (let r = 0; r < 3; r += 1) {
      const rad = ((f * 0.9 + r * 10) % 30) + 3;
      const col = rad < 12 ? '#ffd27a' : rad < 22 ? '#f2a541' : '#7a4a3a';
      for (let a = -0.7; a <= 0.7; a += 0.06) { px(ctx, cx + Math.round(Math.cos(a) * rad), 7 + Math.round(Math.sin(a) * rad * 0.8), col); px(ctx, cx - Math.round(Math.cos(a) * rad), 7 + Math.round(Math.sin(a) * rad * 0.8), col); }
    }
    for (let y = 8; y < H - 6; y += 1) {
      const t = (y - 8) / (H - 14);
      const hw = Math.round(1 + t * 6);
      px(ctx, cx - hw, y, '#4a3f5c'); px(ctx, cx + hw, y, '#4a3f5c');
      if (y % 4 === 0) for (let x = cx - hw; x <= cx + hw; x += 1) px(ctx, x, y, '#3a3046');
      if (y % 4 === 2) { px(ctx, cx - Math.round(hw / 2), y, '#3a3046'); px(ctx, cx + Math.round(hw / 2), y, '#3a3046'); }
    }
    rect(ctx, cx, 3, 1, 5, '#4a3f5c');
    px(ctx, cx, 2, f % 10 < 5 ? '#ff4a4a' : '#5a1a1a');
    const hx = Math.round(W * 0.16);
    rect(ctx, hx, H - 15, 12, 8, '#140f1c');
    for (let k = 0; k < 6; k += 1) rect(ctx, hx - 1 + k, H - 16 - k, 14 - k * 2, 1, '#140f1c');
    px(ctx, hx + 3, H - 12, '#f2c14e'); px(ctx, hx + 8, H - 12, (f % 50) < 40 ? '#f2c14e' : '#3a2a20');
  },

  // Neon record station: spinning vinyl, pumping speakers, floating notes.
  albums(ctx, W, H, f) {
    rect(ctx, 0, 0, W, H, '#150f1e');
    rect(ctx, 0, 4, W, 1, f % 40 < 38 ? '#e84a8a' : '#5a1d3e');
    rect(ctx, 0, H - 4, W, 4, '#0f0a16');
    const cx = Math.round(W * 0.5);
    rect(ctx, cx - 20, 9, 40, H - 13, '#2b2233'); rect(ctx, cx - 20, 9, 40, 1, '#3a3046');
    const rx = cx - 4; const ry = 9 + Math.round((H - 13) / 2);
    circle(ctx, rx, ry, 12, '#0b0a0e');
    ring(ctx, rx, ry, 9, 9, '#1c1a24', 0.05); ring(ctx, rx, ry, 6, 6, '#1c1a24', 0.06);
    const a = f * 0.45;
    for (let k = 4; k < 12; k += 1) { px(ctx, rx + Math.round(Math.cos(a) * k), ry + Math.round(Math.sin(a) * k), '#3a3846'); px(ctx, rx - Math.round(Math.cos(a) * k), ry - Math.round(Math.sin(a) * k), '#2a2836'); }
    circle(ctx, rx, ry, 3, '#e84a8a'); px(ctx, rx, ry, '#efe6d2');
    for (let k = 0; k < 10; k += 1) px(ctx, cx + 15 - k, 13 + Math.round(k * 0.7), '#c3ccd6');
    rect(ctx, cx + 5, 19, 2, 2, '#8a93a3');
    circle(ctx, cx + 15, 13, 1, '#8a93a3');
    for (const sx of [Math.round(W * 0.12), Math.round(W * 0.88)]) {
      rect(ctx, sx - 7, 12, 14, H - 16, '#1f1a28');
      const pump = f % 4 < 2 ? 1 : 0;
      circle(ctx, sx, H - 13, 4 + pump, '#3a3346'); circle(ctx, sx, H - 13, 1 + pump, '#5a4f6a');
      circle(ctx, sx, 17, 2, '#3a3346');
    }
    for (let k = 0; k < 3; k += 1) {
      const y = H - 6 - ((f * 1.5 + k * 15) % (H - 6));
      const x = Math.round(W * (0.27 + k * 0.23) + Math.sin((f + k * 9) / 4) * 2);
      sprite(ctx, S.NOTE, { c: k % 2 ? '#39d5ff' : '#e84a8a' }, x, y);
    }
  },

  // Space over a desert world: drifting stars, ringed planet, twin suns, a starfighter and a droid.
  starwars(ctx, W, H, f) {
    rect(ctx, 0, 0, W, H, '#07070f');
    [[0.15, '#3a3a5a', 40], [0.4, '#7a7aa8', 22], [0.9, '#e9e4da', 10]].forEach(([sp, c, n], L) => {
      const rng = makeRng(20 + L);
      for (let i = 0; i < n; i += 1) {
        const x0 = rng() * W; const y = Math.floor(rng() * (H - 10));
        px(ctx, Math.floor(((x0 - f * sp) % W + W) % W), y, c);
      }
    });
    const pxp = Math.round(W * 0.8);
    circle(ctx, pxp, 11, 6, '#5a4a8a'); rect(ctx, pxp - 6, 10, 13, 2, '#7a6ab0');
    ring(ctx, pxp, 12, 11, 2, '#c9b98a', 0.04); circle(ctx, pxp, 9, 4, '#5a4a8a'); rect(ctx, pxp - 4, 10, 9, 1, '#7a6ab0');
    circle(ctx, Math.round(W * 0.24), H - 9, 3, '#ffd27a');
    circle(ctx, Math.round(W * 0.33), H - 7, 2, '#ffad42');
    for (let x = 0; x < W; x += 1) {
      const y = Math.round(H - 8 + ((x - W / 2) ** 2) / ((W * W) / 14));
      rect(ctx, x, y, 1, H - y, '#c8a26b');
      if (bayer(x, y) < 0.5) px(ctx, x, y + 1, '#a8844f');
    }
    const d = S.DROID(Math.floor(f / 15) % 2);
    sprite(ctx, d.rows, d.pal, Math.round(W * 0.62), H - 17);
    const ship = S.STARFIGHTER(f % 2);
    const sx = Math.round(W * 0.38 + Math.sin(f / 12) * 4); const sy = 14 + Math.round(Math.sin(f / 7));
    sprite(ctx, ship.rows, ship.pal, sx, sy, { flip: true });
    const bolt = f % 24;
    if (bolt < 8) rect(ctx, sx - 4 - bolt * 4, sy + 3, 3, 1, '#ff4a4a');
  },

  // A city of heroes at night: a wall-crawler hangs from his web, an armoured flyer streaks past,
  // a round star-shield lies on the street and lightning strikes a hammer.
  marvel(ctx, W, H, f) {
    ditherSky(ctx, 0, 0, W, H, [[0, '#0a0a1a'], [0.7, '#1c1630'], [1, '#2e1c34']]);
    const rng = makeRng(6);
    for (let i = 0; i < W / 7; i += 1) px(ctx, Math.floor(rng() * W), Math.floor(rng() * H * 0.5), '#5a5a88');
    const r2 = makeRng(2);
    for (let x = 0; x < W;) {
      const w = 5 + Math.floor(r2() * 7); const h = 10 + Math.floor(r2() * 16);
      rect(ctx, x, H - h, w, h, '#0e0b16');
      for (let y = H - h + 2; y < H - 2; y += 3) for (let wx = x + 1; wx < x + w - 1; wx += 2) if (r2() < 0.25) px(ctx, wx, y, '#c9a24a');
      x += w + 1;
    }
    rect(ctx, 0, H - 3, W, 3, '#14101c');
    // Web in the top-right corner, and its owner hanging from it.
    const cx = W - 1;
    for (let k = 0; k < 5; k += 1) {
      const a = Math.PI / 2 + (k / 4) * (Math.PI / 2);
      for (let r = 0; r < 16; r += 1) px(ctx, cx + Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), '#7a7a94');
    }
    for (const r of [5, 10, 15]) for (let a = Math.PI / 2; a <= Math.PI; a += 0.08) px(ctx, cx + Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r), '#5a5a72');
    const hx = W - 26; const drop = 9 + Math.round(Math.sin(f / 8) * 2);
    rect(ctx, hx + 3, 0, 1, drop, '#d8d8e0');
    sprite(ctx, S.SPIDER_HERO.rows, S.SPIDER_HERO.pal, hx, drop);
    // Armoured flyer with a repulsor trail.
    const p = f % 120;
    if (p < 60) {
      const fx = Math.round(W + 10 - ((W + 30) * p) / 60); const fy = 12 + Math.round(Math.sin(p / 5) * 2);
      for (let k = 0; k < 14; k += 2) px(ctx, fx + 9 + k, fy + 1 + (k % 4 === 0 ? 0 : 1), k < 6 ? '#ffe08a' : '#f2603a');
      sprite(ctx, S.ARMOR_FLYER.rows, S.ARMOR_FLYER.pal, fx, fy);
    }
    // Round star-shield.
    const sx = Math.round(W * 0.3); const sy = H - 8;
    circle(ctx, sx, sy, 5, '#c0303a'); circle(ctx, sx, sy, 4, '#e9e4da'); circle(ctx, sx, sy, 3, '#c0303a'); circle(ctx, sx, sy, 2, '#2a4aa0');
    px(ctx, sx, sy, '#ffffff'); px(ctx, sx - 1, sy, '#ffffff'); px(ctx, sx + 1, sy, '#ffffff'); px(ctx, sx, sy - 1, '#ffffff');
    // Hammer, struck by lightning now and then.
    const hmx = Math.round(W * 0.56);
    rect(ctx, hmx - 3, H - 6, 7, 4, '#9aa3ae'); rect(ctx, hmx - 3, H - 6, 7, 1, '#c8ced8'); rect(ctx, hmx, H - 11, 1, 5, '#6b4a2e');
    if (f % 50 < 4) {
      lightning(ctx, hmx + 3, 0, H - 11, Math.floor(f / 50));
      if (f % 50 < 2) for (let k = -2; k <= 2; k += 1) px(ctx, hmx + k, H - 12, '#ffffff');
    }
  },
};

/** Animated card scenes; returns a disposer. */
export function mountDioramas(root) {
  const scenes = [...root.querySelectorAll('canvas[data-diorama]')].map((cv) => ({ cv, draw: DIORAMAS[cv.dataset.diorama], ctx: null, W: 0 }));
  const H = 44;
  function size() {
    const scale = innerWidth < 700 ? 2 : 3;
    // All measuring first, then all the changes: mixing them makes the browser lay out the page again for every card.
    const widths = scenes.map((s) => Math.ceil(s.cv.parentElement.clientWidth / scale));
    scenes.forEach((s, i) => {
      const w = widths[i];
      if (!w || (w === s.W && s.scale === scale)) return;
      s.W = w; s.scale = scale; s.ctx = setup(s.cv, w, H, scale);
      s.cv.parentElement.style.height = `${H * scale + 3}px`;
    });
  }
  size();
  const ro = new ResizeObserver(size);
  ro.observe(root);
  // One task per card, so cards scrolled out of view stop drawing. Those on the screen are drawn at once: a redraw of the page must not blink.
  const seen = scenes.map((s) => { const r = s.cv.parentElement.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  const stops = scenes.map((s, i) => animate((f) => s.ctx && s.draw(s.ctx, s.W, H, f), s.cv.parentElement, { lazy: !seen[i] }));
  return () => { stops.forEach((stop) => stop()); ro.disconnect(); };
}
