// Hebrew and English in one sentence, and Hebrew counts of one and two.
import { ok } from './ok.mjs';
import { quoted, textDir } from '../js/ui/dom.js';
import { ratingBadge } from '../js/ui/components.js';
import { countdown } from '../js/data/releases.js';

ok('a Hebrew text that opens with an English name is right to left', textDir('The Witcher 3: Wild Hunt הוא משחק פעולה-תפקידים משנת 2015 אשר פותח בידי חברת CD Projekt') === 'rtl');
ok('an English text with one Hebrew word is left to right', textDir('A long summary in English about the band כוורת and its records') === 'ltr');
ok('plain Hebrew, plain English, and nothing at all', textDir('שלום') === 'rtl' && textDir('Hello') === 'ltr' && textDir('') === 'rtl' && textDir(null) === 'rtl');
ok('a quoted name is isolated from the sentence', quoted('M*A*S*H!') === '"\u2068M*A*S*H!\u2069"', quoted('M*A*S*H!'));
ok('a rating keeps its order: 9/10', /<bdi dir="ltr"><b>9<\/b><span class="rating__of">\/10<\/span><\/bdi>/.test(ratingBadge(9)), ratingBadge(9));

const inDays = (n) => { const d = new Date(); return countdown({ date: new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() + n)).toISOString().slice(0, 10), precision: 'day' }); };
const said = [2, 3, 60, 61, 120, 365, 730, 913].map(inDays);
ok('the time left in proper Hebrew', said.join('|') === 'מחרתיים|בעוד 3 ימים|בעוד 60 ימים|בעוד כחודשיים|בעוד כ-4 חודשים|בעוד כשנה|בעוד כשנתיים|בעוד כ-2.5 שנים', said.join('|'));
