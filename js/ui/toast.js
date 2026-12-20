import { esc } from './dom.js';
import { icon } from './icons.js';

const host = () => document.getElementById('toasts');

/** Show a transient message, optionally with an action button (e.g. undo). */
export function toast(message, { actionLabel, onAction, tone = 'default', duration = 4500 } = {}) {
  const el = document.createElement('div');
  el.className = `toast toast--${tone}`;
  el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  const ico = tone === 'error' ? 'ban' : tone === 'success' ? 'checkCircle' : 'notes';
  el.innerHTML = `${icon(ico, { size: 16 })}<span class="toast__msg">${esc(message)}</span>${actionLabel ? `<button type="button" class="toast__action">${esc(actionLabel)}</button>` : ''}`;
  host().appendChild(el);

  let timer;
  const close = () => {
    clearTimeout(timer);
    el.classList.add('toast--out');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400);
  };
  el.querySelector('.toast__action')?.addEventListener('click', () => { onAction?.(); close(); });
  timer = setTimeout(close, duration);
  el.addEventListener('mouseenter', () => clearTimeout(timer));
  el.addEventListener('mouseleave', () => { timer = setTimeout(close, 2000); });
  return close;
}
