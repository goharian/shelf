// Validation & normalization. Everything entering the store (localStorage, JSON import)
// passes through here, so the rest of the app can trust the shape of the data.

import { normalizeMedia, retiredPoster } from './media.js';
import { normalizeHours } from './time.js';
import { normalizeRelease } from './releases.js';
import { normalizeProgress } from './progress.js';
import { normalizeWorlds } from './franchises.js';
import { normalizeEdits } from './edits.js';
import { CATEGORY_MAP, STATUS_MAP, PRIORITY_MAP, SW_STATUSES, DEFAULT_STATUS, DEFAULT_PRIORITY } from './constants.js';

export const SCHEMA_VERSION = 1;
const SW_STATUS_IDS = new Set(SW_STATUSES.map((s) => s.id));
const MAX_SEASONS = 30;

export function uid(prefix = 'id') {
  const rnd = (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));
  return `${prefix}-${rnd}`;
}

const isoOrNull = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);
const str = (v, max = 5000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function normalizeRating(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 1 && n <= 10 ? n : null;
}

/** null = automatic lookup, 'none' = explicitly no poster, otherwise an http(s) image URL. */
export function normalizePoster(v) {
  if (v === 'none') return 'none';
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return /^https?:\/\/\S+$/i.test(s) && s.length <= 2000 && !retiredPoster(s) ? s : null;
}

const has = (map, key) => typeof key === 'string' && Object.hasOwn(map, key);

const edits = (raw) => { const e = normalizeEdits(raw.edits); return e && { edits: e }; }; // only when there is something to say

export function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = str(raw.title, 300);
  const category = has(CATEGORY_MAP, raw.category) && !CATEGORY_MAP[raw.category].special ? raw.category : null;
  if (!title || !category) return null;
  const now = new Date().toISOString();
  return {
    id: str(raw.id, 100) || uid('item'),
    title,
    category,
    status: has(STATUS_MAP, raw.status) ? raw.status : DEFAULT_STATUS,
    priority: has(PRIORITY_MAP, raw.priority) ? raw.priority : DEFAULT_PRIORITY,
    notes: str(raw.notes),
    rating: normalizeRating(raw.rating),
    progress: normalizeProgress(raw.progress, category),
    hours: normalizeHours(raw.hours), // how long it takes, if the user says so
    release: normalizeRelease(raw.release), // when it comes out, for things not released yet
    poster: normalizePoster(raw.poster),
    startedAt: isoOrNull(raw.startedAt),
    completedAt: isoOrNull(raw.completedAt),
    // What it was before it was completed, for taking the mark off.
    statusBefore: raw.status === 'completed' && raw.statusBefore !== 'completed' && has(STATUS_MAP, raw.statusBefore) ? raw.statusBefore : null,
    createdAt: str(raw.createdAt, 40) || now,
    updatedAt: str(raw.updatedAt, 40) || now,
    ...edits(raw),
  };
}

export function normalizeSwTitle(raw, fallbackOrder = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const title = str(raw.title, 300);
  if (!title) return null;
  const format = raw.format === 'series' ? 'series' : 'film';
  let seasons = Array.isArray(raw.seasons) ? raw.seasons.map(Boolean) : [];
  if (format === 'film') seasons = [Boolean(seasons[0])];
  seasons = seasons.slice(0, MAX_SEASONS);
  if (seasons.length === 0) seasons = [false];
  const released = /^\d{4}(-\d{2})?$/.test(raw.released) ? raw.released : String(new Date().getFullYear());
  const now = new Date().toISOString();
  return {
    id: str(raw.id, 100) || uid('sw'),
    title,
    format,
    animated: Boolean(raw.animated),
    released,
    order: Number.isFinite(raw.order) ? raw.order : fallbackOrder,
    status: SW_STATUS_IDS.has(raw.status) ? raw.status : 'unwatched',
    seasons,
    notes: str(raw.notes),
    poster: normalizePoster(raw.poster),
    startedAt: isoOrNull(raw.startedAt),
    completedAt: isoOrNull(raw.completedAt),
    createdAt: str(raw.createdAt, 40) || now,
    updatedAt: str(raw.updatedAt, 40) || now,
    ...edits(raw),
  };
}

/** Returns a clean state object, or null if `raw` isn't recognizable app data. */
export function normalizeState(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items) || !Array.isArray(raw.starWars)) return null;
  const seen = new Set();
  const dedupe = (x) => {
    if (!x) return false;
    if (seen.has(x.id)) x.id = uid('dup');
    seen.add(x.id);
    return true;
  };
  const items = raw.items.map(normalizeItem).filter(dedupe);
  const starWars = raw.starWars.map((t, i) => normalizeSwTitle(t, i)).filter(dedupe);
  return {
    version: SCHEMA_VERSION,
    items,
    starWars,
    media: normalizeMedia(raw.media, { items, starWars }), // posters and episode counts found online
    worlds: normalizeWorlds(raw.worlds), // franchises and optional lists the user turned on
    updatedAt: str(raw.updatedAt, 40) || new Date().toISOString(),
    // Sync metadata. `deleted` remembers removals (id → time) so another device doesn't bring them back;
    // `epoch` changes on reset/import, which replace the data everywhere instead of merging.
    deleted: normalizeDeleted(raw.deleted),
    epoch: str(raw.epoch, 100),
    epochAt: isoOrNull(raw.epochAt),
  };
}

const TOMBSTONE_TTL = 365 * 24 * 3600 * 1000;
function normalizeDeleted(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const cutoff = Date.now() - TOMBSTONE_TTL;
  for (const [id, at] of Object.entries(raw)) {
    const t = Date.parse(at);
    if (typeof at === 'string' && id.length <= 100 && Number.isFinite(t) && t > cutoff) out[id] = at;
  }
  return out;
}

export const MAX_SW_SEASONS = MAX_SEASONS;
