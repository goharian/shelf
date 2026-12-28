// Details of books, albums and podcasts, from pretend sources, and how they are saved.
import { ok } from './ok.mjs';
import { factsOf, hasFacts, subjectGenres } from '../js/data/facts.js';
import { mergeMedia, normalizeMedia, posterKey, readMedia } from '../js/data/media.js';

const claim = (value) => ({ rank: 'normal', mainsnak: { datavalue: { value } } });
const year = (y) => claim({ time: `+${y}-00-00T00:00:00Z` });
const link = (id) => claim({ id });
const PAGES = { // Wikipedia article → description, Wikidata item
  'The Hobbit (novel)': ['1937 novel by J. R. R. Tolkien', 'Q1'], 'Discovery (Daft Punk album)': ['2001 album by Daft Punk', 'Q2'], 'Big Show (podcast)': ['podcast', 'Q3'],
};
const ITEMS = {
  Q1: { P577: [year(1937)], P136: [link('Q10')], P1104: [claim({ amount: '+400' })], P50: [link('Q20')], P179: [link('Q30')] },
  Q2: { P577: [year(2001)], P136: [link('Q11')], P162: [link('Q21')], P264: [link('Q31'), link('Q32')], P2047: [claim({ amount: '+60', unit: 'x/Q7727' })] },
  Q3: { P580: [year(2006)], P577: [year(2005)], P136: [link('Q12')], P371: [link('Q22')] },
};
const HE = { Q10: 'פנטזיה', Q11: 'מוזיקת האוס', Q12: 'הסכת היסטוריה', Q20: 'טולקין', Q21: 'מפיק', Q22: 'מגישה', Q30: 'ארץ התיכונה', Q31: 'Virgin', Q32: 'Other' };
let asked = []; const down = new Set();
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u) => {
  const { host, searchParams: q } = new URL(u);
  asked.push(host);
  if (down.has(host)) throw new Error('down');
  if (host.endsWith('wikipedia.org')) {
    const list = (q.get('titles') ?? '').split('|').filter((t) => PAGES[t]).map((title) => ({ title, index: 1, description: PAGES[title][0], extract: `${title}: ${PAGES[title][0]}.`, pageprops: { wikibase_item: PAGES[title][1] } }));
    return json({ query: { pages: Object.fromEntries(list.map((x, i) => [i, x])) } });
  }
  if (host === 'www.wikidata.org') return json({ entities: Object.fromEntries(q.get('ids').split('|').map((id) => [id, q.get('props') === 'claims' ? { claims: ITEMS[id] } : { labels: { he: { value: HE[id] } } }])) });
  if (host === 'openlibrary.org') {
    const t = q.get('title');
    return json({ docs: t === 'The Hobbit' ? [{ title: 'The Hobbit Companion', first_publish_year: 1990 }, { title: 'The Hobbit', first_publish_year: 1938, number_of_pages_median: 310, subject: ['Fantasy'] }]
      : t === 'Unknown Book' ? [{ title: 'Something Else', first_publish_year: 1800 }] : t === 'Rare Book' ? [{ title: 'Rare Book', first_publish_year: 1999, subject: ['Dragons', 'Science fiction', 'Fantasy fiction', 'Horror'] }] : [] });
  }
  if (host === 'www.theaudiodb.com') return json({ album: q.get('s') === 'Daft Punk' || q.get('a') === 'Small Album' ? [{ strAlbum: q.get('a'), strArtist: q.get('s'), intYearReleased: '2010', strGenre: 'House', strLabel: 'Small Label' }] : null });
  if (host === 'musicbrainz.org') return json({ 'release-groups': [{ id: 'x', title: 'Slow Album', 'first-release-date': '1988-02-01', score: 100, 'artist-credit': [{ name: 'Band' }] }] });
  if (host === 'api.fyyd.de') return json({ data: [{ title: 'Big Show Extra', episode_count: 1, language: 'de' }, { title: 'Big Show', author: 'Network', episode_count: 77, language: 'en-US', lastpub: '2026-12-01T10:00:00+01:00', categories: [129, 183, 9999] }, { title: 'Own Name', author: 'Own Name', episode_count: 3, language: 'he', lastpub: '', categories: [] }] });
  return { ok: false, status: 404 };
};
let media = {};
const store = { getState: () => ({ media }), putMedia: (kind, key, value) => { media = { ...media, [kind]: { ...media[kind], [key]: normalizeMedia({ [kind]: { [key]: value } }, { items: [items[key]], starWars: [] })[kind][key] } }; } };
const items = {};
const at = (category, title, o = {}) => { const e = { category, title, ...o }; items[posterKey(e)] = e; asked = []; return factsOf(store, e); };

