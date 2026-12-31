// The main colour of a poster, for tinting the card it is on.

import { resolvePoster, lookupPoster } from '../data/posters.js';

const known = new Map(); // address → Promise<[hue, saturation] | null>

function read(im) {
  const canvas = document.createElement('canvas');
  canvas.width = 24; canvas.height = 36;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(im, 0, 0, 24, 36);
  const { data } = ctx.getImageData(0, 0, 24, 36);
  // Every colourful pixel votes for its hue; the strongest group wins.
  const bins = Array.from({ length: 18 }, () => ({ w: 0, x: 0, y: 0, s: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const hi = Math.max(r, g, b);
    const range = hi - Math.min(r, g, b);
    if (range < 0.08) continue;
    const hue = 60 * (hi === r ? ((g - b) / range + 6) % 6 : hi === g ? (b - r) / range + 2 : (r - g) / range + 4);
    const w = range * (0.3 + hi);
    const bin = bins[Math.floor(hue / 20) % 18];
    bin.w += w;
    bin.x += Math.cos((hue * Math.PI) / 180) * w;
    bin.y += Math.sin((hue * Math.PI) / 180) * w;
    bin.s += (range / hi) * w;
  }
  const top = bins.reduce((a, b) => (b.w > a.w ? b : a));
  if (top.w < 12) return null; // black and white
  const hue = ((Math.atan2(top.y, top.x) * 180) / Math.PI + 360) % 360;
  return [Math.round(hue > 38 && hue < 88 ? 34 : hue), top.s / top.w]; // a dark yellow is mud, a dark amber is not
}

const colourOf = (url) => new Promise((done) => {
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.referrerPolicy = 'no-referrer';
  im.onload = () => { try { done(read(im)); } catch { done(null); } };
  im.onerror = () => done(null); // a site that does not let its pictures be read
  im.src = url;
});

/** { tone, light }: a dark background and a light accent in the poster's colour, or null when there is none to take. */
export async function posterTone(entity) {
  const url = resolvePoster(entity) || (resolvePoster(entity) === undefined ? await lookupPoster(entity).catch(() => null) : null);
  if (!url) return null;
  if (!known.has(url)) known.set(url, colourOf(url));
  const found = await known.get(url);
  if (!found) return null;
  const [hue, s] = found;
  return { tone: `hsl(${hue} ${Math.round(16 + s * 26)}% 15%)`, light: `hsl(${hue} ${Math.round(45 + s * 45)}% 70%)` };
}
