// Joining lists, coming seasons, and ranking of suggestions.
import { ok } from './ok.mjs';
import { normalizeState, normalizeItem } from '../js/data/schema.js';
import { joinStates, mergeStates, fingerprint } from '../js/data/merge.js';
import { comingSeason } from '../js/data/episodes.js';
import { seasonNews, buildSoon } from '../js/data/releases.js';
import { rankSuggestions } from '../js/data/suggest.js';
import { createSeedState } from './fixtures/seed.js';

const S=()=>normalizeState(createSeedState()); const it=(o)=>normalizeItem({category:'movies',...o});
// first connect of two devices that lived apart
const pc=S(),ph=S(); pc.items.push(it({id:'a',title:'Dune (2021)',rating:9,updatedAt:'2026-12-01T00:00:00Z'}),it({id:'p',title:'Only PC'})); ph.items.push(it({id:'b',title:'dune 2021',notes:'with Dana',updatedAt:'2026-12-02T00:00:00Z'}),it({id:'q',title:'Only phone'}));
ph.items[1]={...ph.items[1],status:'completed',updatedAt:'2026-11-01T00:00:00Z'}; ph.epoch='x';ph.epochAt='2026-10-01T00:00:00Z'; pc.items=pc.items.filter(i=>i.id!=='seed-books-1'); pc.deleted={'seed-books-1':'2026-11-05T00:00:00Z'};
const j=joinStates(ph,pc,'2026-12-25T00:00:00Z'); const t=(x)=>j.items.filter(i=>i.title.toLowerCase().includes(x));
ok('both lists kept despite a reset',t('only pc').length===1&&t('only phone').length===1); ok('same title once, rating and note kept',t('dune').filter(i=>i.category==='movies').length===1&&t('dune').some(i=>i.rating===9&&i.notes==='with Dana'));
{const a=S(),b=S();a.items.push(it({id:'m',title:'X',status:'completed',completedAt:'2026-05-01T00:00:00Z',updatedAt:'2026-05-01T00:00:00Z'}));b.items.push(it({id:'n',title:'X',updatedAt:'2026-12-01T00:00:00Z'}));const z=joinStates(b,a).items.filter(i=>i.title==='X');ok('finished on one side stays finished',z.length===1&&z[0].status==='completed'&&!!z[0].completedAt)}
ok('edit survives',j.items.find(i=>i.id==='seed-games-2').status==='completed'); ok('deletion survives',!j.items.some(i=>i.id==='seed-books-1')); ok('epoch of the shared copy',j.epoch===pc.epoch);
const back=mergeStates(pc,j); ok('other device converges',fingerprint(back)===fingerprint(j)); ok('joining again changes nothing',fingerprint(joinStates(j,j))===fingerprint(j)); ok('identical seeds stay 31',joinStates(S(),S()).items.length===31);
// seasons
const T=new Date('2026-12-25T00:00:00Z'),eps=(s,d)=>({season:s,number:1,airdate:d});
ok('upcoming season',comingSeason({episodes:[eps(1,'2020-01-01'),eps(2,'2027-02-01')]},5,T)?.s===2); ok('announced without episodes',comingSeason({seasons:[{number:3,premiereDate:'2027-05-01'}]},5,T)?.d==='2027-05-01'); ok('recent season',comingSeason({episodes:[eps(4,'2026-12-01')]},5,T)?.s===4); ok('old season is no news',comingSeason({episodes:[eps(4,'2026-01-01')]},5,T)===null); ok('season 1 is no news',comingSeason({episodes:[eps(1,'2027-01-01')]},5,T)===null);
const y=new Date().getFullYear()+1,st=S(); st.media.shows.severance={name:'Severance',total:19,next:{s:3,d:y+'-03-01',id:9},t:1}; st.media.shows['ted lasso – season 4']={name:'Ted Lasso',total:10,next:{s:4,d:y+'-03-01',id:8},t:1};
const n=seasonNews(st,[]); const sev=st.items.find(i=>i.title==='Severance'); ok('news for a series',n.get(sev.id)?.season===3); ok('"Season 4" is not news about itself',n.size===1);
ok('planned series not in "mine"',buildSoon(st,[]).mine.length===0); sev.status='completed'; const m=buildSoon(st,[]).mine; ok('finished series in "mine"',m.length===1&&m[0].known&&m[0].source.season===3);
ok('no doubles with the public list',buildSoon(st,[{id:'z',type:'tv',title:'Severance',original:'Severance',season:3,date:y+'-03-01',precision:'day',rank:1,platforms:[]}]).mine.length===1);
// suggestions
const R=rankSuggestions([[{name:'Dune',title:'Dune',year:'2021'},{name:'Dune',title:'Dune',year:'1984'},{name:'Dune: Part Two',title:'Dune: Part Two',year:'2024'}]],'dune'); ok('namesakes get a year',R[0].title==='Dune (2021)'&&R[2].title==='Dune: Part Two');
