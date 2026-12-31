// Mounts a page banner scene: a cached static layer, an animated layer and clickable easter eggs.

import { setup, animate, bayer, px } from './pixel.js';

const DEFAULT_H = 100;
const scaleFor = (w) => (w < 600 ? 2 : 3);

/** `scale`: always this size of a pixel. `ground`: the colour of the page, which the ground fades into. */
export function mountBanner(host, scene, { say, extras = {}, scale: fixed = null, ground = null }) {
  const sizeFor = () => fixed ?? scaleFor(host.clientWidth);
  const H = scene.h ?? DEFAULT_H;
  const bg = host.querySelector('[data-layer="bg"]');
  const fg = host.querySelector('[data-layer="front"]');
  const spots = host.querySelector('.banner__spots');
  const g = {};
  const st = {};
  let W = 0; let scale = 2; let ctxB; let ctxF; let frame = 0;

  function draw(f) {
    frame = f;
    if (!ctxF) return;
    ctxF.clearRect(0, 0, W, H);
    scene.fx(ctxF, W, H, f, g, st);
  }

  // Hotspot buttons are created once and only repositioned on resize.
  spots.innerHTML = scene.eggs.map((e, i) => `<button type="button" class="banner__spot" data-egg="${i}" title="${e.label}" aria-label="${e.label}" tabindex="-1"></button>`).join('');
  const buttons = [...spots.children];

  function layout() {
    scale = sizeFor();
    W = Math.ceil(host.clientWidth / scale);
    ctxB = setup(bg, W, H, scale);
    ctxF = setup(fg, W, H, scale);
    host.style.height = `${H * scale}px`;
    Object.keys(g).forEach((k) => delete g[k]);
    scene.bg(ctxB, W, H, g);
    if (ground) {
      const ctx = setup(host.querySelector('[data-layer="ground"]'), W, H, scale);
      const deep = 13; // rows
      for (let y = 0; y < deep; y += 1) for (let x = 0; x < W; x += 1) if (bayer(x, H - deep + y) < ((y + 1) / (deep - 1)) ** 0.8) px(ctx, x, H - deep + y, ground);
    }
    scene.eggs.forEach((e, i) => {
      const [x, y, w, h] = e.rect(g, W);
      Object.assign(buttons[i].style, { left: `${x * scale}px`, top: `${y * scale}px`, width: `${w * scale}px`, height: `${h * scale}px` });
    });
    draw(frame);
  }

  spots.addEventListener('click', (e) => {
    const b = e.target.closest('[data-egg]');
    if (!b) return;
    const r = scene.eggs[Number(b.dataset.egg)].hit(st, g, { frame, W, ...extras });
    if (r) say(r[0], r[1]);
  });

  layout();
  const ro = new ResizeObserver(() => { if (Math.ceil(host.clientWidth / sizeFor()) !== W) layout(); });
  ro.observe(host);
  const stop = animate(draw, host);
  const dispose = () => { stop(); ro.disconnect(); };
  dispose.redraw = layout; // repaint the static layer when the data it shows has changed
  return dispose;
}
