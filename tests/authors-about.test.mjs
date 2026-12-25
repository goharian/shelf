// Authors, their books, and which descriptions may stay.
import { ok } from './ok.mjs';
import { rankAuthors, tidyBooks } from '../js/data/authors.js';
import { normalizeMedia } from '../js/data/media.js';

const docs = [
  { author_key: ['A1', 'A2'], author_name: ['J.R.R. Tolkien', 'Christopher Tolkien'] },
  { author_key: ['A1'], author_name: ['J.R.R. Tolkien'] },
  { author_key: ['A9'], author_name: ['J. R. R. Tolkien'] },
  { author_key: ['A5'], author_name: ['Someone Else'] },
];
const found = rankAuthors(docs, 'tolk');
ok('best known author first, one line per name', found.map((a) => a.id).join() === 'A1,A2', JSON.stringify(found));
ok('initials without dots', rankAuthors(docs, 'jrr tolkien')[0].id === 'A1');

const books = tidyBooks(['The Hobbit', 'The Hobbit', 'The Hobbit & The Lord of the Rings [collection/set]', 'Pitʻom be-ʻomeḳ', 'סיפור על אהבה וחושך', 'Catch-22'].map((name) => ({ name })));
ok('no doubles, sets or catalogue spelling', books.map((b) => b.name).join() === 'The Hobbit,סיפור על אהבה וחושך,Catch-22', JSON.stringify(books));

const items = [{ category: 'books', title: 'It – Stephen King' }, { category: 'albums', title: 'A – B' }];
const about = (v) => normalizeMedia({ about: Object.fromEntries([['books||it – stephen king', v], ['albums||a – b', v]].map(([k, n]) => [k, { text: 'x', t: 1, v: n }])) }, { items, starWars: [] }).about;
ok('descriptions found by name alone are looked up again', Object.keys(about(undefined)).length === 0);
ok('older book descriptions too, album ones stay', Object.keys(about(2)).join() === 'albums||a – b');
ok('new ones stay', Object.keys(about(3)).length === 2);
