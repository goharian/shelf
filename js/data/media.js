// What was found online for the items: automatic poster links and series episode counts.
// Part of the saved data (`state.media`), so it is synced and backed up instead of being fetched again.
//   posters: { [posterKey]: { u: url | null, t: time } }          u = null: looked up, nothing found
//   shows:   { [showKey]: { name, year, season, total, seasons, t } | { miss: true, t } }
// Pure functions, no I/O.

const MISS_RETRY_MS = 3 * 24 * 60 * 60 * 1000; // look again for things that weren't found after 3 days

const lower = (s) => String(s ?? '').trim().toLowerCase();
export const posterKey = ({ category, title, format }) => `${category}|${format ?? ''}|${lower(title)}`;
export const showKey = lower;

const count = (n) => (Number.isInteger(n) && n >= 0 && n <= 99999 ? n : null);
const NORMALIZE = {
  posters(raw) {
    const u = typeof raw.u === 'string' && raw.u.length <= 2000 && /^https?:\/\/\S+$/i.test(raw.u) ? raw.u : null;
    return { u, t: raw.t };
  },
  shows(raw) {
    const total = count(raw.total);
    if (raw.miss || !total) return { miss: true, t: raw.t };
    const seasons = Array.isArray(raw.seasons) ? raw.seasons.slice(0, 100).map((n) => count(n) ?? 0) : null;
    return { name: String(raw.name ?? '').slice(0, 300), year: String(raw.year ?? '').slice(0, 4), season: count(raw.season), total, seasons, t: raw.t };
  },
};
const isMiss = (kind, e) => (kind === 'posters' ? !e.u : Boolean(e.miss));

export function normalizeEntry(kind, raw) {
  return raw && typeof raw === 'object' && Number.isFinite(raw.t) ? NORMALIZE[kind](raw) : null;
}

/** Clean copy that keeps only entries belonging to an existing item (keys sorted, so it compares stably). */
export function normalizeMedia(raw, { items, starWars }) {
  const wanted = {
    posters: new Set([...items, ...starWars.map((t) => ({ ...t, category: 'starwars' }))].map(posterKey)),
    shows: new Set(items.filter((i) => i.category === 'tv').map((i) => showKey(i.title))),
  };
  const out = { posters: {}, shows: {} };
  for (const kind of ['posters', 'shows']) {
    for (const key of [...wanted[kind]].sort()) {
      const entry = Object.hasOwn(raw?.[kind] ?? {}, key) ? normalizeEntry(kind, raw[kind][key]) : null;
      if (entry) out[kind][key] = entry;
    }
  }
  return out;
}

/** Same result whichever side is called local: a find beats a miss, then the newer one wins. */
function better(kind, a, b) {
  if (!a || !b) return a ?? b;
  if (isMiss(kind, a) !== isMiss(kind, b)) return isMiss(kind, a) ? b : a;
  if (a.t !== b.t) return a.t > b.t ? a : b;
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
}

export function mergeMedia(a, b) {
  const out = {};
  for (const kind of ['posters', 'shows']) {
    out[kind] = { ...a?.[kind] };
    for (const [key, entry] of Object.entries(b?.[kind] ?? {})) out[kind][key] = better(kind, out[kind][key], entry);
  }
  return out;
}

/** The saved entry, or undefined when it has to be looked up. */
export function readMedia(media, kind, key) {
  const e = Object.hasOwn(media?.[kind] ?? {}, key) ? media[kind][key] : undefined;
  return e && isMiss(kind, e) && Date.now() - e.t > MISS_RETRY_MS ? undefined : e;
}
