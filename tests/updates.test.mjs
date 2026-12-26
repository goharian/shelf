// The service worker's check for a new deploy, against a pretend GitHub Pages.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const SCOPE = 'https://example.com/shelf/';
const source = await readFile(new URL('../sw.js', import.meta.url), 'utf8');
const T0 = Date.parse('2026-12-20T10:00:00Z');
const T1 = Date.parse('2026-12-26T21:04:04Z');

/** `server` and `saved`: { path: [text, time] }. Returns what is saved after a check, and the messages to pages. */
async function run(server, saved, { install = false } = {}) {
  const abs = (u) => new URL(typeof u === 'string' ? u : u.url, SCOPE).href;
  const res = ([text, time]) => new Response(text, { headers: { 'last-modified': new Date(time).toUTCString() } });
  const store = new Map(Object.entries(saved).map(([k, v]) => [abs(k), res(v)]));
  const cache = {
    match: async (u) => store.get(abs(u))?.clone(),
    put: async (u, r) => { store.set(abs(u), r); },
    delete: async (u) => store.delete(abs(u)),
    keys: async () => [...store.keys()].map((url) => ({ url })),
  };
  const handlers = {};
  const messages = [];
  const self = {
    location: new URL(SCOPE), registration: { scope: SCOPE }, navigator: { onLine: true }, skipWaiting: async () => {},
    clients: { claim: async () => {}, matchAll: async () => [{ postMessage: (m) => messages.push(m.type) }] },
    addEventListener: (type, fn) => { handlers[type] = fn; },
  };
  const files = Object.fromEntries(Object.entries(server).map(([k, v]) => [abs(k), v]));
  vm.runInNewContext(source, {
    self, URL, Set, Response, Headers, console, setTimeout,
    Request: class { constructor(url) { this.url = abs(url); } },
    caches: { open: async () => cache, keys: async () => ['shelf-shell-v2'], delete: async () => true },
    fetch: async (r) => (files[abs(r)] ? res(files[abs(r)]) : new Response('', { status: 404 })),
  });
  let reply = null;
  await new Promise((resolve, reject) => {
    const waitUntil = (p) => p.then(resolve, reject);
    if (install) handlers.install({ waitUntil });
    else handlers.message({ data: { type: 'check' }, ports: [{ postMessage: (m) => { reply = m; } }], waitUntil });
  });
  const now = {};
  for (const [k, r] of store) now[k.slice(SCOPE.length) || './'] = await r.clone().text();
  return { now, messages, reply, cacheControl: [...store.values()].map((r) => r.headers.get('cache-control')) };
}

const OLD = { './': ['page 1', T0], 'js/a.js': ['a1', T0], 'js/b.js': ['b1', T0] };

test('a deploy whose files were written over a few seconds replaces the saved copy', async () => {
  const { now, messages, reply } = await run({ './': ['page 1', T1], 'js/a.js': ['a2', T1], 'js/b.js': ['b2', T1 + 2000] }, OLD);
  assert.deepEqual(now, { './': 'page 1', 'js/a.js': 'a2', 'js/b.js': 'b2' });
  assert.deepEqual(messages, ['updated']);
  assert.equal(reply.ok, true);
});

test('halfway through a deploy the old set stays whole', async () => {
  const { now, messages, reply } = await run({ './': ['page 2', T1], 'js/a.js': ['a2', T1], 'js/b.js': ['b1', T0] }, OLD);
  assert.deepEqual(now, { './': 'page 1', 'js/a.js': 'a1', 'js/b.js': 'b1' });
  assert.deepEqual(messages, []);
  assert.equal(reply.ok, false);
});

test('a saved copy with small time differences counts as up to date', async () => {
  const same = { './': ['page 2', T1], 'js/a.js': ['a2', T1 + 2000] };
  const { messages, reply } = await run(same, same);
  assert.deepEqual(messages, []);
  assert.equal(reply.ok, true);
});

test('the browser asks the worker for every file, also right after an update', async () => {
  const { cacheControl } = await run({ './': ['page 2', T1], 'js/a.js': ['a2', T1], 'js/b.js': ['b2', T1] }, OLD);
  assert.deepEqual(cacheControl, ['no-cache', 'no-cache', 'no-cache']);
});

test('a file that is new in the deploy is saved too', async () => {
  const page = '<link rel="modulepreload" href="js/a.js"><link rel="modulepreload" href="js/new.js">';
  const { now, messages } = await run({ './': [page, T1], 'js/a.js': ['a2', T1], 'js/b.js': ['b2', T1], 'js/new.js': ['n1', T1] }, OLD);
  assert.deepEqual(now, { './': page, 'js/a.js': 'a2', 'js/b.js': 'b2', 'js/new.js': 'n1' });
  assert.deepEqual(messages, ['updated']);
});

test('a file that is gone from the site is dropped', async () => {
  const { now } = await run({ './': ['page 2', T1], 'js/a.js': ['a2', T1] }, OLD);
  assert.deepEqual(now, { './': 'page 2', 'js/a.js': 'a2' });
});

test('installing a new worker brings an old saved copy up to date', async () => {
  const { now, messages } = await run({ './': ['page 2', T1], 'js/a.js': ['a2', T1], 'js/b.js': ['b2', T1 + 2000] }, OLD, { install: true });
  assert.equal(now['js/a.js'], 'a2');
  assert.equal(now['js/b.js'], 'b2');
  assert.deepEqual(messages, ['updated']);
});
