// Backup flows: JSON export / import and reset.

import { confirmDialog } from './dialogs.js';
import { toast } from './toast.js';
import { quoted } from './dom.js';

export function exportBackup(store) {
  const blob = new Blob([store.exportData()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `baklo-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('קובץ הגיבוי ירד', { tone: 'success' });
}

export function importBackup(store, input) {
  input.value = '';
  input.onchange = async () => {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const next = store.parseBackup(text);
      const count = next.items.length + next.starWars.length;
      const ok = await confirmDialog({
        title: 'לשחזר מהגיבוי?',
        message: `הקובץ ${quoted(file.name)} מכיל ${count === 1 ? 'פריט אחד' : `${count} פריטים`}. הרשימה הנוכחית תוחלף בתוכן הגיבוי. במכשירים מסונכרנים זה יקרה בכולם, גם במה שעוד לא הספיק להסתנכרן מהם.`,
        confirmLabel: 'שחזור',
      });
      if (!ok) return;
      store.applyBackup(next);
      toast('הנתונים שוחזרו מהגיבוי', { tone: 'success' });
    } catch (err) {
      toast(err.message || 'השחזור נכשל', { tone: 'error' });
    }
  };
  input.click();
}

export async function resetData(store) {
  const ok = await confirmDialog({
    title: 'לאפס את כל הנתונים?',
    message: 'כל הפריטים וההתקדמות יימחקו, והרשימה תהיה ריקה. במכשירים מסונכרנים זה יקרה בכולם. מומלץ להוריד גיבוי לפני כן.',
    confirmLabel: 'איפוס',
    danger: true,
  });
  if (!ok) return;
  store.reset();
  toast('הרשימה אופסה');
}
