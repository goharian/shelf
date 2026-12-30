// Posters found by name: the article has to be about a film (series, book) of that name, and what was saved before is corrected.
import { ok } from './ok.mjs';

const saved = {};
globalThis.localStorage = { getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = String(v); }, removeItem: (k) => { delete saved[k]; } };
const { connectPosters, recheckPosters, resolvePoster, searchPosters } = await import('../js/data/posters.js');
const { createStore } = await import('../js/data/store.js');
const { mergeMedia, normalizeMedia, posterKey } = await import('../js/data/media.js');
const { shardOf } = await import('../js/data/games.js');

const pic = (name) => ({ source: `https://upload.wikimedia.org/${name}.jpg?x=1` });
const page = (title, description, thumb = title.replace(/\W+/g, '_')) => ({ title, description, extract: '', ...(thumb && { thumbnail: pic(thumb) }) });
const EN = Object.fromEntries([
  page('Dune', 'Hill of loose sand', 'sand'), page('Dune (2021 film)', '2021 film by Denis Villeneuve'), page('Dune (1984 film)', '1984 film by David Lynch'),
  page('Parasitism', 'Relationship between species', 'fish'), page('Parasite (2019 film)', '2019 film by Bong Joon-ho'),
  page('Joker (character)', 'Fictional character in films', 'character'), page('Titanic', 'British ocean liner', 'ship'), page('Titanic (1997 film)', '1997 film by James Cameron'),
  page('Spider-Man: Into the Spider-Verse', '2018 American animated film'), page('Mad Max: Fury Road', '2015 film by George Miller'), page('Mad Max', 'Australian media franchise', 'franchise'),
  page('Something Else', '2001 film', 'other'), page('Laws of Gravity (film)', '1992 film by Nick Gomez'), page('Gravity', 'Attraction of masses', 'apple'),
  { ...page('Gravity (2013 film)', 'Science fiction thriller by Alfonso Cuarón'), extract: 'Gravity is a 2013 science fiction film.' },
  { ...page('Lost Song', '1999 work by Someone', 'song'), extract: 'Lost Song is a song. It was used in a film.' },
].map((p) => [p.title, p]));
const REDIRECTS = { Parasite: 'Parasitism', 'Joker (film)': 'Joker (character)' };
const FOUND = { spiderman: ['Something Else', 'Spider-Man: Into the Spider-Verse'], unheard: ['Something Else'], joker: ['Joker (character)'], gravity: ['Laws of Gravity (film)'] };
const HE = [{ index: 1, title: 'טיטאניק', langlinks: [{ '*': 'Titanic' }] }, { index: 2, title: 'טיטניק (סרט, 1997)', langlinks: [{ '*': 'Titanic (1997 film)' }] }];
const KNOWN = { dune: [[438631, 'm', 2021], [841, 'm', 1984]], parasite: [[496243, 'm', 2019]] };
let refuse = false;
let asked = 0;
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u) => {
  const { host, pathname, searchParams: q } = new URL(u);
  asked += 1;
  if (refuse) return { ok: false, status: 429 };
  if (pathname.includes('/screen/')) return json(Object.fromEntries(Object.entries(KNOWN).filter(([k]) => pathname.endsWith(`/${shardOf(k)}.json`))));
  if (host === 'api.tvmaze.com') return json([{ show: { name: 'Dark Matter', premiered: '2015-01-01', image: { medium: 'https://t/matter.jpg' } } }, { show: { name: 'Dark', premiered: '2017-12-01', image: { medium: 'https://t/dark.jpg' } } }]);
  if (host === 'openlibrary.org') return json({ docs: [{ title: 'Dune Messiah', cover_i: 1 }, { title: 'Dune', cover_i: 2 }] });
  if (host === 'he.wikipedia.org') return json({ query: { pages: Object.fromEntries(HE.map((p, i) => [i, p])) } });
  if (q.get('generator')) {
    const [, names] = Object.entries(FOUND).find(([k]) => q.get('gsrsearch').toLowerCase().startsWith(k)) ?? [];
    return json({ query: { pages: Object.fromEntries((names ?? []).map((n, i) => [i, { ...EN[n], index: i + 1 }])) } });
  }
  const titles = q.get('titles').split('|');
  return json({ query: { redirects: titles.filter((t) => REDIRECTS[t]).map((from) => ({ from, to: REDIRECTS[from] })), pages: Object.fromEntries(titles.map((t, i) => [i, EN[REDIRECTS[t] ?? t] ?? { title: t, missing: '' }])) } });
};
const film = async (title, n = 1) => (await searchPosters({ category: 'movies', title }, n)).map((x) => x.label);

