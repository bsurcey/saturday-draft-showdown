import test from 'node:test';
import assert from 'node:assert/strict';
import {powerRatings,parseEspnRating,parseFei} from '../netlify/lib/power-ratings.mjs';
import {buildMatchupReport} from '../netlify/lib/matchup-intelligence.mjs';
import {researchInput} from '../netlify/lib/matchup-research.mjs';
const now=Date.parse('2027-01-02T15:00Z'),updated='2027-01-02T09:00Z';
const paths={ncaam:['basketball','mens-college-basketball','bpi','stats'],nba:['basketball','nba','bpi','stats'],nfl:['football','nfl','fpi','predictives'],ncaaf:['football','college-football','fpi','predictives']};
const payload=(league,season,id,rank,rating,extra={})=>{const [sport,slug,p,group]=paths[league];return {season,lastUpdated:updated,team:{$ref:`http://sports.core.api.espn.com/v2/sports/${sport}/leagues/${slug}/seasons/${season}/teams/${id}?lang=en`},[group]:[{name:p,value:rating},{name:p+'rank',value:rank}],...extra};};
const teams=[{id:'1',name:'Alpha Bears',shortName:'Alpha',location:'Alpha',side:'home',record:'12-1'},{id:'2',name:'Beta Lions',shortName:'Beta',location:"Hawai'i",side:'away',record:'8-5'}];
const event=(league,season,extra={})=>({gameId:league+':123456',league,season,teams,market:{current:{home:-3}},...extra});
const api=(league,season)=>async url=>league==='ncaaf'?{items:[payload(league,season,'1',30,10),payload(league,season,'2',3,25)]}:payload(league,season,url.split('/').at(-1),url.endsWith('/1')?30:3,url.endsWith('/1')?10:25);
const fei=({at=Date.parse('2026-12-27T19:00Z'),season=2026,record='8-5',rows=130}={})=>`<div data-type="page" data-updated-on="${at}"></div><p>${season} FEI Ratings (through Week 17)</p><table><tr><td><strong>Rk</strong></td><td><strong>Team</strong></td><td><strong>Rec</strong></td><td><strong>FBS</strong></td><td><strong>FEI</strong></td></tr>`
 +Array.from({length:rows},(_,i)=>`<tr><td align="center">${i+1}</td><td align="left">${i===1?'Alpha':i===9?'Hawaii':'School '+i}</td><td align="center">${i===1?'12-1':record}</td><td align="center">7-5</td><td align="right">${i<50?'1.'+(99-i):'-.'+i}</td></tr>`).join('')+'</table>';

test('Each league gets its validated ESPN model, with unreachable systems omitted by name',async()=>{
 for(const [league,season,source,missing] of [['ncaam',2027,'BPI',['KenPom']],['nba',2027,'BPI',['EPM']],['nfl',2026,'FPI',['DVOA']],['ncaaf',2026,'FPI',[]]]){
  const r=await powerRatings(event(league,season),{get:api(league,season),getText:async()=>fei(),now});
  assert.equal(r.models[0].source,source);
  assert.deepEqual(r.models[0].teams.map(t=>[t.teamId,t.rank,t.rating]),[['1',30,10],['2',3,25]]);
  assert.deepEqual(r.omitted.map(o=>o.source),missing);
  assert.equal(r.models.length,league==='ncaaf'?2:1);
 }
});
test('ESPN ranks require the exact team, season, a current date and a real rank',()=>{
 const o={league:'nba',season:2027,teamId:'1',now},ok=payload('nba',2027,'1',4,6.66);
 assert.deepEqual(parseEspnRating(ok,o),{rank:4,rating:6.7,asOf:'2027-01-02T09:00:00.000Z'});
 for(const bad of [{season:2026},{lastUpdated:'2026-12-20T00:00Z'},{lastUpdated:'2027-02-01T00:00Z'},{lastUpdated:undefined},{team:payload('nba',2027,'2',4,6).team},{team:payload('ncaam',2027,'1',4,6).team},{stats:[{name:'bpirank',value:31},{name:'bpi',value:1}]},{stats:[{name:'bpirank',value:4}]}])assert.equal(parseEspnRating({...ok,...bad},o),null);
 assert.equal(parseEspnRating({error:{code:404}},o),null);
});
test('FEI is used only when dated, complete, and matching the displayed record',async()=>{
 const run=html=>powerRatings(event('ncaaf',2026),{get:api('ncaaf',2026),getText:async()=>html,now});
 const good=(await run(fei())).models[1];
 assert.equal(good.source,'FEI');assert.deepEqual(good.teams.map(t=>t.rank),[2,10]);
 for(const html of [fei({at:now-9*86400000}),fei({season:2025}),fei({rows:60}),fei().replace('>Rec<','>Conf<'),'<html>blocked</html>',null]){
  const r=await run(html);assert.deepEqual(r.models.map(m=>m.source),['FPI']);assert.deepEqual(r.omitted.map(o=>o.source),['FEI']);
 }
 assert.deepEqual((await run(fei({record:'7-5'}))).models[1].teams.map(t=>t.teamId),['1']);
 assert.equal(parseFei(fei(),{season:2026,now}).rows.size,130);
});
test('Failure omits the model, and each team is judged on its own',async()=>{
 const offline=await powerRatings(event('ncaam',2027),{get:async()=>{throw Error('offline');},now});
 assert.deepEqual(offline.models,[]);assert.deepEqual(offline.omitted.map(o=>o.source),['KenPom','BPI']);
 const half=await powerRatings(event('ncaam',2027),{get:async u=>{if(u.endsWith('/1'))return payload('ncaam',2027,'1',4,20);throw Error('missing');},now});
 assert.deepEqual(half.models[0].teams.map(t=>[t.teamId,t.rank]),[['1',4]]);
});

const start='2027-01-02T20:00Z';
const competitor=(id,homeAway,name,record)=>({id,homeAway,team:{id,displayName:name,shortDisplayName:name.split(' ')[0]},record:[{type:'total',summary:record}]});
const summary={header:{season:{year:2027},competitions:[{id:'123456',status:{type:{state:'pre'}},date:start,competitors:[competitor('1','home','Alpha Bears','12-1'),competitor('2','away','Beta Lions','8-5')]}]}};
const get=async u=>u.endsWith('summary?event=123456')?summary:u.includes('/powerindex/')?api('ncaam',2027)(u):null;
test('Ranks reach the report for display but never the writing evidence, prompts or paragraphs',async()=>{
 let evidence,system,input;
 const r=await buildMatchupReport('ncaam:123456',{get,includeRSS:false,now,
  generate:async q=>{evidence=q.input;system=q.system;return null;},
  research:async(e,baseline)=>{input=researchInput(e,baseline);return null;}});
 assert.deepEqual(r.powerRatings.models[0].teams.map(t=>[t.teamId,t.rank]),[['1',30],['2',3]]);
 for(const x of [evidence,system,input,r.editorial,r.sources])assert.doesNotMatch(JSON.stringify(x),/BPI|KenPom|powerRatings|power.?rat|power.?rank/i);
});
