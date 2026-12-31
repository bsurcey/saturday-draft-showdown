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

test('Eligibility reads only the requested league and skips BPI work for other sports',async()=>{
 const calls=[];
 const store={get:async()=>({})};
 const deps={feed:async league=>{calls.push(league);return [game];},rankings:async()=>{throw Error('Unrelated BPI lookup');}};
 assert.equal((await eligibleMatchup(id,day,now,store,deps)).id,id);
 assert.deepEqual(calls,['nfl']);
});
test('College basketball eligibility still uses the daily BPI selection',async()=>{
 const cbb={...game,id:'ncaam:123456789',league:'ncaam',home:{id:'8001'},away:{id:'8002'},networks:['ESPN']};
 const calls=[];
 const deps={feed:async league=>{calls.push(league);return [cbb];},rankings:async games=>{assert.deepEqual(games,[cbb]);return new Map([['2027/8001',80],['2027/8002',79]]);}};
 assert.equal((await eligibleMatchup(cbb.id,day,now,{get:async()=>({})},deps)).id,cbb.id);
 assert.deepEqual(calls,['ncaam']);
 assert.equal(await eligibleMatchup(cbb.id,day,now,{get:async()=>({})},{...deps,rankings:async()=>new Map()}),null);
});

test('Already cached report receives current event venue location without regenerating research',async()=>{
 const store=cache();let calls=0;let current={...game,venueName:'Moody Center',venueLocation:'Austin, TX'};
 const handler=makeMatchupHandler({authenticate:async()=> 'Example',openLedger:()=>({}),openCache:()=>store,eligible:async()=>current,clock:()=>now,build:async gameId=>{calls++;return {gameId,start,asOf:new Date(now).toISOString(),venue:'Moody Center',sources:[{id:'s1'}]};}});
 assert.equal((await (await handler(request())).json()).report.venueLocation,'Austin, TX');
 current={...current,venueName:'Another Arena',venueLocation:'Dallas, TX'};
 const result=(await (await handler(request())).json()).report;
 assert.equal(result.venue,'Moody Center');assert.equal(result.venueLocation,undefined);assert.deepEqual(result.sources,[{id:'s1'}]);assert.equal(calls,1);
});

test('Production reports use public recent market data and suppress cached opener claims without research regeneration',async()=>{
 const current={...game,marketProvider:'id:100',homeLine:-11.5};
 const store=cache();let builds=0;
 const sampleTime=now-26*3600000;
 const history={get:async key=>key.endsWith(new Date(sampleTime).toISOString().slice(0,10))?{sample:{at:sampleTime,games:{[id]:{start,homeId:'1',awayId:'2',provider:'id:100',line:-9.5}}}}:null};
 const handler=makeMatchupHandler({authenticate:async()=> 'Example',openLedger:()=>({}),openCache:()=>store,openHistory:()=>history,eligible:async()=>current,clock:()=>now,build:async gameId=>{builds++;return {gameId,start,asOf:new Date(now).toISOString(),teams:[{id:'1',side:'home',shortName:'Cincinnati'},{id:'2',side:'away',shortName:'Baltimore'}],market:{opening:{home:-1.5},current:{home:-11.5}},editorial:[{kind:'market',text:'Old 10 point move'}]};}});
 const production={deploy:{context:'production',published:true}};
 const result=await (await handler(request(),production)).json();
 assert.equal(result.report.market.recent.hours,26);
 assert.match(result.report.editorial[0].text,/−9.5 to −11.5 over the last 26 hours/);
 assert.doesNotMatch(result.report.editorial[0].text,/10 point move/);
 await handler(request(),production);assert.equal(builds,1);
});

test('Slate Assist report is available on thin cross-sport slates but not busy or failed feeds',async()=>{
 const nba={...game,id:'nba:123456789',league:'nba',nbaQuality:{homeRank:21,awayRank:23,score:0},homeLine:9.5};
 const store={get:async()=>({})};
 const calls=[];
 const feed=async league=>{calls.push(league);return league==='nba'?[nba]:[];};
 const rankings=async()=>new Map();
 assert.equal((await eligibleMatchup(nba.id,day,now,store,{feed,rankings})).id,nba.id);
 assert.deepEqual(calls,['nba','nfl','ncaaf','ncaam']);
 const busy=async league=>league==='nba'?[nba]:league==='nfl'?[game]:[];
 assert.equal((await eligibleMatchup(nba.id,day,now,store,{feed:busy,rankings})).id,nba.id);
 const crowded=async league=>league==='nba'?[nba]:league==='nfl'?[game,{...game,id:'nfl:123456780'},{...game,id:'nfl:123456781'}]:[];
 assert.equal(await eligibleMatchup(nba.id,day,now,store,{feed:crowded,rankings}),null);
 const fail=async league=>{if(league==='ncaaf')throw Error('unavailable');return feed(league);};
 assert.equal(await eligibleMatchup(nba.id,day,now,store,{feed:fail,rankings}),null);
 const saved={get:async()=>({[id]:{game,picks:{Example:'home'}}})};
 assert.equal((await eligibleMatchup(nba.id,day,now,saved,{feed,rankings})).id,nba.id);
});

test('Slate Assist grants off-BPI-cutoff college matchup report when selected across leagues',async()=>{
 const college={...game,id:'ncaam:123456789',league:'ncaam',home:{id:'100',divisionOne:true},away:{id:'101',divisionOne:true}};
 const rankings=async()=>new Map([['2027/100',81],['2027/101',82]]);
 const feed=async league=>league==='ncaam'?[college]:[];
 assert.equal((await eligibleMatchup(college.id,day,now,{get:async()=>({})},{feed,rankings})).id,college.id);
});
