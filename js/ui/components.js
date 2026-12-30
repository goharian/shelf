// Small presentational building blocks rendered as HTML strings.

import { displayTitle } from '../data/titles.js';
import { STATUSES, STATUS_MAP, PRIORITY_MAP, CATEGORY_MAP, statusLabel } from '../data/constants.js';
import { seasonCount, seasonsText } from '../data/episodes.js';
import { resolvePoster, lookupPoster, replacePoster, largePoster, posterShape } from '../data/posters.js';
import { esc } from './dom.js';
import { icon } from './icons.js';

export function statusBadge(statusId) {
  const s = STATUS_MAP[statusId];
  return `<span class="status-badge" style="--c:${s.color}">${icon(s.icon, { size: 14 })}<span>${s.label}</span></span>`;
}

/** Status pill that doubles as an inline <select> for quick changes. */
export function statusSelect(item) {
  const s = STATUS_MAP[item.status];
  const options = STATUSES.map((o) => `<option value="${o.id}" ${o.id === item.status ? 'selected' : ''}>${statusLabel(o.id, item.category)}</option>`).join('');
  return `<label class="status-select" style="--c:${s.color}" title="שינוי סטטוס">
      ${icon(s.icon, { size: 14 })}
      <select data-action="quick-status" data-id="${esc(item.id)}" data-focus-key="status-${esc(item.id)}" aria-label="סטטוס עבור ${esc(displayTitle(item))}">${options}</select>
      ${icon('chevronDown', { size: 12, cls: 'status-select__caret' })}
    </label>`;
}

export function priorityBadge(priorityId, { withLabel = true } = {}) {
  const p = PRIORITY_MAP[priorityId];
  const bars = [1, 2, 3].map((n) => `<i class="${n <= p.rank ? 'on' : ''}" style="height:${4 + n * 3}px"></i>`).join('');
  return `<span class="priority" style="--c:${p.color}" title="עדיפות ${p.label}">
      <span class="priority__bars" aria-hidden="true">${bars}</span>
      ${withLabel ? `<span class="priority__label">${p.label}</span>` : `<span class="sr-only">עדיפות ${p.label}</span>`}
    </span>`;
}

export function ratingBadge(rating) {
  if (!rating) return '';
  return `<span class="rating" title="דירוג ${rating} מתוך 10">${icon('star', { size: 13, fill: true })}<bdi dir="ltr"><b>${rating}</b><span class="rating__of">/10</span></bdi></span>`;
}

export function categoryChip(categoryId, size = 40) {
  const c = CATEGORY_MAP[categoryId];
  return `<span class="cat-chip" style="--c:${c.color};--s:${size}px">${icon(c.icon, { size: Math.round(size * 0.48) })}</span>`;
}

export function progressBar(percent, { color = 'var(--accent)', cls = '', label = '' } = {}) {
  return `<div class="bar ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}" ${label ? `aria-label="${esc(label)}"` : ''} style="--c:${color}">
      <span class="bar__fill" style="width:${percent}%"></span>
    </div>`;
}

/** Update an existing progress bar in place so the CSS width transition plays. */
export function setBar(el, percent) {
  if (!el) return;
  el.setAttribute('aria-valuenow', percent);
  const fill = el.querySelector('.bar__fill');
  if (fill) fill.style.width = `${percent}%`;
}

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

export function progressRing(percent, { size = 132, color = 'var(--accent)', label = '' } = {}) {
  const offset = RING_C * (1 - percent / 100);
  return `<div class="ring" style="--size:${size}px;--c:${color}" role="img" aria-label="${esc(label || `${percent}% הושלמו`)}">
      <svg viewBox="0 0 120 120" width="${size}" height="${size}">
        <circle class="ring__track" cx="60" cy="60" r="${RING_R}"/>
        <circle class="ring__fill" cx="60" cy="60" r="${RING_R}" stroke-dasharray="${RING_C.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" data-offset="${offset.toFixed(2)}"/>
      </svg>
      <div class="ring__label"><b>${percent}<small>%</small></b><span>הושלמו</span></div>
    </div>`;
}

