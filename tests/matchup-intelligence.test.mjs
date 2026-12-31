import test from 'node:test';
import assert from 'node:assert/strict';
import {espnCandidates,rssCandidates,collectMatchupNews} from '../netlify/lib/matchup-news.mjs';
import {factualEditorial,editorialInput,validateEditorial,buildMatchupReport} from '../netlify/lib/matchup-intelligence.mjs';
import {gatewayEditor} from '../netlify/lib/matchup-editor.mjs';
import {sharedMatchupReport} from '../netlify/lib/matchup-cache.mjs';
const now=Date.parse('2026-12-30T14:00Z'),start='2026-12-30T20:00Z';
const a={id:'1',name:'Example State Bears',shortName:'Example State',record:'8-5',side:'home',homeRecord:'6-1',stats:{threePointFieldGoalPct:29.9,avgOffensiveRebounds:13.3},recent:[{result:'W',opponent:'Other School',pointsFor:70,pointsAgainst:60}],availability:null};
const b={id:'2',name:'Other State Lions',shortName:'Other State',record:'9-5',side:'away',awayRecord:'0-1',stats:{threePointFieldGoalPct:38.4,avgOffensiveRebounds:6.4},recent:[],availability:[{name:'Player A',status:'Questionable'}]};
const e={gameId:'ncaam:123456',league:'ncaam',start,teams:[a,b],market:{opening:{home:-9.5,away:9.5},current:{home:-10.5,away:10.5}}};
const article=(headline,teamId=1,published='2026-12-30T12:00Z')=>({headline,published,description:'Player announces draft declaration.',categories:[{type:'team',teamId}],links:{web:{href:'https://www.espn.com/mens-college-basketball/story/_/id/1'}}});
test('Targeted news rejects unrelated, stale, betting picks and untrusted publisher domains',()=>{
 const results=espnCandidates([article('Example State player enters draft'),article('Unrelated coach rests starters',3),article('Best bets and picks for Example State'),article('Old injury',1,'2025-12-30')],[a,b],now,7*86400000,'ncaam');
 assert.equal(results.length,1);assert.equal(results[0].strength,'reported-summary');
 const rss=(source,headline)=>'<rss><channel><item><title>'+headline+' - News</title><source url="'+source+'">News</source><link>https://news.google.com/rss/articles/ABC</link><pubDate>Wed, 30 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>';
 assert.equal(rssCandidates(rss('https://apnews.com','Example State basketball player ruled out'),a,now,86400000,'ncaam').length,1);
 assert.equal(rssCandidates(rss('https://apnews.com.evil.test','Example State basketball player ruled out'),a,now,86400000,'ncaam').length,0);
 assert.equal(rssCandidates(rss('https://apnews.com','Different State basketball player ruled out'),a,now,86400000,'ncaam').length,0);
});
test('Cross-sport and ambiguous headlines cannot enter a matchup report',()=>{
 const usc={id:'30',name:'USC Trojans',shortName:'USC'};
 const rss=headline=>'<rss><channel><item><title>'+headline+' - Sports Illustrated</title><source url="https://si.com">Sports Illustrated</source><link>https://news.google.com/rss/articles/ABC</link><pubDate>Wed, 30 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>';
 const football='USC Trojans Injuries, Opt Outs: Everything to Know for Las Vegas Bowl vs. Ole Miss';
 const basketball='USC Trojans basketball starter ruled out';
 const ambiguous='USC Trojans injury update';
 const pick=(headline,league)=>rssCandidates(rss(headline),usc,now,86400000,league).length;
 assert.equal(pick(football,'ncaam'),0);
 assert.equal(pick(football,'ncaaf'),1);
 assert.equal(pick(basketball,'ncaam'),1);
 assert.equal(pick(basketball,'ncaaf'),0);
 assert.equal(pick("USC Trojans women's basketball starter ruled out",'ncaam'),0);
 assert.equal(pick(ambiguous,'ncaam'),0);
 assert.equal(pick(ambiguous,'ncaaf'),0);
 const footballArticle={...article(football,30),links:{web:{href:'https://www.espn.com/college-football/story/_/id/1'}}};
 const basketballArticle={...article(ambiguous,30),links:{web:{href:'https://www.espn.com/mens-college-basketball/story/_/id/1'}}};
 assert.equal(espnCandidates([footballArticle,basketballArticle],[usc],now,86400000,'ncaam').length,1);
 assert.equal(espnCandidates([footballArticle,basketballArticle],[usc],now,86400000,'ncaaf').length,1);
 assert.equal(espnCandidates([ {...footballArticle,links:basketballArticle.links} ],[usc],now,86400000,'ncaam').length,0);
});
test('Unknown availability is not an all-clear and facts use real opposing strengths',()=>{
 const result=factualEditorial(e);
 assert.match(result.find(s=>s.kind==='matchup').text,/38.4%/);
 assert.match(result.find(s=>s.kind==='matchup').text,/13.3/);
 assert.equal(result.find(s=>s.kind==='availability').text,'Other State: Player A (questionable).');
 assert.match(result.find(s=>s.kind==='market').text,/−9.5.*−10.5/);
});
test('Editorial schema rejects fake citations, invented numeric claims, advice, headline-only confirmation',()=>{
 const input=editorialInput(e,{articles:[{id:'news1',strength:'headline-only'}]});
 const valid={sections:[{kind:'matchup',text:'Other State shoots better from three, while Example State collects more offensive rebounds.',refs:['team-1','team-2']}]};
 assert.ok(validateEditorial(valid,input));
 for(const patch of [{refs:['made-up']},{text:'The Bears average 99.9 points per game.'},{text:'You should bet the Bears.'},{kind:'availability',text:'The starter will miss this game.',refs:['news1']}]){
  assert.equal(validateEditorial({sections:[{...valid.sections[0],...patch}]},input),null);
 }
});
test('Gateway adapter is disabled by default and uses bounded model call only when explicitly enabled',async()=>{
 assert.equal(gatewayEditor({model:'dummy'}),null);
 let calls=0;
 const editor=gatewayEditor({enabled:true,model:'dummy',clientFactory:async()=>({chat:{completions:{create:async req=>{calls++;assert.equal(req.max_completion_tokens,1300);return {choices:[{finish_reason:'stop',message:{content:'{"sections":[]}'}}]};}}}})});
 assert.equal(await editor({system:'test',input:{}}),'{"sections":[]}');assert.equal(calls,1);
});
test('Shared immutable claim coalesces players, returns stale report on refresh failure and closes at tipoff',async()=>{
 const m=new Map();const store={get:async key=>m.get(key)??null,setJSON:async(key,value,opts)=>{if(opts.onlyIfNew&&m.has(key))return{modified:false};m.set(key,value);return{modified:true};}};
 const game={id:e.gameId,start,status:'pre'};let builds=0;
 const build=async(id,{now})=>{builds++;await new Promise(r=>setTimeout(r,10));return{gameId:id,start,asOf:new Date(now).toISOString()}};
 const results=await Promise.all(Array.from({length:5},()=>sharedMatchupReport({game,store,build,now})));
 assert.equal(builds,1);assert.equal(results.filter(r=>r.status==='ready').length,1);
 assert.equal((await sharedMatchupReport({game,store,build,now})).status,'ready');
 const failed=await sharedMatchupReport({game,store,build:async()=>{throw Error('offline')},now:now+3600000});
 assert.equal(failed.status,'ready');assert.equal(failed.stale,true);
 assert.equal((await sharedMatchupReport({game,store,build,now:Date.parse(start)})).status,'unavailable');
});
test('Feed failure degrades gracefully and article excerpt is only for exact game preview',async()=>{
 const r=await collectMatchupNews(e,{now,get:async()=>{throw Error('offline')},getRSS:async()=>{throw Error('offline')},summary:{article:{type:'Preview',gameId:'123456',published:'2026-12-30T12:00Z',links:{web:{href:'https://www.espn.com/preview'}},story:'<b>Preview text</b>'}}});
 assert.equal(r.coverage.succeeded,0);assert.equal(r.preview.excerpt,'Preview text');assert.deepEqual(r.articles,[]);
});
test('End-to-end report uses one summary, safe fallback, and strips source bodies',async()=>{
 const game={header:{season:{year:2027},competitions:[{id:'123456',status:{type:{state:'pre'}},date:start,competitors:[{id:'1',homeAway:'home',team:{id:'1',displayName:a.name},record:[{type:'total',summary:'8-5'}]},{id:'2',homeAway:'away',team:{id:'2',displayName:b.name},record:[{type:'total',summary:'9-5'}]}]}]},article:{gameId:'123456',type:'Preview',published:'2026-12-30T13:00Z',headline:'Game preview',story:'SOURCE BODY NOT FOR DISPLAY',links:{web:{href:'https://www.espn.com/preview'}}}};
 let summaryCount=0;
 const get=async u=>{if(u.endsWith('summary?event=123456')){summaryCount++;return game;}return null;};
 const result=await buildMatchupReport('ncaam:123456',{get,includeRSS:false,now,generate:async({input})=>{assert.equal(input.evidence.preview.excerpt,'SOURCE BODY NOT FOR DISPLAY');return {sections:[{kind:'matchup',text:'You should bet the Bears.',refs:['team-1']}]};}});
 assert.equal(summaryCount,1);assert.equal(result.mode,'facts');assert.ok(!JSON.stringify(result).includes('SOURCE BODY NOT FOR DISPLAY'));
 assert.ok(result.sources.some(x=>x.id==='preview'));assert.equal(result.coverage.availability[0].reported,false);
 const generated=await buildMatchupReport('ncaam:123456',{get,includeRSS:false,now,generate:async()=>({sections:[{kind:'team-1',text:'Example State enters with a winning record.',refs:['team-1']}]})});
 assert.equal(generated.mode,'editorial');assert.match(generated.editorial.find(x=>x.kind==='team-1').text,/winning record/);
});
test('Three-part scouting story interprets team character, location, and season leaders',()=>{
 const uconn={id:'1',shortName:'UConn',side:'away',record:'9-4',homeRecord:'8-0',awayRecord:'0-1',form:{sample:5,wins:4,losses:1},stats:{avgPoints:81.8,avgOffensiveRebounds:12.9,avgTurnovers:10.6,threePointFieldGoalPct:33.4},pointsAgainstPerGame:65.2,leaders:[{name:'Verified Player',category:'pointsPerGame',value:18.2}]};
 const butler={id:'2',shortName:'Butler',side:'home',record:'8-6',homeRecord:'7-2',awayRecord:'0-3',form:{sample:5,wins:2,losses:3},stats:{avgPoints:81.5,avgOffensiveRebounds:13.6,avgTurnovers:13.4,threePointFieldGoalPct:34.4},pointsAgainstPerGame:72.9};
 const rows=factualEditorial({...e,teams:[uconn,butler]});
 assert.match(rows[0].text,/winning four of their last five.*similar numbers.*65.2.*Verified Player.*18.2 points a game.*just one true road game/);
 assert.match(rows[1].text,/dropped three of their last five.*offensive glass.*7-2.*0-3/);
 assert.match(rows.find(x=>x.kind==='matchup').text,/extra possessions.*Butler.*UConn/);
 assert.deepEqual(rows[0].refs,['team-1','team-2']);
 assert.doesNotMatch(factualEditorial({...e,neutralSite:true,teams:[uconn,butler]})[0].text,/true road game/);
 const missing=factualEditorial({...e,teams:[{id:'1'},{id:'2'}],market:null});
 assert.deepEqual(missing,[]);
});
test('Columnist voice connects contrasting strengths without repeating team label or claiming availability',()=>{
 const john={id:'1',shortName:"St. John's",rank:14,side:'away',form:{sample:5,wins:4,losses:1},awayRecord:'1-0',stats:{threePointFieldGoalPct:33,avgOffensiveRebounds:11.7},leaders:[{name:'Keyshawn Hall',category:'pointsPerGame',value:21},{name:'Keyshawn Hall',category:'reboundsPerGame',value:6.6}]};
 const prov={id:'2',shortName:'Providence',side:'home',form:{sample:5,wins:2,losses:3},stats:{threePointFieldGoalPct:29.1,avgOffensiveRebounds:14.9},leaders:[{name:'Arrinten Page',category:'pointsPerGame',value:14.3}]};
 const rows=factualEditorial({...e,teams:[john,prov]});
 assert.match(rows[0].text,/^Ranked No. 14.*winning four of their last five.*33% from deep.*Keyshawn Hall.*21 points a game.*6.6 boards a game.*one true road game/);
 assert.match(rows[1].text,/dropped three of their last five.*offensive glass.*14.9 boards.*Arrinten Page.*14.3 points a game/);
 assert.match(rows[2].text,/Two different ways of getting points.*33% vs. 29.1%.*14.9 vs. 11.7.*could become a big part of the story/);
 assert.doesNotMatch(rows[0].text,/will play|confirmed active|^St\. John's/);
 const same=factualEditorial({...e,teams:[{...john,stats:{...john.stats,avgOffensiveRebounds:16}},prov]});
 assert.match(same[2].text,/Two strengths to keep an eye on/);
});
test('Football uses natural sport-specific language, neutral bowls omit home or road story',()=>{
 const a={id:'1',shortName:'Team A',side:'away',awayRecord:'1-0',form:{sample:5,wins:0,losses:5},stats:{passingYardsPerGame:300,rushingYardsPerGame:100,thirdDownConvPct:45},leaders:[{name:'Quarterback A',category:'passingYards',value:2400}]};
 const b={id:'2',shortName:'Team B',side:'home',stats:{passingYardsPerGame:145,rushingYardsPerGame:220,thirdDownConvPct:33}};
 const rows=factualEditorial({...e,league:'ncaaf',neutralSite:true,teams:[a,b]});
 assert.match(rows[0].text,/dropped their last five games.*through the air.*300 passing yards a game.*Quarterback A.*2,400 yards/);
 assert.doesNotMatch(rows[0].text,/true road game|boards/);
 assert.match(rows[1].text,/make their living on the ground.*220 rushing yards/);
 assert.match(rows[2].text,/third downs.*stay on the field.*handles the run/);
});
test('Major market moves use conversational directional context and omit unhelpful opening dates',async()=>{
 const {marketEditorial}=await import('../netlify/lib/matchup-intelligence.mjs');
 const cin={id:'4',shortName:'Cincinnati',name:'Cincinnati Bengals',mascot:'Bengals',side:'home',availability:[{name:'Example',status:'Out'}]};
 const bal={id:'33',shortName:'Baltimore',name:'Baltimore Ravens',mascot:'Ravens',side:'away',availability:[{name:'Kyle Hamilton',position:'S',status:'Out'},{name:'Marlon Humphrey',position:'CB',status:'Out'},{name:'Chidobe Awuzie',position:'CB',status:'Out'}]};
 const game={league:'nfl',teams:[cin,bal],market:{opening:{home:-1.5,away:1.5},current:{home:-11.5,away:11.5}}};
 const news={articles:[{id:'news1',headline:'Ravens shut down Lamar Jackson for the season',strength:'reported-summary',teamIds:['33']}],preview:{excerpt:'The only thing remaining is for the Bengals to beat the Baltimore Ravens and clinch their first AFC North title since 2022.'}};
 const result=marketEditorial(game,news);
 assert.match(result.text,/Cincinnati opened −1.5 and is now −11.5.*Lamar Jackson.*Kyle Hamilton.*Marlon Humphrey.*Chidobe Awuzie.*absences of its own.*clinch the division.*could account/);
 assert.ok(result.refs.includes('news1'));assert.ok(result.refs.includes('preview'));
 const dated=marketEditorial({...game,market:{...game.market,openingAt:'2026-12-22T12:00Z'}},news);
 assert.doesNotMatch(dated.text,/Dec 22|does not date/);
 const old=marketEditorial({...game,fetchedAt:'2026-12-30T12:00Z',market:{...game.market,openingAt:'2026-10-22T12:00Z'}},news);
 assert.match(old.text,/original number dates back to Oct 22/);
 const reverse=marketEditorial({...game,market:{...game.market,current:{home:3,away:-3}}},news);
 assert.doesNotMatch(reverse.text,/Lamar Jackson|Kyle Hamilton/);
 const unknown=marketEditorial({...game,teams:[{...cin,availability:null},{...bal,availability:[{name:'Questionable Player',status:'Questionable'}]}]},{articles:[{...news.articles[0],strength:'headline-only'}]});
 assert.match(unknown.text,/Nothing in the available information clearly explains the move/);assert.doesNotMatch(unknown.text,/Questionable Player|Lamar Jackson|does not date|No verified development/);
});
test('NFL team-tagged video report can establish shutdown, but not cross-sport or ambiguous clips',()=>{
 const clip={headline:'Ravens shut down Lamar Jackson for the season',description:'Reporter discusses his return to football.',published:'2026-12-30T12:00Z',links:{web:{href:'https://www.espn.com/video/clip/_/id/123'}},categories:[{type:'team',teamId:33,team:{links:{web:{teams:{href:'https://www.espn.com/nfl/team/_/name/bal'}}}}}]};
 const teams=[{id:'33',name:'Baltimore Ravens'}];
 assert.equal(espnCandidates([clip],teams,now,86400000,'nfl').length,1);
 assert.equal(espnCandidates([clip],teams,now,86400000,'ncaam').length,0);
 assert.equal(espnCandidates([{...clip,categories:[{type:'team',teamId:33}]}],teams,now,86400000,'nfl').length,0);
});

test('Bowl favorite flip gives a specific hypothesis grounded in unbeaten record, not confirmed betting splits',async()=>{
 const {marketEditorial}=await import('../netlify/lib/matchup-intelligence.mjs');
 const utah={id:'1',shortName:'Utah',side:'home',record:'13-0'};
 const miami={id:'2',shortName:'Miami',side:'away',record:'12-2'};
 const game={league:'ncaaf',neutralSite:true,teams:[utah,miami],market:{opening:{home:2.5,away:-2.5},current:{home:-1.5,away:1.5}}};
 const r=marketEditorial(game,{});
 assert.match(r.text,/Utah opened as a 2.5-point underdog and is now a 1.5-point favorite.*Utah is unbeaten/);
 assert.doesNotMatch(r.text,/does not date|No verified development|sharp money|confirmed betting|opt.out/);
 assert.deepEqual(r.refs,['market','team-1','team-2']);
 const flipped=marketEditorial({...game,teams:[{...miami,side:'home'},{...utah,side:'away'}],market:{opening:{home:-2.5,away:2.5},current:{home:1.5,away:-1.5}}},{});
 assert.equal(flipped.text,r.text);
 const small=marketEditorial({...game,market:{opening:{home:-1,away:1},current:{home:-1.5,away:1.5}}},{});
 assert.doesNotMatch(small.text,/best guess|early money/);
});

test('Baylor-Missouri regression: both missing starting quarterbacks lead the narrative and the market discussion',async()=>{
 const {reviewedGameNews}=await import('../netlify/lib/matchup-reviewed.mjs');
 const game={league:'ncaaf',start:'2027-01-01T00:30Z',fetchedAt:'2026-12-30T23:30Z',neutralSite:true,
  teams:[{id:'239',shortName:'Baylor',side:'away',leaders:[{name:'DJ Lagway',category:'passingYards',value:2561}],stats:{passingYardsPerGame:263.4,rushingYardsPerGame:142.6}},
  {id:'142',shortName:'Missouri',side:'home',leaders:[{name:'Austin Simmons',category:'passingYards',value:3078}],stats:{passingYardsPerGame:266,rushingYardsPerGame:135}}],
  market:{opening:{home:-7},current:{home:-2.5}}};
 const watch=reviewedGameNews(game);
 assert.equal(watch.length,2);
 const rows=factualEditorial(game,{},watch);
 assert.match(rows[0].text,/^DJ Lagway is sitting this one out.*Nate Bennett is expected to start/);
 assert.match(rows[1].text,/^Austin Simmons is sitting this one out.*Matt Zollers is expected to start/);
 assert.doesNotMatch(rows[0].text,/Lagway leads the team/);
 assert.doesNotMatch(rows[1].text,/Simmons leads the team/);
 assert.match(rows.find(r=>r.kind==='matchup').text,/Both offenses.*backup quarterbacks/);
 const movement=rows.find(r=>r.kind==='market');
 assert.match(movement.text,/Austin Simmons.*Matt Zollers.*DJ Lagway.*Nate Bennett.*could account/);
 assert.ok(movement.refs.includes('review-baylor-qb'));
 assert.equal(reviewedGameNews({...game,start:'2027-02-01T00:30Z'}).length,0);
 assert.equal(reviewedGameNews({...game,teams:[game.teams[0],{...game.teams[1],shortName:'Other'}]}).length,0);
 assert.equal(reviewedGameNews(game,Date.parse(game.start)).length,0);
});
test('Key player availability leads general reports, and uncertain headlines do not establish a confirmed absence',()=>{
 const t={...a,leaders:[{name:'Player One',category:'pointsPerGame',value:18}],availability:[{name:'Player One',status:'Out'}]};
 const rows=factualEditorial({...e,teams:[t,b]});
 assert.match(rows[0].text,/^Player One is listed out/);
 assert.doesNotMatch(rows[0].text,/Player One leads/);
 const unknown={...t,availability:null};
 const watch=[{teamId:t.id,name:'Player One',status:'Reported possible absence',detail:'reported as missing or sitting out; check game status',publisher:'AP',headlineOnly:true,sourceId:'news1'}];
 const lead=factualEditorial({...e,teams:[unknown,b]},null,watch)[0];
 assert.match(lead.text,/^AP has flagged Player One/);
 assert.ok(lead.refs.includes('news1'));
});
test('Focused discovery searches known players and the matchup, accepting sport-matched named leads only',async()=>{
 const t={...a,name:'Baylor Bears',shortName:'Baylor',leaders:[{name:'DJ Lagway'}]};
 const other={...b,name:'Missouri Tigers',shortName:'Missouri'};
 const q=[];
 const rss='<rss><channel><item><title>DJ Lagway will not play in Texas Bowl - SicEm365</title><source url="https://sicem365.com">SicEm365</source><link>https://news.google.com/rss/articles/ABC</link><pubDate>Wed, 30 Dec 2026 12:00:00 GMT</pubDate></item></channel></rss>';
 const result=await collectMatchupNews({...e,league:'ncaaf',teams:[t,other]},{now,get:async()=>({articles:[]}),getRSS:async url=>{q.push(new URL(url).searchParams.get('q'));return rss;}});
 assert.ok(q.some(s=>s.includes('"DJ Lagway"')&&s.includes('"Baylor" "Missouri"')));
 assert.equal(result.articles.length,1);
 assert.deepEqual(result.articles[0].teamIds,[t.id]);
 assert.equal(rssCandidates(rss,t,now,86400000,'ncaam',other).length,0);
});
test('Bowl coaching reports are scoped to both teams and never convert a question into fact',()=>{
 const home={...a,shortName:'Baylor',name:'Baylor Bears'};
 const away={...b,shortName:'Missouri',name:'Missouri Tigers'};
 const g={...e,league:'ncaaf',teams:[home,away]};
 const story={id:'news1',publisher:'ESPN',teamIds:[home.id],strength:'reported-summary',headline:'Baylor interim head coach will lead team against Missouri'};
 assert.match(factualEditorial(g,{articles:[story]})[0].text,/ESPN reports an interim head coach/);
 assert.doesNotMatch(factualEditorial(g,{articles:[{...story,headline:'Baylor interim head coach will lead team against Texas'}]})[0].text,/interim head coach/);
 assert.doesNotMatch(factualEditorial(g,{articles:[{...story,headline:'Baylor interim head coach against Missouri?'}]})[0].text,/interim head coach/);
});

test('Market research merges only for the exact move, retaining feed spread and source evidence',async()=>{
 const game={header:{season:{year:2027},competitions:[{id:'123456',status:{type:{state:'pre'}},date:start,competitors:[{id:'1',homeAway:'home',team:{id:'1',displayName:'Creighton'}},{id:'2',homeAway:'away',team:{id:'2',displayName:'Marquette'}}]}]},pickcenter:[{provider:{id:'100',name:'Example'},pointSpread:{home:{open:{line:'+1.5'},close:{line:'-1.5'}},away:{open:{line:'-1.5'},close:{line:'+1.5'}}}}]};
 const get=async u=>u.endsWith('summary?event=123456')?game:null;
 const source={id:'research-1',url:'https://example.com/sports/roster',publisher:'example.com',strength:'web-research'};
 const options={get,now,includeRSS:false};
 const research=async key=>({sections:[{kind:'market',text:'A reported ankle injury for Marquette’s starting guard could help explain the move.',refs:['research-1'],marketKey:key}],sources:[source],searchedAt:new Date(now).toISOString()});
 const result=await buildMatchupReport('ncaam:123456',{...options,research:()=>research('1/1.5/-1.5')});
 const market=result.editorial.find(x=>x.kind==='market');
 assert.match(market.text,/Creighton opened as a 1.5-point underdog and is now a 1.5-point favorite.*ankle injury/);
 assert.deepEqual(market.researchRefs,['research-1']);assert.ok(result.sources.some(x=>x.id==='research-1'));
 const stale=await buildMatchupReport('ncaam:123456',{...options,research:()=>research('1/1.5/-2.5')});
 assert.match(stale.editorial.find(x=>x.kind==='market').text,/Nothing in the available information clearly explains/);
 assert.ok(!stale.sources.some(x=>x.id==='research-1'));
});
test('Existing cached generic market copy is cleaned without rewriting the evidence',async()=>{
 const {cleanCachedMarket}=await import('../netlify/lib/market-movement.mjs');
 const report={editorial:[{kind:'market',text:'St. John’s opened +1.5 and is now −1.5. My best guess is that the original price attracted money toward St. John’s, or that bookmakers adjusted their assessment of the matchup. The spread alone can’t tell us which.',refs:['market']},{kind:'matchup',text:'A specific story.'}],sources:[{id:'source'}]};
 const r=cleanCachedMarket(report);
 assert.match(r.editorial[0].text,/Nothing in the available information clearly explains the move/);
 assert.doesNotMatch(r.editorial[0].text,/bookmakers|money toward/);
 assert.deepEqual(r.sources,report.sources);assert.deepEqual(r.editorial[1],report.editorial[1]);
 assert.match(report.editorial[0].text,/bookmakers/);
});
