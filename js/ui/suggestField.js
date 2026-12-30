// The list that opens under a text field while typing (an ARIA combobox).

import { canSuggest, suggest } from '../data/suggest.js';
import { startsWords } from '../data/wiki.js';
import { esc, debounce } from './dom.js';
import { icon } from './icons.js';
import { CATEGORY_MAP } from '../data/constants.js';
import { posterShape } from '../data/posters.js';

/**
 * `onPick(suggestion)` runs after the text was filled in (return false when the focus moved elsewhere);
 * `onEdit()` when the text is changed by hand. `isMine(suggestion)`: it is in the list already. `find(text, { signal, onList })` is where suggestions come from,
 * `least()` how many letters it takes: with 0 the list also opens in an empty field.
 */
export function wireSuggestions(dialog, { name = 'title', getCategory, releases = [], onPick, onEdit, isMine = () => false, least = () => 2, find = (q, opts) => suggest(getCategory(), q, { releases, ...opts }) }) {
  const input = dialog.querySelector(`[name=${name}]`);
  const id = `sugg-${name}`;
  const box = document.createElement('div');
  box.className = 'sugg';
  box.hidden = true;
  box.innerHTML = `<ul class="sugg__list" role="listbox" id="${id}" aria-label="הצעות"></ul><p class="sugg__note" role="status"></p>`;
  (input.closest('.field-row') ?? input.closest('.field')).after(box);
  const list = box.querySelector('ul');
  const note = box.querySelector('p');
  Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-controls': id, 'aria-expanded': 'false' }).forEach(([k, v]) => input.setAttribute(k, v));

  let items = [];
  let active = -1;
  let request = null;
  let wanted = false; // a name was typed and nothing was picked yet
  const category = dialog.querySelector('[name=category]');
  const isHere = () => document.activeElement === input || (name === 'title' && document.activeElement === category);

  const open = (on) => { box.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) { active = -1; input.removeAttribute('aria-activedescendant'); } };
  const close = () => { request?.abort(); request = null; open(false); };
  const mark = (i) => {
    active = i;
    list.querySelectorAll('[role=option]').forEach((el, n) => { el.setAttribute('aria-selected', String(n === i)); if (n === i) el.scrollIntoView({ block: 'nearest' }); });
    if (i >= 0) input.setAttribute('aria-activedescendant', `${id}-${i}`); else input.removeAttribute('aria-activedescendant');
  };

  function paint(found, done, failed) {
    const keep = items[active]?.title;
    items = found;
    const shape = posterShape(getCategory());
    list.innerHTML = items.map((s, i) => `<li role="option" id="${id}-${i}" data-i="${i}" aria-selected="false">
      <span class="sugg__img sugg__img--${shape}">${icon(CATEGORY_MAP[getCategory()].icon, { size: 16 })}${s.poster || s.thumb ? `<img src="${esc(s.poster || s.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-broken="self">` : ''}</span>
      <span class="sugg__text"><b><bdi>${esc(s.name)}</bdi></b><small>${[s.release ? '' : s.year, s.sub, s.alt && s.alt !== s.name ? s.alt : ''].filter(Boolean).map((t) => `<bdi>${esc(t)}</bdi>`).join(' · ')}</small></span>${isMine(s) ? '<span class="sugg__mine">כבר ברשימה</span>' : ''}</li>`).join('');
    note.textContent = !done ? 'מחפש עוד…' : failed && !items.length ? 'החיפוש לא זמין כרגע. אפשר להוסיף גם בלי הצעה.' : items.length ? '' : 'אין הצעות. אפשר להוסיף גם ככה.';
    note.hidden = !note.textContent;
    open(true);
    const again = items.findIndex((s) => s.title === keep);
    mark(keep ? again : -1);
  }

  const search = debounce(() => {
    if (!input.isConnected || !isHere() || input.value.trim().length < least()) return;
    request?.abort();
    const mine = new AbortController();
    request = mine;
    find(input.value, { signal: mine.signal, onList: (l, done, failed) => { if (request === mine) paint(l, done, failed); } });
  }, 280);

  function pick(i) {
    const s = items[i];
    if (!s) return;
    close();
    wanted = false;
    input.value = s.title;
    if (onPick(s) !== false) input.focus();
  }

  input.addEventListener('input', () => {
    onEdit?.();
    wanted = true;
    if (!canSuggest(getCategory()) || input.value.trim().length < least()) { close(); return; }
    // Until the new answer comes, keep only what still fits.
    if (!box.hidden) { request?.abort(); request = null; paint(items.filter((s) => startsWords(`${s.name} ${s.alt ?? ''} ${s.sub ?? ''}`, input.value)), false); }
    search();
  });
  const typed = () => wanted && input.value.trim().length >= 2 && canSuggest(getCategory());
  input.addEventListener('focus', () => { if (box.hidden && (typed() || (least() === 0 && !input.value.trim() && canSuggest(getCategory())))) search(); });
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
  const leave = () => setTimeout(() => { if (!isHere()) close(); }, 120);
  input.addEventListener('blur', leave);
  category?.addEventListener('blur', leave);
  // Another category: the old suggestions are wrong, and the same name is looked up again.
  category?.addEventListener('change', () => { close(); items = []; if (name === 'title' && typed()) search(); });
  dialog.addEventListener('close', close);
  return { open: search };
}
