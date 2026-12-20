// Sync setup / status dialog. The data work lives in data/sync.js; this only collects the token
// and shows what's going on.

import { openDialog } from './dialogs.js';
import { esc } from './dom.js';
import { icon } from './icons.js';
import { toast } from './toast.js';

const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=' + encodeURIComponent('מדף — סנכרון');

export function relTime(iso) {
  if (!iso) return 'עוד לא';
  const sec = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
  if (sec < 45) return 'עכשיו';
  const min = Math.round(sec / 60);
  if (min < 60) return min === 1 ? 'לפני דקה' : `לפני ${min} דק׳`;
  const hr = Math.round(min / 60);
  if (hr < 24) return hr === 1 ? 'לפני שעה' : `לפני ${hr} שעות`;
  return new Date(iso).toLocaleDateString('he-IL', { day: 'numeric', month: 'short' });
}

const head = (title, sub) => `
  <header class="modal__head">
    <div><h2 class="modal__title">${title}</h2>${sub ? `<p class="modal__sub">${sub}</p>` : ''}</div>
    <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button>
  </header>`;

function connectView(status) {
  const authProblem = status.connected && status.state === 'auth';
  return `
    <form class="modal__card" novalidate>
      ${head('סנכרון בין מכשירים', 'הטלפון והמחשב יראו את אותם נתונים, ושינוי באחד יופיע בשני.')}
      <div class="modal__body">
        ${authProblem ? `<p class="sync-alert">${icon('ban', { size: 16 })}<span>${esc(status.error)}. הדביקו מפתח חדש כדי להמשיך לסנכרן.</span></p>` : ''}
        <ol class="sync-steps">
          <li><b>יוצרים מפתח ב-GitHub.</b> <a href="${TOKEN_URL}" target="_blank" rel="noopener noreferrer">פתיחת דף יצירת המפתח ${icon('external', { size: 12 })}</a><br>
            ההרשאה <code>gist</code> כבר מסומנת. ב-Expiration בוחרים <bdi>No expiration</bdi> (או תאריך רחוק), ולוחצים <bdi>Generate token</bdi> בתחתית הדף.</li>
          <li><b>מעתיקים את המפתח ומדביקים אותו כאן.</b> כדאי לשמור אותו גם במנהל הסיסמאות: GitHub מציג אותו פעם אחת בלבד.</li>
          <li><b>בטלפון</b> פותחים את האתר, בתפריט בוחרים "חיבור בין מכשירים" ומדביקים את אותו מפתח.</li>
        </ol>
        <label class="field">
          <span class="field__label">מפתח גישה</span>
          <input class="input sync-token" name="token" type="password" autocomplete="off" spellcheck="false" dir="ltr" placeholder="ghp_…" required>
          <span class="field__error" data-ref="err" hidden></span>
        </label>
        <p class="sync-note">${icon('shield', { size: 14 })}<span>המפתח נשמר רק בדפדפן הזה ומאפשר גישה ל-Gists בלבד. הנתונים נשמרים כקובץ Gist סודי בחשבון שלכם.</span></p>
      </div>
      <footer class="modal__foot">
        <span class="spacer"></span>
        <button type="button" class="btn btn--ghost" data-dialog="close">ביטול</button>
        <button type="submit" class="btn btn--primary" data-ref="submit">${icon('check', { size: 16 })}<span>חיבור</span></button>
      </footer>
    </form>`;
}

function statusView(status) {
  const line = status.state === 'syncing' ? 'מסנכרן…'
    : status.error ? esc(status.error)
    : `סנכרון אחרון: ${relTime(status.lastSyncAt)}`;
  return `
    <div class="modal__card modal__card--sm">
      ${head('סנכרון בין מכשירים')}
      <div class="modal__body">
        <div class="sync-card ${status.error ? 'sync-card--error' : ''}">
          <span class="sync-card__icon">${icon(status.error ? 'ban' : 'checkCircle', { size: 20 })}</span>
          <div>
            <p class="sync-card__title">${status.error ? 'יש בעיה בסנכרון' : 'הסנכרון פעיל'}</p>
            <p class="sync-card__sub">מחובר כ-<bdi>${esc(status.login ?? '')}</bdi></p>
            <p class="sync-card__sub" data-ref="line">${line}</p>
          </div>
        </div>
        <p class="modal__text">כדי לחבר מכשיר נוסף, פותחים בו את האתר, בוחרים בתפריט "חיבור בין מכשירים" ומדביקים מפתח עם הרשאת <code>gist</code> מאותו חשבון.</p>
      </div>
      <footer class="modal__foot">
        <button type="button" class="btn btn--danger-ghost" data-sync="disconnect">ניתוק המכשיר</button>
        <span class="spacer"></span>
        <button type="button" class="btn btn--ghost" data-dialog="close">סגירה</button>
        <button type="button" class="btn btn--primary" data-sync="now">${icon('reset', { size: 16 })}<span>סנכרון עכשיו</span></button>
      </footer>
    </div>`;
}

export function syncDialog(sync) {
  const status = sync.getStatus();
  const needsToken = !status.connected || status.state === 'auth';

  if (needsToken) {
    let busy = false;
    return openDialog(connectView(status), {
      onReady: (dialog) => dialog.querySelector('.sync-token').focus(),
      onSubmit: (form) => {
        if (busy) return false;
        const input = form.elements.token;
        const err = form.querySelector('[data-ref="err"]');
        const submit = form.querySelector('[data-ref="submit"]');
        const showError = (msg) => { err.textContent = msg; err.hidden = false; input.closest('.field').classList.add('field--error'); };
        if (!input.value.trim()) { showError('הדביקו את המפתח שיצרתם ב-GitHub'); input.focus(); return false; }
        busy = true;
        submit.disabled = true;
        submit.innerHTML = '<span class="spinner"></span><span>מתחבר…</span>';
        sync.connect(input.value).then((s) => {
          toast(`הסנכרון פעיל · מחובר כ-${s.login}`, { tone: 'success' });
          form.querySelector('[data-dialog="close"]').click();
        }).catch((e) => {
          showError(e.message || 'החיבור נכשל');
          submit.disabled = false;
          submit.innerHTML = `${icon('check', { size: 16 })}<span>חיבור</span>`;
          busy = false;
        });
        return false;
      },
    });
  }

  return openDialog(statusView(status), {
    onReady: (dialog) => {
      const off = sync.onStatus((s) => {
        const line = dialog.querySelector('[data-ref="line"]');
        if (line) line.textContent = s.state === 'syncing' ? 'מסנכרן…' : s.error ? s.error : `סנכרון אחרון: ${relTime(s.lastSyncAt)}`;
      });
      dialog.addEventListener('close', off);
      dialog.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-sync]');
        if (!btn) return;
        if (btn.dataset.sync === 'now') sync.syncNow();
        if (btn.dataset.sync === 'disconnect') {
          sync.disconnect();
          toast('המכשיר נותק מהסנכרון. הנתונים נשארו בו.');
          dialog.querySelector('[data-dialog="close"]').click();
        }
      });
    },
  });
}
