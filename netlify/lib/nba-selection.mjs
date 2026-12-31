// NBA Select 16: a single league-wide ranking, not conference seeds.
const hour = 3600000;
const base = 'https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/seasons/';
const standings = 'https://site.api.espn.com/apis/v2/sports/basketball/nba/standings';
const stat = (stats, name) => stats?.find(s => s.name === name)?.value;
const validId = id => /^\d+$/.test(id);
function ranked(rows, source) {
  if (rows.length !== 30 || new Set(rows.map(r => r.id)).size !== 30
    || rows.some(r => !validId(r.id) || !Number.isFinite(r.rating))) return null;
  rows.sort((a,b) => b.rating-a.rating || (a.reportedRank ?? Infinity)-(b.reportedRank ?? Infinity) || a.id.localeCompare(b.id, 'en', {numeric:true}));
  return { source, teams:new Map(rows.map((r,i) => [r.id,{rank:i+1,rating:r.rating}])) };
}
export function parseNbaBpi(data, season, now) {
  if (!Array.isArray(data?.items) || Number(data.pageCount ?? 1) > 1) return null;
  const rows = [];
  for (const item of data.items) {
    if (Number(item.seasonType ?? 2) !== 2) continue;
    let ref;
    try { ref = new URL(item.team?.$ref); } catch { return null; }
    const prefix = '/v2/sports/basketball/leagues/nba/seasons/'+season+'/teams/';
    if (ref.hostname !== 'sports.core.api.espn.com' || !ref.pathname.startsWith(prefix)
      || Number(item.season) !== season) return null;
    const updated = Date.parse(item.lastUpdated);
    if (!Number.isFinite(updated) || updated > now+hour || now-updated > 7*24*hour) return null;
    rows.push({id:ref.pathname.slice(prefix.length),rating:stat(item.stats,'bpi'),reportedRank:stat(item.stats,'bpirank')});
  }
  return ranked(rows,'bpi');
}
export function parseNbaStandings(data, season) {
  if (Number(data?.season?.year) !== season) return null;
  const groups = data.children?.map(g => g.standings?.entries);
  if (!Array.isArray(groups) || groups.length !== 2 || !groups.every(g => g?.length === 15)) return null;
  const rows = groups.flat().map(e => {
    const w = stat(e.stats,'wins'), l = stat(e.stats,'losses');
    return {id:String(e.team?.id ?? ''), rating:Number.isFinite(w) && Number.isFinite(l) && w+l>0 ? w/(w+l) : NaN};
  });
  return ranked(rows,'standings');
}
async function json(url) {
  const r = await fetch(url,{signal:AbortSignal.timeout(4000),headers:{Accept:'application/json'}});
  if (!r.ok) throw Error('NBA ranking unavailable');
  return r.json();
}
export function createNbaQualityLoader({get=json,clock=Date.now}={}) {
  const cache = new Map();
  return async season => {
    if (!Number.isInteger(season)) return null;
    const now=clock(), old=cache.get(season);
    if (old?.expires>now) return old.promise;
    for (const [key,value] of cache) if (value.expires<=now) cache.delete(key);
    const entry={expires:now+hour};
    entry.promise=Promise.all([
      Promise.resolve().then(()=>get(base+season+'/powerindex?limit=100&page=1&lang=en&region=us')).then(data=>parseNbaBpi(data,season,clock())).catch(()=>null),
      Promise.resolve().then(()=>get(standings+'?season='+season)).then(data=>parseNbaStandings(data,season)).catch(()=>null),
    ]).then(([bpi,table])=>{
      if (!bpi) entry.expires=clock()+5*60000;
      const result=bpi ?? table;
      return result;
    });
    cache.set(season,entry);
    return entry.promise;
  };
}
export const nbaQuality = createNbaQualityLoader();
export function nbaSpecial(game) {
  return game.day.slice(5)==='12-25' || game.isNbaPostseason || game.isNbaCupKnockout;
}
export function nbaEventFlags(event) {
  const notes=event.competitions?.[0]?.notes ?? [];
  const text=notes.map(n=>n.headline ?? '').join(' ');
  return {
    isNbaPreseason:Number(event.season?.type)===1,
    isNbaPostseason:Number(event.season?.type)===3 || /\bNBA Play[- ]?In\b|\bNBA (?:Playoffs?|Finals)\b/i.test(text),
    isNbaCupKnockout:/\bNBA Cup\b.*\b(quarter[ -]?finals?|semi[ -]?finals?|finals?|championship|knockout)\b/i.test(text),
  };
}
export function matchupQuality(game,quality) {
  const home=quality?.teams.get(String(game.home.id)), away=quality?.teams.get(String(game.away.id));
  return home&&away ? {homeRank:home.rank,awayRank:away.rank,score:home.rating+away.rating,source:quality.source} : null;
}
const spread = g => Number.isFinite(g.homeLine) ? Math.abs(g.homeLine) : Infinity;
const compare = (a,b) => (b.nbaQuality?.score ?? -Infinity)-(a.nbaQuality?.score ?? -Infinity)
  || spread(a)-spread(b) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id);
export function nbaSlate(group,picked,includeStarted,allowFallback,limit=5) {
  const eligible=group.filter(g=>!picked.has(g.id)&&!g.isNbaPreseason&&g.timeKnown&&['pre','live','final'].includes(g.state));
  const specials=eligible.filter(nbaSpecial);
  const pickedSpecial=new Set(group.filter(g=>picked.has(g.id)&&nbaSpecial(g)).map(g=>g.id));
  const ordinary=eligible.filter(g=>!nbaSpecial(g)&&spread(g)<=8.5
    && Number.isInteger(g.nbaQuality?.homeRank)&&g.nbaQuality.homeRank>=1&&g.nbaQuality.homeRank<=16
    && Number.isInteger(g.nbaQuality?.awayRank)&&g.nbaQuality.awayRank>=1&&g.nbaQuality.awayRank<=16)
    .sort(compare).slice(0,Math.max(0,limit-picked.size+pickedSpecial.size));
  const selected=[...specials,...ordinary];
  const visible=selected.filter(g=>includeStarted||g.state==='pre');
  // Only fill a genuinely empty day's board. Never replace a saved game or
  // manufacture a spread; if no ranking exists, prefer the tightest market.
  if (allowFallback && !picked.size && !selected.some(g=>g.state==='pre')) {
    const fallback=eligible.filter(g=>g.state==='pre'&&Number.isFinite(g.homeLine)).sort(compare)[0];
    if (fallback) visible.push(fallback);
  }
  return visible;
}
