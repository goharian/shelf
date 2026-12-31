// Modal dialogs. Each returns a Promise with the user's choice; views decide what to do with it.

import { ITEM_CATEGORIES, STATUSES, PRIORITIES, CATEGORY_MAP, DEFAULT_STATUS, DEFAULT_PRIORITY, statusLabel } from '../data/constants.js';
import { isListOn } from '../data/franchises.js';
import { MAX_SW_SEASONS } from '../data/schema.js';
import { searchPosters, posterShape } from '../data/posters.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { poster, hydratePosters } from './components.js';
import { itemTime, timeText } from '../data/time.js';
import { dateLabel } from '../data/releases.js';
import { findSame } from '../data/same.js';
import { displayTitle } from '../data/titles.js';
import { suggest } from '../data/suggest.js';
import { splitAlbum, joinAlbum, suggestArtists, suggestAlbumsOf } from '../data/artists.js';
import { suggestAuthors, suggestBooksOf } from '../data/authors.js';
import { wireSuggestions } from './suggestField.js';
import { progressFields, wireProgressFields } from './progressDialog.js';

let serial = 0;

/** Where the focus goes after closing when the button that opened the dialog was redrawn meanwhile. */
function refocus(opener) {
  if (!opener || opener.isConnected || (document.activeElement && document.activeElement !== document.body)) return;
  const { focusKey, action, id } = opener.dataset ?? {};
  const same = focusKey ? `[data-focus-key="${CSS.escape(focusKey)}"]` : action ? `[data-action="${CSS.escape(action)}"]${id ? `[data-id="${CSS.escape(id)}"]` : ''}` : null;
  ((same && document.querySelector(same)) ?? document.getElementById('view'))?.focus({ preventScroll: true });
}

export function openDialog(html, { onReady, onSubmit } = {}) {
  return new Promise((resolve) => {
    const opener = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'modal';
    dialog.innerHTML = html;
    const title = dialog.querySelector('.modal__title');
    if (title) { title.id ||= `modal-title-${serial += 1}`; dialog.setAttribute('aria-labelledby', title.id); }
    document.body.appendChild(dialog);
    let done = false;

    // Resolve immediately so the UI behind updates while the closing animation plays.
    const finish = (value) => {
      if (done) return;
      done = true;
      resolve(value);
      dialog.classList.add('modal--closing');
      setTimeout(() => dialog.close(), 100);
    };

    dialog.addEventListener('close', () => { dialog.remove(); if (!done) { done = true; resolve(null); } refocus(opener); });
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
    dialog.addEventListener('mousedown', (e) => { if (e.target === dialog) finish(null); });
    dialog.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dialog]');
      if (!btn) return;
      const kind = btn.dataset.dialog;
      if (kind === 'close') finish(null);
      else if (kind === 'confirm') finish(true);
      else if (kind === 'delete') finish({ action: 'delete' });
    });
    const form = dialog.querySelector('form');
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const value = onSubmit ? onSubmit(form) : true;
      if (value) finish(value);
    });

    dialog.showModal();
    onReady?.(dialog);
  });
}

/** Only what was changed in the form: the rest may have been updated meanwhile, from another device or by the site. */
export const changedFields = (before, now) => Object.fromEntries(Object.entries(now).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])));

const head = (title, sub = '') => `
  <header class="modal__head">
    <div><h2 class="modal__title">${esc(title)}</h2>${sub ? `<p class="modal__sub">${sub}</p>` : ''}</div>
    <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button>
  </header>`;

const foot = ({ isEdit, saveLabel }) => `
  <footer class="modal__foot">
    ${isEdit ? `<button type="button" class="btn btn--danger-ghost" data-dialog="delete">${icon('trash', { size: 16 })}<span>מחיקה</span></button>` : ''}
    <span class="spacer"></span>
    <button type="button" class="btn btn--ghost" data-dialog="close">ביטול</button>
    <button type="submit" class="btn btn--primary">${icon('check', { size: 16 })}<span>${saveLabel}</span></button>
  </footer>`;

function showError(form, name, message) {
  const input = form.elements[name];
  const field = input.closest('.field');
  field.classList.add('field--error');
  let err = field.querySelector('.field__error');
  if (!err) {
    err = document.createElement('span');
    err.className = 'field__error';
    field.appendChild(err);
  }
  err.textContent = message;
  input.focus();
  input.addEventListener('input', () => field.classList.remove('field--error'), { once: true });
}


