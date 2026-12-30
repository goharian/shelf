// Progress inside an item: the small line shown on lists, the form fields and the quick update dialog.

import { PROGRESS_UNITS, normalizeProgress, progressView } from '../data/progress.js';
import { lookupEpisodes } from '../data/episodes.js';
import { segBar, setSeg } from '../pixel/theme.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { openDialog } from './dialogs.js';

/** Progress line for an active item: opens the update dialog; episodes also get a "+1" button. */
export function progressLine(item, { n = 10, compact = false, words = false } = {}) {
  const unit = PROGRESS_UNITS[item.category];
  if (!unit || item.status === 'completed') return '';
  const p = progressView(item);
  if (!p?.cur && item.status !== 'in_progress') return '';
  const id = esc(item.id);
  const plus = unit.step === 1 && !p?.atEnd
    ? `<button type="button" class="prog__plus num" data-action="progress-bump" data-id="${id}" data-focus-key="bump-${id}" aria-label="עוד ${unit.label}: ${esc(item.title)}" title="עוד ${unit.label}">${words ? `<bdi dir="ltr">+1</bdi> ${unit.label}` : '+1'}</button>` : '';
  return `<span class="prog">
      <button type="button" class="prog__open" data-action="progress" data-id="${id}" data-focus-key="prog-${id}" title="עדכון התקדמות" aria-label="עדכון התקדמות: ${esc(item.title)}${p ? `, ${p.text}` : ''}">
        ${p ? `${p.percent !== null ? segBar(p.percent, n) : ''}<span class="prog__text" title="${p.text}">${compact ? p.text : p.where}</span>` : '<span class="prog__none">+ איפה עצרתי?</span>'}
      </button>${plus}
    </span>`;
}

/** Inputs for progress; `category` decides the unit. Returns '' for worlds without progress. */
export function progressFields(category, progress) {
  const unit = PROGRESS_UNITS[category];
  if (!unit) return '';
  return `
    <div class="progf">
      <div class="field">
        <span class="field__label" id="progf-cur">${unit.ask}</span>
        <span class="progf__step">
          <button type="button" class="px-btn" data-step="${-unit.step}" aria-label="פחות ${unit.step}">−${unit.step}</button>
          <input class="input input--num" name="progressCur" type="number" inputmode="numeric" min="0" ${unit.fixedTotal ? `max="${unit.fixedTotal}"` : ''} value="${progress?.cur ?? ''}" placeholder="0" aria-labelledby="progf-cur">
          <button type="button" class="px-btn" data-step="${unit.step}" aria-label="עוד ${unit.step}">+${unit.step}</button>
        </span>
      </div>
      ${unit.totalLabel ? `<label class="field">
        <span class="field__label">${unit.totalLabel} <span class="muted">· אופציונלי</span></span>
        <input class="input input--num" name="progressTotal" type="number" inputmode="numeric" min="1" value="${progress?.total ?? ''}" placeholder="?">
      </label>` : ''}
    </div>
    <div class="progf__bar" data-progf-bar>${segBar(0, 24)}<span class="num" data-progf-pct></span></div>
    ${category === 'tv' ? '<div class="progf__info" data-progf-info aria-live="polite"></div>' : ''}`;
}