export function setRing(el, percent) {
  if (!el) return;
  const fill = el.querySelector('.ring__fill');
  const offset = RING_C * (1 - percent / 100);
  fill.style.strokeDashoffset = offset.toFixed(2);
  const b = el.querySelector('.ring__label b');
  if (b) b.innerHTML = `${percent}<small>%</small>`;
  el.setAttribute('aria-label', `${percent}% הושלמו`);
}

/** Animate rings & bars from zero on first paint. */
export function animateIn(root) {
  root.querySelectorAll('.ring__fill').forEach((c) => {
    const target = c.style.strokeDashoffset || c.getAttribute('stroke-dashoffset');
    c.style.strokeDashoffset = RING_C.toFixed(2);
    requestAnimationFrame(() => requestAnimationFrame(() => { c.style.strokeDashoffset = target; }));
  });
  root.querySelectorAll('.bar__fill').forEach((f) => {
    const target = f.style.width;
    f.style.width = '0%';
    requestAnimationFrame(() => requestAnimationFrame(() => { f.style.width = target; }));
  });
}

// ---------------------------------------------------------------------------
// Posters
// ---------------------------------------------------------------------------

/**
 * Poster frame. Shows the category artwork as a placeholder; the image fades in once loaded.
 * Unknown posters are marked pending and filled by hydratePosters() after render.
 * `large`: the small picture shows at once, and a sharper copy takes its place when it is ready to be drawn.
 */
export function poster(entity, { cls = '', shape, large = false } = {}) {
  const cat = CATEGORY_MAP[entity.category];
  const url = resolvePoster(entity);
  const s = shape ?? posterShape(entity.category);
  return `<span class="poster poster--${s} ${url === undefined ? 'poster--pending' : ''} ${cls}" style="--c:${cat.color}"
      data-pcat="${esc(entity.category)}" data-ptitle="${esc(entity.title)}" data-pformat="${esc(entity.format ?? '')}" ${large ? 'data-plarge' : ''} aria-hidden="true">
      <span class="poster__ph">${icon(cat.icon, { size: 20 })}</span>
      ${url ? posterImg(url, large) : ''}
    </span>`;
}

const sharp = new Set(); // large copies that already arrived
function posterImg(url, large = false) {
  const big = large ? largePoster(url) : null;
  return `<img class="poster__img" src="${esc(sharp.has(big) ? big : url)}" ${big && !sharp.has(big) ? `data-large="${esc(big)}"` : ''} alt="" ${large ? 'decoding="sync"' : 'loading="lazy" decoding="async"'} referrerpolicy="no-referrer">`;
}

function sharpen(img) {
  const big = img.dataset.large;
  if (!big) return;
  delete img.dataset.large;
  const copy = new Image();
  copy.className = 'poster__img';
  copy.alt = '';
  copy.decoding = 'sync';
  copy.referrerPolicy = 'no-referrer';
  copy.src = big;
  // A new address on the picture itself would leave it empty for a moment, so the finished copy is put in its place.
  copy.decode().then(() => { sharp.add(big); markIfLoaded(copy); if (img.isConnected) img.replaceWith(copy); }, () => { /* the small one stays */ });
}

/** "5 seasons" on a series. Stays in the page while unknown, so refreshSeasons() can fill it in. */
export const seasonsTag = (e, media, cls = 'seasons-n') => (e.category === 'tv' ? `<span class="${cls}" data-seasons="${esc(e.id)}">${seasonsText(seasonCount(e, media))}</span>` : '');
export function refreshSeasons(root, state) {
  for (const el of root.querySelectorAll('[data-seasons]')) {
    const e = state.items.find((i) => i.id === el.dataset.seasons);
    const text = e ? seasonsText(seasonCount(e, state.media)) : '';
    if (el.textContent !== text) el.textContent = text;
  }
}