// ---------------------------------------------------------------------------
// Poster picker (shared by item & Star Wars dialogs)
// ---------------------------------------------------------------------------
function posterField(value) {
  return `
    <div class="poster-field" data-poster-field>
      <input type="hidden" name="poster" value="${esc(value ?? '')}">
      <div class="poster-field__preview" data-pf-preview></div>
      <div class="poster-field__side">
        <span class="field__label">פוסטר</span>
        <p class="poster-field__hint" data-pf-hint></p>
        <div class="poster-field__actions">
          <button type="button" class="btn btn--ghost btn--sm" data-pf="search">${icon('search', { size: 14 })}<span>חיפוש פוסטר</span></button>
          <button type="button" class="btn btn--ghost btn--sm" data-pf="url">${icon('external', { size: 14 })}<span>קישור לתמונה</span></button>
          <button type="button" class="btn btn--ghost btn--sm" data-pf="none">${icon('ban', { size: 14 })}<span>ללא</span></button>
          <button type="button" class="btn btn--ghost btn--sm" data-pf="auto">${icon('reset', { size: 14 })}<span>אוטומטי</span></button>
        </div>
        <div class="poster-field__url" data-pf-urlrow hidden>
          <input class="input input--sm" type="url" dir="ltr" placeholder="https://…/poster.jpg" data-pf-urlinput aria-label="קישור לתמונת פוסטר">
          <button type="button" class="btn btn--primary btn--sm" data-pf="apply-url">החלה</button>
        </div>
      </div>
      <div class="poster-field__results" data-pf-results hidden></div>
    </div>`;
}

function wirePosterField(dialog, getEntity) {
  const root = dialog.querySelector('[data-poster-field]');
  const input = root.querySelector('[name=poster]');
  const preview = root.querySelector('[data-pf-preview]');
  const hint = root.querySelector('[data-pf-hint]');
  const results = root.querySelector('[data-pf-results]');
  const urlRow = root.querySelector('[data-pf-urlrow]');
  const urlInput = root.querySelector('[data-pf-urlinput]');

  const refresh = () => {
    const v = input.value;
    const entity = { ...getEntity(), poster: v || null };
    preview.innerHTML = poster(entity, { cls: 'poster--fill' });
    hydratePosters(preview);
    hint.textContent = v === 'none' ? 'ללא פוסטר — תוצג תמונת הקטגוריה'
      : v ? 'נבחר ידנית'
      : 'נמצא אוטומטית לפי השם · אפשר להחליף';
    root.querySelector('[data-pf=auto]').hidden = !v;
    root.querySelector('[data-pf=none]').hidden = v === 'none';
    results.querySelectorAll('[data-pf=pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.url === v)));
  };

  async function search() {
    const entity = getEntity();
    results.hidden = false;
    if (!entity.title.trim()) { results.innerHTML = '<p class="poster-field__msg">כתבו קודם שם כדי לחפש פוסטר.</p>'; return; }
    results.innerHTML = '<p class="poster-field__msg"><span class="spinner"></span>מחפש…</p>';
    let list = [];
    try { list = await searchPosters(entity, 10); } catch { list = []; }
    results.innerHTML = list.length
      ? `<div class="pf-grid pf-grid--${posterShape(entity.category)}">${list.map((c) => `
          <button type="button" class="pf-cand" data-pf="pick" data-url="${esc(c.url)}" title="${esc(c.label)} · ${esc(c.source)}" aria-pressed="false">
            <img src="${esc(c.url)}" alt="${esc(c.label)}" loading="lazy" referrerpolicy="no-referrer" data-broken="parent">
            <span>${esc(c.label)}</span>
          </button>`).join('')}</div>`
      : '<p class="poster-field__msg">לא נמצאו תוצאות. אפשר לשנות את השם או להדביק קישור לתמונה.</p>';
    refresh();
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pf]');
    if (!b) return;
    const act = b.dataset.pf;
    if (act === 'search') search();
    else if (act === 'url') { urlRow.hidden = !urlRow.hidden; if (!urlRow.hidden) urlInput.focus(); }
    else if (act === 'apply-url') {
      const u = urlInput.value.trim();
      if (!/^https?:\/\/\S+$/i.test(u)) { urlInput.focus(); urlInput.classList.add('input--invalid'); return; }
      urlInput.classList.remove('input--invalid');
      input.value = u; urlRow.hidden = true; refresh();
    }
    else if (act === 'none') { input.value = 'none'; refresh(); }
    else if (act === 'auto') { input.value = ''; refresh(); }
    else if (act === 'pick') { input.value = b.dataset.url; refresh(); }
  });
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); root.querySelector('[data-pf=apply-url]').click(); }
  });
  // Re-resolve the automatic poster when the name/category changes.
  dialog.querySelector('[name=title]').addEventListener('change', refresh);
  dialog.querySelector('[name=category]')?.addEventListener('change', () => { if (!results.hidden) search(); else refresh(); });
  dialog.querySelectorAll('[name=format]').forEach((r) => r.addEventListener('change', refresh));
  refresh();
}

