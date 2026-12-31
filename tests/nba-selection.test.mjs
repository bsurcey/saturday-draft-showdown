import test from 'node:test';
import assert from 'node:assert/strict';
import { featured } from '../netlify/lib/espn.mjs';
import { parseNbaBpi,parseNbaStandings,createNbaQualityLoader,matchupQuality,nbaEventFlags } from '../netlify/lib/nba-selection.mjs';
const day='2026-12-31', start='2027-01-01T01:00:00Z';
const g=(id,homeRank=1,awayRank=16,homeLine=8.5,extra={})=>({id:'nba:'+id,league:'nba',day,start,timeKnown:true,state:'pre',homeLine,home:{id:'1'},away:{id:'2'},networks:[],nbaQuality:{homeRank,awayRank,score:100-Number(id),source:'bpi'},...extra});
const nfl={...g(99),id:'nfl:99',league:'nfl'};
const ids=games=>games.map(x=>x.id);
test('NBA Select 16 requires both top 16 and spread at most 8.5; TV irrelevant',()=>{
  const valid=g(1), candidates=[valid,g(2,17,1,2),g(3,1,17,2),g(4,1,2,9),g(5,1,2,null),g(6,0,1,2)];
  assert.deepEqual(ids(featured([nfl,...candidates])),[nfl.id,valid.id]);
});
test('Rank five normal games by combined rating; preserve picked slots; no automatic Minnesota/rivalry rules',()=>{
  const games=Array.from({length:8},(_,i)=>g(i+1,1,2,3,{nbaQuality:{homeRank:1,awayRank:2,score:i}}));
  assert.deepEqual(ids(featured(games)),ids(games.slice(3).reverse()));
  const picked=new Map([[day,new Set([games[0].id])]]);
  assert.deepEqual(ids(featured(games,picked)),ids(games.slice(4).reverse()));
});
test('Special events ignore rank, spread, TV and daily cap',()=>{
  const ordinary=Array.from({length:7},(_,i)=>g(i+1));
  const special=[g(11,30,29,20,{isNbaPostseason:true}),g(12,30,29,null,{isNbaCupKnockout:true})];
  assert.equal(featured([...ordinary,...special]).length,7);
  const xmas=ordinary.map(game=>({...game,day:'2026-12-25',homeLine:30,nbaQuality:null}));
  assert.equal(featured(xmas).length,7);
  assert.equal(featured([...ordinary,...special],new Map([[day,new Set([special[0].id])]])).length,6);
  assert.equal(nbaEventFlags({season:{type:3}}).isNbaPostseason,true);
  assert.equal(nbaEventFlags({season:{type:2},competitions:[{notes:[{headline:'NBA Play-In - 7th Place'}]}]}).isNbaPostseason,true);
  assert.equal(nbaEventFlags({season:{type:2},competitions:[{notes:[{headline:'Emirates NBA Cup - Quarterfinals'}]}]}).isNbaCupKnockout,true);
  assert.equal(nbaEventFlags({season:{type:2},competitions:[{notes:[{headline:'NBA Cup - Group Play'}]}]}).isNbaCupKnockout,false);
});
test('Empty board fallback chooses one highest quality available market, never on another occupied day',()=>{
  const weak=[g(1,17,18,15),g(2,24,27,2),g(3,1,2,null)];
  assert.deepEqual(ids(featured(weak)),[weak[0].id]);
  assert.deepEqual(ids(featured([...weak,nfl])),[nfl.id]);
  const college={...nfl,league:'ncaam',id:'ncaam:99',home:{id:'2633'},away:{id:'2'}};
  assert.deepEqual(ids(featured([...weak,college])),[college.id]);
  const excluded={...college,home:{id:'1'}};
  assert.deepEqual(ids(featured([...weak,excluded])),[weak[0].id]);
  assert.equal(featured(weak,new Map(),{nbaFallbackBlockedDays:new Set([day])}).length,0);
  assert.equal(featured(weak,new Map([[day,new Set(['nba:100'])]])).length,0);
  assert.equal(featured(weak,new Map(),{allowNbaFallback:false}).length,0);
  assert.deepEqual(ids(featured([g(7,20,21,5,{nbaQuality:null}),g(8,20,21,2,{nbaQuality:null})])),['nba:8']);
  assert.equal(featured([g(9,20,21,null)]).length,0);
});
test('Postponed games never qualify, only scheduled games show on board, alerts can retain started games',()=>{
  const pre=g(1),live=g(2,1,2,4,{state:'live'}),final=g(3,1,2,4,{state:'final'}),voidGame=g(4,1,2,4,{state:'void',isNbaPostseason:true});
  assert.deepEqual(ids(featured([pre,live,final,voidGame])),[pre.id]);
  assert.deepEqual(ids(featured([pre,live,final,voidGame],new Map(),{includeStartedNba:true})),[pre.id,live.id,final.id]);
});
const now=Date.parse('2026-12-31T14:00:00Z'), season=2027;
const items=Array.from({length:30},(_,i)=>({season,seasonType:2,lastUpdated:new Date(now).toISOString(),team:{$ref:'http://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/seasons/2027/teams/'+(i+1)},stats:[{name:'bpi',value:30-i}]}));
const table={season:{year:season},children:[0,1].map(c=>({standings:{entries:Array.from({length:15},(_,i)=>({team:{id:String(c*15+i+1)},stats:[{name:'wins',value:i+1+c},{name:'losses',value:20-i}]}))}}))};
test('BPI requires complete valid current season data and rankings span all 30 teams',()=>{
  const bpi=parseNbaBpi({items,pageCount:1},season,now);
  assert.equal(bpi.teams.get('1').rank,1);assert.equal(bpi.teams.get('16').rank,16);
  assert.equal(matchupQuality(g(1),bpi).score,59);
  assert.equal(parseNbaBpi({items:items.slice(1)},season,now),null);
  assert.equal(parseNbaBpi({items,pageCount:2},season,now),null);
  assert.equal(parseNbaBpi({items:items.map(x=>({...x,season:2026}))},season,now),null);
  assert.equal(parseNbaBpi({items:items.map(x=>({...x,lastUpdated:'2026-11-01'}))},season,now),null);
  assert.equal(parseNbaStandings(table,season).teams.size,30);
});
test('Ranking loader prefers BPI, caches shared requests and falls back to league-wide standings',async()=>{
  let calls=0;
  const load=createNbaQualityLoader({clock:()=>now,get:async url=>{calls++;return url.includes('powerindex')?{items}:table;}});
  const [a,b]=await Promise.all([load(season),load(season)]);
  assert.equal(a.source,'bpi');assert.equal(a,b);assert.equal(calls,2);
  const fallback=createNbaQualityLoader({clock:()=>now,get:async url=>{if(url.includes('powerindex'))throw Error('missing');return table;}});
  assert.equal((await fallback(season)).source,'standings');
});
