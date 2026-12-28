// Details of titles that are in no collected list, from a pretend TVmaze, Wikipedia and Wikidata.
import { ok } from './ok.mjs';
import { isKnown, liveDetails } from '../js/data/live.js';
import { cleanDetails } from '../js/data/title-details.js';

const claim = (value, rank = 'normal') => ({ rank, mainsnak: { datavalue: { value } } });
const date = (d, rank) => claim({ time: `+${d}T00:00:00Z` }, rank);
const ARTICLES = { // name → what it is, its Wikidata item
  'Small Film (film)': ['2015 film', 'Q1'], 'Small Game (video game)': ['2012 video game', 'Q2'], 'סדרה קטנה (סדרת טלוויזיה)': ['סדרת טלוויזיה ישראלית', 'Q3'], 'No Item (film)': ['1999 film'],
};
const ITEMS = {
  Q1: { P577: [date('2016-02-01'), date('2015-09-10'), date('1901-01-01', 'deprecated')], P136: [claim({ id: 'Q10' }), claim({ id: 'Q11' })], P57: [claim({ id: 'Q20' }), { rank: 'normal', mainsnak: { snaktype: 'somevalue' } }], P2047: [claim({ amount: '+88', unit: 'http://www.wikidata.org/entity/Q7727' })] },
  Q2: { P577: [date('2012-00-00')], P178: [claim({ id: 'Q21' })], P400: [claim({ id: 'Q30' })], P57: [claim({ id: 'Q20' })], P2047: [claim({ amount: '+5', unit: 'http://www.wikidata.org/entity/Q7727' })] },
  Q3: { P580: [date('2003-05-01')], P577: [date('2002-01-01')], P170: [claim({ id: 'Q20' })], P2437: [claim({ amount: '+2' })], P1113: [claim({ amount: '+26' })] },
};
const label = (he, en) => ({ labels: { ...(he && { he: { value: he } }), ...(en && { en: { value: en } }) } });
const LABELS = { Q10: label('סרט דרמה', 'drama film'), Q11: label('', 'mumblecore'), Q20: label('במאית', 'Director'), Q21: label('', 'Tiny Studio'), Q30: { labels: { he: { value: 'נינטנדו סוויץ׳' }, mul: { value: 'Nintendo Switch' } } } };
let asked = []; let offline = false;
const json = (o) => ({ ok: true, status: 200, json: async () => o });
globalThis.fetch = async (u) => {
  const { host, pathname: p, searchParams: q } = new URL(u);
  asked.push(host);
  if (offline) throw new Error('offline');
  if (host === 'api.tvmaze.com') {
    if (p === '/shows/5/episodes') return json([{ season: 1 }, { season: 1 }, { season: 2 }]);
    return json([{ show: { id: 9, name: 'Small Show Extra', premiered: '1990-01-01', genres: [] } }, { show: { id: 5, name: 'Small Show', premiered: '2019-03-04', genres: ['Drama', 'Science-Fiction', 'constructor'] } }]);
  }
  if (host.endsWith('wikipedia.org')) {
    const pages = (q.get('titles') ?? '').split('|').filter((t) => ARTICLES[t]).map((title) => ({ title, index: 1, description: ARTICLES[title][0], extract: `${title} is a ${ARTICLES[title][0]}.`, pageprops: ARTICLES[title][1] ? { wikibase_item: ARTICLES[title][1] } : undefined }));
    return json({ query: { pages: Object.fromEntries(pages.map((x, i) => [i, x])) } });
  }
  if (host === 'www.wikidata.org') return json({ entities: Object.fromEntries(q.get('ids').split('|').map((id) => [id, q.get('props') === 'claims' ? { claims: ITEMS[id] } : LABELS[id]])) });
  return { ok: false, status: 404 };
};

const show = await liveDetails({ category: 'tv', title: 'Small Show – Season 2' });
ok('a series from TVmaze: only with exactly this name', show.released === '2019-03-04' && show.genres.join() === 'דרמה,מדע בדיוני,constructor' && show.seasons === 2 && show.episodes === 3 && !asked.includes('www.wikidata.org'), JSON.stringify(show));
const film = await liveDetails({ category: 'movies', title: 'Small Film' });
ok('a film from Wikidata: first date, Hebrew names when there are, director, length', film.released === '2015-09-10' && film.genres.join() === 'דרמה,mumblecore' && film.by.join() === 'במאית' && film.minutes === 88, JSON.stringify(film));
const game = await liveDetails({ category: 'games', title: 'Small Game' });
ok('a game: only the year is known, developer, platforms, no film length', game.released === '2012-01-01' && game.by.join() === 'Tiny Studio' && game.platforms.join() === 'Nintendo Switch' && game.minutes === 0, JSON.stringify(game));
const hebrew = await liveDetails({ category: 'tv', title: 'סדרה קטנה' });
ok('a series TVmaze does not know, from Wikidata', hebrew.released === '2003-05-01' && hebrew.seasons === 2 && hebrew.episodes === 26 && hebrew.by.join() === 'במאית', JSON.stringify(hebrew));
ok('nobody knows it: nothing', !isKnown(await liveDetails({ category: 'movies', title: 'Nobody Knows' })) && !isKnown(await liveDetails({ category: 'movies', title: 'No Item' })) && !isKnown(cleanDetails(null)));
asked = []; await liveDetails({ category: 'movies', title: 'Small Film' });
ok('asked once a visit', asked.length === 0);
offline = true;
const refused = await liveDetails({ category: 'movies', title: 'Later' }).then(() => false, () => true);
offline = false;
ok('no connection: an error, and asked again next time', refused && !isKnown(await liveDetails({ category: 'movies', title: 'Later' })));
