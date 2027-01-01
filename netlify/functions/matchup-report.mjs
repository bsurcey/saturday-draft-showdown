import { getStore, getDeployStore } from '@netlify/blobs';
import { devicePlayer, openDevices } from '../lib/device.mjs';
import { dayOf, shiftDay } from '../lib/ledger.mjs';
import { ledgerKey, inSeason, originalKey, cutoff } from '../lib/season.mjs';
import { featured, featuredWithAssist, scoreboard } from '../lib/espn.mjs';
import { basketballBpiRankings } from '../lib/bpi-rankings.mjs';
import { assistEligible, assistLeagues, openSlateAssistStore } from '../lib/slate-assist.mjs';
import { sharedMatchupReport } from '../lib/matchup-cache.mjs';
import { buildMatchupReport, marketEditorial } from '../lib/matchup-intelligence.mjs';
import { withVenueLocation } from '../lib/venue.mjs';
import { refreshTrackedEditorial } from '../lib/market-movement.mjs';
import { readRecentMarket, trackedMarket } from '../lib/market-history.mjs';
import { gatewayResearch, sharedResearch, researchGatewayConfig } from '../lib/matchup-research.mjs';

const json = (body, status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const allowed = /^(ncaam|ncaaf|nba|nfl):\d{5,12}$/;
export async function eligibleMatchup(id,day,now,store,{feed=scoreboard,rankings=basketballBpiRankings,assistStore=null}={}){
  const today=dayOf(now);
  if(!allowed.test(id)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<today||day>shiftDay(today,2))return null;
  const key=await ledgerKey(store,now);
  if(key===originalKey&&now>=cutoff)return null;
  // Normal selection is independent by league and day; only Slate Assist needs other sports.
  const league=id.split(':')[0];
  const feedGames=await Promise.resolve().then(()=>feed(league,day,today)).catch(()=>[]);
  const candidates=feedGames.filter(game=>game.day===day&&inSeason(game,key)&&!game.isTotal);
  const game=candidates.find(g=>g.id===id);
  if(!game||game.state!=='pre'||!game.timeKnown||Date.parse(game.start)<=now||Date.parse(game.start)>now+72*3600000)return null;
  // Read only: emulate the board's daily featured slate, including saved matchups.
  const data=await store.get(key,{type:'json'})??{};
  const entry=data[id];
  if(entry?.final)return null;
  if(entry&&Object.keys(entry.picks??{}).length)return game;
  const pickedNba=new Map([[day,new Set(Object.values(data).filter(e=>e.game?.league==='nba'&&e.game.day===day&&Object.keys(e.picks??{}).length).map(e=>e.game.id))]]);
  const bpiRanks=league==='ncaam'?await rankings(candidates):undefined;
  if (featured(candidates,pickedNba,{bpiRanks}).some(g=>g.id===id)) return game;
  if (!assistEligible(game,bpiRanks)) return null;
  const other=await Promise.allSettled(assistLeagues.filter(l=>l!==league).map(l=>Promise.resolve().then(()=>feed(l,day,today))));
  const all=[...candidates,...other.flatMap(r=>r.status==='fulfilled'?r.value:[]).filter(g=>g.day===day&&inSeason(g,key)&&!g.isTotal)];
  const otherRanks=league==='ncaam'?bpiRanks:await rankings(all);
  const savedGames=Object.values(data).filter(e=>e.game?.day===day&&Object.keys(e.picks??{}).length)
    .map(e=>({...all.find(g=>g.id===e.game.id)??e.final??e.game,homeLine:e.line}));
  const blockedDays=new Set(other.some(r=>r.status!=='fulfilled')?[day]:[]);
  return (await featuredWithAssist(all,pickedNba,{bpiRanks:otherRanks,savedGames,blockedDays,now,assistStore}))
    .some(g=>g.id===id)?game:null;
}
export function makeMatchupHandler({
  authenticate=request=>devicePlayer(openDevices(),request),
  openLedger=()=>getStore({name:'fripp-points',consistency:'strong'}),
  openCache=production=>production?getStore({name:'fripp-matchup-reports',consistency:'strong'}):getDeployStore('fripp-matchup-reports'),
  openHistory=()=>getStore({name:'fripp-market-history',consistency:'strong'}),
  eligible=eligibleMatchup,build=buildMatchupReport,clock=Date.now,researchRun=undefined,
}={}){
  return async (request,context)=>{
    if(request.method!=='GET')return json({error:'Method not allowed.'},405);
    try{
      if(!await authenticate(request))return json({error:'Sign in to view matchup reports.'},401);
      const q=new URL(request.url).searchParams,id=q.get('id')??'',day=q.get('day')??'';
      if(!allowed.test(id)||!/^\d{4}-\d{2}-\d{2}$/.test(day))return json({error:'Choose a matchup.'},400);
      const now=clock();
      const production=context?.deploy?.context==="production"&&context?.deploy?.published===true;
      const game=await eligible(id,day,now,openLedger(),{assistStore:production?openSlateAssistStore():null});
      if(!game)return json({status:'unavailable'},404);
      // Public matchup-only research, shared across all players; bounded retries.
      const store=openCache(production);
      let recent=null;
      if(production&&game.id.startsWith('nfl:'))try{recent=await readRecentMarket(openHistory(),game,now);}catch{}
      const trackMarket=(market,teams)=>trackedMarket(market,teams,game,recent,now);
      // Resolve injected gateway configuration at request time, not module initialization.
      const activeResearch=researchRun===undefined?(process.env.FRIPP_RESEARCH_DISABLED!=='1'&&researchGatewayConfig()?gatewayResearch():null):researchRun;
      console.info("[fripp research] runtime",JSON.stringify({production,gateway:!!process.env.OPENAI_BASE_URL,providerKey:!!process.env.OPENAI_API_KEY,netlifyGateway:!!(process.env.NETLIFY_AI_GATEWAY_URL||process.env.NETLIFY_AI_GATEWAY_BASE_URL),netlifyGatewayKey:!!process.env.NETLIFY_AI_GATEWAY_KEY,disabled:process.env.FRIPP_RESEARCH_DISABLED==='1',enabled:!!activeResearch}));
      const result=await sharedMatchupReport({game:{id:game.id,start:game.start,status:game.state},store,build:(id,opts)=>build(id,{...opts,trackMarket,research:production&&activeResearch?(e,baseline)=>sharedResearch({store,e,baseline,run:activeResearch,now,refresh:opts.refresh===true}):null}),now,refresh:q.get('refresh')==='1'});
      const enriched=result.status==='ready'?{...result,report:refreshTrackedEditorial(withVenueLocation(result.report,game),trackMarket(result.report.market,result.report.teams),e=>marketEditorial(e,{},e.availabilityWatch??[]))}:result;
      return json(enriched,result.status==='pending'?202:result.status==='unavailable'?503:200);
    }catch{return json({status:'unavailable'},503);}
  };
}
export default makeMatchupHandler();
