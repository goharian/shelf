// The list that opens under the title field while typing (an ARIA combobox).

import { canSuggest, suggest } from '../data/suggest.js';
import { esc, debounce } from './dom.js';
import { icon } from './icons.js';
import { CATEGORY_MAP } from '../data/constants.js';
import { posterShape } from '../data/posters.js';

/** `onPick(suggestion)` runs after the title was filled in; `onEdit()` when the text is changed by hand. */
export function wireSuggestions(dialog, { getCategory, releases = [], onPick, onEdit }) {
  const input = dialog.querySelector('[name=title]');
  const box = document.createElement('div');
  box.className = 'sugg';
  box.hidden = true;
  box.innerHTML = '<ul class="sugg__list" role="listbox" id="sugg-list" aria-label="הצעות"></ul><p class="sugg__note" role="status"></p>';
  input.closest('.field-row').after(box);
  const list = box.querySelector('ul');
  const note = box.querySelector('p');
  Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-controls': 'sugg-list', 'aria-expanded': 'false' }).forEach(([k, v]) => input.setAttribute(k, v));

  let items = [];
  let active = -1;
  let request = null;

  const open = (on) => { box.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) { active = -1; input.removeAttribute('aria-activedescendant'); } };
  const close = () => { request?.abort(); request = null; open(false); };
  const mark = (i) => {
    active = i;
    list.querySelectorAll('[role=option]').forEach((el, n) => { el.setAttribute('aria-selected', String(n === i)); if (n === i) el.scrollIntoView({ block: 'nearest' }); });
    if (i >= 0) input.setAttribute('aria-activedescendant', `sugg-${i}`); else input.removeAttribute('aria-activedescendant');
  };

  function paint(found, done, failed) {
    const keep = items[active]?.title;
    items = found;
    const shape = posterShape(getCategory());
    list.innerHTML = items.map((s, i) => `<li role="option" id="sugg-${i}" data-i="${i}" aria-selected="false">
      <span class="sugg__img sugg__img--${shape}">${s.poster ? `<img src="${esc(s.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : icon(CATEGORY_MAP[getCategory()].icon, { size: 16 })}</span>
      <span class="sugg__text"><b><bdi>${esc(s.name)}</bdi></b><small>${[s.release ? '' : s.year, s.sub, s.alt && s.alt !== s.name ? s.alt : ''].filter(Boolean).map((t) => `<bdi>${esc(t)}</bdi>`).join(' · ')}</small></span></li>`).join('');
    note.textContent = !done ? 'מחפש עוד…' : failed && !items.length ? 'החיפוש לא זמין כרגע. אפשר להוסיף גם בלי הצעה.' : items.length ? '' : 'אין הצעות. אפשר להוסיף גם ככה.';
    note.hidden = !note.textContent;
    open(true);
    const again = items.findIndex((s) => s.title === keep);
    mark(keep ? again : -1);
  }

  const search = debounce(() => {
    if (!input.isConnected || document.activeElement !== input || input.value.trim().length < 2) return;
    request?.abort();
    const mine = new AbortController();
    request = mine;
    suggest(getCategory(), input.value, { releases, signal: mine.signal, onList: (l, done, failed) => { if (request === mine) paint(l, done, failed); } });
  }, 280);

  function pick(i) {
    const s = items[i];
    if (!s) return;
    close();
    input.value = s.title;
    onPick(s);
    input.focus();
  }

  input.addEventListener('input', () => {
    onEdit?.();
    if (!canSuggest(getCategory()) || input.value.trim().length < 2) { close(); return; }
    search();
  });
  input.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) mark((active + (e.key === 'ArrowDown' ? 1 : active < 0 ? 0 : -1) + items.length) % items.length);
    } else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  });
  list.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the focus in the field
  list.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) pick(Number(li.dataset.i)); });
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) close(); }, 120));
  dialog.querySelector('[name=category]')?.addEventListener('change', close);
  dialog.addEventListener('close', close);
}
