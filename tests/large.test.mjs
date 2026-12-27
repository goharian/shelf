// Very large lists: what fits in the shared copy, and what happens when something does not.
import { randomUUID } from 'node:crypto';
import { ok } from './ok.mjs';
import { createCloud } from '../js/data/cloud.js';
import { pack, unpack } from '../js/data/pack.js';
import { createLocalStorageAdapter } from '../js/data/storage.js';

const LIMIT = 1048576;
const words = (n) => Array.from({ length: n }, () => randomUUID()).join(' '); // hardly compresses
const hebrew = 'מסע ארוך בעולם רחוק '.repeat(60000);
{
  ok('a short text stays as it is', await pack('{"a":1}') === '{"a":1}' && await unpack('{"a":1}') === '{"a":1}');
  const p = await pack(hebrew);
  ok('a long one is compressed, fits and comes back the same', Buffer.byteLength(hebrew) > LIMIT && Buffer.byteLength(p) < LIMIT && await unpack(p) === hebrew);
  ok('one that cannot fit is refused', await pack(words(60000)) === null);
}
{
  const docs = new Map(); let sets = 0;
  const snap = (k) => ({ exists: () => docs.has(k), data: () => docs.get(k) });
  const cloud = createCloud({}, async () => ({ initializeApp: () => ({}), getAuth: () => ({}), getFirestore: () => ({}), doc: (_d, ...p) => p.join('/'),
    runTransaction: async (_d, fn) => { const w = new Map(); await fn({ get: async (k) => snap(k), set: (k, v) => w.set(k, v) }); w.forEach((v, k) => { if (Buffer.byteLength(JSON.stringify(v)) > LIMIT) throw new Error('Firestore refuses it'); docs.set(k, v); sets += 1; }); } }));
  const read = async () => { let s; await cloud.transact('u', (x) => { s = x; return null; }); return s; };
  const big = { items: [{ notes: hebrew }], media: { posters: { a: hebrew } } };
  await cloud.transact('u', () => big);
  ok('a list over the limit is saved and read back the same', JSON.stringify(await read()) === JSON.stringify(big));
  sets = 0; await cloud.transact('u', () => big); ok('and is not written again when nothing changed', sets === 0);
  await cloud.transact('u', () => ({ items: ['new'], media: { posters: { a: words(60000) } } }));
  const s = await read(); ok('found data that does not fit does not hold back the list', s.items[0] === 'new' && s.media.posters.a === hebrew);
  let e; await cloud.transact('u', () => ({ items: [words(60000)], media: {} })).catch((x) => { e = x; });
  ok('a list that does not fit is reported and the shared copy stays', e?.code === 'list-too-large' && (await read()).items[0] === 'new');
}
{
  let room = 1000; let saved = '';
  globalThis.localStorage = { getItem: () => saved, setItem: (_k, v) => { if (v.length > room) throw new Error('QuotaExceededError'); saved = v; } };
  const log = console.error; console.error = () => {};
  const a = createLocalStorageAdapter('t'); const state = { items: ['mine'], media: { posters: { p: 'x'.repeat(300) }, about: { p: 'x'.repeat(2000) } } };
  ok('full browser storage: the list and posters are kept', a.save(state) && a.load().items[0] === 'mine' && a.load().media.posters.p && !a.load().media.about);
  room = 100; ok('fuller: the list alone', a.save(state) && a.load().items[0] === 'mine');
  room = 10; ok('full: says it was not saved', a.save(state) === false); console.error = log;
}
