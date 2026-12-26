// The daily collector against pretend sources. Run on two dates, because the end of a year is special.
import { ok } from './ok.mjs';
import * as m from '../tools/fetch-releases.mjs';

const d=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10); const yr=new Date().getFullYear(); const Y=(d(61)<=`${yr}-12-31`?yr:yr+1)+'-12-31';
process.env.TMDB_KEY='SECRETKEY';process.env.RAWG_KEY='SECRETRAWG';process.env.IGDB_ID='SECRETID';process.env.IGDB_SECRET='SECRETTW'; let down=null; const logs=[]; const L=console.log;
const rd=(c,date,type=3)=>({iso_3166_1:c,release_dates:[{type,release_date:date+'T00:00:00.000Z'}]});
globalThis.fetch=async(u,{headers,body})=>{const x=new URL(u); if(down&&x.host.includes(down))return{ok:false,status:401}; const R=o=>({ok:true,status:200,json:async()=>o}); const p=x.pathname;
 if(p==='/3/discover/movie')return R({results:x.searchParams.get('page')==='1'?[{id:1},{id:2},{id:3},{id:4},{id:5}]:[]});
 if(p==='/3/discover/tv')return R({results:x.searchParams.get('page')==='1'?[{id:9},{id:8},{id:7},{id:6}]:[]});
 if(p==='/3/movie/1')return R({title:'סרט',original_title:'Film',release_date:d(10),runtime:120,popularity:5,poster_path:'/a.jpg',release_dates:{results:[rd('US',d(10)),rd('IL',d(17))]}});
 if(p==='/3/movie/2')return R({title:'Old',original_title:'Old',release_date:d(-100),popularity:9,release_dates:{results:[rd('US',d(-100))]}});
 if(p==='/3/movie/4')return R({title:'Far',original_title:'Far',release_date:(+Y.slice(0,4)+2)+'-01-01',popularity:1,poster_path:'/f.jpg'});
 if(p==='/3/movie/5')return R({title:'Draft',original_title:'Draft',release_date:(+Y.slice(0,4)+2)+'-05-01',popularity:9});
 if(p==='/3/movie/3')return R({title:'Year',original_title:'Year',release_date:Y,popularity:1,poster_path:null});
 if(p==='/3/tv/9')return R({name:'סדרה',original_name:'My Show',popularity:3,poster_path:'/s.jpg',seasons:[{season_number:0,air_date:d(3)},{season_number:1,air_date:d(-300)},{season_number:2,air_date:d(20)}]});
 if(p==='/3/tv/7')return R({name:'Wrestle',original_name:'Wrestle',popularity:99,seasons:[{season_number:9,air_date:d(5)}]});
 if(p==='/3/tv/6')return R({name:'闇芝居',original_name:'闇芝居',popularity:99,seasons:[{season_number:9,air_date:d(5)}]});
 if(p==='/3/tv/8')return R({name:'Done',original_name:'Done',popularity:3,seasons:[{season_number:1,air_date:d(-300)}]});
 if(p==='/schedule/full'){const e=(name,season,number,date,o={})=>({season,number,airdate:date,_embedded:{show:{id:name.length,name,type:'Scripted',weight:95,url:'u',...o}}});return R([e('My Show',2,1,d(20)),e('Other One',1,1,d(30)),e('Talky',1,1,d(5),{type:'Talk Show'}),e('Wrestle',9,1,d(5),{type:'Sports'}),e('Niche!',1,1,d(5),{weight:20}),e('Middle',1,4,d(5))])}
 if(p==='/api/games')return R({results:x.searchParams.get('page')==='1'?[{id:1,name:'Game',released:d(40),added:50,slug:'game',background_image:'i',parent_platforms:[{platform:{name:'PC'}}]},{id:3,name:'Big 2 (Studio)',released:d(61),added:10,slug:'b',background_image:'i'},{id:2,name:'TBA',released:d(50),tba:true,added:90}]:[]});
 if(x.host==='id.twitch.tv')return R({access_token:'SECRETTOKEN'});
 if(x.host==='api.igdb.com'&&body.includes('first_release_date = null')){const now=Date.now()/1000;return R([{id:20,name:'Someday',url:'https://x',hypes:50,updated_at:now},{id:21,name:'Cancelled One',url:'https://x',hypes:80,updated_at:now,game_status:{id:6,status:'Cancelled'}},{id:22,name:'Forgotten',url:'https://x',hypes:70,updated_at:now-900*86400},{id:24,name:'Adults Only',url:'https://x',hypes:90,updated_at:now,themes:[1,42]},{id:23,name:'Only Wiki',url:'https://x',hypes:5,updated_at:now}])}
 if(x.host==='api.igdb.com'){const s=n=>Date.parse(d(n)+'T00:00:00Z')/1000;globalThis.igq=body;return R([{id:5,name:'Only Igdb',url:'https://x',hypes:90,first_release_date:s(33),cover:{image_id:'co1'},platforms:[{abbreviation:'PS5'}],release_dates:[{date:s(33),date_format:0}]},{id:6,name:'Quarter',url:'https://x',hypes:9,first_release_date:s(80),release_dates:[{date:s(80),date_format:4}]},{id:7,name:'Vague',url:'https://x',hypes:4,first_release_date:s(90),release_dates:[{date:s(90),date_format:1}]}])}
 if(x.host==='query.wikidata.org'){const w=(q,l,dt,pr,s)=>({i:{value:'http://www.wikidata.org/entity/'+q},iLabel:{value:l},date:{value:dt+'T00:00:00Z'},prec:{value:''+pr},links:{value:''+s},article:{value:'https://en.wikipedia.org/wiki/'+l.replaceAll(' ','_')}});return R({results:{bindings:[w('Q5','Big II',d(60),11,9),w('Q6','Vague',Y.slice(0,4)+'-01-01',11,5),w('Q7','Q7',d(60),11,5),w('Q8','Only Wiki',d(70),11,3)]}})}
 if(x.host==='en.wikipedia.org')return R({query:{pages:[{title:'Only Wiki',thumbnail:{source:'cover'}}]}});
 return{ok:false,status:404}};
