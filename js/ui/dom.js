// Tiny DOM helpers.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

/** A name in quotes inside a sentence. The invisible isolates keep an English name whole, brackets and marks included, in Hebrew text. */
export const quoted = (name) => `"\u2068${name}\u2069"`;

/** The direction of a text that may mix languages: a Hebrew text that opens with an English name is still Hebrew (dir="auto" looks only at the first letter). */
export function textDir(text) {
  const count = (re) => (String(text ?? '').match(re) ?? []).length;
  return count(/[א-ת]/g) * 3 >= count(/[a-z]/gi) ? 'rtl' : 'ltr';
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/**
 * Replace a container's HTML while keeping keyboard focus on the "same" control
 * (matched by its data-focus-key attribute). Prevents focus loss on re-render.
 */
export function renderInto(container, html) {
  const active = document.activeElement;
  const key = active && container.contains(active) ? active.getAttribute('data-focus-key') : null;
  container.innerHTML = html;
  if (key) container.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
}

export function formatNumber(n) {
  return new Intl.NumberFormat('he-IL').format(n);
}

export function debounce(fn, ms = 150) {
  let t;
  const run = (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  run.cancel = () => clearTimeout(t);
  return run;
}

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
