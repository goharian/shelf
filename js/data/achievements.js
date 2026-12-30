// Achievements, levels and ranks — all derived from the data (nothing extra is stored), so they work
// across devices and after a backup import. Unlock dates come from the completion timestamps.

import { CATEGORIES, ITEM_CATEGORIES } from './constants.js';
import { listItems, swSection, swTitles, overallStats } from './selectors.js';
import { FRANCHISES, isListOn, isWorldOn, worldTitles } from './franchises.js';

export const TIERS = {
  bronze:    { label: 'ארד',  points: 10,  color: '#d08a4e' },
  silver:    { label: 'כסף',  points: 25,  color: '#c9d3df' },
  gold:      { label: 'זהב',  points: 50,  color: '#f2c14e' },
  legendary: { label: 'אגדי', points: 100, color: '#c48cff' },
};
export const TIER_ORDER = ['bronze', 'silver', 'gold', 'legendary'];

export const SECTIONS = [
  { id: 'journey', label: 'המסע', sub: 'כל השלמה מקרבת אותך לאגדה' },
  { id: 'worlds', label: 'אדוני העולמות', sub: 'גביע לכל עולם' },
  { id: 'galaxy', label: 'גלקסיה רחוקה', sub: 'מסלול הג׳דיי' },
  { id: 'special', label: 'הישגים מיוחדים', sub: 'חלקם סודיים' },
];

export const RANKS = [
  { min: 0, name: 'טירון' },
  { min: 10, name: 'מתלמד' },
  { min: 60, name: 'הרפתקן' },
  { min: 150, name: 'אביר' },
  { min: 300, name: 'גיבור' },
  { min: 550, name: 'אגדה' },
  { min: 900, name: 'מיתוס' },
];

/** One level per five completions, starting at level 1. */
export const levelOf = (completed) => Math.floor(completed / 5) + 1;
export const level = (state) => levelOf(overallStats(state).completed);

// ---------- helpers ----------
const sorted = (list) => list.map((x) => x.completedAt).filter(Boolean).sort();
const doneItems = (state, cat) => state.items.filter((i) => i.status === 'completed' && (!cat || i.category === cat));
const watched = (state) => state.starWars.filter((t) => t.status === 'watched');
const allDone = (state) => [...doneItems(state), ...watched(state)];
const catLabel = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.label]));

/** Unlock date = the moment the goal-th event happened. */
const nth = (dates, n) => (dates.length >= n ? dates[n - 1] : null);

function countAch(id, section, tier, name, desc, goal, list, extra = {}) {
  return { id, section, tier, name, desc, goal, eval: (s) => { const l = list(s); return { progress: l.length, at: nth(sorted(l), goal) }; }, ...extra };
}

/** "Finish everything in this set" — the set may be empty, in which case the achievement is hidden. */
function setAch(id, section, tier, name, desc, pick, isDone, extra = {}) {
  return {
    id, section, tier, name, desc,
    goal: (s) => pick(s).length,
    hidden: (s) => pick(s).length === 0,
    ...extra,
    eval: (s) => {
      const set = pick(s);
      const done = set.filter(isDone);
      const at = done.length === set.length && set.length ? sorted(done).pop() ?? null : null;
      return { progress: done.length, at };
    },
  };
}

const WORLD_ACH = {
  games: ['שחקן מספר 1', 'סיימת 3 משחקים', 3],
  books: ['תולעת ספרים', 'קראת 3 ספרים', 3],
  movies: ['ערב סרט', 'ראית 3 סרטים', 3],
  tv: ['מלך הבינג׳', 'סיימת 3 סדרות', 3],
  podcasts: ['על התדר', 'שמעת 2 פודקאסטים', 2],
  albums: ['צד א׳, צד ב׳', 'האזנת ל־3 אלבומים', 3],
};

const itemDone = (i) => i.status === 'completed';
const swDone = (t) => t.status === 'watched';

const isDone = (x) => itemDone(x) || swDone(x);
const ENDGAME_MIN = 25;
const TOUR = ITEM_CATEGORIES.filter((c) => !c.optional);
const backlog = (s) => [...listItems(s).filter((i) => i.status !== 'abandoned'), ...swTitles(s)];

