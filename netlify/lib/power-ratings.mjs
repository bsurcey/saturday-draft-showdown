// Power ranks for The angle's Team snapshot. Display data only: never part of the evidence
// or prompts behind the written paragraphs, and separate from the board's BPI selection.
// Each rank is validated on its own; anything missing or out of date is left out.
const hour=3600000,day=24*hour;
const core='https://sports.core.api.espn.com/v2/sports/';
const num=x=>typeof x==='number'&&Number.isFinite(x);
const espn={
 ncaam:{source:'BPI',path:'basketball/leagues/mens-college-basketball',prefix:'bpi',group:'stats',max:400},
 nba:{source:'BPI',path:'basketball/leagues/nba',prefix:'bpi',group:'stats',max:30},
 ncaaf:{source:'FPI',path:'football/leagues/college-football',prefix:'fpi',group:'predictives',max:150,list:true},
 nfl:{source:'FPI',path:'football/leagues/nfl',prefix:'fpi',group:'predictives',max:32},
};
// Approved systems with no dependable credential-free source (checked January 2027).
const unsupported={
 ncaam:[{source:'KenPom',reason:'The site blocks automated access and its official API requires a key.'}],
 nba:[{source:'EPM',reason:'The publisher blocks automated access.'}],
 nfl:[{source:'DVOA',reason:'The publisher blocks automated access.'}],
 ncaaf:[],
};
const notCurrent='No validated, current rank was available for either team.';

export function parseEspnRating(data,{league,season,teamId,now}){
 const c=espn[league];
 let path;try{const u=new URL(data.team.$ref);if(u.hostname!=='sports.core.api.espn.com')return null;path=u.pathname;}catch{return null;}
 if(path!=='/v2/sports/'+c.path+'/seasons/'+season+'/teams/'+teamId||Number(data.season)!==season)return null;
 const updated=Date.parse(data.lastUpdated);
 if(!Number.isFinite(updated)||updated>now+hour||now-updated>7*day)return null;
 const stat=name=>data[c.group]?.find(s=>s.name===name)?.value;
 const rank=stat(c.prefix+'rank'),rating=stat(c.prefix);
 return Number.isInteger(rank)&&rank>=1&&rank<=c.max&&num(rating)?{rank,rating:Number(rating.toFixed(1)),asOf:new Date(updated).toISOString()}:null;
}

// FEI publishes school names, not IDs. Exact names plus these five verified differences;
// never fuzzy matching, which would confuse schools such as Miami and Miami (OH).
const feiNames={'app state':'appalachian state',"hawai'i":'hawaii','san josé state':'san jose state','southern miss':'southern mississippi',uconn:'connecticut'};
const schoolKey=value=>{const k=String(value??'').replace(/&amp;/g,'&').replace(/[’ʻ]|&#39;|&rsquo;/g,"'").trim().toLowerCase();return feiNames[k]??k;};
export function parseFei(html,{season,now}){
 if(typeof html!=='string'||!html.includes(season+' FEI Ratings (through '))return null;
 const updated=Number(/<[^>]*data-type="page"[^>]*data-updated-on="(\d{13})"/.exec(html)?.[1]);
 if(!updated||updated>now+hour||now-updated>8*day)return null;
 // Columns are only trusted while the published header order is unchanged.
 if(!/>Rk<\/strong><\/td><td[^>]*><strong>Team<\/strong><\/td><td[^>]*><strong>Rec<\/strong><\/td><td[^>]*><strong>FBS<\/strong><\/td><td[^>]*><strong>FEI<\/strong>/.test(html))return null;
 const rows=new Map(),ranks=new Set();
 for(const m of html.matchAll(/<tr><td[^>]*>(\d{1,3})<\/td><td[^>]*>([^<]+)<\/td><td[^>]*>(\d+-\d+)<\/td><td[^>]*>\d+-\d+<\/td><td[^>]*>(-?\d*\.\d+)<\/td>/g)){
  const key=schoolKey(m[2]);if(rows.has(key))return null;
  rows.set(key,{rank:Number(m[1]),record:m[3],rating:Number(m[4])});ranks.add(Number(m[1]));
 }
 if(rows.size<120||Math.min(...ranks)!==1||Math.max(...ranks)>rows.size)return null;
 return {asOf:new Date(updated).toISOString(),rows};
}

function model(source,teams,rows){
 const ranked=teams.flatMap((t,i)=>rows[i]?[{teamId:t.id,rank:rows[i].rank,rating:rows[i].rating,asOf:rows[i].asOf}]:[]);
 return ranked.length?{source,teams:ranked}:null;
}
async function espnModel(e,now,get){
 const c=espn[e.league],base=core+c.path+'/seasons/'+e.season+'/powerindex';
 const list=c.list?await get(base+'?limit=200'):null;
 const rows=await Promise.all(e.teams.map(async t=>{
  const data=c.list?list?.items?.find(i=>String(i.team?.$ref).split('?')[0].endsWith('/teams/'+t.id)):await get(base+'/'+t.id).catch(()=>null);
  return data?parseEspnRating(data,{league:e.league,season:e.season,teamId:t.id,now}):null;
 }));
 return model(c.source,e.teams,rows);
}
async function feiModel(e,now,getText){
 const url='https://bcftoys.com/'+e.season+'-fei',table=parseFei(await getText(url),{season:e.season,now});
 if(!table)return null;
 // A record mismatch means the table predates a team's latest result: stale for this game.
 const rows=e.teams.map(t=>{const r=table.rows.get(schoolKey(t.location));return r&&r.record===t.record?{...r,asOf:table.asOf}:null;});
 return model('FEI',e.teams,rows);
}
const fetchText=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(5000),headers:{Accept:'text/html'}});if(!r.ok)throw Error('source unavailable');return r.text();};
export async function powerRatings(e,{get,getText=fetchText,now=Date.now()}){
 const c=espn[e.league];
 if(!c||!e.season||e.teams?.length!==2)return {models:[],omitted:[]};
 const jobs=[[c.source,()=>espnModel(e,now,get)]];
 if(e.league==='ncaaf')jobs.push(['FEI',()=>feiModel(e,now,getText)]);
 const models=[],omitted=[...unsupported[e.league]];
 const results=await Promise.all(jobs.map(([,run])=>Promise.resolve().then(run).catch(()=>null)));
 results.forEach((m,i)=>m?models.push(m):omitted.push({source:jobs[i][0],reason:notCurrent}));
 return {models,omitted};
}