console.log=(...a)=>logs.push(a.join(' ')); const a=await m.collect(null); down='themoviedb'; const b=await m.collect(a.data); console.log=L;
const g=id=>a.data.items.find(x=>x.id===id);
ok('Israeli date wins',g('tmdb-movie-1').date===d(17)&&g('tmdb-movie-1').region==='IL'); ok('released film dropped',!g('tmdb-movie-2')); ok('31 Dec = year only',g('tmdb-movie-3')?.precision==='year');
ok('far year kept, 1 Jan = year only, ranked apart',g('tmdb-movie-4')?.date===(+Y.slice(0,4)+2)+'-12-31'&&g('tmdb-movie-4').precision==='year'&&g('tmdb-movie-4').rank===1&&g('tmdb-movie-4').top);ok('far draft without poster dropped',!g('tmdb-movie-5'));ok('next season',g('tmdb-tv-9-s2').date===d(20)); ok('merged with TVmaze, filtered',a.data.items.filter(x=>x.type==='tv').map(x=>x.original).join()==='My Show,Other One',a.data.items.filter(x=>x.type==='tv').map(x=>x.original).join());
const G=a.data.items.filter(x=>x.type==='games');ok('games merged',G.map(x=>x.title+x.precision).sort().join()==='Big IIday,Gameday,Only Igdbday,Only Wikiday,Quarterquarter,Somedaynone,Vaguemonth',JSON.stringify(G));ok('rawg date kept, wiki cover',G.find(x=>x.title==='Big II').date===d(61)&&G.find(x=>x.title==='Only Wiki').poster==='cover'&&G.find(x=>x.title==='Only Igdb').poster.includes('co1')); ok('sorted',a.data.items.every((x,i,l)=>!i||l[i-1].date<=x.date));
ok('TMDB down keeps old films',b.failed.sort().join()==='movies,tv'&&b.data.items.length===a.data.items.length&&b.data.items.some(x=>x.id==='tmdb-movie-1')); ok('no key in logs or data',!(logs.join()+JSON.stringify(a.data)).includes('SECRET'));

ok('announced without a date: last, and gets the date of a source that knows one', a.data.items.at(-1).title === 'Someday' && a.data.items.at(-1).rank === 1 && G.find((x) => x.title === 'Only Wiki').date === d(70));
