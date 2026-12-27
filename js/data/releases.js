// Upcoming films, series and games. A daily job (tools/fetch-releases.mjs) puts them in one public file;
// the app reads that file once a day and keeps a copy in this browser. The list itself
// is not part of the saved data. What is saved is the release date of items the user is waiting for:
//   item.release = { id, date: 'YYYY-MM-DD', precision: 'day' | 'month' | 'quarter' | 'year' | 'none' }   (id '' = typed by hand)
//   'none': announced without any date; its date is 9999-12-31, so it sorts last

import { parseSeriesTitle } from './episodes.js';
import { showKey } from './media.js';

const URL_ = 'https://raw.githubusercontent.com/goharian/shelf/data/releases.json';
const CACHE_KEY = 'shelf.releases.v3';
/** The file changes once a day, so it is read once a day (by the local calendar). */
const readToday = (time) => new Date(time).toDateString() === new Date().toDateString();
export const RELEASE_TYPES = ['movies', 'tv', 'games'];
const PRECISIONS = new Set(['day', 'month', 'quarter', 'year', 'none']);

const isDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
const https = (u) => (typeof u === 'string' && /^https:\/\/[^\s"<>]+$/i.test(u) && u.length <= 2000 ? u : null);
const text = (v) => String(v ?? '').trim().slice(0, 300);

export function normalizeRelease(raw) {
  if (!raw || typeof raw !== 'object' || !isDate(raw.date)) return null;
  return { id: text(raw.id).slice(0, 100), date: raw.date, precision: PRECISIONS.has(raw.precision) ? raw.precision : 'day' };
}

function normalizeEntry(raw) {
  const release = normalizeRelease(raw);
  const title = text(raw?.title);
  if (!release?.id || !title || !RELEASE_TYPES.includes(raw.type)) return null;
  return {
    ...release, type: raw.type, title, original: text(raw.original) || title, rank: Number(raw.rank) || 999, top: raw.top ?? raw.rank <= 40,
    season: Number.isInteger(raw.season) ? raw.season : null, poster: https(raw.poster), url: https(raw.url),
    platforms: Array.isArray(raw.platforms) ? raw.platforms.slice(0, 6).map(text) : [],
  };
}

// ---------- Dates ----------
const DAY = 864e5;
const utc = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
/** Whole days from today (local calendar) to a date: 0 = today, negative = past. */
export function daysUntil(iso) {
  const n = new Date();
  return Math.round((utc(iso) - Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())) / DAY);
}
export const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
export const monthName = (iso) => MONTHS[+iso.slice(5, 7) - 1];

export function dateLabel({ date, precision }) {
  const year = date.slice(0, 4);
  if (precision === 'none') return 'בלי תאריך';
  if (precision === 'year') return year;
  if (precision === 'quarter') return `רבעון ${Math.ceil(+date.slice(5, 7) / 3)}, ${year}`;
  if (precision === 'month') return `${monthName(date)} ${year}`;
  return `${+date.slice(8, 10)} ב${monthName(date)}${year === String(new Date().getFullYear()) ? '' : ` ${year}`}`;
}

/** "tomorrow", "in 5 days"… or '' when only a rough date is known. */
export function countdown({ date, precision }) {
  if (precision !== 'day') return '';
  const n = daysUntil(date);
  if (n < 0) return 'יצא';
  if (n < 3) return ['היום', 'מחר', 'מחרתיים'][n];
  if (n <= 60) return `בעוד ${n} ימים`;
  return n < 700 ? `בעוד כ-${Math.round(n / 30.4)} חודשים` : `בעוד כ-${Math.round(n / 182.5) / 2} שנים`;
}

export const isOut = (release) => daysUntil(release.date) <= (release.precision === 'day' ? 0 : -1);

// ---------- Matching with the backlog ----------
const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/\([^)]*\)/g, ' ').replace(/&/g, 'and').replace(/['’׳]/g, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const nameKey = (title, type) => plain(type === 'tv' ? parseSeriesTitle(title).name : title).replace(/^star wars (?=.)/, '');

/** Latin names are kept as they are (posters and episode lookups need them), other scripts use the shown title. */
const latin = (s) => /[a-z]/i.test(s);
export function itemTitle(r) {
  const name = latin(r.original) ? r.original : r.title;
  return r.type === 'tv' && r.season > 1 ? `${name} – Season ${r.season}` : name;
}

function backlogIndex(state) {
  const index = new Map();
  const add = (type, title, entry) => {
    const key = `${type}|${nameKey(title, type)}`;
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(entry);
  };
  for (const item of state.items) if (RELEASE_TYPES.includes(item.category)) add(item.category, item.title, { item, season: item.category === 'tv' ? parseSeriesTitle(item.title).season : null });
  for (const t of state.starWars) add(t.format === 'series' ? 'tv' : 'movies', t.title, { sw: t, season: null });
  return index;
}

/**
 * How a release relates to the backlog: null, or
 *   { item }        this very thing is in the backlog
 *   { known: true } a new season of a series that is in the backlog
 */
function match(index, r) {
  const found = [r.original, r.title].flatMap((t) => index.get(`${r.type}|${nameKey(t, r.type)}`) ?? [])
    .filter((e) => e.item?.status !== 'abandoned');
  if (r.type !== 'tv') return found[0]?.item ? { item: found[0].item } : null;
  const exact = found.find((e) => e.item && (e.season === r.season || (e.season === null && (r.season === 1 || e.item.status === 'future'))));
  if (exact) return { item: exact.item };
  return found.length && r.season > 1 ? { known: true } : null;
}

const NEWS_DAYS = 60; // how long a season that came out is still news
/**
 * A new season of a series in the backlog, from the public list or from the weekly TVmaze check.
 * Map of item id (or Star Wars title id) → { season, release }
 */
export function seasonNews(state, list) {
  const listed = new Map();
  for (const r of list) {
    if (r.type !== 'tv' || !(r.season > 1)) continue;
    for (const key of new Set([nameKey(r.original, 'tv'), nameKey(r.title, 'tv')])) listed.set(key, [...(listed.get(key) ?? []), { season: r.season, release: { id: r.id, date: r.date, precision: r.precision } }]);
  }
  const news = new Map();
  const series = [...state.items.filter((i) => i.category === 'tv' && i.status !== 'abandoned'), ...state.starWars.filter((t) => t.format === 'series')];
  for (const i of series) {
    const own = parseSeriesTitle(i.title).season ?? 1; // "Ted Lasso – Season 4" is itself season 4
    const next = state.media?.shows?.[showKey(i.title)]?.next;
    const found = [...(next ? [{ season: next.s, release: { id: `tvmaze-${next.id}-s${next.s}`, date: next.d, precision: 'day' } }] : []), ...(listed.get(nameKey(i.title, 'tv')) ?? [])]
      .filter((n) => n.season > own && daysUntil(n.release.date) >= -NEWS_DAYS)
      .sort((a, b) => (b.release.precision === 'day') - (a.release.precision === 'day') || a.release.date.localeCompare(b.release.date));
    if (found.length) news.set(i.id, found[0]);
  }
  return news;
}

const waiting = (item) => item.status === 'future' && item.release;
export const waitingCount = (state) => state.items.filter((i) => waiting(i) && !isOut(i.release)).length;

/**
 * Everything the page shows, linked with the backlog.
 *   mine: what the user waits for, soonest first · out: waited for and already released · all: the public list
 * Entries: { key, type, title, sub, release, poster, url, item?, known?, rank }
 */
export function buildSoon(state, list) {
  const index = backlogIndex(state);
  const byId = new Map(state.items.filter((i) => i.release?.id).map((i) => [i.release.id, i]));
  const all = list.filter((r) => !isOut(r) || daysUntil(r.date) === 0).map((r) => {
    const m = byId.has(r.id) ? { item: byId.get(r.id) } : match(index, r);
    return {
      key: r.id, type: r.type, title: r.title, rank: r.rank, top: r.top, poster: r.poster, url: r.url, item: m?.item ?? null, known: Boolean(m?.known), source: r,
      release: m?.item && waiting(m.item) ? m.item.release : r,
      sub: [r.type === 'tv' ? (r.season > 1 ? `עונה ${r.season}` : 'סדרה חדשה') : '', r.original !== r.title && latin(r.original) ? r.original : '', r.type === 'games' ? r.platforms.slice(0, 3).join(' · ') : ''].filter(Boolean),
    };
  });
  const listed = new Set(all.map((e) => e.item?.id).filter(Boolean));
  const own = (item) => ({ key: item.id, type: item.category, title: item.title, rank: 0, poster: item.poster, url: null, item, known: false, source: null, release: item.release, sub: [] });
  const waited = state.items.filter(waiting);
  const out = waited.filter((i) => isOut(i.release)).map(own);
  const outIds = new Set(out.map((e) => e.item.id));
  const relevant = (e) => e.known || (e.item && !['completed', 'abandoned'].includes(e.item.status) && !outIds.has(e.item.id));
  // New seasons that are not on the public list, for series that were started or finished.
  const seasonKey = (title, season) => `${nameKey(title, 'tv')}|${season}`;
  const shown = new Set(all.filter((e) => e.type === 'tv').flatMap((e) => [seasonKey(e.source.original, e.source.season), seasonKey(e.source.title, e.source.season)]));
  const seasons = [];
  for (const [id, n] of seasonNews(state, [])) {
    const item = state.items.find((i) => i.id === id && ['in_progress', 'completed'].includes(i.status)) ?? state.starWars.find((t) => t.id === id);
    if (!item || daysUntil(n.release.date) < 0) continue;
    const title = parseSeriesTitle(item.title).name;
    const key = seasonKey(title, n.season);
    if (shown.has(key) || match(index, { type: 'tv', original: title, title, season: n.season })?.item) continue;
    shown.add(key);
    seasons.push({ key: n.release.id, type: 'tv', title, rank: 0, poster: item.poster?.startsWith('http') ? item.poster : null, url: null, item: null, known: true, release: n.release, sub: [`עונה ${n.season}`], source: { ...n.release, type: 'tv', title, original: title, season: n.season, platforms: [], poster: null } });
  }
  const mine = [...all.filter(relevant), ...seasons, ...waited.filter((i) => !listed.has(i.id) && !outIds.has(i.id)).map(own)].sort(byDate);
  return { all, mine, out };
}
export const byDate = (a, b) => a.release.date.localeCompare(b.release.date) || a.rank - b.rank;

/** The backlog item to create for a release. */
export const toItem = (r) => ({
  title: itemTitle(r), category: r.type, status: 'future', poster: r.poster, release: { id: r.id, date: r.date, precision: r.precision },
});

// ---------- Loading ----------
export function createReleases(store) {
  let data = { items: [], updated: null, checked: 0 };
  let status = 'loading'; // loading | ready | error
  const listeners = new Set();
  const read = (raw) => ({ items: raw.items.map(normalizeEntry).filter(Boolean), updated: raw.updated ?? null, checked: Number(raw.checked) || 0 });
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (Array.isArray(saved?.items)) { data = read(saved); status = 'ready'; }
  } catch { /* no usable copy */ }

  /** Items marked "future" get their release date, and follow it when it moves. Dates typed by hand stay. */
  function linkDates() {
    const state = store.getState();
    const index = backlogIndex(state);
    const byId = new Map(data.items.map((r) => [r.id, r]));
    const byItem = new Map();
    for (const r of [...data.items].sort((a, b) => a.date.localeCompare(b.date))) {
      const id = match(index, r)?.item?.id;
      if (id && !byItem.has(id)) byItem.set(id, r);
    }
    for (const item of state.items) {
      if (item.status !== 'future' || (item.release && !item.release.id)) continue;
      const r = byId.get(item.release?.id) ?? byItem.get(item.id);
      if (!r || (item.release?.id === r.id && item.release.date === r.date && item.release.precision === r.precision)) continue;
      store.linkRelease(item.id, { id: r.id, date: r.date, precision: r.precision });
    }
  }

  async function refresh({ force = false } = {}) {
    if (!force && status === 'ready' && readToday(data.checked)) return;
    try {
      const res = await fetch(URL_, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      if (!Array.isArray(raw?.items)) throw new Error('unexpected file');
      data = read({ ...raw, checked: Date.now() });
      status = 'ready';
      for (const old of ['v1', 'v2']) localStorage.removeItem(`shelf.releases.${old}`);
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* shown, just not kept */ }
      linkDates();
    } catch {
      if (status !== 'ready') status = 'error';
    }
    listeners.forEach((fn) => fn());
  }

  return {
    list: () => data.items,
    info: () => ({ status, updated: data.updated }),
    refresh,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
