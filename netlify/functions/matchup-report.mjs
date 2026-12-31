import { getStore, getDeployStore } from '@netlify/blobs';
import { devicePlayer, openDevices } from '../lib/device.mjs';
import { dayOf, shiftDay } from '../lib/ledger.mjs';
import { ledgerKey, inSeason, originalKey, cutoff } from '../lib/season.mjs';
import { featured, leagues, scoreboard } from '../lib/espn.mjs';
import { basketballNetRankings } from '../lib/net-rankings.mjs';
import { sharedMatchupReport } from '../lib/matchup-cache.mjs';
import { buildMatchupReport } from '../lib/matchup-intelligence.mjs';
import { gatewayResearch, sharedResearch } from '../lib/matchup-research.mjs';

const json = (body, status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const allowed = /^(ncaam|ncaaf|nba|nfl):\d{5,12}$/;
export async function eligibleMatchup(id,day,now,store,{feed=scoreboard,rankings=basketballNetRankings}={}){
  const today=dayOf(now);
  if(!allowed.test(id)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<today||day>shiftDay(today,2))return null;
  const key=await ledgerKey(store,now);
  if(key===originalKey&&now>=cutoff)return null;
  const sports=Object.keys(leagues);
  const feeds=await Promise.allSettled(sports.map(league=>feed(league,day,today)));
  const candidates=feeds.flatMap(result=>result.status==='fulfilled'?result.value:[]).filter(game=>game.day===day&&inSeason(game,key)&&!game.isTotal);
  const game=candidates.find(g=>g.id===id);
  if(!game||game.state!=='pre'||!game.timeKnown||Date.parse(game.start)<=now||Date.parse(game.start)>now+72*3600000)return null;
  // Read only: emulate the board's daily featured slate, including saved matchups.
  const data=await store.get(key,{type:'json'})??{};
  const entry=data[id];
  if(entry?.final)return null;
  if(entry&&Object.keys(entry.picks??{}).length)return game;
  const pickedNba=new Map([[day,new Set(Object.values(data).filter(e=>e.game?.league==='nba'&&e.game.day===day&&Object.keys(e.picks??{}).length).map(e=>e.game.id))]]);
  const incompleteSportsDays=sports.some((league,i)=>league!=='ncaam'&&feeds[i].status==='rejected')?[day]:[];
  const netRanks=await rankings(candidates);
  return featured(candidates,pickedNba,{netRanks,incompleteSportsDays}).some(g=>g.id===id)?game:null;
}
export function makeMatchupHandler({
  authenticate=request=>devicePlayer(openDevices(),request),
  openLedger=()=>getStore({name:'fripp-points',consistency:'strong'}),
  openCache=production=>production?getStore({name:'fripp-matchup-reports',consistency:'strong'}):getDeployStore('fripp-matchup-reports'),
  eligible=eligibleMatchup,build=buildMatchupReport,clock=Date.now,researchRun=process.env.FRIPP_RESEARCH_DISABLED!=='1'&&process.env.OPENAI_BASE_URL?gatewayResearch():null,
}={}){
  return async (request,context)=>{
    if(request.method!=='GET')return json({error:'Method not allowed.'},405);
    try{
      if(!await authenticate(request))return json({error:'Sign in to view matchup reports.'},401);
      const q=new URL(request.url).searchParams,id=q.get('id')??'',day=q.get('day')??'';
      if(!allowed.test(id)||!/^\d{4}-\d{2}-\d{2}$/.test(day))return json({error:'Choose a matchup.'},400);
      const now=clock(),game=await eligible(id,day,now,openLedger());
      if(!game)return json({status:'unavailable'},404);
      // Public matchup-only research, shared across all players; no billing retries.
      const production=context?.deploy?.context==="production"&&context?.deploy?.published===true;
      const store=openCache(production);
      console.info("[fripp research] runtime",JSON.stringify({production,gateway:!!process.env.OPENAI_BASE_URL,enabled:!!researchRun}));
      const result=await sharedMatchupReport({game:{id:game.id,start:game.start,status:game.state},store,build:(id,opts)=>build(id,{...opts,research:production&&researchRun?(e,baseline)=>sharedResearch({store,e,baseline,run:researchRun,now}):null}),now});
      return json(result,result.status==='pending'?202:result.status==='unavailable'?503:200);
    }catch{return json({status:'unavailable'},503);}
  };
}
export default makeMatchupHandler();
