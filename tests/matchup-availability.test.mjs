import test from 'node:test';
import assert from 'node:assert/strict';
import {collegeAvailabilityWatch} from '../netlify/lib/matchup-availability.mjs';
const utah={id:'1',name:'Utah Utes',shortName:'Utah',mascot:'Utes',availability:null};
const miami={id:'2',name:'Miami Hurricanes',shortName:'Miami',mascot:'Hurricanes',availability:null};
const game={league:'ncaaf',neutralSite:true,teams:[utah,miami]};
const article=(headline,id='1',strength='reported-summary',published='2026-12-30T12:00Z')=>({headline,id:headline,publisher:'ESPN',teamIds:[id],strength,published});
test('College watch separates bowl reports, injury uncertainty, and draft/portal decisions',()=>{
 const results=collegeAvailabilityWatch(game,{articles:[article('Utah RB Wayshawn Parker to enter 2027 NFL draft'),article('Utah WR Player Example enters transfer portal'),article('Miami QB Player Two questionable for Fiesta Bowl','2','headline-only'),article('Miami RB Player Three ruled out vs. Utah','2'),article('Miami guard Player Four ruled out vs. Duke','2')]});
 assert.equal(results.length,4);
 assert.match(results.find(x=>x.name==='Wayshawn Parker').detail,/NFL draft plans.*not an opt-out/);
 assert.match(results.find(x=>x.name==='Player Example').detail,/transfer portal.*game status unclear/);
 assert.equal(results.find(x=>x.name==='Player Two').headlineOnly,true);
 assert.match(results.find(x=>x.name==='Player Three').detail,/reported as missing/);
 assert.ok(results.every(x=>x.publisher==='ESPN'));
});
test('No unrelated team, generic coach, unrelated opponent, or duplicate official status; no pro watch',()=>{
 const news={articles:[article('Utah RB Player One ruled out for Fiesta Bowl','2'),article('Utah coach John Doe ruled out for Fiesta Bowl'),article('Utah RB Player One ruled out vs. Oregon'),article('Utah RB Player Two ruled out for Fiesta Bowl'),article('Utah RB Player Three questionable for Fiesta Bowl')]};
 const e={...game,teams:[{...utah,availability:[{name:'Player Two',status:'Out'}]},miami]};
 assert.deepEqual(collegeAvailabilityWatch(e,news).map(x=>x.name),['Player Three']);
 assert.deepEqual(collegeAvailabilityWatch({...game,league:'nfl'},news),[]);
});
test('Exact game preview may supply a named uncertainty; most recent report wins',()=>{
 const preview={publisher:'AP',published:'2026-12-30T20:00Z',excerpt:'Utah QB Player One is questionable. Miami RB Player Two expected to play.'};
 const result=collegeAvailabilityWatch(game,{preview,articles:[article('Miami RB Player Two ruled out for Fiesta Bowl','2')]});
 assert.equal(result.find(x=>x.name==='Player One').status,'A question mark');
 assert.equal(result.find(x=>x.name==='Player Two').status,'Expected to play');
});

test('Known leaders are caught in game-specific news even without a team-name prefix',()=>{
 const a={...utah,leaders:[{name:'Example Quarterback',category:'passingYards'}]};
 const e={...game,teams:[a,miami]};
 const news={articles:[article('Example Quarterback will not play in Fiesta Bowl'),article('Example Quarterback will not play vs. Oregon','1','reported-summary','2026-12-30T13:00Z')]};
 const items=collegeAvailabilityWatch(e,news);
 assert.equal(items.length,1);
 assert.equal(items[0].status,'Reported possible absence');
 assert.equal(items[0].sourceId,'Example Quarterback will not play in Fiesta Bowl');
 const preview={publisher:'AP',published:'2026-12-30T20:00Z',excerpt:'Utah will be without starting quarterback Example Quarterback.'};
 assert.equal(collegeAvailabilityWatch(e,{preview})[0].name,'Example Quarterback');
});
