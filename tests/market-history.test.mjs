import test from 'node:test';
import assert from 'node:assert/strict';
import {captureMarketSlate,readRecentMarket,trackedMarket} from '../netlify/lib/market-history.mjs';
import {marketMove,refreshTrackedEditorial} from '../netlify/lib/market-movement.mjs';
import {marketEditorial} from '../netlify/lib/matchup-intelligence.mjs';
import {renderMatchupReport} from '../public/matchup-ui.js';
const hour=3600000,now=Date.parse('2026-12-31T18:00Z');
const game={id:'nfl:123456789',start:'2027-01-01T01:00Z',state:'pre',timeKnown:true,home:{id:'1'},away:{id:'2'},marketProvider:'id:100',homeLine:-11.5};
const teams=[{id:'1',side:'home',shortName:'Cincinnati'},{id:'2',side:'away',shortName:'Baltimore'}];
const market={opening:{home:-1.5},current:{home:-11.5}};
const store=()=>{const map=new Map();let writes=0;return{map,get writes(){return writes;},get:async key=>map.get(key)?.data??null,getWithMetadata:async key=>map.get(key)??null,setJSON:async(key,data,opts)=>{const old=map.get(key);if(opts.onlyIfNew&&old||opts.onlyIfMatch&&old?.etag!==opts.onlyIfMatch)return {modified:false};map.set(key,{data,etag:'v'+(++writes)});return {modified:true};}}};
test('Capture public pregame market only, hourly, and select the actual oldest valid sample in the 72h window',async()=>{
 const s=store();
 await captureMarketSlate(()=>s,[{...game,homeLine:-1.5}],now-74*hour);
 await captureMarketSlate(()=>s,[{...game,homeLine:-10.5,picks:{Secret:'home'},lockedAt:'private'}],now-71*hour);
 await captureMarketSlate(()=>s,[{...game,homeLine:-7}],now-71*hour+100);
 await captureMarketSlate(()=>s,[{...game,homeLine:-8,marketProvider:'id:999'}],now-50*hour);
 await captureMarketSlate(()=>s,[{...game,homeLine:-9,state:'live'}],now-4*hour);
 await captureMarketSlate(()=>s,[{...game,homeLine:-11}],now-3*hour);
 assert.equal(s.writes,4);
 assert.doesNotMatch(JSON.stringify([...s.map]),/Secret|lockedAt|private/);
 const recent=await readRecentMarket(s,game,now);
 assert.deepEqual(recent,{at:new Date(now-71*hour).toISOString(),hours:71,home:-10.5,away:10.5});
 assert.equal(await readRecentMarket(s,{...game,marketProvider:'id:missing'},now),null);
 assert.equal(await readRecentMarket(s,{...game,start:'2027-01-02T01:00Z'},now),null);
 assert.equal(await readRecentMarket(s,{...game,home:{id:'wrong'}},now),null);
 assert.equal(await readRecentMarket(s,{...game,state:'live'},now),null);
});
test('Large undated NFL move without history retains opener but no unsupported explanation',()=>{
 const report={gameId:game.id,start:game.start,asOf:new Date(now).toISOString(),teams,market,editorial:[{kind:'market',text:'Cincinnati opened −1.5 and moved ten points.'},{kind:'matchup',text:'Keep story'}]};
 const updated=refreshTrackedEditorial(report,trackedMarket(market,teams,game,null,now));
 assert.equal(updated.market.opening.home,-1.5);assert.equal(updated.market.current.home,-11.5);
 assert.match(updated.editorial.find(r=>r.kind==='market').text,/timing of that move is unknown/);
 assert.doesNotMatch(updated.editorial.find(r=>r.kind==='market').text,/moved ten points/);
 const html=renderMatchupReport(updated,{...game,homeLine:-9.5,lockedAt:'locked'});
 assert.match(html,/<dt>Opening<\/dt><dd>−1.5<\/dd>/);
 assert.doesNotMatch(html,/hours ago/);
 assert.match(html,/<dt>Current market<\/dt><dd>−11.5<\/dd>/);
 assert.match(html,/<dt>Fripp locked<\/dt><dd>−9.5<\/dd>/);
});
test('Partial history displays actual age and recent move, and invalidates obsolete editorial context',()=>{
 const recent={at:new Date(now-26*hour).toISOString(),hours:26,home:-9.5,away:9.5};
 const tracked=trackedMarket(market,teams,game,recent,now);
 const e={teams,market:tracked,editorial:[],start:game.start,asOf:new Date(now).toISOString()};
 const move=marketMove(e);
 assert.match(move.lead,/Cincinnati has moved from −9.5 to −11.5 over the last 26 hours/);
 assert.equal(move.meaningful,true);
 assert.match(marketEditorial(e,{}).text,/Nothing in the available information/);
 const old={...e,editorial:[{kind:'market',marketKey:'old',marketContext:'Old news',text:'Old explanation'}]};
 assert.doesNotMatch(refreshTrackedEditorial(old,tracked).editorial[0].text,/Old/);
 const current={...e,editorial:[{kind:'market',marketKey:move.key,marketContext:'A recent injury could explain part of this.',refs:['market','research-1'],researchRefs:['research-1']}]};
 const refreshed=refreshTrackedEditorial(current,tracked);
 assert.match(refreshed.editorial[0].text,/recent injury/);
 assert.match(renderMatchupReport(refreshed,game),/<dt>26 hours ago<\/dt><dd>−9.5<\/dd>/);
 const reversed=trackedMarket(market,[{...teams[0],side:'away'},{...teams[1],side:'home'}],game,recent,now);
 assert.equal(reversed.recent.home,9.5);assert.equal(reversed.current.home,11.5);
});