// ---------------------------------------------------------------------------
// Generic item
// ---------------------------------------------------------------------------
const releaseDay = (r) => (r?.precision === 'day' ? r.date : '');
/** An untouched field keeps the linked release; a typed date replaces it and is no longer updated online. */
const readRelease = (before, typed) => (typed === releaseDay(before) ? before ?? null : typed ? { id: '', date: typed, precision: 'day' } : null);

/** Albums and books have two fields and are saved as one name: "album – artist", "book – author". */
const MAKERS = {
  albums: { by: 'אמן או להקה', name: 'אלבום', people: suggestArtists, works: suggestAlbumsOf },
  books: { by: 'סופר או סופרת', name: 'ספר', people: suggestAuthors, works: suggestBooksOf },
};
const nameLabel = (category) => MAKERS[category]?.name ?? 'שם';
const nameHint = (category) => (MAKERS[category] ? 'בוחרים או מקלידים' : 'שם הפריט');
const fullTitle = (root) => {
  const [title, artist, category] = ['title', 'artist', 'category'].map((n) => root.querySelector(`[name=${n}]`));
  if (!MAKERS[category.value]) return title.value.trim();
  const name = joinAlbum(title.value, artist.value);
  const { saved } = title.dataset; // an untouched name is kept exactly as it was, short dash and all
  const was = saved ? splitAlbum(saved) : null;
  return was && joinAlbum(was.album, was.artist) === name ? saved : name;
};

