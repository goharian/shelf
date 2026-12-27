// Two devices sharing one list through a pretend Firebase.
import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { createStore } from '../js/data/store.js';
import { createSync } from '../js/data/sync.js';
import { createCloud } from '../js/data/cloud.js';
import { createSeedState } from './fixtures/seed.js';

const S = (ms) => new Promise((r) => setTimeout(r, ms));
const seed = JSON.stringify(createSeedState());
after(() => setTimeout(() => process.exit(), 50)); // the sync engine keeps its timers running
await test('two devices', async (t) => {
const ok = (name, passed) => t.test(name, () => assert.ok(passed));
// in-memory Firebase with optimistic transactions
const docs=new Map(),subs=new Set(); let ver=0,writes=0,offline=false,deny=false,clash=0,otherUser=false,gone=0;
const snap=k=>({exists:()=>docs.has(k),data:()=>docs.get(k)?.v,metadata:{fromCache:false}}); const E=c=>Object.assign(new Error(c),{code:c});
const sdk=()=>{const auth={currentUser:null,authStateReady:async()=>{}};return{auth,initializeApp:()=>({}),getAuth:()=>auth,getFirestore:()=>({}),GoogleAuthProvider:class{setCustomParameters(){}},signInWithPopup:async(a)=>({user:a.currentUser={uid:'u',email:'demo@example.com'}}),signOut:async a=>{a.currentUser=null},reauthenticateWithPopup:async()=>{if(otherUser)throw E('auth/user-mismatch')},deleteUser:async()=>{auth.currentUser=null;gone++},doc:(_d,...p)=>p.join('/'),
 runTransaction:async(_d,fn)=>{for(let i=0;i<5;i++){if(offline)throw E('unavailable');if(deny)throw E('permission-denied');const r=new Map(),w=new Map();await fn({get:async k=>{r.set(k,docs.get(k)?.n);await S(5);return snap(k)},set:(k,v)=>w.set(k,v),delete:k=>w.set(k,null)});if([...r].every(([k,n])=>docs.get(k)?.n===n)){for(const[k,v]of w){if(v)docs.set(k,{v,n:++ver});else docs.delete(k);writes++;subs.forEach(s=>s.k===k&&setTimeout(()=>s.f(snap(k))))}return}clash++}throw E('aborted')},
 onSnapshot:(k,f)=>{const s={k,f};subs.add(s);setTimeout(()=>f(snap(k)));return()=>subs.delete(s)}}};
const dev=()=>{let d=seed;const mem={'shelf.sync.v1':'{"token":"x"}'};const fb=sdk();const store=createStore({load:()=>JSON.parse(d),save:s=>{d=JSON.stringify(s);return true}});const sync=createSync({store,cloud:createCloud({},async()=>fb),storage:{getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v},removeItem:k=>delete mem[k]}});return{store,sync,mem,fb}};
const has=(d,t)=>d.store.getState().items.filter(i=>i.title===t).length; const A=dev(),B=dev(); const add=(d,title,o={})=>d.store.addItem({title,category:'movies',...o});
ok('old GitHub token removed',!A.mem['shelf.sync.v1']);
add(A,'PC film');add(A,'Both');add(B,'Phone film');add(B,'both',{rating:8});B.store.reset();add(B,'Phone film');add(B,'both',{rating:8});
await Promise.all([A.sync.connect(),B.sync.connect()]); await S(200);
ok('joined at the same moment, nothing lost',[A,B].every(d=>has(d,'PC film')===1&&has(d,'Phone film')===1&&has(d,'Both')+has(d,'both')===1)); 
add(A,'Live'); await S(1500); ok('arrives live on the other device',has(B,'Live')===1);
const x=B.store.getState().items.find(i=>i.title==='Live'); B.store.updateItem(x.id,{status:'completed'}); await S(1500); ok('edit comes back',A.store.getState().items.find(i=>i.id===x.id).status==='completed');
A.store.removeItem(x.id); await S(1500); ok('deletion arrives',has(B,'Live')===0);
const w=writes; await A.sync.syncNow();await B.sync.syncNow();await S(300); ok('settled: no more writes',writes===w);
offline=true; add(A,'Offline'); await A.sync.syncNow(); ok('offline is reported, item kept',A.sync.getStatus().state==='offline'&&has(A,'Offline')===1); offline=false; await A.sync.syncNow(); await S(200); ok('sent when back online',has(B,'Offline')===1);
const k='shelves/u/parts/main',good=docs.get(k); docs.set(k,{v:{json:'{"odd":1}',rev:'z'},n:++ver}); await A.sync.syncNow(); ok('unreadable shared copy is not overwritten',docs.get(k).v.json==='{"odd":1}'&&!!A.sync.getStatus().error); docs.set(k,good);
await B.sync.disconnect(); ok('disconnect keeps the list',has(B,'Offline')===1&&!B.sync.getStatus().connected&&subs.size===2);
deny=true; let e; await B.sync.connect().catch(z=>e=z); ok('account without access is refused and signed out',e?.kind==='auth'&&!B.sync.getStatus().connected&&!B.fb.auth.currentUser);
deny=false; await B.sync.connect(); await S(200); const kept=A.store.getState().items.length;
otherUser=true; e=null; await A.sync.erase().catch(z=>e=z); await S(100); ok('deleting needs the same account; nothing is deleted without it',e?.kind==='error'&&docs.size===2&&gone===0&&A.sync.getStatus().connected); otherUser=false;
await A.sync.erase(); ok('account and shared list deleted, this device keeps its list',gone===1&&docs.size===0&&!A.sync.getStatus().connected&&A.store.getState().items.length===kept);
await S(300); add(B,'After'); await S(1500); ok('another device does not bring the list back',docs.size===0&&!B.sync.getStatus().connected&&has(B,'After')===1);
await A.sync.connect(); await S(200); ok('signing in again starts a new shared list',docs.size===2&&A.sync.getStatus().connected);
await B.sync.connect(); await S(200); A.store.applyBackup(A.store.parseBackup(JSON.stringify({items:[{id:'r',title:'Restored',category:'movies'}],starWars:[]}))); await S(1500);
ok('a restored backup stays, and reaches the other device',[A,B].every(d=>d.store.getState().items.map(i=>i.title).join()==='Restored'));
B.store.reset(); await S(1500); ok('a reset empties the list everywhere',[A,B].every(d=>d.store.getState().items.length===0));
});