/** Steppers, the live bar and (for series) seasons from TVmaze. The getters are read on every change. */
export function wireProgressFields(root, { getCategory, getTitle, seasons = null, onChange }) {
  let found = null;
  const read = () => normalizeProgress({
    cur: root.querySelector('[name=progressCur]')?.value,
    total: root.querySelector('[name=progressTotal]')?.value,
    seasons,
  }, getCategory());
  const paint = () => {
    const bar = root.querySelector('[data-progf-bar]');
    if (!bar) return;
    const p = read();
    const percent = p ? progressView({ category: getCategory(), progress: p }).percent : null;
    bar.hidden = percent === null;
    setSeg(bar.querySelector('.seg'), percent ?? 0);
    bar.querySelector('[data-progf-pct]').textContent = `${percent ?? 0}%`;
  };
  const totalInput = () => root.querySelector('[name=progressTotal]');
  const applyFound = () => { totalInput().value = found.total; seasons = found.seasons; };
  function paintInfo() {
    const info = root.querySelector('[data-progf-info]');
    if (!info) return;
    if (!found) { info.innerHTML = ''; return; }
    const { name, year, season, total } = found;
    const what = season ? `עונה ${season} · ${total} פרקים` : `${found.seasons.length === 1 ? 'עונה אחת' : `${found.seasons.length} עונות`} · ${total} פרקים`;
    const differs = Number(totalInput().value) !== total;
    const marks = !differs && found.seasons?.length > 1
      ? `<div class="progf__seasons" role="group" aria-label="סיימתי עד סוף עונה"><span>סיימתי עד סוף עונה</span>${found.seasons.map((_, i) => `<button type="button" class="chip num" data-season-end="${i}">${i + 1}</button>`).join('')}</div>` : '';
    info.innerHTML = `<p><bdi>${esc(name)}${year ? ` (${year})` : ''}</bdi> · ${what} <button type="button" class="link-btn" data-refresh-found title="בדיקה אם נוספו פרקים ב-TVmaze">רענון</button>
      ${differs ? `· <button type="button" class="link-btn" data-use-found>להשתמש ב-${total}</button>` : ''}</p>${marks}`;
  }
  /** Fill in the number of episodes; a number the user typed is kept, with an offer to replace it. */
  async function lookup({ refresh = false } = {}) {
    if (!refresh) { found = null; paintInfo(); }
    if (getCategory() !== 'tv') return;
    const title = getTitle();
    const res = await lookupEpisodes(title, { refresh });
    if (!res || !root.isConnected || getCategory() !== 'tv' || getTitle() !== title) return;
    found = res;
    if (!totalInput().value || Number(totalInput().value) === res.total) applyFound();
    paintInfo();
    paint();
  }
  root.addEventListener('click', (e) => {
    const end = e.target.closest('[data-season-end]');
    if (end) {
      root.querySelector('[name=progressCur]').value = found.seasons.slice(0, Number(end.dataset.seasonEnd) + 1).reduce((a, n) => a + n, 0);
      paint();
      onChange?.(read());
      return;
    }
    const again = e.target.closest('[data-refresh-found]');
    if (again) { again.disabled = true; again.textContent = 'בודק…'; lookup({ refresh: true }); return; }
    if (e.target.closest('[data-use-found]')) { applyFound(); paintInfo(); paint(); return; }
    const b = e.target.closest('[data-step]');
    if (!b) return;
    const input = root.querySelector('[name=progressCur]');
    const max = PROGRESS_UNITS[getCategory()].fixedTotal ?? (Number(root.querySelector('[name=progressTotal]')?.value) || Infinity);
    input.value = Math.max(0, Math.min(max, (Number(input.value) || 0) + Number(b.dataset.step)));
    paint();
    onChange?.(read());
  });
  root.addEventListener('input', (e) => {
    if (e.target.name === 'progressTotal') paintInfo();
    paint();
    onChange?.(read());
  });
  paint();
  lookup();
  return { read, paint, lookup };
}

/** Resolves to { action: 'save', progress }, true ("finished it") or null. */
export function progressDialog(item) {
  let fields;
  return openDialog(`
    <form class="modal__card progd" novalidate>
      <header class="modal__head">
        <div><h2 class="modal__title">איפה עצרתי?</h2><p class="modal__sub"><bdi>${esc(item.title)}</bdi></p></div>
        <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button>
      </header>
      <div class="modal__body">${progressFields(item.category, item.progress)}</div>
      <footer class="modal__foot">
        <button type="button" class="btn btn--ghost" data-dialog="confirm">${icon('checkCircle', { size: 16 })}<span>סיימתי!</span></button>
        <span class="spacer"></span>
        <button type="submit" class="btn btn--primary">${icon('check', { size: 16 })}<span>שמירה</span></button>
      </footer>
    </form>`, {
    onReady: (d) => {
      fields = wireProgressFields(d.querySelector('.modal__body'), { getCategory: () => item.category, getTitle: () => item.title, seasons: item.progress?.seasons });
      d.querySelector('[name=progressCur]').select();
    },
    onSubmit: () => ({ action: 'save', progress: fields.read() }),
  });
}
