import { esc } from './dom.js';
import { icon } from './icons.js';

const host = () => document.getElementById('toasts');

let held = 0; // something covers the page
const open = new Set();
/** The messages wait while something covers them. Returns what lets them go on. */
export function holdToasts() {
  let on = true;
  held += 1;
  open.forEach((t) => t.wait());
  return () => { if (on) { on = false; held -= 1; open.forEach((t) => t.go()); } };
}

/** Show a transient message, optionally with an action button (e.g. undo). It stays while the pointer or the focus is on it. */
export function toast(message, { actionLabel, onAction, tone = 'default', duration = actionLabel ? 8000 : 4500 } = {}) {
  const el = document.createElement('div');
  el.className = `toast toast--${tone}`;
  el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  const ico = tone === 'error' ? 'ban' : tone === 'success' ? 'checkCircle' : 'notes';
  el.innerHTML = `${icon(ico, { size: 16 })}<span class="toast__msg">${esc(message)}</span>${actionLabel ? `<button type="button" class="toast__action">${esc(actionLabel)}</button>` : ''}`;
  host().appendChild(el);

  let timer;
  let hover = false;
  let before = null; // where the focus came from
  const me = {
    wait: () => clearTimeout(timer),
    go: (ms = duration) => { clearTimeout(timer); if (!held && !hover && !before) timer = setTimeout(close, ms); },
  };
  function close() {
    if (!open.delete(me)) return;
    clearTimeout(timer);
    if (el.contains(document.activeElement)) (before?.isConnected && before !== document.body ? before : document.getElementById('view'))?.focus({ preventScroll: true });
    el.classList.add('toast--out');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400);
  }
  el.querySelector('.toast__action')?.addEventListener('click', () => { onAction?.(); close(); });
  el.addEventListener('mouseenter', () => { hover = true; me.wait(); });
  el.addEventListener('mouseleave', () => { hover = false; me.go(2000); });
  el.addEventListener('focusin', (e) => { before ??= e.relatedTarget ?? document.body; me.wait(); });
  el.addEventListener('focusout', (e) => { if (!el.contains(e.relatedTarget)) { before = null; me.go(2000); } });
  open.add(me);
  me.go();
  return close;
}