export function itemDialog({ item = null, category = 'games', status = DEFAULT_STATUS, media = null, releases = [], items = [], worlds = {}, current = () => item } = {}) {
  const isEdit = Boolean(item);
  const v = item ?? { title: '', category, status, priority: DEFAULT_PRIORITY, notes: '', rating: null };

  const names = MAKERS[v.category] ? splitAlbum(v.title) : { album: v.title, artist: '' };

  const statusChips = STATUSES.map((s) => `
    <label class="choice" style="--c:${s.color}">
      <input type="radio" name="status" value="${s.id}" ${s.id === v.status ? 'checked' : ''}>
      <span data-status-name="${s.id}">${icon(s.icon, { size: 15 })}${statusLabel(s.id, v.category)}</span>
    </label>`).join('');

  const priorityChips = PRIORITIES.map((p) => `
    <label class="choice choice--seg" style="--c:${p.color}">
      <input type="radio" name="priority" value="${p.id}" ${p.id === v.priority ? 'checked' : ''}>
      <span>${p.label}</span>
    </label>`).join('');

  const ratingChips = ['', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `
    <label class="rate ${n === '' ? 'rate--none' : ''}">
      <input type="radio" name="rating" value="${n}" ${String(v.rating ?? '') === String(n) ? 'checked' : ''}>
      <span>${n === '' ? '—' : n}</span>
    </label>`).join('');

  const categoryOptions = ITEM_CATEGORIES.filter((c) => c.id === v.category || isListOn({ worlds }, c.id)).map((c) => `<option value="${c.id}" ${c.id === v.category ? 'selected' : ''}>${c.label}</option>`).join('');

  const html = `
    <form class="modal__card" novalidate>
      ${head(isEdit ? 'עריכת פריט' : `הוספת ${CATEGORY_MAP[v.category]?.singular ?? 'פריט'}`)}
      <div class="modal__body">
        ${isEdit ? posterField(v.poster) : ''}
        <label class="field" data-artist-field ${MAKERS[v.category] ? '' : 'hidden'}>
          <span class="field__label" data-artist-label>${MAKERS[v.category]?.by ?? ''}</span>
          <input class="input" name="artist" value="${esc(names.artist)}" dir="auto" maxlength="150" autocomplete="off" placeholder="מתחילים להקליד ובוחרים מהרשימה">
        </label>
        <div class="field-row">
          <label class="field field--grow">
            <span class="field__label" data-title-label>${nameLabel(v.category)}</span>
            <input class="input" name="title" value="${esc(names.album)}" data-saved="${esc(v.title)}" dir="auto" maxlength="300" autocomplete="off" placeholder="${nameHint(v.category)}" required>
          </label>
          <label class="field">
            <span class="field__label">קטגוריה</span>
            <span class="select-wrap"><select class="input" name="category">${categoryOptions}</select>${icon('chevronDown', { size: 14 })}</span>
          </label>
        </div>
        <p class="same" data-same role="status" hidden></p>
        <fieldset class="field">
          <legend class="field__label">סטטוס</legend>
          <div class="choices">${statusChips}</div>
        </fieldset>
        <label class="field" data-release-field hidden>
          <span class="field__label">תאריך יציאה <span class="muted" data-release-note></span></span>
          <input class="input" name="releaseDate" type="date" value="${releaseDay(v.release)}">
        </label>
        ${isEdit ? '' : `<details class="more-fields"><summary>${icon('chevronDown', { size: 16 })}<span>עוד פרטים</span><small>פוסטר, התקדמות, עדיפות, דירוג והערות</small></summary><div class="more-fields__in">${posterField(v.poster)}`}
        <div data-progress-slot>${progressFields(v.category, v.progress)}</div>
        <label class="field" data-hours-field>
          <span class="field__label">כמה שעות זה לוקח? <span class="muted" data-hours-auto></span></span>
          <input class="input input--num" name="hours" type="number" inputmode="decimal" min="0" step="any" value="${v.hours ?? ''}">
        </label>
        <fieldset class="field">
          <legend class="field__label">עדיפות</legend>
          <div class="segmented">${priorityChips}</div>
        </fieldset>
        <fieldset class="field">
          <legend class="field__label">דירוג <span class="muted">· אופציונלי, מ-1 עד 10</span></legend>
          <div class="rate-row">${ratingChips}</div>
        </fieldset>
        <label class="field">
          <span class="field__label">הערות אישיות</span>
          <textarea class="input" name="notes" rows="3" dir="auto" placeholder="מה חשוב לזכור? מי המליץ? איפה עצרתי?">${esc(v.notes)}</textarea>
        </label>
        ${isEdit ? '' : '</div></details>'}
      </div>
      ${foot({ isEdit, saveLabel: isEdit ? 'שמירה' : 'הוספה' })}
    </form>`;

  let progress;
  let release = v.release ?? null; // follows a picked suggestion
  let opened = null; // the fields as they were when the dialog opened
  let agreed = ''; // a title that is already in the list, and is to be added all the same
  const sameAs = (title, cat, year) => (isEdit ? null : findSame(items, { category: cat, title, year }));
  const read = (form) => {
    const fd = new FormData(form);
    return {
      title: fullTitle(form),
      category: fd.get('category'),
      status: fd.get('status'),
      priority: fd.get('priority'),
      rating: fd.get('rating') || null,
      progress: progress.read(),
      hours: fd.get('hours') || null,
      release: readRelease(release, fd.get('releaseDate')),
      notes: String(fd.get('notes') ?? ''),
      poster: fd.get('poster') || null,
    };
  };
  return openDialog(html, {
    onReady: (d) => {
      const slot = d.querySelector('[data-progress-slot]');
      const category = d.querySelector('[name=category]');
      const artist = d.querySelector('[name=artist]');
      let artistId = null; // known once picked from the list
      let before = v.category;
      category.addEventListener('change', () => { // first, so everything below sees the right name
        const now = MAKERS[category.value];
        const name = d.querySelector('[name=title]');
        const whole = MAKERS[before] ? joinAlbum(name.value, artist.value) : name.value;
        before = category.value;
        const parts = now ? splitAlbum(whole) : { album: whole, artist: '' };
        name.value = parts.album;
        artist.value = parts.artist;
        artistId = null;
        d.querySelector('[data-artist-field]').hidden = !now;
        d.querySelector('[data-artist-label]').textContent = now?.by ?? '';
        d.querySelector('[data-title-label]').textContent = nameLabel(category.value);
        name.placeholder = nameHint(category.value);
        if (!isEdit) d.querySelector('.modal__title').textContent = `הוספת ${CATEGORY_MAP[category.value].singular}`;
        d.querySelectorAll('[data-status-name]').forEach((el) => { el.lastChild.textContent = statusLabel(el.dataset.statusName, category.value); });
      });
      const paintSame = () => {
        const same = sameAs(fullTitle(d), category.value);
        const box = d.querySelector('[data-same]');
        const html = same ? `<span>כבר ברשימה: <b><bdi>${esc(displayTitle(same))}</bdi></b> · ${statusLabel(same.status, same.category)}</span><a class="link-btn" href="#/i/${encodeURIComponent(same.id)}">לפתוח אותו</a>` : '';
        if (box.innerHTML !== html) box.innerHTML = html;
        box.hidden = !same;
        if (!isEdit) d.querySelector('[type=submit] span').textContent = same && agreed === fullTitle(d) ? 'להוסיף בכל זאת' : 'הוספה';
      };
      ['input', 'change'].forEach((type) => d.querySelector('form').addEventListener(type, paintSame));
      // Entering progress on something not started yet means it has started.
      progress = wireProgressFields(slot, { getCategory: () => category.value, getTitle: () => fullTitle(d), seasons: v.progress?.seasons, onChange: (p) => {
        const status = d.querySelector('[name=status]:checked')?.value;
        if (p?.cur > 0 && ['to_watch', 'planned', 'considering', 'future'].includes(status)) d.querySelector('[name=status][value=in_progress]').checked = true;
      } });
      d.querySelector('[name=title]').addEventListener('change', () => progress.lookup());
      category.addEventListener('change', () => {
        slot.innerHTML = progressFields(category.value, category.value === v.category ? v.progress : null);
        progress.paint();
        progress.lookup();
        paintHours();
      });
      const paintRelease = () => {
        d.querySelector('[data-release-note]').textContent = release && release.precision !== 'day' ? (release.precision === 'none' ? '· הוכרז, עוד בלי תאריך' : `· ידוע רק: ${dateLabel(release)}`) : '· אופציונלי, לספירה לאחור';
        d.querySelector('[data-release-field]').hidden = !release && d.querySelector('[name=status]:checked')?.value !== 'future';
      };
      d.querySelectorAll('[name=status]').forEach((r) => r.addEventListener('change', paintRelease));
      paintRelease();
      const hoursField = d.querySelector('[data-hours-field]');
      const paintHours = () => {
        const t = itemTime({ category: category.value, title: fullTitle(d), progress: progress.read() }, media);
        hoursField.querySelector('[data-hours-auto]').textContent = category.value === 'albums' && t?.rough ? '· ריק = האורך יימצא לבד לפי השירים' : t ? `· ריק = הערכה אוטומטית (${t.rough ? 'כ-' : ''}${timeText(category.value, { ...t, left: t.total })})` : '· אופציונלי';
      };
      d.querySelector('[name=title]').addEventListener('input', paintHours);
      slot.addEventListener('input', paintHours);
      paintHours();
      wirePosterField(d, () => ({ category: d.querySelector('[name=category]').value, title: fullTitle(d) }));
      const title = d.querySelector('[name=title]');
      const posterInput = d.querySelector('[name=poster]');
      let picked = null; // { poster, status } filled in by the last suggestion
      const undoPick = () => {
        if (!picked) return;
        if (posterInput.value === (picked.poster ?? '')) posterInput.value = v.poster ?? '';
        if (picked.status) { d.querySelector(`[name=status][value=${picked.status}]`).checked = true; release = v.release ?? null; d.querySelector('[name=releaseDate]').value = releaseDay(release); }
        picked = null;
        paintRelease();
      };
      const titleList = wireSuggestions(d, {
        getCategory: () => category.value,
        releases,
        least: () => (MAKERS[category.value] && artist.value.trim() ? 0 : 2),
        find: (q, opts) => (MAKERS[category.value] && artist.value.trim()
          ? MAKERS[category.value].works({ id: artistId, name: artist.value.trim() }, q, opts)
          : suggest(category.value, q, { releases, ...opts })),
        onEdit: undoPick,
        isMine: (s) => Boolean(sameAs(MAKERS[category.value] ? joinAlbum(s.name, s.author || artist.value) : s.title, category.value, s.year)),
        onPick: (s) => {
          undoPick();
          if (MAKERS[category.value]) { title.value = s.name; if (s.author && s.author !== artist.value.trim()) { artist.value = s.author; artistId = s.authorId ?? null; } }
          picked = { poster: s.poster, status: null };
          posterInput.value = s.poster ?? '';
          if (s.release && !isEdit) {
            picked.status = d.querySelector('[name=status]:checked')?.value;
            release = s.release;
            d.querySelector('[name=status][value=future]').checked = true;
            d.querySelector('[name=releaseDate]').value = releaseDay(release);
          }
          paintRelease();
          paintHours();
          title.dispatchEvent(new Event('change', { bubbles: true })); // poster preview, episode count
        },
      });
      wireSuggestions(d, {
        name: 'artist',
        getCategory: () => category.value,
        find: (q, opts) => MAKERS[category.value].people(q, opts),
        onEdit: () => { artistId = null; undoPick(); paintHours(); },
        onPick: (s) => {
          undoPick();
          artistId = s.id;
          title.dispatchEvent(new Event('change', { bubbles: true }));
          title.focus();
          titleList.open(); // what they made
          return false;
        },
      });
      artist.addEventListener('change', () => title.dispatchEvent(new Event('change', { bubbles: true })));
      if (isEdit) opened = read(d.querySelector('form'));
      else (MAKERS[category.value] ? artist : title).focus();
    },
    onSubmit: (form) => {
      const fd = new FormData(form);
      if (!String(fd.get('title') ?? '').trim()) { showError(form, 'title', 'צריך לתת שם'); return null; }
      const data = read(form);
      if (!isEdit && agreed !== data.title && sameAs(data.title, data.category)) { // asks once
        agreed = data.title;
        form.dispatchEvent(new Event('change'));
        return null;
      }
      if (!isEdit) return { action: 'save', data };
      const changed = changedFields(opened, data);
      // The number of episodes is filled in by itself; that must not bring back the place from when the dialog opened.
      if (changed.progress && !changed.category && changed.progress.cur === (opened.progress?.cur ?? 0)) changed.progress = { ...changed.progress, cur: current()?.progress?.cur ?? changed.progress.cur };
      return { action: 'save', data: changed };
    },
  });
}

