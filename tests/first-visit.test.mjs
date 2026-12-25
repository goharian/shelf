// What a new visitor gets, and that an existing list is left alone.
import { ok } from './ok.mjs';
import { createStore } from '../js/data/store.js';
import { joinStates } from '../js/data/merge.js';
import { normalizeState } from '../js/data/schema.js';
import { createSeedState } from './fixtures/seed.js';

const old = normalizeState(createSeedState());
let d=null; const mk=()=>createStore({load:()=>JSON.parse(d),save:s=>{d=JSON.stringify(s);return true}}); let s=mk(); ok('new visitor: empty list',s.getState().items.length===0); ok('Star Wars checklist unwatched',s.getState().starWars.length===28&&s.getState().starWars.every(t=>t.status==='unwatched'));
const mine={...old,starWars:old.starWars.map((t,i)=>i?t:{...t,status:'watched',updatedAt:'2026-11-01T00:00:00Z'})}; const j=joinStates(s.getState(),mine); ok('signing in brings the full saved list',j.items.length===31&&j.starWars.length===28&&j.starWars[0].status==='watched');
d=JSON.stringify(mine); s=mk(); ok('existing list is untouched',s.getState().items.length===31); s.reset(); ok('reset empties',s.getState().items.length===0);
