// Narrow, independently checked public reporting for an identified upcoming game.
// This supplements incomplete automated feeds; no Fripp account or ledger data is involved.
// An entry expires at kickoff and cannot transfer to another game or season.
const texasBowl=[
 {team:'Baylor',name:'DJ Lagway',position:'QB',replacement:'Nate Bennett',reason:'transfer portal',detail:'Sitting out the bowl after announcing transfer plans. Nate Bennett is expected to start.',publisher:'SicEm365',sourceId:'review-baylor-qb',url:'https://sicem365.com/s/22690/joe-klanderman-names-likely-starting-qb-discusses-opt-outs-ahead-of-texas-bowl',published:'2026-12-28',corroboration:'https://sports.yahoo.com/college-football/articles/predicting-baylor-football-vs-missouri-141005871.html'},
 {team:'Missouri',name:'Austin Simmons',position:'QB',replacement:'Matt Zollers',reason:'NFL Draft',detail:'Sitting out the bowl to prepare for the NFL Draft. Matt Zollers is expected to start.',publisher:'Columbia Daily Tribune',sourceId:'review-missouri-qb',url:'https://sports.yahoo.com/college-football/articles/missouri-football-quarterback-plans-texas-180110827.html',published:'2026-12-08',corroboration:'https://sports.yahoo.com/college-football/articles/predicting-baylor-football-vs-missouri-141005871.html'}
];
export function reviewedGameNews(e,now=Date.parse(e.fetchedAt)){
 const start=Date.parse(e.start);
 if(e.league!=='ncaaf'||!Number.isFinite(now)||now>=start||now<Date.parse('2026-12-30T00:00Z')||start<Date.parse('2026-12-31T00:00Z')||start>=Date.parse('2027-01-02T00:00Z')||e.teams.length!==2||!texasBowl.every(r=>e.teams.some(t=>t.shortName===r.team)))return [];
 return texasBowl.map(r=>({...r,teamId:e.teams.find(t=>t.shortName===r.team).id,status:'Reported out',headlineOnly:false,reviewed:true}));
}