// ---------------------------------------------------------------------------
// Star Wars title
// ---------------------------------------------------------------------------
export function swDialog({ title = null, defaultFormat = 'film' } = {}) {
  const isEdit = Boolean(title);
  const v = title ?? { title: '', format: defaultFormat, animated: false, released: String(new Date().getFullYear() + 1), seasons: [false], notes: '' };
  const year = v.released.slice(0, 4);
  let opened = null; // the fields as they were when the dialog opened
  const read = (form) => {
    const fd = new FormData(form);
    const y = String(Number(fd.get('year')));
    return {
      title: String(fd.get('title') ?? '').trim(),
      format: fd.get('format'),
      animated: fd.get('animated') === 'on',
      released: y === year && isEdit ? v.released : `${y}-12`,
      seasonCount: Number(fd.get('seasonCount')) || 1,
      notes: String(fd.get('notes') ?? ''),
      poster: fd.get('poster') || null,
    };
  };

  const html = `
    <form class="modal__card" novalidate>
      ${head(isEdit ? 'עריכת כותר' : 'הוספת כותר למלחמת הכוכבים', 'הרשימה מסודרת לפי סדר יציאה')}
      <div class="modal__body">
        ${posterField(v.poster)}
        <label class="field">
          <span class="field__label">שם</span>
          <input class="input" name="title" value="${esc(v.title)}" dir="auto" maxlength="300" autocomplete="off" required>
        </label>
        <div class="field-row">
          <fieldset class="field">
            <legend class="field__label">סוג</legend>
            <div class="segmented">
              <label class="choice choice--seg"><input type="radio" name="format" value="film" ${v.format === 'film' ? 'checked' : ''}><span>${icon('film', { size: 15 })}סרט</span></label>
              <label class="choice choice--seg"><input type="radio" name="format" value="series" ${v.format === 'series' ? 'checked' : ''}><span>${icon('tv', { size: 15 })}סדרה</span></label>
            </div>
          </fieldset>
          <label class="field">
            <span class="field__label">שנת יציאה</span>
            <input class="input input--num" name="year" type="number" inputmode="numeric" min="1977" max="2100" value="${esc(year)}" required>
          </label>
          <label class="field" data-seasons-field ${v.format === 'film' ? 'hidden' : ''}>
            <span class="field__label">עונות</span>
            <input class="input input--num" name="seasonCount" type="number" inputmode="numeric" min="1" max="${MAX_SW_SEASONS}" value="${v.seasons.length}">
          </label>
        </div>
        <label class="check">
          <input type="checkbox" name="animated" ${v.animated ? 'checked' : ''}>
          <span class="check__box">${icon('check', { size: 13 })}</span>
          <span>הפקת אנימציה</span>
        </label>
        <label class="field">
          <span class="field__label">הערות אישיות</span>
          <textarea class="input" name="notes" rows="2" dir="auto">${esc(v.notes)}</textarea>
        </label>
      </div>
      ${foot({ isEdit, saveLabel: isEdit ? 'שמירה' : 'הוספה' })}
    </form>`;

  return openDialog(html, {
    onReady: (d) => {
      wirePosterField(d, () => ({
        category: 'starwars',
        title: d.querySelector('[name=title]').value,
        format: d.querySelector('[name=format]:checked')?.value ?? 'film',
      }));
      const field = d.querySelector('[data-seasons-field]');
      d.querySelectorAll('[name=format]').forEach((r) => r.addEventListener('change', () => { field.hidden = r.value === 'film' && r.checked; }));
      if (isEdit) opened = read(d.querySelector('form'));
      else d.querySelector('[name=title]').focus();
    },
    onSubmit: (form) => {
      const data = read(form);
      if (!data.title) { showError(form, 'title', 'צריך לתת שם'); return null; }
      const y = Number(new FormData(form).get('year'));
      if (!Number.isInteger(y) || y < 1977 || y > 2100) { showError(form, 'year', 'שנה לא תקינה'); return null; }
      return { action: 'save', data: isEdit ? changedFields(opened, data) : data };
    },
  });
}

