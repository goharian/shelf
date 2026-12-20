// Domain constants — the single source of truth for categories, statuses and priorities.
// Data is stored with stable English ids; Hebrew labels live only here.

export const CATEGORIES = [
  { id: 'games',       label: 'משחקים',        singular: 'משחק',    icon: 'gamepad',    color: '#a78bfa' },
  { id: 'books',       label: 'ספרים',         singular: 'ספר',     icon: 'book',       color: '#f4a261' },
  { id: 'movies',      label: 'סרטים',         singular: 'סרט',     icon: 'film',       color: '#ef6b73' },
  { id: 'tv',          label: 'סדרות',         singular: 'סדרה',    icon: 'tv',         color: '#60a5fa' },
  { id: 'podcasts',    label: 'פודקאסטים',     singular: 'פודקאסט', icon: 'mic',        color: '#2dd4bf' },
  { id: 'albums',      label: 'אלבומים',       singular: 'אלבום',   icon: 'disc',       color: '#e879f9' },
  { id: 'experiences', label: 'חוויות',        singular: 'חוויה',   icon: 'ticket',     color: '#a3e635' },
  { id: 'starwars',    label: 'מלחמת הכוכבים', singular: 'כותר',    icon: 'sparkle',    color: '#fcd34d', special: true },
];

/** Categories managed as generic items (Star Wars has its own checklist model). */
export const ITEM_CATEGORIES = CATEGORIES.filter((c) => !c.special);

export const STATUSES = [
  { id: 'in_progress', label: 'בתהליך', icon: 'play',      color: '#fbbf24' },
  { id: 'to_watch',    label: 'לצפייה', icon: 'eye',       color: '#38bdf8' },
  { id: 'planned',     label: 'בתכנון', icon: 'bookmark',  color: '#cbd5e1' },
  { id: 'considering', label: 'לשקול',  icon: 'help',      color: '#c084fc' },
  { id: 'future',      label: 'עתידי',  icon: 'hourglass', color: '#a8a29e' },
  { id: 'completed',   label: 'הושלם',  icon: 'checkCircle', color: '#34d399' },
  { id: 'abandoned',   label: 'ננטש',   icon: 'ban',       color: '#f87171' },
];

export const PRIORITIES = [
  { id: 'high',   label: 'גבוהה',  rank: 3, color: '#fb7185' },
  { id: 'medium', label: 'בינונית', rank: 2, color: '#fbbf24' },
  { id: 'low',    label: 'נמוכה',  rank: 1, color: '#94a3b8' },
];

export const SW_STATUSES = [
  { id: 'unwatched', label: 'לא נצפה' },
  { id: 'watching',  label: 'צופה עכשיו' },
  { id: 'watched',   label: 'נצפה' },
];

export const DEFAULT_STATUS = 'planned';
export const DEFAULT_PRIORITY = 'medium';

export const MARVEL_URL = 'https://marvelwatchlist.com/';

const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
export const CATEGORY_MAP = byId(CATEGORIES);
export const STATUS_MAP = byId(STATUSES);
export const PRIORITY_MAP = byId(PRIORITIES);
export const STATUS_ORDER = Object.fromEntries(STATUSES.map((s, i) => [s.id, i]));
