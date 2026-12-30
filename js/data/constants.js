// Domain constants — the single source of truth for categories, statuses and priorities.
// Data is stored with stable English ids; Hebrew labels live only here.

/** `optional`: a list that is not shown until the user adds it (see isListOn in franchises.js). */
export const CATEGORIES = [
  { id: 'games',       label: 'משחקים',        singular: 'משחק',    icon: 'gamepad',    color: '#7fd68c' },
  { id: 'books',       label: 'ספרים',         singular: 'ספר',     icon: 'book',       color: '#f4a261' },
  { id: 'movies',      label: 'סרטים',         singular: 'סרט',     icon: 'film',       color: '#ef6b73' },
  { id: 'tv',          label: 'סדרות',         singular: 'סדרה', feminine: true,    icon: 'tv',         color: '#60a5fa' },
  { id: 'podcasts',    label: 'פודקאסטים',     singular: 'פודקאסט', icon: 'mic',        color: '#2dd4bf', optional: true },
  { id: 'albums',      label: 'אלבומים',       singular: 'אלבום',   icon: 'disc',       color: '#e879f9', optional: true },
  { id: 'starwars',    label: 'מלחמת הכוכבים', singular: 'כותר',    icon: 'sparkle',    color: '#fcd34d', special: true },
];

/** Categories managed as generic items (Star Wars has its own checklist model). */
export const ITEM_CATEGORIES = CATEGORIES.filter((c) => !c.special);
export const OPTIONAL_CATEGORIES = CATEGORIES.filter((c) => c.optional);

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
/** "To watch" is said differently of a game or a book; the saved id is the same. */
const TO_WATCH = { games: 'לשחק', books: 'לקרוא', podcasts: 'להאזין', albums: 'להאזין' };
export const statusLabel = (status, category) => (status === 'to_watch' && Object.hasOwn(TO_WATCH, category) ? TO_WATCH[category] : STATUS_MAP[status].label);
export const STATUS_ORDER = Object.fromEntries(STATUSES.map((s, i) => [s.id, i]));

/** IGDB's short names that people don't use, in full. The clear ones (PC, PS5, Switch) stay as they are. */
const PLATFORMS = {
  XONE: 'Xbox One', X360: 'Xbox 360', XBOX: 'Xbox', 'Series X|S': 'Xbox Series X|S', WiiU: 'Wii U', NGC: 'GameCube', N64: 'Nintendo 64', NDS: 'Nintendo DS', '3DS': 'Nintendo 3DS', 'New 3DS': 'New Nintendo 3DS',
  GBA: 'Game Boy Advance', GBC: 'Game Boy Color', SFAM: 'Super Famicom', famicom: 'Famicom', fds: 'Famicom Disk System', '64DD': 'Nintendo 64DD', DC: 'Dreamcast', SMS: 'Master System',
  Vita: 'PS Vita', 'Win Phone': 'Windows Phone', blackberry: 'BlackBerry', browser: 'דפדפן',
};
export const platformName = (p) => (Object.hasOwn(PLATFORMS, p) ? PLATFORMS[p] : p);
