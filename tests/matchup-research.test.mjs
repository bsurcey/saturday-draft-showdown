import test from 'node:test';
import assert from 'node:assert/strict';
import {parseResearch,sharedResearch,gatewayResearch,researchInput} from '../netlify/lib/matchup-research.mjs';
const now=Date.parse('2026-12-30T23:00Z');
const e={gameId:'ncaaf:123456',league:'ncaaf',start:'2026-12-31T10:00Z',fetchedAt:new Date(now).toISOString(),venue:'Rose Bowl',teams:[{id:'1',name:'Team A',shortName:'A'},{id:'2',name:'Team B',shortName:'B'}]};
function response(lines,urls){
 const text=lines.join('\n');let offset=0;
 return {status:'completed',output:[{type:'web_search_call',status:'completed'},{type:'message',content:[{type:'output_text',text,annotations:lines.flatMap((line,i)=>{const start=offset;offset+=line.length+1;return urls[i]?[{type:'url_citation',url:urls[i],title:'Reporting',start_index:start,end_index:start+line.length}]:[];})}]}]};
}
test('Weather and coaching news can become the primary story with their own citations; uncited and bad links are ignored',()=>{
 const r=response(['matchup | The forecast calls for rain near kickoff, so ball security could be important.','team-1 | Their interim head coach will handle the game after the head coach departed.','team-2 | A source-free assertion about the other team.'],['https://weather.gov/forecast/example','https://example.com/sports/coach']);
 const x=parseResearch(r,e);
 assert.equal(x.sections.length,2);assert.equal(x.sections[0].kind,'matchup');assert.match(x.sections[0].text,/rain near kickoff/);
 assert.deepEqual(x.sections[0].refs,['research-1']);assert.deepEqual(x.sections[1].refs,['research-2']);
 assert.equal(parseResearch({...r,output:r.output.slice(1)},e),null);
 assert.equal(parseResearch(response(['matchup | You should bet the favorites and take the points.'],['https://example.com/sports/story']),e),null);
 assert.equal(parseResearch(response(['matchup | The forecast calls for rain near kickoff.'],['javascript:alert(1)']),e),null);
 assert.equal(parseResearch(response(['team-999 | The coach announced a new role for this game.'],['https://example.com/sports/story']),e),null);
});
test('Gateway asks for real web research with explicit bounds and only public sports inputs',async()=>{
 let calls=0;
 const run=gatewayResearch({clientFactory:async()=>({responses:{create:async req=>{calls++; assert.equal(req.max_tool_calls,3);assert.equal(req.store,false);assert.equal(req.tools[0].type,'web_search');assert.match(req.instructions,/MAIN STORY/);assert.match(req.instructions,/editorial check/);assert.doesNotMatch(req.input,/deviceToken|ledger|secretUser/);return response(['matchup | Rain is forecast near kickoff, but the forecast may change.'],['https://weather.gov/forecast/example']);}}})});
 assert.ok(await run({...e,ledger:{secretUser:'Private'},deviceToken:'secret'},[]));assert.equal(calls,1);
 assert.equal(researchInput(e).game.venue,'Rose Bowl');
});
test('Research is coalesced per phase and capped across games, with previous research as fallback',async()=>{
 const m=new Map(),store={get:async k=>m.get(k)??null,setJSON:async(k,v,{onlyIfNew})=>{if(onlyIfNew&&m.has(k))return{modified:false};m.set(k,v);return{modified:true};}};
 let calls=0;const run=async()=>{calls++;return{sections:[{kind:'matchup',text:'Weather story'}]}};
 await Promise.all(Array.from({length:6},()=>sharedResearch({store,e,run,now,limit:2})));
 assert.equal(calls,1);
 assert.ok(await sharedResearch({store,e,run,now,limit:2}));
 assert.equal(calls,1);
 const late=now+6*3600000;assert.ok(await sharedResearch({store,e,run,now:late,limit:2}));assert.equal(calls,2);
 assert.equal(await sharedResearch({store,e:{...e,gameId:'ncaaf:123457'},run,now,limit:1}),null);assert.equal(calls,2);
 assert.equal(await sharedResearch({store,e,run,now:Date.parse(e.start)}),null);
});

test('Research market context is directional, cited, qualified, and scoped to a meaningful move',()=>{
 const game={...e,teams:[{...e.teams[0],side:'home'},{...e.teams[1],side:'away'}],market:{opening:{home:1.5},current:{home:-1.5}}};
 const source='https://example.com/sports/roster';
 const line='market | Team B’s starting guard is out after an ankle injury, which could explain part of the swing toward Team A.';
 const x=parseResearch(response([line],[source]),game);
 assert.equal(x.sections[0].marketKey,'1/1.5/-1.5');
 assert.equal(x.sections[0].kind,'market');assert.deepEqual(x.sections[0].refs,['research-1']);
 assert.equal(researchInput(game).market.toward,'Team A');
 assert.equal(parseResearch(response([line],[null]),game),null);
 assert.equal(parseResearch(response([line],[source]),{...game,market:{opening:{home:-1.5},current:{home:-1.5}}}),null);
 assert.equal(parseResearch(response(['market | Early money may have gone toward Team A.'],[source]),game),null);
 assert.equal(parseResearch(response(['market | The injury definitely caused the market move.'],[source]),game),null);
});
