// "היכל התהילה" — the trophy-room banner. A torch-lit stone hall: world banners, shelves holding one
// mini trophy per achievement (lit when unlocked), a giant trophy that fills with gold as you unlock
// more, piles of coins and a sleeping dragon guarding them.

import { makeRng, rect, px, sprite, circle, text, textWidth, bayer } from './pixel.js';
import { fr, flame, burst } from './art.js';
import { ICONS, CHEST } from './sprites.js';
import { CATEGORIES } from '../data/constants.js';
import { TIERS } from '../data/achievements.js';
import { TINT } from './theme.js';

const MINI = ['.yyyyy.', 'yYyyyoy', 'yYyyyoy', '.yYyoo.', '..yyo..', '...y...', '.yyyoo.'];
const LOCKED = { y: '#2c2540', Y: '#342c4a', o: '#251f36' };
const miniPal = (tier) => {
  const c = TIERS[tier].color;
  return { y: c, Y: '#fffbe8', o: tier === 'silver' ? '#7d8796' : tier === 'bronze' ? '#8a4e22' : tier === 'legendary' ? '#6a3aa8' : '#a8761a' };
};

const DRAGON_SLEEP = {
  pal: { d: '#b8433a', D: '#7a2a26', y: '#e8b04a', w: '#8a3550', k: '#120a0c', h: '#e7d6b0' },
  rows: [
    '..........ww............',
    '.h.......wwww....ww.....',
    '..h.....wwwwww..wwww....',
    '..dd...dddddddddddddd...',
    '.dddd.ddddDDDDDDdddddd..',
    'ddkdddddDDyyyyyDDddddd.d',
    'dddddddDyyyyyyyyDDdddddd',
    '.ddyydDDyyyyyyyyyDDddddd',
    '..dd..DDDDDDDDDDDDDD.dd.',
    '.....dd..dd....dd...dd..',
  ],
};

