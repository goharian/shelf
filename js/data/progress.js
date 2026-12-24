// Progress inside a single item: a page in a book, an episode in a series, a percentage of a game.
// Stored on the item as `progress: { cur, total }` (total may be null when unknown) or null.
// Series may also carry `seasons`, the episode count of each season, when it adds up to the total.

export const PROGRESS_UNITS = {
  games:    { label: 'אחוז',  ask: 'כמה אחוזים סיימת?', short: '',       totalLabel: null,              step: 5,  fixedTotal: 100 },
  books:    { label: 'עמוד',  ask: 'באיזה עמוד עצרת?',   short: 'עמ׳ ',   totalLabel: 'מתוך כמה עמודים', step: 10 },
  tv:       { label: 'פרק',   ask: 'כמה פרקים ראית?',   short: 'פרק ',   totalLabel: 'מתוך כמה פרקים',  step: 1 },
  podcasts: { label: 'פרק',   ask: 'כמה פרקים שמעת?',   short: 'פרק ',   totalLabel: 'מתוך כמה פרקים',  step: 1 },
};

const MAX = 99999;
const int = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 ? Math.min(n, MAX) : null;
};

export function normalizeProgress(raw, category) {
  const unit = PROGRESS_UNITS[category];
  if (!unit || !raw || typeof raw !== 'object') return null;
  const total = unit.fixedTotal ?? (int(raw.total) || null);
  const cur = Math.min(int(raw.cur) ?? 0, total ?? MAX);
  if (cur === 0 && (total === null || unit.fixedTotal)) return null;
  const seasons = category === 'tv' && Array.isArray(raw.seasons) ? raw.seasons.slice(0, 100).map((n) => int(n) ?? 0) : null;
  return seasons?.length && seasons.reduce((a, b) => a + b, 0) === total ? { cur, total, seasons } : { cur, total };
}

/** Display view of an item's progress, or null when there is nothing to show. */
export function progressView(item) {
  const unit = PROGRESS_UNITS[item.category];
  const p = item.progress;
  if (!unit || !p) return null;
  const percent = p.total ? Math.min(100, Math.floor((p.cur / p.total) * 100)) : null;
  const text = unit.fixedTotal ? `${p.cur}%` : `${unit.short}${p.cur}${p.total ? `/${p.total}` : ''}`;
  let where = text;
  if (p.seasons?.length > 1 && p.cur > 0) {
    let ep = p.cur;
    let s = 0;
    while (s < p.seasons.length - 1 && ep > p.seasons[s]) { ep -= p.seasons[s]; s += 1; }
    where = `עונה ${s + 1} פרק ${ep}`;
  }
  return { ...p, percent, text, where, atEnd: Boolean(p.total) && p.cur >= p.total };
}
