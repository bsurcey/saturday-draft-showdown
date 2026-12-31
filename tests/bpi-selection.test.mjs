import test from 'node:test';
import assert from 'node:assert/strict';
import { featured } from '../netlify/lib/espn.mjs';
import { createBpiLoader,parseBpiRank,parseBpiRating } from '../netlify/lib/bpi-rankings.mjs';

const start='2026-12-31T02:00:00Z', day='2026-12-30', now=Date.parse('2026-12-30T18:00:00Z');
const team=(id,rank)=>({id:String(id),rank,divisionOne:true});
const game=(id,home,away,extra={})=>({id,league:'ncaam',start,day,state:'pre',timeKnown:true,homeLine:-5.5,networks:['ESPNU'],home,away,...extra});
const g=game('ncaam:1',team('2565'),team('2815'));
const map=(home,away)=>new Map([['2027/2565',home],['2027/2815',away]]);
const included=(games,bpiRanks)=>featured(games,new Map(),{bpiRanks}).some(x=>x.id===g.id);
const bowl=game('ncaaf:1',team('111'),team('222'),{league:'ncaaf',isCollegeBowl:true,state:'live',homeLine:null});

test('non-Tennessee requires both BPI ranks <=80, every day even after football odds disappear',()=>{
  for(const games of [[g],[g,bowl],[g,{...bowl,state:'final',homeLine:-2.5}]]){
    assert.equal(included(games,map(80,79)),true);
    assert.equal(included(games,map(81,79)),false);
    assert.equal(included(games,map(79,81)),false);
    assert.equal(included(games,map(245,251)),false);
    assert.equal(included(games,new Map()),false);
  }
});
test('No spread, TV or AP rank restrictions',()=>{
  for(const extra of [{homeLine:30},{networks:['ESPN+']},{homeLine:null},{home:team(2565,1)}])
    assert.equal(included([{...g,...extra}],map(20,80)),true);
});
test('Only Tennessee bypasses BPI; legacy exceptions do not',()=>{
  const cases=[
    game('ncaam:11',team(11,15),team(12,4)),
    game('ncaam:12',team(11,15),team(12)),
    game('ncaam:13',team(275),team(12)),
    game('ncaam:14',team(135),team(12)),
    game('ncaam:15',team(150),team(153)),
    game('ncaam:16',team(2),team(8)),
    game('ncaam:17',team(96),team(12)),
    {...g,offerTotal:true},
  ];
  for(const c of cases) assert.equal(featured([c]).length,0,c.id);
  for(const [home,away] of [[team(2633),team(12)],[team(12),team(2633)]])
    assert.equal(featured([game('ncaam:18',home,away,{homeLine:null,networks:[]})]).length,1);
});
test('Top ten by combined rating, Tennessee extra only when outside top ten',()=>{
  const ranks=new Map();
  const games=Array.from({length:12},(_,i)=>{
    const a=String(1000+i), b=String(2000+i);
    ranks.set('2027/'+a,1+i); ranks.set('2027/'+b,30+i);
    ranks.set('2027/'+a+'/rating',10+i); ranks.set('2027/'+b+'/rating',10);
    return game('ncaam:'+i,team(a),team(b));
  });
  const tn=game('ncaam:tn',team(2633),team(9999));
  const selected=featured([...games,tn],new Map(),{bpiRanks:ranks});
  assert.deepEqual(selected.map(g=>g.id),[...games.slice(2).reverse().map(g=>g.id),tn.id]);
  ranks.set('2027/2633',1);ranks.set('2027/9999',2);
  ranks.set('2027/2633/rating',30);ranks.set('2027/9999/rating',30);
  assert.equal(featured([...games,tn],new Map(),{bpiRanks:ranks}).length,10);
  ranks.delete('2027/1000/rating');
  assert.deepEqual(featured(games,new Map(),{bpiRanks:ranks}).map(g=>g.id),games.slice(0,10).map(g=>g.id));
});
const payload=(id,rank,overrides={})=>({season:2027,lastUpdated:'2026-12-30T09:08Z',team:{$ref:'http://sports.core.api.espn.com/v2/sports/basketball/leagues/mens-college-basketball/seasons/2027/teams/'+id+'?lang=en'},stats:[{name:'bpirank',value:rank},{name:'bpi',value:12.5}],...overrides});
test('BPI validates exact ESPN team/season, numeric rank and current data',()=>{
  assert.equal(parseBpiRank(payload(2565,80),2027,'2565',now),80);
  assert.equal(parseBpiRank(payload(2815,80),2027,'2565',now),null);
  assert.equal(parseBpiRank(payload(2565,80,{season:2026}),2027,'2565',now),null);
  assert.equal(parseBpiRank(payload(2565,80,{lastUpdated:'2026-12-01T09:08Z'}),2027,'2565',now),null);
  assert.equal(parseBpiRank(payload(2565,'80'),2027,'2565',now),null);
});
test('fetch only candidate teams, cache, deduplicate and safely omit failed ranks',async()=>{
  const calls=[];
  const loader=createBpiLoader({clock:()=>now,get:async(url)=>{
    const id=url.split('/').at(-1);calls.push(id);
    if(id==='2815') throw Error('unavailable');
    return payload(id,79);
  }});
  const noncandidate={...g,id:'nba:2',league:'nba',home:team(2633),away:team(34)};
  const results=await loader([g,g,noncandidate,bowl]);
  assert.equal(results.get('2027/2565'),79);
  assert.equal(results.get('2027/2565/rating'),12.5);
  assert.equal(parseBpiRating({stats:[{name:'bpi',value:0}]}),0);
  assert.equal(parseBpiRating({stats:[{name:'bpi',value:'12'}]}),null);
  assert.equal(results.has('2027/2815'),false);
  assert.equal(included([g],results),false);
  await loader([g]);
  assert.deepEqual(calls.sort(),['2565','2815']);
});
