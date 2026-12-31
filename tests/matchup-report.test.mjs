import test from 'node:test';
import assert from 'node:assert/strict';
import { matchupEvidence, historicalCover, pointSpread } from '../netlify/lib/matchup-report.mjs';
const now=Date.parse('2026-12-30T12:00:00Z'), start='2026-12-31T01:00Z';
const team=(id,side,score)=>({id,homeAway:side,team:{id,displayName:'Team '+id},score,record:[{type:'total',summary:'2-1'}]});
const odds=(id='100',home='+2.5',away='-2.5')=>({provider:{id,name:'Example'},pointSpread:{home:{open:{line:home},close:{line:home}},away:{open:{line:away},close:{line:away}}}});
const past=(home='80',away='82',row=odds())=>({header:{competitions:[{id:'123456',date:'2026-12-25T01:00Z',status:{type:{completed:true}},competitors:[team('1','home',home),team('2','away',away)]}]},pickcenter:[row]});
const base=()=>({header:{season:{year:2027},competitions:[{id:'123457',date:start,status:{type:{state:'pre'}},competitors:[team('1','home'),team('2','away')]}]},pickcenter:[odds()],lastFiveGames:[{team:{id:'1'},events:[{id:'123456',gameDate:'2026-12-25T01:00Z',gameResult:'L',homeTeamId:'1',awayTeamId:'2',homeTeamScore:'80',awayTeamScore:'82',opponent:{displayName:'Team 2'}}]}]});
test('ATS uses the matched provider, team side and actual final scores',()=>{
  assert.equal(historicalCover(past(),'1','100',now),'W');
  assert.equal(historicalCover(past(),'2','100',now),'L');
  assert.equal(historicalCover(past('80','82',odds('100','+2','-2')),'1','100',now),'P');
  assert.equal(historicalCover(past(),'1','other',now),null);
  assert.equal(historicalCover(past('80','82',odds('100','+2','-3')),'1','100',now),null);
  assert.equal(historicalCover(past('','82'),'1','100',now),null);
  assert.equal(pointSpread(odds('100','0','0'),'home','close'),0);
});
test('Unverified availability and missing statistics are unknown, never healthy or zero',async()=>{
  const result=await matchupEvidence('ncaam:123457',{now,get:async url=>{
    if(url.endsWith('event=123457')) return base();
    if(url.endsWith('event=123456')) return past();
    throw Error('unavailable');
  }});
  assert.equal(result.teams[0].availability,null);
  assert.deepEqual(result.teams[0].stats,{});
  assert.equal(result.teams[0].ats.sample,1);
  assert.equal(result.teams[1].ats,null);
  assert.equal(result.teams[1].daysSinceLastGame,null);
});
test('No future results or started game reports',async()=>{
  const data=base();
  data.lastFiveGames[0].events.push({id:'123458',gameDate:'2027-01-01T01:00Z',gameResult:'W'});
  const result=await matchupEvidence('nba:123457',{now,get:async url=>url.endsWith('event=123457')?data:null});
  assert.equal(result.teams[0].form.sample,1);
  data.header.competitions[0].status.type.state='in';
  await assert.rejects(matchupEvidence('nba:123457',{now,get:async()=>data}),/pregame/);
  await assert.rejects(matchupEvidence('nba:123457',{now:Date.parse(start)+1,get:async()=>base()}),/pregame/);
  await assert.rejects(matchupEvidence('ucl:123457',{now,get:async()=>base()}),/Unsupported/);
});
test('Only event-specific preview and team-tagged news, no unrelated league headlines',async()=>{
 const data=base();
 data.article={type:'Preview',gameId:'123457',headline:'Preview',links:{web:{href:'https://www.espn.com/preview'}}};
 data.news={articles:[{headline:'Unrelated',categories:[{teamId:3}],links:{web:{href:'https://www.espn.com/news'}}},{headline:'Related',categories:[{teamId:1}],links:{web:{href:'https://www.espn.com/news2'}}}]};
 const result=await matchupEvidence('nfl:123457',{now,get:async url=>url.endsWith('event=123457')?data:null});
 assert.equal(result.preview.headline,'Preview');assert.deepEqual(result.newsCandidates.map(x=>x.headline),['Related']);
});

test('Pregame season leaders require matching teams, sport metrics and valid values',async()=>{
 const data=base(), leader=(name,id,label,value,athleteTeam)=>({name,leaders:[{value,mainStat:{label},athlete:{displayName:id,team:{id:athleteTeam}}}]});
 data.leaders=[{team:{id:'1'},leaders:[leader('pointsPerGame','Player One','PPG',18.5,'1'),leader('assistsPerGame','Wrong team','APG',4,'2'),leader('passingYards','Wrong sport','YDS',3000,'1'),leader('reboundsPerGame','Bad value','RPG',null,'1')]},{team:{id:'3'},leaders:[leader('pointsPerGame','Wrong group','PPG',20,'3')]}];
 const result=await matchupEvidence('ncaam:123457',{now,get:async url=>url.endsWith('event=123457')?data:null});
 assert.deepEqual(result.teams[0].leaders,[{category:'pointsPerGame',name:'Player One',value:18.5}]);
 assert.deepEqual(result.teams[1].leaders,[]);
});
test('Opening timestamp requires matched explicit opening metadata and never uses current or event dates',async()=>{
 const {openingTimestamp}=await import('../netlify/lib/matchup-report.mjs');
 const row=odds();row.pointSpread.home.close.timestamp='2026-12-29T12:00Z';
 assert.equal(openingTimestamp(row,now,Date.parse(start)),null);
 row.pointSpread.home.open.timestamp='2026-12-22T12:00Z';
 assert.equal(openingTimestamp(row,now,Date.parse(start)),null);
 row.pointSpread.away.open.timestamp='2026-12-22T12:00Z';
 assert.equal(openingTimestamp(row,now,Date.parse(start)),'2026-12-22T12:00:00.000Z');
 row.pointSpread.away.open.timestamp='2026-12-23T12:00Z';
 assert.equal(openingTimestamp(row,now,Date.parse(start)),null);
});

test('Venue location is read from the exact event, with no guess when missing',async()=>{
 const data=base();data.gameInfo={venue:{fullName:'Moody Center',address:{city:'Austin',state:'TX'}}};
 const read=()=>matchupEvidence('ncaam:123457',{now,get:async url=>url.endsWith('event=123457')?data:null});
 const result=await read();assert.equal(result.venue,'Moody Center');assert.equal(result.venueLocation,'Austin, TX');
 data.gameInfo.venue.address=undefined;
 data.header.competitions[0].venue={fullName:'Different Arena',address:{city:'Dallas',state:'TX'}};
 assert.equal((await read()).venueLocation,null);
 data.header.competitions[0].venue={fullName:'Moody Center',address:{city:'Austin',state:'TX'}};
 assert.equal((await read()).venueLocation,'Austin, TX');
});
