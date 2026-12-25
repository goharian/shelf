// Authors and their books, for the book form. Only the typed text is sent.
//   authors → Open Library, or Wikidata when the name is typed in Hebrew (it knows how names are spelled here)
//   books   → Open Library, the most read first; for Hebrew names the books on Hebrew Wikipedia come before them

import { bareTitle, getJSON, isHebrew, plain, startsWords, wikiQuery } from './wiki.js';
import { suggest } from './suggest.js';

const OPEN_LIBRARY = 'https://openlibrary.org/search.json?';
const wikidata = (params, signal) => getJSON(`https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`, signal);
const tight = (s) => plain(s).replace(/ /g, ''); // "J.R.R. Tolkien" = "JRR Tolkien"

/** From books sorted by readers: whoever wrote most of the well-read ones comes first; one line per name. */
export function rankAuthors(docs, q) {
  const all = new Map();
  for (const d of docs) {
    (d.author_name ?? []).forEach((name, i) => {
      const id = d.author_key?.[i];
      if (!id) return;
      const a = all.get(tight(name)) ?? { name, title: name, poster: null, ids: new Map(), known: 0 };
      a.known += 1;
      a.ids.set(id, (a.ids.get(id) ?? 0) + 1);
      all.set(tight(name), a);
    });
  }
  const list = [...all.values()];
  const fits = list.filter((a) => startsWords(a.name, q) || tight(a.name).startsWith(tight(q)));
  return (fits.length ? fits : list).sort((a, b) => b.known - a.known).slice(0, 7)
    .map(({ ids, known, ...a }) => ({ ...a, id: [...ids].sort((x, y) => y[1] - x[1])[0][0] }));
}

const WRITER = /סופר|משורר|מחבר|היסטוריון|פילוסוף|עיתונא|מחזא|מאייר/;
/** Wikidata knows everyone who ever signed a book; people known for writing, and names that begin with the text, first. */
const hebrewScore = (a, key) => (WRITER.test(a.sub) ? 2 : 0) + (plain(a.name).startsWith(key) ? 1 : 0);

const authorCache = new Map();
async function findAuthors(text, signal) {
  const key = plain(text);
  if (authorCache.has(key)) return authorCache.get(key);
  const words = key.split(' ');
  let list = [];
  if (isHebrew(text)) {
    const j = await wikidata({
      action: 'query', generator: 'search', gsrsearch: `${words.join(' ')}* haswbstatement:P31=Q5 haswbstatement:P648`, gsrlimit: '50', gsrsort: 'incoming_links_desc',
      prop: 'entityterms', wbetterms: 'label|description|alias', wbetlanguage: 'he',
    }, signal);
    list = Object.values(j.query?.pages ?? {}).sort((a, b) => a.index - b.index)
      .map((p) => ({ id: p.title, name: p.entityterms?.label?.[0], sub: p.entityterms?.description?.[0] ?? '', names: [...(p.entityterms?.label ?? []), ...(p.entityterms?.alias ?? [])] }))
      .filter((a) => a.name && a.names.some((n) => startsWords(n, text)))
      .sort((a, b) => hebrewScore(b, key) - hebrewScore(a, key)).slice(0, 7)
      .map((a) => ({ id: a.id, name: a.name, title: a.name, sub: a.sub, poster: null }));
  } else {
    const ask = async (all) => {
      const q = `author:(${all.map((w, i) => (i === all.length - 1 ? `${w}*` : w)).join(' AND ')})`;
      const j = await getJSON(OPEN_LIBRARY + new URLSearchParams({ q, sort: 'readinglog', limit: '40', fields: 'author_key,author_name' }), signal);
      return rankAuthors(j.docs ?? [], text);
    };
    list = await ask(words);
    if (!list.length && words.length > 1 && /^[a-z]{2,3}$/.test(words[0])) list = await ask([...words[0], ...words.slice(1)]); // "jrr tolkien"
  }
  authorCache.set(key, list);
  return list;
}

export async function suggestAuthors(text, { signal, onList }) {
  try { onList(await findAuthors(text.trim(), signal), true); } catch { if (!signal?.aborted) onList([], true, true); }
}

