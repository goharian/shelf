// Title suggestions for the add form: what the user probably means, with a poster and a year.
//   films, series, games → the upcoming list (already on this device), Wikipedia, TVmaze
//   books → Open Library · albums → Wikipedia, MusicBrainz · podcasts → gpodder.net, or fyyd. Only the typed text is sent.
// Suggestion: { title, name, sub, year, poster, release? }   title = what gets saved, name = what is shown

import { WIKI, bareTitle, getJSON, isHebrew, plain, titleSearch, wikiQuery } from './wiki.js';
import { suggestAlbums, suggestPodcasts } from './covers.js';
import { itemTitle, daysUntil, dateLabel } from './releases.js';
import { gameCovers } from './games.js';

export const canSuggest = (category) => category in WIKI;
const MAX = 7;
const cache = new Map();

const yearIn = (...texts) => texts.map((t) => String(t ?? '').match(/\b(19|20)\d{2}\b/)?.[0]).find(Boolean) ?? '';

async function fromWikipedia(category, q, signal) {
  const lang = isHebrew(q) ? 'he' : 'en';
  const search = titleSearch(lang, category, q, { partial: true });
  if (!search) return [];
  const { pages = {} } = await wikiQuery(lang, {
    generator: 'search', gsrsearch: search, gsrlimit: '12', gsrsort: 'incoming_links_desc', // the best known first
    prop: 'pageimages|description|langlinks', lllang: 'en', lllimit: '50', piprop: 'thumbnail', pithumbsize: '500', pilicense: 'any', pilimit: '50',
  }, signal);
  return Object.values(pages).sort((a, b) => a.index - b.index)
    // The template search also finds people and franchises that merely mention one.
    .filter((p) => !/franchise|character|cancelled|expansion|list of|דמות/i.test(`${p.title} ${p.description ?? ''}`) && (category === 'albums' || !/soundtrack/i.test(`${p.title} ${p.description ?? ''}`)) && (!p.description || WIKI[category].re.test(`${p.description} ${p.title}`)))
    .map((p) => {
      const name = bareTitle(p.title);
      const en = lang === 'he' ? p.langlinks?.[0]?.['*'] : null;
      const img = p.thumbnail?.source;
      return {
        name, about: p.description ?? '', year: yearIn(p.title.match(/\([^()]*\)$/)?.[0], p.description, en?.match(/\([^()]*\)$/)?.[0]),
        // Episode lists are looked up by the English name.
        title: category === 'tv' && en ? bareTitle(en) : name,
        alt: en ? bareTitle(en) : '', poster: img && !/\.svg/i.test(img) ? img.split('?')[0] : null,
      };
    });
}

/** Wikipedia knows the names, IGDB has the covers. */
async function gamesFromWikipedia(q, signal) {
  const list = await fromWikipedia('games', q, signal);
  return Promise.all(list.map(async (s) => {
    for (const name of [s.alt, s.name].filter(Boolean)) {
      const [cover] = await gameCovers(name, s.year || null).catch(() => []);
      if (cover) return { ...s, poster: cover.url };
    }
    return s;
  }));
}

async function fromTvmaze(q, signal) {
  const list = await getJSON(`https://api.tvmaze.com/search/shows?q=${encodeURIComponent(q)}`, signal);
  return list.map(({ show }) => ({ name: show.name, title: show.name, year: yearIn(show.premiered), poster: show.image?.original ?? show.image?.medium ?? null }));
}

async function fromOpenLibrary(q, signal) {
  const j = await getJSON(`https://openlibrary.org/search.json?${new URLSearchParams({ q, limit: '10', fields: 'title,author_name,cover_i,first_publish_year' })}`, signal);
  return (j.docs ?? []).map((d) => ({
    name: d.title, title: d.author_name?.[0] ? `${d.title} – ${d.author_name[0]}` : d.title, sub: d.author_name?.[0] ?? '',
    year: String(d.first_publish_year ?? ''), poster: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : null,
  }));
}

/** Wikipedia's short description names the artist: "2013 studio album by Daft Punk". */
async function albumsFromWikipedia(q, signal) {
  return (await fromWikipedia('albums', q, signal)).map((s) => {
    const artist = s.about.match(/\bby (.+)$/)?.[1]?.trim() ?? '';
    return { ...s, sub: artist, title: artist ? `${s.name} – ${artist}` : s.name };
  });
}

