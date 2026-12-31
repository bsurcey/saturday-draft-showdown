// Cache-only persistence. Caller must authenticate and supply a trusted, still-pregame
// eligible board game before entering. No user identity, wagers or private data stored.
const minute=60000,hour=60*minute;
// v3 invalidates earlier source lists that did not verify sport identity.
const schema='v10';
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
export async function sharedMatchupReport({game,store,build,now=Date.now()}){
 const gameId=game?.id,start=Date.parse(game?.start);
 if(game?.status!=='pre'||!/^(ncaam|ncaaf|nba|nfl):\d{5,12}$/.test(gameId??'')||!Number.isFinite(start)||!slot(start,now))return {status:'unavailable'};
 const current=slot(start,now),base=key(gameId,start,current.id);
 const report=await get(store,base+'/report');
 if(usable(report,gameId,start,now))return {status:'ready',report,stale:false};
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
   const data=await build(gameId,{now});
   if(!usable(data,gameId,start,now))return previous();
   await store.setJSON(base+'/report',data,{onlyIfNew:true});
   return {status:'ready',report:data,stale:false};
 }catch{
   // Leave the immutable claim for this slot, even on error. No repeated billable calls.
   const old=await previous();return old.status==='ready'?old:{status:'unavailable'};
 }
}
