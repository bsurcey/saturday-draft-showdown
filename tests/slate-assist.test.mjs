import test from 'node:test';
import assert from 'node:assert/strict';
import { featuredWithAssist, featured } from '../netlify/lib/espn.mjs';
import { assistScore,draftAssist,dayAssist } from '../netlify/lib/slate-assist.mjs';
const now=Date.parse('2026-12-31T14:00:00Z'),day='2026-12-31',start='2026-12-31T20:00:00Z';
const g=(league,id,extra={})=>({league,id:league+':'+id,day,start,timeKnown:true,state:'pre',homeLine:3,
  home:{id:'1',record:'8-8',divisionOne:true},away:{id:'2',record:'8-8',divisionOne:true},...extra});
const basketball=(id,r1=17,r2=18,extra={})=>g('nba',id,{nbaQuality:{homeRank:r1,awayRank:r2,score:100-r1-r2},...extra});
const cbb=(id,extra={})=>g('ncaam',id,{home:{id:'100',record:'9-4',divisionOne:true},away:{id:'101',record:'9-4',divisionOne:true},...extra});
const ids=g=>g.map(x=>x.id);
const run=(games,opts={})=>featuredWithAssist(games,new Map(),{now,...opts});
function memoryStore(){
 const m=new Map();let version=0;return {get:async key=>m.get(key)?.data??null,getWithMetadata:async key=>m.get(key)??null,
  setJSON:async(key,data,opts)=>{const old=m.get(key);if(opts.onlyIfNew&&old||opts.onlyIfMatch&&old?.etag!==opts.onlyIfMatch)return {modified:false};
   m.set(key,{data,etag:String(++version)});return {modified:true};},m};
}
test('Three-game minimum adds only enough extras and ranks them across all sports',async()=>{
 const football=g('nfl',1),nba=basketball(1),weak=basketball(2,29,30,{homeLine:15}),college=cbb(1,{slateRivalry:true});
 const ranks=new Map([['2027/100',81],['2027/101',85]]);
 const opts={bpiRanks:ranks};
 const result=await run([football,nba,weak,college],opts);
 assert.deepEqual(new Set(ids(result)),new Set([football.id,nba.id,college.id]));
 assert.equal((await run([nba,weak,college],opts)).length,3);
 assert.equal((await run([football,nba],opts)).length,2);
 assert.equal((await run([football],opts)).length,1);
 assert.deepEqual(ids(await run([football,{...football,id:'nfl:2'},{...football,id:'nfl:3'},nba],opts)),['nfl:1','nfl:2','nfl:3']);
});
test('Normal selection unchanged, no odds counted as playable and no forced extras without odds',async()=>{
 const noLine=basketball(1,1,2,{homeLine:null,isNbaCupKnockout:true});
 const valid=basketball(2),bad=basketball(3,20,24,{homeLine:null}),postponed=basketball(4,20,21,{state:'postponed'});
 const nonD1=cbb(5,{away:{id:'101',divisionOne:false}});
 assert.deepEqual(ids(await run([noLine,valid,bad,postponed,nonD1])),[noLine.id,valid.id]);
 assert.equal(featured([valid]).length,0);
});
test('Saved game counts once and never duplicates, missing feed prevents new assist',async()=>{
 const a=basketball(1),b=basketball(2),c=basketball(3);
 const saved=g('nfl',90);
 assert.equal((await run([a,b,c],{savedGames:[saved,saved]})).length,2);
 assert.deepEqual(await run([a,b,c],{blockedDays:new Set([day])}),[]);
 assert.deepEqual(ids(await run([g('nfl',1),a],{blockedDays:new Set([day])})),['nfl:1']);
});
test('Quality rewards both good teams; competitiveness normalized; relevance only on explicit evidence',()=>{
 const good=basketball(1,3,5),mismatch=basketball(2,1,30);
 assert.ok(assistScore(good).quality>assistScore(mismatch).quality);
 assert.equal(assistScore(g('nfl',1,{homeLine:7})).competitive,assistScore(g('nba',2,{homeLine:8.5})).competitive);
 assert.equal(assistScore(g('ncaam',1,{slateRivalry:true})).significance,13);
 assert.equal(assistScore(g('nba',1)).significance,0);
});
test('Frozen daily plan does not replenish as selected games begin and finish, including spread disappearance',async()=>{
 const store=memoryStore(), a=basketball(1,17,18),b=basketball(2,18,19),c=basketball(3,19,20),d=basketball(4,25,26,{start:'2026-12-31T23:00:00Z'});
 const opts={assistStore:store};
 assert.deepEqual(ids(await run([a,b,c,d],opts)),ids([a,b,c]));
 // All three start, lines vanish, a late game remains: do not top up.
 const after=Date.parse('2026-12-31T21:00:00Z');
 const finished=[a,b,c].map(game=>({...game,state:'final',homeLine:null}));
 assert.deepEqual(await run([...finished,d],{...opts,now:after}),[]);
 assert.deepEqual(ids(await run([...finished,d],{...opts,now:after,includeStartedNba:true})),ids([a,b,c]));
 const persisted=[...store.m.values()][0].data;
 assert.equal(persisted.frozen,true);assert.deepEqual(persisted.ids,ids([a,b,c]));
});
test('Before first game starts the daily plan can improve as odds appear',async()=>{
 const store=memoryStore(),a=basketball(1,18,19),b=basketball(2,20,21),c=basketball(3,22,23),d=basketball(4,17,17,{homeLine:null});
 assert.deepEqual(ids(await run([a,b,c,d],{assistStore:store})),ids([a,b,c]));
 const updated={...d,homeLine:0};
 assert.ok(ids(await run([a,b,c,updated],{assistStore:store})).includes(d.id));
});
test('Started matches count in a cold calculation, including prior known opener',async()=>{
 const a=basketball(1,17,18,{state:'final',homeLine:null,openingHomeLine:2}),b=basketball(2,18,19),c=basketball(3,19,20),d=basketball(4,25,26);
 const draft=draftAssist([a,b,c,d],[],[],undefined,now);
 assert.deepEqual(draft.ids,ids([a,b,c]));
 assert.deepEqual(ids(await run([a,b,c,d])),ids([b,c]));
});
