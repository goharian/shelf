// Parts of the card of a title in progress, on the home page and on the list pages: where it was stopped,
// the button that moves it on, and the colour the card takes from the poster.

import { PROGRESS_UNITS, progressView } from '../data/progress.js';
import { displayTitle } from '../data/titles.js';
import { esc } from './dom.js';
import { posterTone } from './tone.js';

/** Where it was stopped, in words, and how much is done (null when unknown). */
export function whereOf(e) {
  if (e.kind === 'sw') { // seasons are ticked on the Star Wars page
    if (e.format !== 'series' || e.seasons.length < 2) return null;
    const done = e.seasons.filter(Boolean).length;
    return { text: `עונות ${done} מתוך ${e.seasons.length}`, percent: Math.round((done / e.seasons.length) * 100) };
  }
  const unit = PROGRESS_UNITS[e.category];
  const p = unit && progressView(e);
  if (!p) return null;
  const text = !p.cur && unit.step === 1 ? `מתחילים מ${unit.label} 1`
    : p.where !== p.text || !p.total || unit.fixedTotal ? p.where
      : `${unit.label} ${p.cur} מתוך ${p.total}`;
  return { text, percent: p.percent, atEnd: p.atEnd };
}

/** "+1 episode". Null for what is not counted one by one, and at the end. */
export function plusOne(e, at) {
  const unit = e.kind === 'sw' ? null : PROGRESS_UNITS[e.category];
  if (unit?.step !== 1 || at?.atEnd) return null;
  return `<button type="button" class="cbtn cbtn--main" data-action="progress-bump" data-id="${esc(e.id)}" data-focus-key="bump-${esc(e.id)}" aria-label="עוד ${unit.label}: ${esc(displayTitle(e))}"><bdi dir="ltr">+1</bdi><span class="cbtn__unit">${unit.label}</span></button>`;
}

/** The main button of the card: one more, or a dialog that asks where it was stopped. */
export function moveOn(e, at) {
  if (e.kind === 'sw' || !PROGRESS_UNITS[e.category]) return '';
  return plusOne(e, at) ?? `<button type="button" class="cbtn cbtn--main" data-action="progress" data-id="${esc(e.id)}" data-focus-key="set-${esc(e.id)}" aria-label="עדכון התקדמות: ${esc(displayTitle(e))}">${at ? 'עדכון' : 'איפה עצרתי?'}</button>`;
}

export const progressStrip = (at) => (at?.percent != null
  ? `<span class="ccard__bar" role="progressbar" aria-valuenow="${at.percent}" aria-valuemin="0" aria-valuemax="100" aria-label="התקדמות"><i style="width:${at.percent ? Math.max(3, at.percent) : 0}%"></i></span>` : '');

/** The line and the bar above the buttons. */
export function stopHTML(e, at) {
  const id = esc(e.id);
  const where = !at ? '' : e.kind === 'sw' ? `<span class="ccard__where">${at.text}</span>`
    : `<button type="button" class="ccard__where" data-action="progress" data-id="${id}" data-focus-key="prog-${id}" title="עדכון התקדמות" aria-label="עדכון התקדמות: ${esc(displayTitle(e))}, ${at.text}">${at.text}</button>`;
  return `<div class="ccard__at">${where}${progressStrip(at)}</div>`;
}

/** Each card (marked with data-card) takes its colour from its poster. */
export function tintCards(root, entities) {
  for (const e of entities) {
    posterTone(e).then((c) => {
      const el = c && root.querySelector(`[data-card="${CSS.escape(e.id)}"]`);
      if (el) { el.style.setProperty('--tone', c.tone); el.style.setProperty('--light', c.light); }
    });
  }
}
