// What a franchise title's page tells about it. A daily job (tools/fetch-titles.mjs) saves one small file per world,
// read only when a page of that world is opened. Without it the page looks for a summary by itself, like any other item.

const BASE = 'https://raw.githubusercontent.com/goharian/shelf/data/titles/';
const files = new Map();

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 60)).slice(0, 6) : []);
const count = (v) => (Number.isInteger(v) && v > 0 && v < 100000 ? v : 0);

/** The file is public and may be from another version: only what is expected goes on. */
export const cleanDetails = (d) => ({
  about: text(d?.o, 900), genres: list(d?.g), minutes: count(d?.m), episodes: count(d?.e),
  trailer: /^[\w-]{6,15}$/.test(d?.y ?? '') ? d.y : '', by: list(d?.by), platforms: list(d?.on),
});

/** Resolves to the details of a title; empty ones when there is nothing. Never rejects. */
export async function titleDetails(world, id) {
  if (!files.has(world)) {
    files.set(world, fetch(`${BASE}${world}.json`, { signal: AbortSignal.timeout(12000) })
      .then((r) => (r.ok ? r.json() : null)).catch(() => { files.delete(world); return null; }));
  }
  const file = await files.get(world);
  return cleanDetails(file && Object.hasOwn(file, id) ? file[id] : null);
}