/** From the "coming soon" list: no request, and the release date comes along. */
export function fromReleases(category, q, releases) {
  const key = plain(q);
  return releases.filter((r) => r.type === category && daysUntil(r.date) >= 0 && [r.title, r.original].some((t) => plain(t).split(' ').some((_w, i, all) => all.slice(i).join(' ').startsWith(key))))
    .sort((a, b) => a.rank - b.rank).slice(0, 3)
    .map((r) => ({
      name: r.title, title: itemTitle(r), alt: r.original !== r.title ? r.original : '', year: r.precision === 'none' ? '' : r.date.slice(0, 4), poster: r.poster,
      sub: `${r.season > 1 ? `עונה ${r.season} · ` : ''}${r.precision === 'none' ? 'הוכרז, עוד בלי תאריך' : `יוצא ${r.precision === 'day' ? 'ב-' : ''}${dateLabel(r)}`}`, season: r.season,
      release: { id: r.id, date: r.date, precision: r.precision },
    }));
}

/** Best matches first: the exact name, then names that start with the text, then the rest in source order. */
export function rankSuggestions(lists, q) {
  const key = plain(q);
  const score = (s) => { if (s.author && plain(s.author) === key) return 0; const names = [s.name, s.alt, s.title].map(plain); return names.includes(key) ? 0 : names.some((n) => n.startsWith(key)) ? 1 : 2; };
  const out = [];
  for (const s of lists.flat()) {
    if (!s.name) continue;
    const author = s.sub && !s.release ? s.sub : '';
    const same = out.find((o) => (o.season ?? 1) === (s.season ?? 1) && [o.name, o.alt].filter(Boolean).some((n) => [s.name, s.alt].filter(Boolean).some((m) => plain(n) === plain(m)))
      && (o.year === s.year || !o.year || !s.year) && (!o.author || !author || plain(o.author) === plain(author)));
    if (same) { same.poster ??= s.poster; same.year ||= s.year; if (!same.author && author && !same.release) Object.assign(same, { author, sub: author, title: s.title }); continue; }
    out.push({ ...s, author });
  }
  // Wikipedia also matches old and alternative names; keep those only when nothing fits the typed words.
  const fits = (s) => key.split(' ').every((w) => [s.name, s.alt, s.title, s.author].some((n) => plain(n).split(' ').some((x) => x.startsWith(w))));
  const pool = out.some(fits) ? out.filter(fits) : out;
  const list = pool.map((s, i) => ({ s, i })).sort((a, b) => score(a.s) - score(b.s) || a.i - b.i).map((x) => x.s).slice(0, MAX);
  // Remakes and namesakes: the year is part of the saved name, so lookups find the right one.
  const names = out.map((s) => plain(s.title));
  return list.map((s) => ({ ...s, title: s.year && !s.release && !s.author && names.filter((n) => n === plain(s.title)).length > 1 ? `${s.title} (${s.year})` : s.title }));
}

/**
 * Calls `onList(list, done)` as answers arrive: first what is known here, then what was found online.
 * `signal` stops it when the text changes.
 */
export async function suggest(category, text, { releases = [], signal, onList }) {
  const q = text.trim();
  if (!canSuggest(category) || plain(q).length < 2) { onList([], true); return; }
  const local = fromReleases(category, q, releases);
  const key = `${category}|${plain(q)}`;
  if (cache.has(key)) { onList(rankSuggestions([local, ...cache.get(key)], q), true); return; }
  if (local.length) onList(rankSuggestions([local], q), false);
  const jobs = category === 'books' ? [fromOpenLibrary(q, signal)]
    : category === 'podcasts' ? [suggestPodcasts(q, signal), fromWikipedia(category, q, signal)]
    : category === 'albums' ? [albumsFromWikipedia(q, signal), suggestAlbums(q, signal)]
      : category === 'games' ? [gamesFromWikipedia(q, signal)]
      : category === 'tv' ? [fromWikipedia(category, q, signal), fromTvmaze(q, signal)] : [fromWikipedia(category, q, signal)];
  // Show each source as it answers; the slow ones add to the list.
  const sofar = jobs.map(() => []);
  jobs.forEach((job, i) => job.then((list) => {
    sofar[i] = list;
    if (!signal?.aborted && !finished && list.length) onList(rankSuggestions([local, ...sofar], q), false);
  }, () => {}));
  let finished = false;
  const results = await Promise.allSettled(jobs);
  finished = true;
  if (signal?.aborted) return;
  const found = results.map((r) => (r.status === 'fulfilled' ? r.value : []));
  if (results.every((r) => r.status === 'fulfilled')) cache.set(key, found);
  onList(rankSuggestions([local, ...found], q), true, results.every((r) => r.status === 'rejected'));
}
