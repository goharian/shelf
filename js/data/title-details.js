// What a franchise title's page tells about it. A daily job (tools/fetch-titles.mjs) saves one small file per world,
// read only when a page of that world is opened. Without it the page looks for a summary by itself, like any other item.

import { platformName } from './constants.js';

const BASE = 'https://raw.githubusercontent.com/goharian/shelf/data/titles/';
const files = new Map();

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const list = (v, max = 6) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 60)).slice(0, max) : []);
const count = (v) => (Number.isInteger(v) && v > 0 && v < 100000 ? v : 0);

const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v ?? '') ? v : '');
/** The file is public and may be from another version: only what is expected goes on. */
export const cleanDetails = (d) => ({
  released: date(d?.r), time: count(d?.h), about: text(d?.o, 900), genres: list(d?.g), minutes: count(d?.m), seasons: count(d?.s), episodes: count(d?.e),
  trailer: /^[\w-]{6,15}$/.test(d?.y ?? '') ? d.y : '', by: list(d?.by), platforms: list(d?.on, 50).map(platformName),
  // The Hebrew Wikipedia article the summary was taken from; noHebrew: the job looked and there is none.
  aboutUrl: /^https:\/\/he\.wikipedia\.org\/wiki\/[^\s"<>]+$/.test(d?.w ?? '') ? d.w.slice(0, 1000) : '', noHebrew: d?.w === 0,
  pages: count(d?.p), series: text(d?.in, 120), label: text(d?.l, 80), language: /^[a-z]{2,3}$/.test(d?.la ?? '') ? d.la : '', latest: date(d?.z), // books, albums and podcasts (facts.js)
});

/** The first one's details, with what it doesn't know taken from the second. */
export const mergeDetails = (a, b) => Object.fromEntries(Object.keys(a).map((k) => [k, (Array.isArray(a[k]) ? a[k].length : a[k]) ? a[k] : b[k]]));

/** The file of a world, null when there is none. Rejects when there is no answer. The world's page asks ahead, so its titles open complete. */
export function worldFile(world) {
  if (!files.has(world)) {
    files.set(world, fetch(`${BASE}${world}.json`, { signal: AbortSignal.timeout(12000) }).then((r) => {
      if (r.ok) return r.json();
      if (r.status === 404) return null;
      throw new Error(`HTTP ${r.status}`);
    }).catch((err) => { files.delete(world); throw err; }));
  }
  return files.get(world);
}

/** Resolves to the details of a title; empty ones when there is nothing. Rejects when there is no answer. */
export async function titleDetails(world, id) {
  const file = await worldFile(world);
  return cleanDetails(file && Object.hasOwn(file, id) ? file[id] : null);
}