const SETS = /box(ed)?[ -]?set|collection\/set|\[(collection|set)|\b\d+[ -]books?\b|\bbooks? \d+ ?[-–] ?\d+|\(series\)|\bseti\b/i;
const ROMANIZED = /[ʻʼḥḳṿṭẓ]/i; // "Pitʻom be-ʻomeḳ": Hebrew titles in catalogue spelling, no use on a shelf

/** Every book once, under its most read entry; boxed sets are left out. */
export function tidyBooks(books) {
  const seen = new Set();
  return books.filter((b) => {
    const key = tight(b.name);
    if (!key || seen.has(key) || SETS.test(b.name) || ROMANIZED.test(b.name)) return false;
    seen.add(key);
    return true;
  });
}

async function fromOpenLibrary(author, signal) {
  let ids = [author.id];
  if (author.id.startsWith('Q')) {
    const j = await wikidata({ action: 'wbgetclaims', property: 'P648', entity: author.id }, signal);
    ids = (j.claims?.P648 ?? []).map((c) => c.mainsnak?.datavalue?.value).filter((v) => /^OL\d+A$/.test(v));
    if (!ids.length) return [];
  }
  const j = await getJSON(OPEN_LIBRARY + new URLSearchParams({ q: `author_key:(${ids.join(' OR ')})`, sort: 'readinglog', limit: '100', fields: 'title,first_publish_year,cover_i,author_key,author_name' }), signal);
  return (j.docs ?? []).map((d) => ({
    name: d.title, year: String(d.first_publish_year ?? ''),
    // An English title goes with the name in English, so covers and page counts can be found by it.
    author: isHebrew(d.title) ? author.name : d.author_name?.[Math.max(0, d.author_key?.findIndex((k) => ids.includes(k)) ?? 0)] ?? author.name,
    poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : null,
  }));
}

async function fromHebrewWikipedia(author, signal) {
  if (!isHebrew(author.name)) return [];
  const { pages = {} } = await wikiQuery('he', {
    generator: 'search', gsrsearch: `hastemplate:"ספר" "${author.name.replace(/"/g, ' ')}"`, gsrlimit: '50', gsrsort: 'incoming_links_desc',
    prop: 'description|pageimages', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any', pilimit: '50',
  }, signal);
  return Object.values(pages).sort((a, b) => a.index - b.index)
    .filter((p) => ` ${plain(p.description)} `.includes(`${plain(author.name)} `)) // others only mention the author
    .map((p) => ({ name: bareTitle(p.title), year: p.description.match(/\b(1[5-9]|20)\d{2}\b/)?.[0] ?? '', author: author.name, poster: /\.svg/i.test(p.thumbnail?.source ?? '.svg') ? null : p.thumbnail.source.split('?')[0] }));
}

const bookCache = new Map();
async function booksOf(author, signal) {
  if (bookCache.has(author.id)) return bookCache.get(author.id);
  const parts = await Promise.allSettled([fromHebrewWikipedia(author, signal), fromOpenLibrary(author, signal)]);
  if (parts[1].status === 'rejected' && !parts[0].value?.length) throw parts[1].reason;
  const list = tidyBooks(parts.flatMap((p) => p.value ?? []));
  if (parts.every((p) => p.status === 'fulfilled')) bookCache.set(author.id, list);
  return list;
}

/** Books by the chosen author that fit the text (the best known when it is empty). */
export async function suggestBooksOf(author, text, { signal, onList }) {
  const q = text.trim();
  try {
    onList([], false);
    const found = author.id ? author : (await findAuthors(author.name, signal)).find((a) => tight(a.name) === tight(author.name));
    const list = found ? (await booksOf(found, signal)).filter((b) => !q || startsWords(b.name, q)) : [];
    if (signal?.aborted) return;
    if (list.length || !q) onList(list.slice(0, 80).map((b) => ({ ...b, title: b.name, sub: b.author === author.name ? '' : b.author, authorId: found?.id })), true);
    else await suggest('books', q, { signal, onList }); // someone else's, or an unusual spelling
  } catch { if (!signal?.aborted) onList([], true, true); }
}
