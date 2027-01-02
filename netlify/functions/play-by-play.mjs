const paths={nfl:'football/nfl',ncaaf:'football/college-football',nba:'basketball/nba',ncaam:'basketball/mens-college-basketball'};
export function recentPlays(data) {
  const drives=[...(data.drives?.previous??[]),...(data.drives?.current?[data.drives.current]:[])];
  const raw=Array.isArray(data.plays)&&data.plays.length?data.plays:drives.flatMap(d=>d.plays??[]);
  const seen=new Set();
  return raw.slice().reverse().filter(p=>{
    if(typeof p.text!=='string'||!p.text.trim())return false;
    const key=String(p.id??p.period?.number+':'+p.clock?.displayValue+':'+p.text);
    if(seen.has(key))return false;seen.add(key);return true;
  }).slice(0,5).map(p=>({clock:String(p.clock?.displayValue??''),text:p.text.slice(0,500)}));
}
export default async request=>{
  const id=new URL(request.url).searchParams.get('id')??'';
  const m=/^(nfl|ncaaf|nba|ncaam):(\d{1,12})$/.exec(id);
  if(!m)return new Response('Invalid game',{status:400});
  try{
    const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+paths[m[1]]+'/summary?event='+m[2],{signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw Error('ESPN unavailable');
    const plays=recentPlays(await r.json());
    return Response.json({plays},{headers:{'cache-control':'public, max-age=15','netlify-cdn-cache-control':'public, s-maxage=15'}});
  }catch{return Response.json({error:'Play feed unavailable'},{status:502});}
};
