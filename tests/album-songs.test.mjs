// Which edition of an album is used, and how long it is.
import { ok } from './ok.mjs';
import { usualEditions } from '../js/data/tracks.js';
import { itemTime, timeText, formatExact } from '../js/data/time.js';
import { normalizeEntry } from '../js/data/media.js';

const has = (passed, name) => ok(name, passed);
const r=(id,n,f,date)=>({id,date,media:[{format:f,'track-count':n}]});
has(usualEditions([r('v',10,'12" Vinyl','1973'),r('c',10,'CD','1984'),r('d',30,'CD','2011')])[0].id==='c','usual edition, CD first'); has(usualEditions([]).length===0,'none');
const it={category:'albums',title:'A – B',status:'planned'}; const key='albums||a – b';
const t=itemTime(it,{tracks:{[key]:{list:[['x',1800],['y',2640]],t:1}}}); has(!t.rough&&timeText('albums',t)==='שעה ו-14 דק׳','length from the songs');
has(itemTime(it,{tracks:{[key]:{list:[],t:1}}}).rough,'nothing found → rough'); has(itemTime(it,{}).rough,'no data → rough'); has(itemTime(it,{tracks:{[key]:{list:[['x',60],['y',60],['z',0]],t:1}}}).total===3,'gap filled');
has(normalizeEntry('tracks',{list:[['a','200'],null,[]],t:Date.now()}).list.length===1,'cleaned'); has(formatExact(53.4)==='53 דק׳'&&formatExact(120)==='שעתיים','format');