ok('only books, albums and podcasts', hasFacts({ category: 'books' }) && hasFacts({ category: 'albums' }) && hasFacts({ category: 'podcasts' }) && !hasFacts({ category: 'games' }) && !hasFacts({ category: 'constructor' }));
const book = await at('books', 'The Hobbit – J.R.R. Tolkien');
ok('a book: Wikidata first, the pages from Open Library, no author when the title has one', book.released === '1937-01-01' && book.genres.join() === 'פנטזיה' && book.pages === 310 && book.series === 'ארץ התיכונה' && !book.by.length, JSON.stringify(book));
const album = await at('albums', 'Discovery – Daft Punk');
ok('an album: year, genre, producer and the first label', album.released === '2001-01-01' && album.genres.join() === 'האוס' && album.by.join() === 'מפיק' && album.label === 'Virgin' && album.minutes === 0, JSON.stringify(album));
const small = await at('albums', 'Small Album – Band');
ok('an album without an article: TheAudioDB', small.released === '2010-01-01' && small.genres.join() === 'האוס' && small.label === 'Small Label', JSON.stringify(small));
ok('the year from MusicBrainz when nobody else has it', (await at('albums', 'Slow Album – Band')).released === '1988-01-01');
const show = await at('podcasts', 'Big Show');
ok('a podcast: exactly this name, start, host, language, episodes', show.released === '2006-01-01' && show.by.join() === 'מגישה' && show.language === 'en' && show.genres.join() === 'היסטוריה' && show.episodes === 77 && show.latest === '2026-12-01', JSON.stringify(show));
ok('its own name is not its author', !(await at('podcasts', 'Own Name')).by.length);
ok('another book is not taken for it', (await at('books', 'Unknown Book')).released === '');
ok('subjects that name a genre, two at most', (await at('books', 'Rare Book')).genres.join() === 'מדע בדיוני,פנטזיה' && subjectGenres(undefined).length === 0);

const again = await at('books', 'The Hobbit – J.R.R. Tolkien');
ok('saved: asked once', asked.length === 0 && JSON.stringify(again) === JSON.stringify(book));
const key = posterKey({ category: 'podcasts', title: 'Big Show' });
media.facts[key] = { ...media.facts[key], t: Date.now() - 8 * 864e5, e: 70 };
ok('a podcast is looked up again after a week', (await at('podcasts', 'Big Show')).episodes === 77 && asked.includes('api.fyyd.de') && media.facts[key].e === 77);
media.facts[key].t = 1; down.add('api.fyyd.de'); down.add('www.wikidata.org');
ok('no connection: what is known stays', (await at('podcasts', 'Big Show')).episodes === 77);
down.clear(); down.add('openlibrary.org');
const part = await at('books', 'The Hobbit – Tolkien');
ok('one source is down: shown, but not saved as the whole answer', part.genres.length === 1 && !media.facts[posterKey({ category: 'books', title: 'The Hobbit – Tolkien' })]);
down.clear();
await at('books', 'The Hobbit – J. Tolkien', { guest: true });
ok('a title that is not in the list is not saved', !media.facts[posterKey({ category: 'books', title: 'The Hobbit – J. Tolkien' })]);

const item = { category: 'books', title: 'B' };
const only = (facts) => normalizeMedia({ facts }, { items: [item], starWars: [] }).facts;
ok('only what is expected is saved, and only for items in the list', JSON.stringify(only({ 'books||b': { r: 'soon', g: ['x', 5], p: -1, la: '<b>', extra: 1, t: 5 }, 'books||other': { r: '2000-01-01', t: 5 } })) === '{"books||b":{"g":["x"],"t":5}}', JSON.stringify(only({ 'books||b': { g: ['x'], t: 5 } })));
const a = { facts: { k: { t: 9 } } }; const b = { facts: { k: { g: ['x'], t: 5 } } };
ok('a find beats a miss, whichever device it is on', mergeMedia(a, b).facts.k.t === 5 && mergeMedia(b, a).facts.k.t === 5);
ok('nothing found: looked up again after three days', readMedia({ facts: { k: { t: Date.now() } } }, 'facts', 'k') && readMedia({ facts: { k: { t: 1 } } }, 'facts', 'k') === undefined);