test('Ordinary NFL lines and all non-NFL sports keep actual opener and existing editorial',()=>{
 const recent={at:new Date(now-26*hour).toISOString(),hours:26,home:-9.5,away:9.5};
 for(const id of ['ncaaf:123456789','ncaam:123456789','nba:123456789','nfl:123456789']){
  const original={opening:{home:id.startsWith('nfl')?-9.5:-1.5},current:{home:-11.5}};
  const g={...game,id};
  const report={teams,market:original,start:g.start,asOf:new Date(now).toISOString(),editorial:[{kind:'market',text:'Specific original matchup news',refs:['market','article']}]};
  const m=trackedMarket(original,teams,g,recent,now);
  assert.equal(m.tracked,false,id);assert.equal(m.uncertainOpening,false,id);
  const enriched=refreshTrackedEditorial(report,m);
  assert.equal(enriched.editorial[0].text,'Specific original matchup news',id);
  assert.match(renderMatchupReport(enriched,g),/<dt>Opening<\/dt>/);
  assert.doesNotMatch(renderMatchupReport(enriched,g),/26 hours ago/);
 }
});
test('Confirmed recent NFL opener remains useful even on large change; old verified opener gets recent comparison or caveat',()=>{
 const recent={at:new Date(now-26*hour).toISOString(),hours:26,home:-9.5,away:9.5};
 const fresh=trackedMarket({...market,openingAt:new Date(now-2*hour).toISOString()},teams,game,recent,now);
 assert.equal(fresh.tracked,false);assert.equal(fresh.uncertainOpening,false);
 const old={...market,openingAt:new Date(now-30*24*hour).toISOString()};
 assert.equal(trackedMarket(old,teams,game,recent,now).tracked,true);
 const m=trackedMarket(old,teams,game,null,now);
 assert.equal(m.uncertainOpening,true);assert.match(marketEditorial({teams,market:m},{}).text,/opening number dates back/);
});
test('Reports cached during the broad tracking experiment regain normal opening narrative without regeneration',()=>{
 const recent={at:new Date(now-26*hour).toISOString(),hours:26,home:-9.5,away:9.5};
 const g={...game,id:'ncaaf:123456789'};
 const cached={teams,market:{...market,tracked:true,recent:null},editorial:[{kind:'matchup',text:'Keep this story'}]};
 const m=trackedMarket(cached.market,teams,g,recent,now);
 const result=refreshTrackedEditorial(cached,m,e=>marketEditorial(e,{}));
 assert.equal(result.editorial[0].text,'Keep this story');
 assert.match(result.editorial.find(r=>r.kind==='market').text,/Cincinnati opened −1.5 and is now −11.5/);
});
test('Normal report uses current raw board spread with same-provider board opener when available',()=>{
 const g={...game,id:'ncaaf:123456789',openingHomeLine:-4.5,homeLine:-10.5};
 const original={opening:{home:-4.5},current:{home:-10},providerKey:'id:100'};
 const updated=trackedMarket(original,teams,g,null,now);
 assert.equal(updated.current.home,-10.5);
 assert.equal(updated.opening.home,-4.5);
 const report={teams,market:original,editorial:[{kind:'market',text:'Cached old line'}]};
 assert.match(refreshTrackedEditorial(report,updated,e=>marketEditorial(e,{})).editorial[0].text,/−4.5 and is now −10.5/);
});