export const ACHIEVEMENTS = [
  // ---- The journey ----
  countAch('first', 'journey', 'bronze', 'הצעד הראשון', 'השלמת את הפריט הראשון שלך', 1, allDone),
  countAch('ten', 'journey', 'silver', 'הרפתקן', '10 השלמות', 10, allDone),
  countAch('twentyfive', 'journey', 'gold', 'גיבור הממלכה', '25 השלמות', 25, allDone),
  countAch('fifty', 'journey', 'legendary', 'אגדה חיה', '50 השלמות', 50, allDone),
  {
    id: 'tour', section: 'journey', tier: 'gold', name: 'מסע בין עולמות', desc: 'השלמה אחת לפחות בכל אחת מארבע הרשימות: משחקים, ספרים, סרטים וסדרות', goal: TOUR.length,
    eval: (s) => {
      const firsts = TOUR.map((c) => sorted(doneItems(s, c.id))[0]).filter(Boolean);
      return { progress: firsts.length, at: firsts.length === TOUR.length ? firsts.sort().pop() : null };
    },
  },
  // Finishing the only item in a new list is not the end of the game.
  setAch('endgame', 'journey', 'legendary', 'סוף המשחק', `השלמת את כל הבקלוג. כל פריט, כל עולם, ולפחות ${ENDGAME_MIN} השלמות.`,
    (s) => backlog(s), isDone, { goal: (s) => Math.max(ENDGAME_MIN, backlog(s).length), hidden: () => false }),

  // ---- One per world ----
  ...ITEM_CATEGORIES.map((c) => {
    const [name, desc, goal] = WORLD_ACH[c.id];
    return countAch(`world-${c.id}`, 'worlds', 'silver', name, desc, goal, (s) => doneItems(s, c.id), { world: c.id });
  }),

  // ---- Star Wars ----
  countAch('padawan', 'galaxy', 'bronze', 'פדאוואן', 'צפית בכותר הראשון ממלחמת הכוכבים', 1, watched, { world: 'starwars' }),
  setAch('knight', 'galaxy', 'gold', 'אביר ג׳דיי', 'כל הסרטים העלילתיים', (s) => s.starWars.filter((t) => swSection(t) === 'films'), swDone, { world: 'starwars' }),
  setAch('council', 'galaxy', 'gold', 'מועצת הג׳דיי', 'כל הסדרות והאנימציה', (s) => s.starWars.filter((t) => swSection(t) === 'series'), swDone, { world: 'starwars' }),
  setAch('master', 'galaxy', 'legendary', 'מאסטר ג׳דיי', 'כל הכותרים בגלקסיה. כולם.', (s) => s.starWars, swDone, { world: 'starwars' }),
  {
    id: 'seasons', section: 'galaxy', tier: 'silver', name: 'עד העונה האחרונה', desc: 'סיימת את כל העונות של סדרה עם 3 עונות ומעלה', goal: 1, world: 'starwars',
    eval: (s) => {
      const l = s.starWars.filter((t) => t.seasons.length >= 3 && t.status === 'watched');
      return { progress: l.length, at: nth(sorted(l), 1) };
    },
  },

  // ---- Special ----
  setAch('witcher', 'special', 'gold', 'צייד מפלצות', 'סיימת את כל משחקי The Witcher ברשימה', (s) => s.items.filter((i) => i.category === 'games' && /witcher/i.test(i.title)), itemDone, { world: 'games' }),
  setAch('tolkien', 'special', 'gold', 'אחוות הטבעת', 'קראת את כל ספרי טולקין ברשימה', (s) => s.items.filter((i) => i.category === 'books' && /tolkien|hobbit|ring/i.test(i.title)), itemDone, { world: 'books' }),
  // One per franchise, only for those who turned it on.
  ...FRANCHISES.map((w) => setAch(w.id, 'special', 'legendary', ...w.trophy,
    (s) => (isWorldOn(s, w.id) ? worldTitles(s, w).filter((t) => !t.bonus && !t.upcoming) : []).map((t) => ({ done: t.done, completedAt: t.item?.completedAt })), (t) => t.done)),
  countAch('priority', 'special', 'silver', 'קודם כל העיקר', 'השלמת 5 פריטים בעדיפות גבוהה', 5, (s) => doneItems(s).filter((i) => i.priority === 'high')),
  {
    id: 'marathon', section: 'special', tier: 'silver', name: 'מרתון', desc: '3 השלמות באותו יום', goal: 3,
    eval: (s) => {
      const byDay = new Map();
      for (const d of sorted(allDone(s))) {
        const k = new Date(d).toDateString();
        byDay.set(k, [...(byDay.get(k) ?? []), d]);
      }
      let best = 0; let at = null;
      for (const list of byDay.values()) {
        if (list.length > best) best = list.length;
        if (list.length >= 3 && (!at || list[2] < at)) at = list[2];
      }
      return { progress: best, at };
    },
  },
  {
    id: 'masterpiece', section: 'special', tier: 'silver', name: 'יצירת מופת', desc: 'נתת ציון 10 למשהו', goal: 1,
    eval: (s) => ({ progress: s.items.some((i) => i.rating === 10) ? 1 : 0, at: null }),
  },
  {
    id: 'critic', section: 'special', tier: 'bronze', name: 'המבקר', desc: 'דירגת 10 פריטים', goal: 10,
    eval: (s) => ({ progress: s.items.filter((i) => i.rating).length, at: null }),
  },
  {
    id: 'collector', section: 'special', tier: 'bronze', name: 'האספן', desc: '100 פריטים באוסף', goal: 100,
    eval: (s) => ({ progress: listItems(s).length + swTitles(s).length, at: null }),
  },
  {
    id: 'nightowl', section: 'special', tier: 'bronze', name: 'ינשוף לילה', desc: 'השלמת משהו בין חצות לארבע לפנות בוקר', goal: 1, secret: true,
    eval: (s) => {
      const l = allDone(s).filter((x) => x.completedAt && new Date(x.completedAt).getHours() < 4);
      return { progress: l.length ? 1 : 0, at: nth(sorted(l), 1) };
    },
  },
  {
    id: 'letgo', section: 'special', tier: 'bronze', name: 'לדעת לוותר', desc: 'נטשת משהו באמצע. גם זה חלק מהמשחק.', goal: 1, secret: true,
    eval: (s) => ({ progress: s.items.some((i) => i.status === 'abandoned') ? 1 : 0, at: null }),
  },
];

