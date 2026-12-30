// Ticking a franchise title, on the page of its world and on its own page.

import { displayTitle } from '../data/titles.js';
import { CATEGORY_MAP, statusLabel } from '../data/constants.js';
import { isWorldOn, toListItem, worldTitles } from '../data/franchises.js';
import { toast } from './toast.js';
import { quoted } from './dom.js';

export const DONE = { books: 'נקרא', movies: 'נצפה', tv: 'נצפה', games: 'סיימתי' };
export const DOING = { books: 'בקריאה', movies: 'בצפייה', tv: 'בצפייה', games: 'במשחק' };

/** Adding a franchise to the backlog, or taking it out. What was ticked in it stays either way. */
export const worldButtonText = (on) => (on ? 'הסרה מהבקלוג' : '+ הוספה לבקלוג');
export function toggleWorld(store, id, label) {
  const on = !isWorldOn(store.getState(), id);
  store.setWorld(id, on);
  toast(on ? `הוספת את ${quoted(label)} לבקלוג. יש כרטיס גם בדף הבית.` : `הסרת את ${quoted(label)} מהבקלוג. כל הסימונים נשמרו.`, {
    tone: on ? 'success' : undefined, actionLabel: 'ביטול', onAction: () => store.setWorld(id, !on),
  });
}

/** Ticking a title changes its item; a title that isn't in the list yet is added to it. */
export function markTitle(store, w, id, status) {
  const t = worldTitles(store.getState(), w).find((x) => x.id === id);
  if (!t) return;
  if (t.item) {
    const before = t.item.status;
    const next = before === status ? t.item.statusBefore ?? 'planned' : status;
    store.updateItem(t.item.id, { status: next });
    const undo = { actionLabel: 'ביטול', onAction: () => store.revertStatus(t.item) };
    if (t.via) toast(`${quoted(displayTitle(t.item))} עודכן, ואיתו כל הכותרים שבו`, undo);
    else if (before === 'completed') toast(`${quoted(displayTitle(t.item))} כבר לא מסומן כהושלם`, undo);
    return;
  }
  const added = store.addItem(toListItem(t, status));
  const turnedOn = !isWorldOn(store.getState(), w.id);
  if (turnedOn) store.setWorld(w.id, true);
  toast(`${quoted(displayTitle(added))} נוסף ל${CATEGORY_MAP[added.category].label} · ${statusLabel(added.status, added.category)}`, {
    tone: 'success', actionLabel: 'ביטול', onAction: () => { store.removeItem(added.id); if (turnedOn) store.setWorld(w.id, false); },
  });
}
