// Finds, once per item, how long things are: film minutes (Wikipedia → Wikidata, else TMDB, see screen.js), book pages (Open Library),
// how long a game takes (IGDB, see games.js), episodes (TVmaze) and the songs of an album (MusicBrainz). Runs quietly in the background, one request at a time; answers are saved in state.media.

import { posterKey, readMedia, showKey } from './media.js';
import { lookupEpisodes } from './episodes.js';
import { lookupTracks } from './tracks.js';
import { splitName } from './wiki.js';
import { gameDetails } from './games.js';
import { screenDetails } from './screen.js';
import { isListOn, titleOf } from './franchises.js';

const NEWS_MS = 7 * 24 * 60 * 60 * 1000; // how often a series is checked for a new season
const GAP = 1200; // TVmaze allows 20 requests per 10 seconds
const MINUTE = 'Q7727';
const HOUR = 'Q25235';
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function getJSON(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function filmMinutes(title) {
  const year = title.match(/\((\d{4})\)\s*$/)?.[1];
  const base = title.replace(/\s*\((\d{4}|film|movie|סרט)\)\s*$/i, '').trim();
  const he = /[א-ת]/.test(base);
  const kind = he ? 'סרט' : 'film';
  const names = [...(year ? [he ? `${base} (סרט, ${year})` : `${base} (${year} film)`] : []), `${base} (${kind})`, base];
  const { query = {} } = await getJSON(`https://${he ? 'he' : 'en'}.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1`
    + `&prop=pageprops&ppprop=wikibase_item|disambiguation&titles=${encodeURIComponent(names.join('|'))}`);
  const follow = (t) => [query.normalized, query.redirects].reduce((x, list) => list?.find((r) => r.from === x)?.to ?? x, t);
  const pages = Object.values(query.pages ?? {});
  for (const name of names) {
    const props = pages.find((p) => p.title === follow(name))?.pageprops;
    if (!props?.wikibase_item || props.disambiguation !== undefined) continue;
    const j = await getJSON(`https://www.wikidata.org/w/api.php?action=wbgetclaims&format=json&origin=*&entity=${props.wikibase_item}&property=P2047`);
    const v = j.claims?.P2047?.[0]?.mainsnak?.datavalue?.value;
    const n = Number(v?.amount) * (v?.unit.endsWith(`/${MINUTE}`) ? 1 : v?.unit.endsWith(`/${HOUR}`) ? 60 : 0);
    if (n >= 1 && n < 1000) return Math.round(n);
  }
  return null;
}

export async function bookPages(title) {
  const [main, author] = splitName(title);
  const search = async (query) => {
    const { docs = [] } = await getJSON(`https://openlibrary.org/search.json?${new URLSearchParams({ ...query, fields: 'title,number_of_pages_median', limit: '5' })}`);
    return docs.find((d) => d.number_of_pages_median >= 20)?.number_of_pages_median ?? null;
  };
  return (await search({ title: main, ...(author && { author }) }))
    ?? search({ q: `${main.split(':').pop().trim()} ${author}`.trim() }); // "Series: Book" → "Book"
}

const gameMinutes = async (item) => (await gameDetails(item, titleOf(item)?.title.date ?? item.release?.date)).time || null;

export function createLengthFinder(store) {
  const failed = new Set(); // no connection: tried again next time
  let running = false;
  let slowDowns = 0; // "too many requests" answers

  function next() {
    const { items, starWars, media } = store.getState();
    const all = [...items.filter((i) => isListOn(store.getState(), i.category)), ...starWars.map((t) => ({ ...t, category: 'starwars' }))].filter((i) => i.status !== 'abandoned');
    for (const i of all) {
      if (failed.has(i.id)) continue;
      if (i.category === 'tv' || i.format === 'series') {
        const s = readMedia(media, 'shows', showKey(i.title));
        // Finished series too: that is where a new season is news.
        if (!s || (!s.miss && (s.runtime === null || s.next === undefined || Date.now() - s.t > NEWS_MS))) return { id: i.id, run: () => lookupEpisodes(i.title, { refresh: true, strict: true }) };
      } else if (i.category === 'albums') { // finished ones too: their page lists the songs
        if (!readMedia(media, 'tracks', posterKey(i))) return { id: i.id, run: () => lookupTracks(store, i) };
      } else if (['completed', 'watched'].includes(i.status)) continue;
      else if (['books', 'movies', 'games', 'starwars'].includes(i.category) && !readMedia(media, 'lengths', posterKey(i))) {
        const find = () => (i.category === 'games' ? gameMinutes(i) : i.category === 'books' ? bookPages(i.title) : filmMinutes(i.title).then(async (n) => n ?? ((await screenDetails(i)).minutes || null)));
        return { id: i.id, run: async () => store.putMedia('lengths', posterKey(i), { n: await find(), t: Date.now() }) };
      }
    }
    return null;
  }

  async function run() {
    if (running || navigator.onLine === false) return;
    running = true;
    try {
      for (let job = next(); job; job = next()) {
        try { await job.run(); } catch (err) {
          if (/ 429$/.test(err.message) && slowDowns < 3) { slowDowns += 1; await wait(30000); } else failed.add(job.id);
        }
        await wait(GAP);
      }
    } finally { running = false; }
  }

  let timer = null;
  const soon = () => { clearTimeout(timer); timer = setTimeout(run, 3000); };
  store.subscribe((_s, meta) => { if (!meta?.media) soon(); });
  addEventListener('online', () => { failed.clear(); soon(); });
  soon();
}
