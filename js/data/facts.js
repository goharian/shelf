// What the page of a book, an album or a podcast tells: when it came out, genres, who made it, and what fits its kind.
//   books    → Wikidata (through the Wikipedia article) and Open Library
//   albums   → Wikidata and TheAudioDB, MusicBrainz for the year when neither has it
//   podcasts → Wikidata and fyyd
// All free, without a key. The answer is saved in state.media.facts, so it is looked up once for all devices.

import { albumFacts, findAlbums, podcastFacts } from './covers.js';
import { posterKey, readMedia } from './media.js';
import { cleanDetails } from './title-details.js';
import { getJSON, plain, splitName } from './wiki.js';
import { fromWikidata } from './live.js';

const NEWS_MS = 7 * 864e5; // podcasts go on: their last episode is looked up again after a week

// Subjects at Open Library are free text; these are the ones that name a genre. The first that fit count.
const SUBJECTS = [
  [/science fiction/i, 'מדע בדיוני'], [/fantasy/i, 'פנטזיה'], [/horror/i, 'אימה'], [/thriller|suspense/i, 'מותחן'], [/detective|mystery/i, 'מסתורין'], [/romance|love stories/i, 'רומנטי'], [/historical fiction/i, 'רומן היסטורי'],
  [/autobiograph|memoir/i, 'זיכרונות'], [/biograph/i, 'ביוגרפיה'], [/graphic novel|comic/i, 'קומיקס'], [/poetry/i, 'שירה'], [/philosophy/i, 'פילוסופיה'], [/psychology/i, 'פסיכולוגיה'], [/self-help/i, 'עזרה עצמית'],
];
export const subjectGenres = (subjects = []) => SUBJECTS.filter(([re]) => subjects.some((s) => re.test(s))).map(([, he]) => he).slice(0, 2);

async function fromOpenLibrary(title) {
  const [name, author] = splitName(title);
  const ask = async (query) => (await getJSON(`https://openlibrary.org/search.json?${new URLSearchParams({ ...query, fields: 'title,first_publish_year,number_of_pages_median,subject', limit: '5' })}`)).docs ?? [];
  const pick = (docs, wanted) => docs.find((d) => plain(d.title) === plain(wanted)) ?? (author ? docs[0] : null);
  const short = name.split(':').pop().trim(); // "Series: Book" → "Book"
  const book = pick(await ask({ title: name, ...(author && { author }) }), name) ?? (short !== name && author ? pick(await ask({ title: short, author }), short) : null);
  return book ? { r: book.first_publish_year ? `${String(book.first_publish_year).padStart(4, '0')}-01-01` : '', p: book.number_of_pages_median, g: subjectGenres(book.subject) } : null;
}

/** The first source that knows a thing decides. */
function join(parts) {
  const out = {};
  for (const part of parts) for (const [k, v] of Object.entries(part ?? {})) if (!(Array.isArray(out[k]) ? out[k].length : out[k])) out[k] = v;
  return out;
}

const SOURCES = {
  books: (e) => [fromWikidata(e), fromOpenLibrary(e.title)],
  albums: (e) => [fromWikidata(e), albumFacts(e.title)],
  podcasts: (e) => [fromWikidata(e), podcastFacts(e.title)],
};
export const hasFacts = (e) => Object.hasOwn(SOURCES, e.category);

async function find(e) {
  const parts = await Promise.allSettled(SOURCES[e.category](e));
  const found = join(parts.map((p) => p.value));
  if (e.category === 'books') found.p = parts[1].value?.p || found.p; // editions differ; the time to read is counted by this one
  let whole = parts.every((p) => p.status === 'fulfilled');
  if (e.category === 'albums' && !found.r) {
    try { const year = (await findAlbums(e.title))[0]?.year; if (/^\d{4}$/.test(year ?? '')) found.r = `${year}-01-01`; } catch { whole = false; }
  }
  // The name in the title is enough; a podcast's author is often just its own name.
  const said = plain(e.category === 'podcasts' ? e.title : splitName(e.title)[1]);
  if (e.category === 'books' && said) found.by = [];
  else found.by = (found.by ?? []).filter((n) => plain(n) !== said);
  return { found, whole };
}

const inflight = new Map();
function lookup(store, e) {
  const key = posterKey(e);
  if (!inflight.has(key)) {
    inflight.set(key, find(e).then(({ found, whole }) => {
      // With a source that didn't answer it may be only a part: shown now, looked up again next time.
      if (whole && !e.guest) store.putMedia('facts', key, { ...found, t: Date.now() });
      return found;
    }).finally(() => inflight.delete(key)));
  }
  return inflight.get(key);
}

/** The details: the saved ones when there are. Never rejects. */
export async function factsOf(store, e) {
  const saved = readMedia(store.getState().media, 'facts', posterKey(e));
  if (saved && !(e.category === 'podcasts' && Date.now() - saved.t > NEWS_MS)) return cleanDetails(saved);
  const found = await lookup(store, e).catch(() => null);
  return cleanDetails(join([found, saved]));
}