// ---------------------------------------------------------------------------
// Confirm
// ---------------------------------------------------------------------------
export function confirmDialog({ title, message, confirmLabel = 'אישור', danger = false }) {
  const html = `
    <div class="modal__card modal__card--sm" role="alertdialog" aria-labelledby="confirm-title">
      <div class="modal__body">
        <span class="confirm-icon ${danger ? 'confirm-icon--danger' : ''}">${icon(danger ? 'reset' : 'help', { size: 22 })}</span>
        <h2 class="modal__title" id="confirm-title">${esc(title)}</h2>
        <p class="modal__text">${esc(message)}</p>
      </div>
      <footer class="modal__foot">
        <span class="spacer"></span>
        <button type="button" class="btn btn--ghost" data-dialog="close">ביטול</button>
        <button type="button" class="btn ${danger ? 'btn--danger' : 'btn--primary'}" data-dialog="confirm">${esc(confirmLabel)}</button>
      </footer>
    </div>`;
  return openDialog(html, { onReady: (d) => d.querySelector('[data-dialog=close].btn').focus() }).then(Boolean);
}

/** Read-only list of keyboard shortcuts. */
export function shortcutsDialog(modLabel) {
  const k = (...keys) => keys.map((x) => `<kbd class="kbd">${x}</kbd>`).join('');
  const rows = [
    [k(modLabel, 'K'), 'חיפוש ופקודות'],
    [k('/'), 'חיפוש בעמוד הנוכחי'],
    [k('N'), 'פריט חדש'],
    [k('R'), 'מה עכשיו? (הגרלה)'],
    [k('0'), 'נקודת השמירה'],
    [k('1') + '–' + k('7'), 'מעבר לעולם'],
    [k('8'), 'פרנצ׳ייזים'],
    [k('9'), 'חדר הגביעים'],
    [k('S'), 'בקרוב'],
    [k('H'), 'היסטוריה'],
    [k('G'), 'מעבר בין פוסטרים לרשימה'],
    [k('?'), 'החלון הזה'],
    [k('esc'), 'סגירה'],
  ];
  return openDialog(`
    <div class="modal__card modal__card--sm">
      ${head('קיצורי מקלדת', 'כל האתר עובד גם בלי עכבר.')}
      <div class="modal__body">
        <dl class="shortcuts">${rows.map(([keys, label]) => `<div class="shortcuts__row"><dt>${label}</dt><dd>${keys}</dd></div>`).join('')}</dl>
      </div>
    </div>`);
}
