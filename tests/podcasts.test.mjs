// Podcast posters when gpodder.net is closed: it is asked once and then left alone, and the others answer.
import { ok } from './ok.mjs';

let calls = [];
let wiki = {};
let closed = true;
globalThis.fetch = async (url) => {
  const u = new URL(url);
  calls.push(u.host);
  const reply = (o) => ({ ok: true, status: 200, json: async () => o });
  if (u.host === 'gpodder.net') return closed ? { ok: false, status: 503 } : reply([{ title: 'Radiolab', subscribers: 5, logo_url: 'x', scaled_logo_url: 'http://gpodder.net/logo/64/ab/c' }]);
  if (u.host === 'api.fyyd.de') return reply({ data: [{ title: 'Radiolab for Kids', imgURL: 'https://a/kids.jpg' }, { title: 'Radiolab', author: 'WNYC', imgURL: 'http://a/r.jpg' }, { title: 'Other', imgURL: 'https://a/o.jpg' }] });
  return reply({ query: { pages: wiki } });
};
const { searchPosters, replacePoster, resolvePoster, connectPosters } = await import('../js/data/posters.js');
const { suggestPodcasts } = await import('../js/data/covers.js');
const show = { category: 'podcasts', title: 'Radiolab' };

const [found] = await searchPosters(show, 1);
ok(found.url === 'https://a/r.jpg', 'without gpodder.net the picture of the podcast itself is used, the exact name first');
await searchPosters(show, 1);
ok(calls.filter((h) => h === 'gpodder.net').length === 1, 'a closed gpodder.net is not asked again for every podcast');
const list = await suggestPodcasts('radiolab');
ok(list.length === 3 && list.every((s) => s.poster === null) && list[1].sub === 'WNYC', 'suggestions still come, without the large pictures');

const old = 'https://gpodder.net/logo/400/ab/c';
const media = { posters: { 'podcasts||radiolab': { u: old, t: 1 } } };
connectPosters({ getState: () => ({ media }), putMedia: (k, key, v) => { media[k][key] = v; }, importMedia() {} });
ok(await replacePoster(show, old) === 'https://a/r.jpg' && media.posters['podcasts||radiolab'].u === 'https://a/r.jpg', 'a saved picture that no longer loads is replaced and saved');
ok(resolvePoster({ ...show, poster: old }) === 'https://a/r.jpg', 'one saved on the item itself is replaced on the screen');
ok(await replacePoster(show, 'https://my/own.jpg') === null && await replacePoster({ category: 'games', title: 'X' }, old) === null, 'pictures from elsewhere are left as they are');

wiki = { 1: { index: 1, title: 'Radiolab', description: 'podcast', thumbnail: { source: 'https://upload.wikimedia.org/r.jpg' } } };
calls = [];
ok((await searchPosters(show, 1))[0].source === 'Wikipedia' && !calls.includes('api.fyyd.de'), 'the small and quick picture from Wikipedia comes first');
