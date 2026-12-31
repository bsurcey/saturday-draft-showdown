// College availability is often reported by journalists rather than a formal injury feed.
// Only surface identifiable player-specific leads; never infer an absence from a draft or portal decision.
const escRE=x=>String(x).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const role='(?:starting |star |senior |junior |sophomore |freshman )?(?:QB|RB|WR|TE|OL|OT|DL|DE|DT|LB|CB|DB|S|G|F|C|quarterback|running back|wide receiver|tight end|offensive lineman|defensive lineman|linebacker|cornerback|safety|guard|forward|center|player|starter)';
const player="[A-Z][\\p{L}.’'-]+(?: [A-Z][\\p{L}.’'-]+){1,3}?";
const patterns=[
 {re:/^(?:is |has been |will be )?(?:ruled out|out for|will miss|to miss|opts? out of|to skip|will skip|sitting out|sits out|will not play|won[’']t play|not playing|will be unavailable|will rest|to rest|resting)\b/i,status:'Reported possible absence',detail:'reported as missing or sitting out; check game status',scope:true,priority:0},
 {re:/^(?:is |listed |remains |still )?(?:questionable|doubtful|day-to-day|game-time decision|uncertain|unlikely to play|may miss|could miss|in doubt)\b/i,status:'A question mark',detail:'reported as uncertain for the game',scope:true,priority:1},
 {re:/^(?:is |has been )?(?:dealing with|battling|recovering from|injured|suffered|suffers)\b/i,status:'Injury watch',detail:'reported injury concern; game status unclear',priority:2},
 {re:/^(?:to enter|enters?|entered|plans to enter|declares? for|to declare for|announces .{0,45}?(?:intent|decision) to enter) (?:the )?(?:(?:20\d\d )?(?:NFL|NBA) draft|transfer portal)\b/i,status:'Keep an eye on',detail:'draft or transfer plans reported; not an opt-out confirmation',priority:3},
 {re:/^(?:expected|set|cleared|plans) to (?:play|return)\b|^(?:is )?(?:full go|full-go|available for)\b/i,status:'Expected to play',detail:'reported likely to play; not a confirmed lineup',scope:true,priority:1}
];
function prefix(team){
 const names=[team.name,team.shortName,team.mascot].filter(Boolean).sort((a,b)=>b.length-a.length).map(escRE);
 return names.length?new RegExp('^(?:'+names.join('|')+')(?:[’\\\']s)?\\s+','i'):null;
}
function matchLead(team,headline,e,exactPreview=false){
 const p=prefix(team);
 const known=(team.leaders??[]).find(l=>l.name&&new RegExp('(?:^|[^\\p{L}])'+escRE(l.name)+'(?:$|[^\\p{L}])','iu').test(headline));
 if((!p||!p.test(headline))&&!known)return null;
 let rest=p?.test(headline)?headline.replace(p,''):headline.slice(headline.toLowerCase().indexOf(known.name.toLowerCase()));
 // Require a player role, or an actual known season leader, to avoid attributing coach headlines to players.
 const m=new RegExp('^'+role+'\\s+','i').exec(rest);
 let name,action;
 const position=m&&/\b(?:QB|quarterback)\b/i.test(m[0])?'QB':null;
 if(m){rest=rest.slice(m[0].length);
  // Try candidate name boundaries against status predicates.
  for(const boundary of [2,3,4]){
   const words=rest.split(/\s+/);const candidate=words.slice(0,boundary).join(' '),remaining=words.slice(boundary).join(' ');
   if(new RegExp('^'+player+'$','u').test(candidate)&&patterns.some(p=>p.re.test(remaining))){name=candidate;action=remaining;break;}
  }
 }else{
  const leader=(team.leaders??[]).find(x=>x.name&&rest.toLowerCase().startsWith(x.name.toLowerCase()+' '));if(leader){name=leader.name;action=rest.slice(name.length+1);}
 }
 if((!action||!patterns.some(p=>p.re.test(action)))&&known){
   const at=headline.toLowerCase().indexOf(known.name.toLowerCase());
   const before=headline.slice(0,at);
   if(/\b(?:will be without|will play without|won[’']t have|will not have|without starting quarterback|without quarterback)\s+(?:(?:starting|star)\s+)?(?:(?:QB|quarterback)\s+)?$/i.test(before)){
    name=known.name;action='will miss '+headline.slice(at+known.name.length);
   }
 }
 if(!name||!action)return null;
 const type=patterns.find(x=>x.re.test(action));if(!type)return null;
 // Matchup-specific scope: no stale claims about a previous game or another opponent.
 const other=e.teams.find(x=>x.id!==team.id);
 const aliases=[other?.name,other?.shortName,other?.mascot].filter(Boolean);
 const opponent=aliases.some(x=>new RegExp('(?:^|[^\\p{L}])'+escRE(x)+'(?:$|[^\\p{L}])','iu').test(action));
 const bowl=e.league==='ncaaf'&&e.neutralSite&&/\b(?:bowl|CFP|playoff|quarterfinal)\b/i.test(action)&&!/\b(?:vs\.?|against)\b/i.test(action);
 const seasonOut=type.priority===0&&/\b(?:out|unavailable) for (?:the )?(?:rest of the )?season\b/i.test(action);
 if(type.scope&&!opponent&&!bowl&&!exactPreview&&!seasonOut){
  if(type.priority===1&&type.status==='A question mark'&&!/\b(?:vs\.?|against|at|for)\b/i.test(action))return {name,position,status:type.status,detail:'reported uncertain; status for this game unclear',priority:type.priority};
  return null;
 }
 if(/\b(?:last game|last week|previous game|last season)\b/i.test(headline))return null;
 const detail=type.priority===3?(/transfer portal/i.test(action)?'transfer portal plans reported; game status unclear':'NFL or NBA draft plans reported; not an opt-out confirmation').replace('NFL or NBA',e.league==='ncaaf'?'NFL':'NBA'):type.detail;
 return {name,position,status:type.status,detail,priority:type.priority};
}
export function collegeAvailabilityWatch(e,news){
 return ['ncaaf','ncaam'].includes(e.league)?playerAvailabilityWatch(e,news):[];
}
export function playerAvailabilityWatch(e,news){
 const output=[];
 for(const team of e.teams){
  const candidates=[];
  for(const a of news?.articles??[]){
   if(!a.teamIds?.includes(team.id)||!a.publisher||!['reported-summary','headline-only'].includes(a.strength))continue;
   const lines=[a.headline??'',...(a.strength==='reported-summary'?(a.description??'').split(/(?<=[.!?])\s+/):[])];
   for(const line of lines){
   const lead=matchLead(team,line,e);if(!lead)continue;
   // If the structured feed already lists the player, use that status instead.
   if((team.availability??[]).some(p=>p.name?.toLowerCase()===lead.name.toLowerCase()))continue;
   candidates.push({...lead,teamId:team.id,publisher:a.publisher,sourceId:a.id,published:a.published,headlineOnly:a.strength==='headline-only'});
   }
  }
  // A game preview can be more precise than a news headline; only consider sentences beginning with the team and a named player.
  const preview=news?.preview;
  if(preview?.excerpt&&preview.publisher){
   for(const sentence of preview.excerpt.split(/(?<=[.!?])\s+/)){
    const lead=matchLead(team,sentence,e,true);if(!lead||(team.availability??[]).some(p=>p.name?.toLowerCase()===lead.name.toLowerCase()))continue;
    candidates.push({...lead,teamId:team.id,publisher:preview.publisher,sourceId:'preview',published:preview.published,headlineOnly:false});
   }
  }
  const seen=new Set();
  const latest=candidates.sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)||a.priority-b.priority).filter(c=>{const key=c.name.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;});
  output.push(...latest.sort((a,b)=>a.priority-b.priority).slice(0,3));
 }
 return output.map(({priority,published,...x})=>x);
}