/** `getData()` returns { list, sum } from js/data/achievements.js. */
export function createHall(getData) {
  return {
    h: 140,
    place: 'היכל התהילה · כל מה שהשגת',

    bg(ctx, W, H, g) {
      const { list, sum } = getData();
      const G = H - 18;
      const cx = Math.round(W / 2);
      const narrow = W < 230;
      const rng = makeRng(42);
      g.G = G; g.cx = cx; g.fill = sum.total ? sum.unlocked / sum.total : 0;

      // ---- back wall: bricks, darker vault at the top ----
      rect(ctx, 0, 0, W, G, '#171222');
      for (let y = 3; y < G; y += 7) {
        rect(ctx, 0, y, W, 1, '#110d1a');
        const off = (y / 7) % 2 ? 6 : 0;
        for (let x = off; x < W; x += 12) rect(ctx, x, y - 6, 1, 6, '#110d1a');
      }
      for (let i = 0; i < W * 0.6; i += 1) px(ctx, Math.floor(rng() * W), Math.floor(rng() * G), '#1e1830');
      for (let y = 0; y < 26; y += 1) for (let x = 0; x < W; x += 1) if (bayer(x, y) < 1 - y / 26) px(ctx, x, y, '#0a0812');

      // ---- arched window with the night outside ----
      const ww = 13; const wt = 5; const wh = 40;
      for (let y = 0; y < wh; y += 1) {
        const hw = y < ww ? Math.round(Math.sqrt(ww * ww - (ww - y) ** 2)) : ww;
        rect(ctx, cx - hw - 2, wt + y, hw * 2 + 5, 1, '#3a3150');
        for (let x = -hw; x <= hw; x += 1) px(ctx, cx + x, wt + y, bayer(cx + x, y) < y / wh ? '#26346a' : '#1a2350');
      }
      for (let i = 0; i < 14; i += 1) {
        const y = wt + 4 + Math.floor(rng() * (wh - 8));
        const hw = y - wt < ww ? Math.sqrt(ww * ww - (ww - (y - wt)) ** 2) : ww;
        px(ctx, cx + Math.round((rng() * 2 - 1) * (hw - 1)), y, rng() < 0.3 ? '#fff4d6' : '#9a97c8');
      }
      circle(ctx, cx + 5, wt + 11, 3, '#efe4c0'); px(ctx, cx + 4, wt + 10, '#d6c79c');
      rect(ctx, cx, wt + 2, 1, wh - 2, '#3a3150'); rect(ctx, cx - ww, wt + 22, ww * 2 + 1, 1, '#3a3150');
      rect(ctx, cx - ww - 3, wt + wh, ww * 2 + 7, 2, '#4a4163');

      // ---- pillars, torch brackets ----
      const pillars = (narrow ? [0.05, 0.95] : [0.04, 0.27, 0.73, 0.96]).map((p) => fr(W, p));
      g.torches = [];
      for (const x of pillars) {
        rect(ctx, x - 4, 16, 8, G - 16, '#2b2340');
        rect(ctx, x - 4, 16, 1, G - 16, '#3b3156'); rect(ctx, x + 3, 16, 1, G - 16, '#1d1730');
        for (let k = -2; k <= 2; k += 2) rect(ctx, x + k, 19, 1, G - 22, '#251e38');
        rect(ctx, x - 6, 13, 12, 3, '#3b3156'); rect(ctx, x - 6, 13, 12, 1, '#4a4163');
        rect(ctx, x - 6, G - 3, 12, 3, '#3b3156');
        rect(ctx, x - 1, 42, 3, 2, '#5b3a1e'); rect(ctx, x, 38, 1, 4, '#6b4a2e');
        g.torches.push([x, 37]);
      }

      // ---- world banners on rods, gold fringe when that world's achievement is won ----
      const won = new Set(list.filter((a) => a.unlocked && a.world).map((a) => a.world));
      const regions = narrow ? [[pillars[0] + 7, cx - ww - 6], [cx + ww + 6, pillars[1] - 7]] : [[pillars[0] + 7, pillars[1] - 7], [pillars[2] + 7, pillars[3] - 7]];
      const worlds = CATEGORIES.filter((c) => !c.optional || list.some((a) => a.world === c.id)).map((c) => c.id);
      const half = Math.ceil(worlds.length / 2);
      regions.forEach(([a, b], side) => {
        const ids = worlds.slice(side * half, side * half + half);
        rect(ctx, a - 1, 15, b - a + 2, 1, '#6b4a2e');
        const step = (b - a) / ids.length;
        const bw = Math.max(5, Math.min(11, Math.floor(step) - 2));
        ids.forEach((id, i) => {
          const x = Math.round(a + step * i + (step - bw) / 2);
          const c = TINT[id];
          rect(ctx, x, 16, bw, 20, c);
          rect(ctx, x + bw - 1, 16, 1, 20, '#00000044');
          for (let k = 0; k < Math.ceil(bw / 2); k += 1) { px(ctx, x + Math.floor(bw / 2) - k, 36 - k + 2, '#171222'); px(ctx, x + Math.floor(bw / 2) + k, 36 - k + 2, '#171222'); }
          rect(ctx, x, 36, bw, 2, c);
          for (let k = 0; k < Math.ceil(bw / 2); k += 1) { px(ctx, x + Math.floor(bw / 2) - k, 37 - k, '#171222'); px(ctx, x + Math.floor(bw / 2) + k, 37 - k, '#171222'); }
          if (bw >= 9) sprite(ctx, ICONS[id], { c: '#fff6e2', l: '#ffffff', d: '#00000055', m: '#e8e0cc' }, x + Math.floor((bw - 9) / 2), 21);
          if (won.has(id)) { rect(ctx, x, 16, bw, 1, '#f2c14e'); for (let k = 0; k < bw; k += 2) px(ctx, x + k, 17, '#ffe08a'); }
        });
      });

      // ---- shelves with one mini trophy per achievement ----
      g.shine = [];
      const shelfRegions = regions.map(([a, b]) => [a, b]);
      const perSide = [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))];
      shelfRegions.forEach(([a, b], side) => {
        const items = perSide[side];
        const room = b - a;
        const rows = Math.min(4, Math.max(2, Math.ceil((items.length * 8) / Math.max(room, 1))));
        const per = Math.ceil(items.length / rows);
        for (let r = 0; r < rows; r += 1) {
          const y = 52 + r * 15;
          rect(ctx, a - 1, y, room + 2, 2, '#5b3a1e'); rect(ctx, a - 1, y, room + 2, 1, '#7a5230');
          rect(ctx, a + 1, y + 2, 1, 3, '#4a2e18'); rect(ctx, b - 2, y + 2, 1, 3, '#4a2e18');
          const row = items.slice(r * per, r * per + per);
          const step = room / Math.max(row.length, 1);
          row.forEach((ach, i) => {
            const x = Math.round(a + step * i + (step - 7) / 2);
            sprite(ctx, MINI, ach.unlocked ? miniPal(ach.tier) : LOCKED, x, y - 7);
            if (ach.unlocked) g.shine.push([x + 3, y - 8]);
          });
        }
      });

      // ---- floor: stone tiles and a red carpet to the dais ----
      rect(ctx, 0, G, W, H - G, '#2a2238');
      rect(ctx, 0, G, W, 1, '#3b3156');
      for (let y = G + 5; y < H; y += 6) rect(ctx, 0, y, W, 1, '#211a2e');
      for (let y = G; y < H; y += 6) for (let x = ((y - G) / 6) % 2 ? 0 : 7; x < W; x += 14) rect(ctx, x, y + 1, 1, 5, '#211a2e');
      for (let y = G; y < H; y += 1) {
        const hw = 9 + Math.round((y - G) * 0.7);
        rect(ctx, cx - hw, y, hw * 2 + 1, 1, '#7a2230');
        px(ctx, cx - hw, y, '#c9962e'); px(ctx, cx + hw, y, '#c9962e');
      }

      // ---- coin piles (they grow with your score), chest and the sleeping dragon ----
      const fill = sum.maxScore ? Math.min(1, sum.score / (sum.maxScore * 0.5)) : 0;
      const ph = 3 + Math.round(9 * fill);
      const pw = narrow ? 12 : 17;
      const piles = [cx - (narrow ? 33 : 46), cx + (narrow ? 33 : 46)];
      g.coins = [];
      for (const pxc of piles) {
        for (let x = -pw; x <= pw; x += 1) {
          const h = Math.round(ph * (1 - (x / pw) ** 2));
          for (let y = 0; y < h; y += 1) {
            const r = rng();
            px(ctx, pxc + x, G - 1 - y, r < 0.08 ? '#fff1b0' : r < 0.45 ? '#f2c14e' : r < 0.8 ? '#d9a23a' : '#a8761a');
          }
          if (h > 2 && rng() < 0.25) g.coins.push([pxc + x, G - h]);
        }
        rect(ctx, pxc - pw, G, pw * 2 + 1, 1, '#a8761a');
      }
      g.piles = piles; g.ph = ph;
      sprite(ctx, CHEST.rows, CHEST.pal, piles[0] - 5, G - ph - 6);
      g.chest = [piles[0] - 5, G - ph - 6];
      g.dragon = [piles[1] - 12, G - ph - 8];
      sprite(ctx, DRAGON_SLEEP.rows, DRAGON_SLEEP.pal, g.dragon[0], g.dragon[1]);

      // ---- dais, pedestal and plaque ----
      [[64, 0], [50, 4], [38, 8]].forEach(([w, up]) => {
        rect(ctx, cx - w / 2, G - 4 - up, w, 4, '#2b2340');
        rect(ctx, cx - w / 2, G - 4 - up, w, 1, '#c9962e');
        rect(ctx, cx - w / 2, G - 3 - up, 1, 3, '#3b3156');
      });
      const pb = G - 12;
      rect(ctx, cx - 11, pb - 10, 22, 10, '#3b3156');
      rect(ctx, cx - 11, pb - 10, 22, 1, '#c9962e'); rect(ctx, cx - 11, pb - 1, 22, 1, '#1d1730');
      const label = `${sum.unlocked}/${sum.total}`;
      text(ctx, label, cx - Math.floor(textWidth(label) / 2), pb - 7, '#f2c14e');

      // ---- the giant trophy: gold rises from the base as you unlock achievements ----
      const base = pb - 11;
      const top = base - 36;
      g.trophy = [cx - 16, top - 2, 33, base - top + 4];
      const goldTo = base - Math.round((base - top) * g.fill);
      const shade = (x, hw, y) => {
        const gold = y >= goldTo && g.fill > 0;
        const t = hw ? (x + hw) / (hw * 2) : 0.5;
        if (gold) return t < 0.18 ? '#fff1b0' : t < 0.45 ? '#f2c14e' : t < 0.82 ? '#d9a23a' : '#a8761a';
        return t < 0.18 ? '#5a5070' : t < 0.55 ? '#4a4163' : t < 0.85 ? '#3b3156' : '#2b2340';
      };
      const row = (y, hw) => { for (let x = -hw; x <= hw; x += 1) px(ctx, cx + x, y, shade(x, hw, y)); };
      for (let y = base - 3; y <= base; y += 1) row(y, 9);
      row(base - 4, 7);
      for (let y = base - 9; y <= base - 5; y += 1) row(y, 2);
      row(base - 7, 3);
      for (let y = top; y <= base - 10; y += 1) {
        const t = (base - 10 - y) / (base - 10 - top);
        row(y, Math.round(3 + 9 * Math.sqrt(t)));
      }
      row(top - 1, 13); row(top - 2, 13);
      // handles
      for (let a = -1.3; a <= 1.3; a += 0.08) {
        const yy = Math.round(top + 9 + Math.sin(a) * 6);
        const dx = Math.round(Math.cos(a) * 4);
        for (const s of [-1, 1]) {
          const x = cx + s * (12 + dx);
          px(ctx, x, yy, shade(s * 12, 12, yy));
          px(ctx, x + s, yy, shade(s * 12, 12, yy));
        }
      }
      const legendary = list.some((a) => a.unlocked && a.tier === 'legendary');
      circle(ctx, cx, top + 9, 2, legendary ? '#c48cff' : g.fill > 0 ? '#e0525b' : '#2b2340');
      px(ctx, cx - 1, top + 8, legendary || g.fill > 0 ? '#ffffff' : '#3b3156');
      g.trophyTop = top; g.trophyBase = base; g.goldTo = goldTo;

      // ---- light shaft from the window onto the trophy ----
      for (let y = wt + wh + 2; y < G; y += 1) {
        const t = (y - (wt + wh)) / (G - (wt + wh));
        const hw = Math.round(10 + t * 18);
        ctx.fillStyle = 'rgba(255, 228, 160, 0.055)';
        ctx.fillRect(cx - hw, y, hw * 2 + 1, 1);
      }
    },

    fx(ctx, W, H, f, g, st) {
      const { G, cx } = g;
      for (const [x, y] of g.torches) flame(ctx, x, y, f, 0.75);
      // dust in the light
      for (let i = 0; i < 12; i += 1) {
        const y = 48 + ((f * 0.6 + i * 23) % (G - 48));
        const x = cx + Math.round(Math.sin(f * 0.05 + i * 1.7) * (8 + (y - 48) * 0.25));
        px(ctx, x, Math.round(y), i % 3 ? 'rgba(255,240,200,0.45)' : 'rgba(255,240,200,0.8)');
      }
      // twinkles on coins and on won mini trophies
      const tw = [...g.coins, ...g.shine];
      tw.forEach(([x, y], i) => {
        const p = (f + i * 7) % 29;
        if (p < 2) { px(ctx, x, y, '#fffbe8'); if (p === 0) { px(ctx, x - 1, y, '#fff1b0'); px(ctx, x + 1, y, '#fff1b0'); px(ctx, x, y - 1, '#fff1b0'); px(ctx, x, y + 1, '#fff1b0'); } }
      });
      // a shine sweeping over the gold part of the trophy
      if (g.fill > 0) {
        const p = f % 50;
        if (p < 10) {
          const x0 = cx - 12 + p * 3;
          for (let y = Math.max(g.goldTo, g.trophyTop); y <= g.trophyBase; y += 1) {
            const x = x0 - Math.round((y - g.trophyTop) * 0.35);
            if (Math.abs(x - cx) <= 11) px(ctx, x, y, 'rgba(255,255,240,0.75)');
          }
        }
      }
      // the dragon sleeps... unless someone pokes it
      const [dx, dy] = g.dragon;
      if (st.wake > 0) {
        st.wake -= 1;
        px(ctx, dx + 2, dy + 5, '#ffe08a');
        if (st.wake < 16) for (let k = 0; k < 14; k += 1) {
          const len = Math.min(14, (16 - st.wake) * 2);
          if (k > len) break;
          px(ctx, dx - 1 - k, dy + 6 + Math.round(Math.sin(k + f) * 1), k < 4 ? '#fff1b0' : k < 9 ? '#ffad42' : '#f2603a');
          if (k % 2) px(ctx, dx - 1 - k, dy + 5 + Math.round(Math.cos(k + f)), '#f2603a');
        }
      } else {
        const p = f % 36;
        if (p < 24) text(ctx, 'Z', dx + 1 - Math.floor(p / 6), dy - 3 - Math.floor(p / 3), p < 16 ? '#9a8fb8' : '#5a5070');
      }
      // trophy glory rays + fireworks
      if (st.glory > 0) {
        st.glory -= 1;
        const t = 18 - st.glory;
        const ty = g.trophyTop + 10;
        for (let i = 0; i < 16; i += 1) {
          const a = (i / 16) * Math.PI * 2 + f * 0.05;
          for (let r = 18 + (t % 3); r < 18 + t * 2; r += 3) px(ctx, cx + Math.round(Math.cos(a) * r), ty + Math.round(Math.sin(a) * r * 0.7), i % 2 ? '#fff1b0' : '#f2c14e');
        }
        burst(ctx, cx - 30, 30, t, '#f2c14e');
        burst(ctx, cx + 30, 26, t - 4, '#c48cff');
      }
      // a coin flips out of the pile
      if (st.coin > 0) {
        st.coin -= 1;
        const t = 12 - st.coin;
        const x = g.piles[0] + 4 + t;
        const y = G - g.ph - 6 - Math.round(12 * Math.sin((t / 12) * Math.PI));
        rect(ctx, x, y, 2, 2, t % 2 ? '#f2c14e' : '#fff1b0');
      }
    },

    eggs: [
      {
        label: 'הגביע הגדול',
        rect: (g) => g.trophy,
        hit: (st, g) => {
          st.glory = 18;
          const pct = Math.round(g.fill * 100);
          return g.fill > 0
            ? [`הגביע מלא ב־<b class="num">${pct}%</b> זהב. כל הישג מוסיף לו עוד שכבה.`, 'הגביע הגדול']
            : ['הגביע עוד עשוי אבן. ההישג הראשון יתחיל לצפות אותו בזהב.', 'הגביע הגדול'];
        },
      },
      {
        label: 'דרקון',
        rect: (g) => [g.dragon[0], g.dragon[1] - 2, 24, 12],
        hit: (st) => { st.wake = 22; return ['לא מעירים דרקון ישן. הוא שומר על האוצר שלך.', 'דרקון']; },
      },
      {
        label: 'תיבה',
        rect: (g) => [g.chest[0] - 1, g.chest[1] - 1, 12, 10],
        hit: (st) => { st.coin = 12; return ['בפנים: עוד בקלוג. תמיד יש עוד בקלוג.', 'תיבה']; },
      },
      {
        label: 'חלון',
        rect: (g) => [g.cx - 13, 5, 27, 40],
        hit: () => ['מבעד לחלון: כל העולמות שעוד לא הגעת אליהם.', 'חלון'],
      },
    ],
  };
}