/** Evaluate every achievement against the current data. */
export function evaluate(state) {
  return ACHIEVEMENTS
    .filter((a) => !(a.hidden && a.hidden(state)))
    .map((a) => {
      const goal = typeof a.goal === 'function' ? a.goal(state) : a.goal;
      const { progress, at } = a.eval(state);
      const unlocked = progress >= goal;
      return { ...a, goal, progress: Math.min(progress, goal), unlocked, at: unlocked ? at : null, worldLabel: a.world ? catLabel[a.world] : '' };
    })
    .filter((a) => a.unlocked || !a.world || isListOn(state, a.world)); // a list that was removed: only what was already won
}

export function summary(list) {
  const unlocked = list.filter((a) => a.unlocked);
  const score = unlocked.reduce((n, a) => n + TIERS[a.tier].points, 0);
  const maxScore = list.reduce((n, a) => n + TIERS[a.tier].points, 0);
  const rankIndex = RANKS.reduce((r, x, i) => (score >= x.min ? i : r), 0);
  const tiers = Object.fromEntries(TIER_ORDER.map((t) => [t, {
    unlocked: unlocked.filter((a) => a.tier === t).length,
    total: list.filter((a) => a.tier === t).length,
  }]));
  return { unlocked: unlocked.length, total: list.length, score, maxScore, rank: RANKS[rankIndex], next: RANKS[rankIndex + 1] ?? null, tiers };
}

/** The locked, non-secret achievement with the fewest steps left. */
export function nextUp(list) {
  return list
    .filter((a) => !a.unlocked && !a.secret && a.goal > 0)
    .sort((a, b) => (a.goal - a.progress) - (b.goal - b.progress) || b.progress / b.goal - a.progress / a.goal)[0] ?? null;
}

export const unlockedIds = (state) => new Set(evaluate(state).filter((a) => a.unlocked).map((a) => a.id));