ok('a film named like a thing', (await film('Dune'))[0] === 'Dune (2021 film)' && (await film('Parasite'))[0] === 'Parasite (2019 film)', (await film('Parasite')).join());
ok('a description that does not say it is a film', (await film('Gravity (2013)'))[0] === 'Gravity (2013 film)' && !(await film('Lost Song')).length);
ok('one word inside another name is not enough', !(await film('Gravity (1992)')).length);
ok('the year that is written decides', (await film('Dune (1984)'))[0] === 'Dune (1984 film)');
ok('no picture is better than a wrong one', !(await film('Dune (1960)')).length && !(await film('Unheard Of')).length && !(await film('Joker')).length);
ok('to choose from, everything is offered', (await film('Unheard Of', 8)).join() === 'Something Else');
ok('written a little differently', (await film('Spiderman into the spiderverse'))[0] === 'Spider-Man: Into the Spider-Verse');
ok('a dash inside the name', (await film('Mad Max – Fury Road'))[0] === 'Mad Max: Fury Road');
ok('a Hebrew name, also in the other spelling', (await film('טיטאניק'))[0] === 'Titanic (1997 film)' && (await film('טיטניק'))[0] === 'Titanic (1997 film)');
ok('a series and a book by their exact name', (await searchPosters({ category: 'tv', title: 'Dark' }, 1))[0].url === 'https://t/dark.jpg' && (await searchPosters({ category: 'books', title: 'Dune' }, 1))[0].url.endsWith('/2-L.jpg'));

// What earlier versions saved
const items = ['Dune', 'Unheard Of', 'Mad Max: Fury Road'].map((title, i) => ({ id: `m${i}`, category: 'movies', title }));
items.push({ id: 'own', category: 'movies', title: 'Parasite', poster: 'https://a.b/mine.jpg' }, { id: 't', category: 'tv', title: 'Dark' });
const at = (title, category = 'movies') => posterKey({ category, title });
const old = { [at('Dune')]: 'sand', [at('Unheard Of')]: 'other', [at('Mad Max: Fury Road')]: 'Mad_Max_Fury_Road' };
const posters = { ...Object.fromEntries(Object.entries(old).map(([k, n]) => [k, { u: `https://upload.wikimedia.org/${n}.jpg`, t: 1 }])), [at('Dark', 'tv')]: { u: 'https://t/matter.jpg', t: 1 } };
let data = { items, starWars: [], media: { posters } };
const store = createStore({ load: () => data, save: (s) => { data = s; return true; } });
connectPosters(store);
const of = (id) => resolvePoster(store.getState().items.find((i) => i.id === id));
const changes = [];
const recheck = () => recheckPosters((e, before, url) => changes.push([e.title, url]), { gap: 0, wait: async () => {} });

refuse = true; await recheck();
ok('refused: the old pictures stay for the next visit', of('m0').endsWith('/sand.jpg') && !changes.length);
refuse = false; await recheck();
ok('wrong pictures are replaced, or removed when there is none', of('m0').endsWith('/Dune_2021_film_.jpg') && of('m1') === null && of('t') === 'https://t/dark.jpg', JSON.stringify(changes));
ok('a right one and a chosen one stay', of('m2').endsWith('/Mad_Max_Fury_Road.jpg') && of('own') === 'https://a.b/mine.jpg' && changes.length === 3);
asked = 0; await recheck();
ok('only once', asked === 0);
const media = store.getState().media;
const back = { posters: { [at('Unheard Of')]: { u: 'https://upload.wikimedia.org/other.jpg', t: Date.now() + 9e9 } } };
ok('a device with the old picture does not bring it back', [mergeMedia(media, back), mergeMedia(back, media)].every((m) => m.posters[at('Unheard Of')].u === null));
ok('the mark is saved', normalizeMedia(media, store.getState()).posters[at('Dune')].v === 2);
