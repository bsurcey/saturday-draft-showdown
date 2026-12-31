import { getStore } from '@netlify/blobs';
import { bpiRank } from './bpi-rankings.mjs';
import { dayOf } from './ledger.mjs';

export const slateMinimum=3;
export const assistLeagues=['nfl','ncaaf','ncaam','nba'];
const allowed=new Set(assistLeagues);
const clamp=x=>Math.max(0,Math.min(1,x));
const start=g=>Date.parse(g.start);
const liveOrDone=g=>['live','final'].includes(g.state);
const isGame=g=>allowed.has(g.league)&&!g.isTotal&&!g.isNbaPreseason&&g.timeKnown
  && Number.isFinite(start(g))&&['pre','live','final'].includes(g.state);
const market=g=>Number.isFinite(g.homeLine) ? g.homeLine
  : liveOrDone(g)&&Number.isFinite(g.openingHomeLine) ? g.openingHomeLine : null;
const knownRank=(rank,max)=>Number.isInteger(rank)&&rank>=1&&rank<=max;
function recordStrength(team) {
  const r=typeof team?.record==='string'&&/^\d+-\d+(?:-\d+)?$/.test(team.record)?team.record.split('-').map(Number):[];
  const [w,l,t=0]=r;
  return Number.isFinite(w+l+t)&&w+l+t>0 ? (w+.5*t)/(w+l+t) : null;
}
// Rank anchors are calibrated to each sport: elite = 1, normal quality
// cutoff = .55, then decline toward .10 at twice the cutoff (or league end).
function rankStrength(rank,cutoff,end) {
  return rank<=cutoff ? 1-.45*(rank-1)/(cutoff-1) : Math.max(.05,.55-.45*(rank-cutoff)/(end-cutoff));
}
function teamStrength(g,team,side,ranks) {
  const pct=recordStrength(team);
  if(g.league==='nba'){
    const rank=g.nbaQuality?.[side+'Rank'];
    if(knownRank(rank,30))return rankStrength(rank,16,30);
    return pct===null?.25:.15+.70*pct;
  }
  if(g.league==='ncaam'){
    const rank=bpiRank(ranks,g,team);
    if(knownRank(rank,400))return rankStrength(rank,80,160);
    return pct===null?.20:.10+.45*pct;
  }
  if(g.league==='ncaaf'){
    if(knownRank(team?.rank,25))return .70+.30*(25-team.rank)/24;
    return pct===null?.20:.10+.55*pct;
  }
  return pct===null?.25:.15+.85*pct;
}
export function assistScore(g,ranks) {
  const strengths=[teamStrength(g,g.home,'home',ranks),teamStrength(g,g.away,'away',ranks)].sort((a,b)=>a-b);
  const quality=50*(.60*strengths[0]+.40*strengths[1]);
  const scale={nfl:7,ncaaf:10,ncaam:8.5,nba:8.5}[g.league];
  const line=market(g);
  const competitive=Number.isFinite(line)&&scale?30*clamp(1-Math.abs(line)/(2*scale)):0;
  const significance=g.isNbaPostseason||g.isCollegeFootballPlayoff||g.slatePostseason&&!g.isCollegeBowl?20
    :g.isCollegeBowl||g.isNbaCupKnockout?16:g.slateRivalry?13:g.slateDivision?10
      :g.slateConference&&['ncaam','ncaaf'].includes(g.league)?6:0;
  return {quality,competitive,significance,total:quality+competitive+significance};
}
function assistCandidate(g,ranks) {
  if(!isGame(g)||!Number.isFinite(market(g)))return false;
  // Do not add non-D1 college basketball or unverified opponents. A validated
  // BPI rank also establishes D1 membership when the teams feed is absent.
  return g.league!=='ncaam'||[g.home,g.away].every(t=>t?.divisionOne!==false
    &&(t?.divisionOne===true||knownRank(bpiRank(ranks,g,t),400)));
}
export function assistEligible(g,ranks) {
  return g.state==='pre'&&Number.isFinite(g.homeLine)&&assistCandidate(g,ranks);
}
export function draftAssist(games,ordinary,saved,ranks,now) {
  const reserved=new Map();
  for(const g of [...ordinary,...saved])if(isGame(g)&&(Number.isFinite(market(g))||liveOrDone(g)))reserved.set(g.id,g);
  const missing=Math.max(0,slateMinimum-reserved.size);
  const existing=new Set([...ordinary,...saved].map(g=>g.id));
  const choices=[...new Map(games.map(g=>[g.id,g])).values()].filter(g=>!existing.has(g.id)&&assistCandidate(g,ranks))
    .map(g=>({g,score:assistScore(g,ranks)}))
    .sort((a,b)=>b.score.total-a.score.total||b.score.quality-a.score.quality
      ||b.score.competitive-a.score.competitive||start(a.g)-start(b.g)||a.g.id.localeCompare(b.g.id))
    .slice(0,missing).map(x=>x.g);
  const planned=[...reserved.values(),...choices];
  const freezeAt=planned.length?Math.min(...planned.map(start)):null;
  return {ids:choices.map(g=>g.id),freezeAt,frozen:freezeAt!==null&&(freezeAt<=now||planned.some(liveOrDone))};
}
export function openSlateAssistStore() {
  try{return getStore({name:'fripp-slate-assist',consistency:'strong'});}catch{return null;}
}
function validPlan(plan) {
  return plan&&Array.isArray(plan.ids)&&plan.ids.length<=3&&plan.ids.every(id=>/^(nfl|ncaaf|ncaam|nba):\d+$/.test(id))
    &&(plan.freezeAt===null||Number.isFinite(plan.freezeAt))&&typeof plan.frozen==='boolean';
}
// A day may be re-evaluated before kickoff as odds arrive. A public-only plan
// is frozen at first scheduled opportunity; never refill after that point.
// No identity, picks, balances or lines are stored in this independent store.
export async function dayAssist({day,games,ordinary,saved,ranks,now,blocked,store,includeStarted=false}) {
  if(day<dayOf(now))return [];
  const draft=draftAssist(games,ordinary,saved,ranks,now);
  const byId=new Map(games.map(g=>[g.id,g]));
  const resolve=ids=>ids.map(id=>byId.get(id)).filter(g=>g&&((assistEligible(g,ranks)&&start(g)>now)||(includeStarted&&isGame(g)&&liveOrDone(g))));
  if(!store)return blocked?[]:resolve(draft.ids);
  const key='plan/v1/'+day;
  try{
    for(let i=0;i<4;i++){
      const old=await store.getWithMetadata(key,{type:'json'});
      const plan=validPlan(old?.data)?old.data:null;
      if(plan&&(plan.frozen||(plan.freezeAt!==null&&plan.freezeAt<=now))){
        if(!plan.frozen)await store.setJSON(key,{...plan,frozen:true},{onlyIfMatch:old.etag});
        return resolve(plan.ids);
      }
      if(blocked)return plan?resolve(plan.ids):[];
      if(plan&&JSON.stringify(plan)===JSON.stringify(draft))return resolve(plan.ids);
      // Empty schedules can change; avoid writing a plan without any playable start.
      if(draft.freezeAt===null&&!plan)return [];
      const savedPlan=await store.setJSON(key,draft,old?.etag?{onlyIfMatch:old.etag}:{onlyIfNew:true});
      if(savedPlan.modified)return resolve(draft.ids);
    }
    const latest=await store.get(key,{type:'json'});
    return validPlan(latest)?resolve(latest.ids):[];
  }catch{
    return blocked?[]:resolve(draft.ids);
  }
}
