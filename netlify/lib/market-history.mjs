// Public scoreboard observations, separate from the ledger and research cache.
// One shared aggregate per UTC day, at most one sample per hour.
// No extra ESPN requests or scheduled invocations.
const hour=3600000,day=24*hour;
const validId=/^(ncaam|ncaaf|nba|nfl):\d{5,12}$/;
const num=x=>typeof x==='number'&&Number.isFinite(x);
const dayKey=at=>'samples/'+new Date(at).toISOString().slice(0,10);
const validGame=(g,now)=>validId.test(g?.id??'')&&g.state==='pre'&&g.timeKnown&&Date.parse(g.start)>now
 &&num(g.homeLine)&&g.home?.id!=null&&g.away?.id!=null&&typeof g.marketProvider==='string'&&g.marketProvider.length>0;
let lastHour=-1, inFlight=null;
export async function captureMarketSlate(openStore,games,now=Date.now()){
 const slot=Math.floor(now/hour);
 if(lastHour===slot)return;
 if(inFlight){await inFlight;return;}
 const rows=Object.fromEntries(games.filter(g=>g.id?.startsWith("nfl:")&&validGame(g,now)).map(g=>[g.id,{homeId:String(g.home.id),awayId:String(g.away.id),start:g.start,provider:g.marketProvider,line:g.homeLine}]));
 if(!Object.keys(rows).length)return;
 inFlight=(async()=>{
  const store=openStore(),key=dayKey(now);
  for(let i=0;i<3;i++){
   const previous=await store.getWithMetadata(key,{type:'json',consistency:'strong'});
   const samples=previous?.data??{};
   if(Object.hasOwn(samples,slot)){lastHour=slot;return;}
   const saved=await store.setJSON(key,{...samples,[slot]:{at:now,games:rows}},previous?{onlyIfMatch:previous.etag}:{onlyIfNew:true});
   if(saved?.modified){lastHour=slot;return;}
  }
 })();
 try{await inFlight;}finally{inFlight=null;}
}
// Only compare actual observations in the last 72 hours for the same event,
// same teams, same scheduled start and same provider. No backfill from the opener.
export async function readRecentMarket(store,game,now=Date.now()){
 if(!validGame(game,now))return null;
 const days=[...new Set([0,1,2,3].map(i=>dayKey(now-i*day)))];
 const docs=await Promise.all(days.map(k=>store.get(k,{type:'json',consistency:'strong'}).catch(()=>null)));
 const matches=docs.flatMap(doc=>Object.values(doc??{})).filter(s=>num(s.at)&&s.at>=now-72*hour&&s.at<=now-hour)
  .map(s=>({at:s.at,row:s.games?.[game.id]}))
  .filter(({row:r})=>r&&r.start===game.start&&r.homeId===String(game.home.id)&&r.awayId===String(game.away.id)&&r.provider===game.marketProvider&&num(r.line))
  .sort((a,b)=>a.at-b.at);
 const first=matches[0];
 return first?{at:new Date(first.at).toISOString(),hours:Math.round((now-first.at)/hour),home:first.row.line,away:-first.row.line}:null;
}
// Use the same public feed as the board for the current market, never the locked line.
// Preserve normal opener comparisons; only substitute recent history for exceptional NFL cases.
export function trackedMarket(market,teams,game,recent,now){
 const home=teams?.find(t=>t.side==='home'),away=teams?.find(t=>t.side==='away');
 const straight=String(home?.id)===String(game.home?.id)&&String(away?.id)===String(game.away?.id);
 const reverse=String(home?.id)===String(game.away?.id)&&String(away?.id)===String(game.home?.id);
 const direction=straight?1:reverse?-1:0;
 const current=direction&&num(game.homeLine)?{home:direction*game.homeLine,away:-direction*game.homeLine}:null;
 const baseline=direction&&current&&recent?{...recent,home:direction*recent.home,away:-direction*recent.home}:null;
 const nfl=game.id?.startsWith('nfl:');
 // Prefer the raw scoreboard pair together when both are available, so a
 // refreshed current value is never compared with another provider's opener.
 const boardOpening=direction&&num(game.openingHomeLine)?{home:direction*game.openingHomeLine,away:-direction*game.openingHomeLine}:null;
 const marketPair=boardOpening&&current?{...market,opening:boardOpening,current,providerKey:game.marketProvider??null,
  openingAt:market?.opening?.home===boardOpening.home&&market?.providerKey===game.marketProvider?market.openingAt:null}:market;
 const opening=marketPair?.opening?.home, latest=marketPair?.current?.home??current?.home;
 const openingAt=Date.parse(marketPair?.openingAt), known=Number.isFinite(openingAt)&&openingAt<=now;
 const distance=num(opening)&&num(latest)?Math.abs(latest-opening):null;
 // Magnitude is a screening rule, not proof of an old opener.
 const exceptional=nfl&&(distance===null?!!baseline:known?now-openingAt>=14*day&&distance>=2:distance>=6);
 if(!exceptional)return {...marketPair,tracked:false,recent:null,uncertainOpening:false,current:marketPair?.current??current};
 if(!baseline)return {...marketPair,tracked:false,recent:null,uncertainOpening:true,observedAt:new Date(now).toISOString(),current:marketPair?.current??current};
 return {...marketPair,tracked:true,current,recent:baseline,uncertainOpening:false,observedAt:new Date(now).toISOString(),trackingProvider:game.marketProvider??null};
}
