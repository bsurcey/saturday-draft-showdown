// ESPN's team-level BPI endpoint supplies an exact team ID, season and BPI rank.
// Do not confuse the league's top-25 summary with the complete set of D1 rankings.
const base='https://sports.core.api.espn.com/v2/sports/basketball/leagues/mens-college-basketball/seasons/';
const hour=3600000, day=24*hour;
export const bpiCutoff=80;
// Fetch all college basketball teams, including Tennessee for top-ten ordering.
export function ordinaryBasketballCandidate(game){
  return game.league==='ncaam';
}

function season(game){
  const d=new Date(game.start??game.day);
  return Number.isFinite(+d)?d.getUTCFullYear()+Number(d.getUTCMonth()>=6):null;
}
function key(game,team){
  const year=season(game),id=String(team?.id??'');
  return year&&/^\d{1,8}$/.test(id)?year+'/'+id:null;
}
export function bpiRank(ranks,game,team){
  return ranks?.get(key(game,team));
}
export function bpiRating(ranks,game,team){
  return ranks?.get(key(game,team)+'/rating');
}
export function parseBpiRank(data,year,id,now){
  const ref=data?.team?.$ref;
  if(typeof ref!=='string')return null;
  let url;try{url=new URL(ref);}catch{return null;}
  if(url.hostname!=='sports.core.api.espn.com'
    || url.pathname!== '/v2/sports/basketball/leagues/mens-college-basketball/seasons/'+year+'/teams/'+id
    || Number(data.season)!==year)return null;
  const updated=Date.parse(data.lastUpdated);
  if(!Number.isFinite(updated)||updated>now+hour||now-updated>7*day)return null;
  const rank=data.stats?.find(stat=>stat.name==='bpirank')?.value;
  return Number.isInteger(rank)&&rank>=1&&rank<=400?rank:null;
}

export function parseBpiRating(data){
  const rating=data?.stats?.find(stat=>stat.name==='bpi')?.value;
  return Number.isFinite(rating)?rating:null;
}

const fetchJson=async(url,signal)=>{
  const response=await fetch(url,{signal,headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('BPI unavailable');
  return response.json();
};
export function createBpiLoader({get=fetchJson,clock=Date.now}={}){
  const cache=new Map();
  return async function basketballBpiRankings(games){
    const entries=new Set();
    for(const g of games){
      if(!ordinaryBasketballCandidate(g))continue;
      for(const team of [g.home,g.away]){
        const k=key(g,team);if(k)entries.add(k);
      }
    }
    const result=new Map();
    if(!entries.size)return result;
    const now=clock(), deadline=Date.now()+8000;
    for(const [k,v] of cache)if(v.expires<=now)cache.delete(k);
    const queue=[...entries];
    await Promise.all(Array.from({length:Math.min(12,queue.length)},async()=>{
      while(queue.length){
        const k=queue.shift();
        if(!cache.has(k)){
          const left=deadline-Date.now();
          if(left<=0)continue;
          const [y,id]=k.split('/'),year=Number(y);
          const entry={expires:now+6*hour};
          entry.promise=Promise.resolve().then(()=>get(base+y+'/powerindex/'+id,AbortSignal.timeout(Math.min(3500,left))))
            .then(data=>{
              const rank=parseBpiRank(data,year,id,clock());
              return rank===null?null:{rank,rating:parseBpiRating(data)};
            })
            .catch(()=>null).then(value=>{if(value===null||value.rating===null)entry.expires=clock()+5*60000;return value;});
          cache.set(k,entry);
        }
        const value=await cache.get(k).promise;
        if(value!==null){
          result.set(k,value.rank);
          if(value.rating!==null)result.set(k+'/rating',value.rating);
        }
      }
    }));
    return result;
  };
}
export const basketballBpiRankings=createBpiLoader();
