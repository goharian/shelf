// "Remind me": puts a release date in the user's own calendar, which does the notifying.

import { openDialog } from './dialogs.js';
import { dateLabel } from '../data/releases.js';
import { esc } from './dom.js';
import { icon } from './icons.js';

const compact = (iso) => iso.replace(/-/g, '');
const nextDay = (iso) => new Date(Date.parse(`${iso}T00:00:00Z`) + 864e5).toISOString().slice(0, 10);
const heading = (title) => `יוצא היום: ${title}`;

export const googleURL = ({ title, date }) => `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: heading(title), dates: `${compact(date)}/${compact(nextDay(date))}` })}`;

/** RFC 5545: escaped text, CRLF, lines of at most 75 bytes. */
export function icsFile({ title, date, id }, now = new Date()) {
  const text = (s) => s.replace(/\\/g, '\\\\').replace(/([;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
  const fold = (line) => {
    const out = []; let cur = ''; let size = 0;
    for (const ch of line) {
      const n = new TextEncoder().encode(ch).length;
      if (size + n > 73) { out.push(cur); cur = ' '; size = 1; }
      cur += ch; size += n;
    }
    return [...out, cur].join('\r\n');
  };
  const alarm = (trigger) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(heading(title))}`, `TRIGGER:${trigger}`, 'END:VALARM'];
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Baklo//Releases//HE', 'BEGIN:VEVENT',
    `UID:${id}@shelf`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${compact(date)}`, `DTEND;VALUE=DATE:${compact(nextDay(date))}`, `SUMMARY:${text(heading(title))}`, 'TRANSP:TRANSPARENT',
    ...alarm('-PT14H'), ...alarm('PT9H'), // 10:00 the day before, 9:00 on the day
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(fold).join('\r\n');
}

/** Button that opens the dialog from any page (handled in main.js). Only for exact dates that are still ahead. */
export const remindButton = ({ title, release, id }, { cls = 'px-btn px-btn--sm', label = 'תזכורת ביומן' } = {}) => (release?.precision === 'day' && Date.parse(`${release.date}T23:59:59`) > Date.now()
  ? `<button type="button" class="${cls}" data-action="remind" data-title="${esc(title)}" data-date="${release.date}" data-uid="${esc(id)}" aria-label="תזכורת ביומן: ${esc(title)}" title="תזכורת ביומן">${icon('calendar', { size: label ? 14 : 16 })}${label ? `<span>${label}</span>` : ''}</button>` : '');

export function calendarDialog({ title, date, id }) {
  return openDialog(`
    <div class="modal__card modal__card--sm">
      <header class="modal__head"><div><h2 class="modal__title">תזכורת ביומן</h2><p class="modal__sub"><bdi>${esc(title)}</bdi> · ${dateLabel({ date, precision: 'day' })}</p></div>
        <button type="button" class="icon-btn" data-dialog="close" aria-label="סגירה">${icon('x')}</button></header>
      <div class="modal__body">
        <a class="btn btn--primary" href="${esc(googleURL({ title, date }))}" target="_blank" rel="noopener noreferrer" data-dialog="confirm">${icon('calendar', { size: 16 })}<span>Google Calendar</span></a>
        <button type="button" class="btn btn--ghost" data-ics>${icon('download', { size: 16 })}<span>iPhone, Outlook או יומן אחר</span></button>
        <p class="sync-note">${icon('hourglass', { size: 14 })}<span>אם התאריך ישתנה, האתר יתעדכן אבל האירוע ביומן לא.</span></p>
      </div>
    </div>`, {
    onReady: (d) => d.querySelector('[data-ics]').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([icsFile({ title, date, id })], { type: 'text/calendar;charset=utf-8' }));
      a.download = `${title.replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'release'}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      d.querySelector('[data-dialog="close"]').click();
    }),
  });
}