/** Mark already-loaded images visible and look up any pending posters inside `root`. */
export function hydratePosters(root) {
  root.querySelectorAll('.poster__img').forEach((img) => { markIfLoaded(img); sharpen(img); });
  root.querySelectorAll('.poster--pending').forEach((el) => {
    lookupPoster(entityOf(el)).then((url) => {
      el.classList.remove('poster--pending');
      showPoster(el, url);
    });
  });
}
const entityOf = (el) => ({ category: el.dataset.pcat, title: el.dataset.ptitle, format: el.dataset.pformat || undefined });
function showPoster(el, url) {
  if (!url || !el.isConnected || el.querySelector('.poster__img')) return;
  el.insertAdjacentHTML('beforeend', posterImg(url, 'plarge' in el.dataset));
  markIfLoaded(el.querySelector('.poster__img'));
  sharpen(el.querySelector('.poster__img'));
}

/** An automatic picture was replaced (posters.js): the lists show the new one at once. The page of an item redraws its own. */
export function swapPosters(entity, before, url) {
  for (const frame of document.querySelectorAll('.poster')) {
    if ('plarge' in frame.dataset || frame.dataset.pcat !== entity.category || frame.dataset.ptitle !== entity.title) continue;
    const img = frame.querySelector('.poster__img'); // none when the old address didn't load
    if (img && img.getAttribute('src') !== before) continue;
    img?.remove();
    showPoster(frame, url);
  }
}

function markIfLoaded(img) {
  if (!img.complete || !img.naturalWidth) return;
  img.classList.add('is-loaded');
  img.classList.toggle('is-wide', img.naturalWidth > img.naturalHeight * 0.9);
}

/** Global listeners: fade images in on load; fall back to the placeholder on error. */
export function installPosterListeners() {
  document.addEventListener('load', (e) => {
    if (e.target.classList?.contains('poster__img')) markIfLoaded(e.target);
  }, true);
  document.addEventListener('error', (e) => {
    const el = e.target;
    if (el.dataset?.broken === 'parent') el.parentElement?.remove(); // no inline handlers: the page's policy blocks them
    else if (el.dataset?.broken === 'self') el.remove();
    else if (el.classList?.contains('poster__img')) {
      const frame = el.closest('.poster');
      el.remove();
      if (frame) replacePoster(entityOf(frame), el.src).then((url) => showPoster(frame, url));
    }
  }, true);
}

/**
 * With a finger the bin is easily hit instead of the button beside it, so the row asks first.
 * "No" is where the bin was: a double tap removes nothing. The page handles `delete-yes` and `delete-no`.
 */
export function askBeforeRemove() {
  let stop = null;
  return {
    stop: () => stop?.(),
    /** False when there is no need to ask (a mouse). */
    ask(bin, id) {
      stop?.();
      if (!window.matchMedia('(max-width: 720px), (hover: none)').matches) return false;
      const bar = bin.closest('.tile__bar, .sw-item__tools');
      const before = bar.innerHTML;
      bar.classList.add('is-asking');
      bar.innerHTML = `<button type="button" class="tile__yes" data-action="delete-yes" data-id="${esc(id)}">${icon('trash', { size: 14 })}<span>להסיר?</span></button><button type="button" class="tile__no" data-action="delete-no">לא</button>`;
      bar.querySelector('.tile__no').focus({ preventScroll: true });
      const timer = setTimeout(() => stop?.(), 5000);
      stop = () => {
        clearTimeout(timer);
        stop = null;
        const hadFocus = bar.contains(document.activeElement);
        if (bar.querySelector('.tile__yes')) bar.innerHTML = before;
        if (hadFocus) bar.querySelector('[data-action="delete"]')?.focus({ preventScroll: true });
        bar.classList.remove('is-asking');
      };
      return true;
    },
  };
}
