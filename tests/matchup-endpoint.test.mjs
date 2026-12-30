import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMatchupHandler, eligibleMatchup } from '../netlify/functions/matchup-report.mjs';
const now=Date.parse('2026-12-30T16:00Z'),day='2026-12-30',start='2026-12-30T22:00Z',id='nfl:123456789';
const game={id,league:'nfl',day,start,state:'pre',timeKnown:true,homeLine:-3,home:{id:'1'},away:{id:'2'}};
const request=(query='id='+id+'&day='+day,method='GET')=>new Request('https://example.test/api/matchup-report?'+query,{method});
const cache=()=>{const m=new Map();return {get:async key=>m.get(key)??null,setJSON:async(key,val,opts)=>{if(opts.onlyIfNew&&m.has(key))return {modified:false};m.set(key,val);return {modified:true};}};};
test('Report endpoint rejects unauthenticated, malformed, off-board, and non-GET requests before build',async()=>{
 let calls=0;
 const make=authenticate=>makeMatchupHandler({authenticate,openLedger:()=>({}),openCache:()=>cache(),eligible:async()=>null,clock:()=>now,build:async()=>{calls++;}});
 assert.equal((await make(async()=>null)(request())).status,401);
 assert.equal((await make(async()=> 'Example')(request('id=ucl:123456789&day='+day))).status,400);
 assert.equal((await make(async()=> 'Example')(request())).status,404);
 assert.equal((await make(async()=> 'Example')(request(undefined,'POST'))).status,405);
 assert.equal(calls,0);
});
test('Same game is cached across authenticated requests; no identity or ledger writes in report',async()=>{
 let calls=0;const store=cache();
 const handler=makeMatchupHandler({authenticate:async()=> 'Example',openLedger:()=>({}),openCache:()=>store,eligible:async()=>game,clock:()=>now,build:async (gameId)=>{calls++;return {gameId,start,asOf:new Date(now).toISOString(),mode:'facts'};}});
 assert.equal((await handler(request())).status,200);
 assert.equal((await (await handler(request())).json()).report.mode,'facts');
 assert.equal(calls,1);
});
test('Eligibility rejects missing, started, outside date window, and supports saved board games',async()=>{
 const stored={ [id]:{game,picks:{Example:'home'}} };
 const store={get:async()=>stored};
 const deps={feed:async league=>league==='nfl'?[game]:[],rankings:async()=>null};
 assert.equal((await eligibleMatchup(id,day,now,store,deps)).id,id);
 assert.equal(await eligibleMatchup(id,'2026-12-29',now,store,deps),null);
 assert.equal(await eligibleMatchup(id,day,Date.parse(start),store,deps),null);
 assert.equal(await eligibleMatchup('nfl:123456788',day,now,store,deps),null);
});
