// Cache-only persistence. Caller must authenticate and supply a trusted, still-pregame
// eligible board game before entering. No user identity, wagers or private data stored.
const minute=60000,hour=60*minute;
// v3 invalidates earlier source lists that did not verify sport identity.
const schema='v11';
// Relative to scheduled start, not user or device. Demand-only: 6h far out, 1h same-day,
// 20min final hour. A single immutable claim per slot prevents duplicate paid generation.
function slot(start,now){
 const left=start-now;
 if(left<=0||left>72*hour)return null;
 const size=left<=hour?20*minute:left<=6*hour?hour:6*hour;
 const index=Math.ceil(left/size);
 return {id:(size/minute)+'m-'+index,previousAt:start-index*size-1};
}
function key(gameId,start,id){return [schema,gameId,String(start),id].join('/');}
const get=async(store,k)=>store.get(k,{type:'json',consistency:'strong'});
function usable(report,id,start,now){return report?.gameId===id&&Date.parse(report.start)===start&&Number.isFinite(Date.parse(report.asOf))&&Date.parse(report.asOf)<=now;}
// A fresh facts-only snapshot must not erase previously sourced editorial.
export function retainEditorial(fresh,prior){
 if(!prior||!['research','editorial'].includes(prior.mode))return fresh;
 const availability=r=>JSON.stringify((r.availabilityWatch??[]).map(p=>[p.teamId,p.name,p.detail,p.status]).sort());
 // New or changed availability can invalidate a previously written story.
 if(availability(fresh)!==availability(prior))return fresh;
 const priorSources=(prior.sources??[]).map((s,i)=>({...s,id:'retained-'+i+'-'+s.id}));
 const remap=new Map((prior.sources??[]).map((s,i)=>[s.id,priorSources[i].id]));
 const remapRefs=refs=>refs?.map(id=>remap.get(id)??id);
 const older=new Map((prior.editorial??[]).filter(s=>s.kind!=='market'&&(s.researchRefs?.length||prior.mode==='editorial')).map(s=>[s.kind,s]));
 let retained=false;
 const editorial=(fresh.editorial??[]).map(s=>{
  const old=older.get(s.kind);
  if(!old||s.researchRefs?.length||fresh.mode==='editorial')return s;
  retained=true;return {...old,refs:remapRefs(old.refs),researchRefs:remapRefs(old.researchRefs)};
 });
 if(!retained)return fresh;
 const used=new Set(editorial.flatMap(s=>[...(s.refs??[]),...(s.researchRefs??[])]));
 const sources=[...(fresh.sources??[]),...priorSources.filter(s=>used.has(s.id))];
 return {...fresh,editorial,sources,mode:fresh.mode==='facts'?prior.mode:fresh.mode,
  editorialAsOf:prior.editorialAsOf??prior.asOf,
  coverage:{...fresh.coverage,research:editorial.some(s=>s.researchRefs?.length),researchSearchedAt:fresh.coverage?.researchSearchedAt??prior.coverage?.researchSearchedAt??null}};
}
export async function sharedMatchupReport({game,store,build,now=Date.now(),refresh=false}){
 const gameId=game?.id,start=Date.parse(game?.start);
 if(game?.status!=='pre'||!/^(ncaam|ncaaf|nba|nfl):\d{5,12}$/.test(gameId??'')||!Number.isFinite(start)||!slot(start,now))return {status:'unavailable'};
 const current=slot(start,now),base=key(gameId,start,current.id);
 const cached=await get(store,base+'/report');
 const manual=await get(store,base+'/manual-latest');
 const report=usable(manual,gameId,start,now)&&(!usable(cached,gameId,start,now)||Date.parse(manual.asOf)>=Date.parse(cached.asOf))?manual:cached;
 const protect=async fresh=>{
  if(fresh.mode==='research'&&(fresh.editorial??[]).filter(s=>s.kind!=='market').every(s=>s.researchRefs?.length))return fresh;
  if(usable(report,gameId,start,now)&&report!==fresh&&Date.parse(report.asOf)<Date.parse(fresh.asOf)&&['research','editorial'].includes(report.mode))return retainEditorial(fresh,report);
  let at=current.previousAt;
  for(let i=0;i<24;i++){
   const prior=slot(start,at);if(!prior)break;
   const k=key(gameId,start,prior.id);
   const m=await get(store,k+'/manual-latest');
   const r=usable(m,gameId,start,now)&&['research','editorial'].includes(m.mode)?m:await get(store,k+'/report');
   if(usable(r,gameId,start,now)&&['research','editorial'].includes(r.mode))return retainEditorial(fresh,r);
   at=prior.previousAt;
  }
  return fresh;
 };
 const weak=usable(report,gameId,start,now)&&(report.mode==='facts'||(report.mode==='research'&&(report.editorial??[]).filter(s=>s.kind!=='market'&&s.researchRefs?.length).length<3))&&now-Date.parse(report.asOf)>=30*minute;
 if(refresh||weak){
  // Shared five-minute cooldown; no per-player cache or repeated paid research.
  const manualKey=base+'/manual-'+Math.floor(now/(5*minute));
  const claim=await store.setJSON(manualKey+'/claim',{claimedAt:new Date(now).toISOString()},{onlyIfNew:true});
  if(!claim?.modified)return usable(report,gameId,start,now)?{status:'ready',report:await protect(report),stale:false}:{status:'pending'};
  try{
   const data=await build(gameId,{now,refresh});
   if(usable(data,gameId,start,now)){
    const updated=await protect(data);
    await store.setJSON(base+'/manual-latest',updated);
    return {status:'ready',report:updated,stale:false};
   }
  }catch{/* Keep the last good report on refresh failure. */}
  if(usable(report,gameId,start,now))return {status:'ready',report:await protect(report),stale:true};
  return {status:'unavailable'};
 }
 if(usable(report,gameId,start,now))return {status:'ready',report:await protect(report),stale:false};
 const previous=async()=>{
  let at=current.previousAt;
  for(let i=0;i<5;i++){
   const prior=slot(start,at);if(!prior)break;
   const r=await get(store,key(gameId,start,prior.id)+'/report');
   if(usable(r,gameId,start,now))return {status:'ready',report:r,stale:true};
   at=prior.previousAt;
  }
  return {status:'pending'};
 };
 const claim=await store.setJSON(base+'/claim',{claimedAt:new Date(now).toISOString()},{onlyIfNew:true});
 if(!claim?.modified)return previous();
 try{
   const data=await build(gameId,{now,refresh});
   if(!usable(data,gameId,start,now))return previous();
   const protectedReport=await protect(data);
   await store.setJSON(base+'/report',protectedReport,{onlyIfNew:true});
   return {status:'ready',report:protectedReport,stale:false};
 }catch{
   // Leave the immutable claim for this slot, even on error. No repeated billable calls.
   const old=await previous();return old.status==='ready'?old:{status:'unavailable'};
 }
}
