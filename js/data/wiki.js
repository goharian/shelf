// Small Wikipedia client shared by the title suggestions and the summaries. Free, no key; only the title is sent.

/** What each world is called on Wikipedia: infobox template, article-title hint, and a check on the short description. */
export const WIKI = {
  movies: { en: 'Infobox film', he: 'סרט', kinds: ['film'], heKind: 'סרט', re: /film|movie|סרט|space opera/i },
  tv: { en: 'Infobox television', he: 'תוכנית טלוויזיה', kinds: ['TV series'], heKind: 'סדרת טלוויזיה', re: /series|sitcom|television|\btv\b|show|anime|סדר|תוכנית/i },
  games: { en: 'Infobox video game', he: 'משחק וידאו', kinds: ['video game'], heKind: 'משחק וידאו', re: /game|משחק/i },
  books: { en: 'Infobox book', he: 'ספר', kinds: ['novel', 'book'], heKind: 'ספר', re: /novel|book|fantasy|fiction|memoir|ספר|רומן/i },
  albums: { en: 'Infobox album', he: 'אלבום', kinds: ['album', 'soundtrack'], heKind: 'אלבום', re: /album|soundtrack|\bep\b|אלבום/i },
  podcasts: { en: 'Infobox podcast', he: 'פודקאסט', kinds: ['podcast'], heKind: 'פודקאסט', re: /podcast|פודקאסט|הסכת/i },
};

export const isHebrew = (s) => /[א-ת]/.test(s);
export const plain = (s) => String(s ?? '').toLowerCase().normalize('NFKD').replace(/&/g, 'and').replace(/['’׳]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** For comparing names on the device: accents and vowel points don't count ("Pokémon" is "pokemon"). The collected files use plain(). */
export const nameKey = (s) => plain(String(s ?? '').normalize('NFKD').replace(/\p{M}/gu, ''));
/** "Dune (2021 film)" → "Dune" */
export const bareTitle = (t) => t.replace(/\s*\([^()]*\)\s*$/, '').trim();

export async function getJSON(url, signal) {
  const timeout = AbortSignal.timeout(9000);
  const res = await fetch(url, { signal: signal ? AbortSignal.any?.([signal, timeout]) ?? signal : timeout });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function wikiQuery(lang, params, signal) {
  const j = await getJSON(`https://${lang}.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', origin: '*', ...params })}`, signal);
  return j.query ?? {};
}

/** CirrusSearch filter: every word is in the title, the last one may be half typed. */
export function titleSearch(lang, category, text, { partial = false } = {}) {
  const words = plain(text).split(' ').filter(Boolean).slice(0, 8);
  if (!words.length) return null;
  return `hastemplate:"${WIKI[category][lang]}" ${words.map((w, i) => `intitle:${w}${partial && i === words.length - 1 ? '*' : ''}`).join(' ')}`;
}

/**
 * "Discovery – Daft Punk" → ["Discovery", "Daft Punk"]. The names saved here use a long dash, so the last one counts and
 * dashes inside the name stay ("Daft Punk - Unchained – Daft Punk"). Typed by hand with short dashes: the first one.
 */
export function splitName(title) {
  const t = String(title ?? '').trim();
  const [, name, by] = t.match(/^(.+)\s+[–—]\s+(.+)$/) ?? t.match(/^(.+?)\s+-\s+(.+)$/) ?? [];
  return name ? [name.trim(), by.trim()] : [t, ''];
}

/** Does every typed word begin some word of the text? */
export const startsWords = (text, q) => { const have = plain(text).split(' '); return plain(q).split(' ').every((w) => have.some((x) => x.startsWith(w))); };
