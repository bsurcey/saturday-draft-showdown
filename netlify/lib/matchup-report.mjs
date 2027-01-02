// Phase 1: read-only matchup evidence. No ledger, picks, player, or notification access.
import { venueDetails } from './venue.mjs';
const root = 'https://site.api.espn.com/apis/site/v2/sports';
const paths = {
  ncaam: 'basketball/mens-college-basketball',
  ncaaf: 'football/college-football',
  nba: 'basketball/nba',
  nfl: 'football/nfl',
};
const numeric = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
const identity = row => String(row?.team?.id ?? row?.id ?? '');
const record = (rows, type) => (rows ?? []).find(row => row?.type === type)?.summary ?? null;
const date = value => Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
const espnLink = (value) => {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && (url.hostname === 'espn.com' || url.hostname.endsWith('.espn.com'))) {
      url.protocol = 'https:';
      return url.href;
    }
  } catch {}
  return null;
};
export function pointSpread(row, side, stage) {
  return numeric(row?.pointSpread?.[side]?.[stage]?.line);
}
function pairedSpread(row, stage) {
  const home = pointSpread(row, 'home', stage);
  const away = pointSpread(row, 'away', stage);
  return home !== null && away !== null && home === -away ? { home, away } : null;
}
export function openingTimestamp(row,now,start) {
  if(!pairedSpread(row,'open'))return null;
  const times=['home','away'].map(side=>{
    const stage=row?.pointSpread?.[side]?.open;
    const raw=stage?.timestamp??stage?.date;
    return typeof raw==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(raw)?date(raw):null;
  });
  return times[0]!==null&&times[0]===times[1]&&times[0]<=now&&times[0]<start
    ?new Date(times[0]).toISOString():null;
}
function spreadProvider(data) {
  const rows = data?.pickcenter ?? [];
  return rows.find(row => pairedSpread(row, 'close') && pairedSpread(row, 'open'))
    ?? rows.find(row => pairedSpread(row, 'close')) ?? null;
}
export function historicalCover(data, teamId, providerId, before) {
  const game = data?.header?.competitions?.[0];
  if (!game?.status?.type?.completed || date(game.date) === null || date(game.date) >= before) return null;
  const team = game.competitors?.find(row => identity(row) === teamId);
  const opponent = game.competitors?.find(row => identity(row) !== teamId);
  const row = data.pickcenter?.find(row => String(row.provider?.id) === String(providerId));
  const pair = pairedSpread(row, 'close');
  const line = pair?.[team?.homeAway];
  const scored = numeric(team?.score), allowed = numeric(opponent?.score);
  if (!Number.isFinite(line) || scored === null || allowed === null) return null;
  const delta = scored + line - allowed;
  return delta > 0 ? 'W' : delta < 0 ? 'L' : 'P';
}
function recentFromSummary(data, teamId, start) {
  const rows = data?.lastFiveGames?.find(row => identity(row) === teamId)?.events ?? [];
  return rows.filter(row => ['W','L','T'].includes(row.gameResult) && date(row.gameDate) !== null && date(row.gameDate) < start)
    .map(row => ({
      id: String(row.id), date: row.gameDate, result: row.gameResult,
      opponent: row.opponent?.displayName ?? null,
      home: String(row.homeTeamId) === teamId,
      pointsFor: numeric(String(row.homeTeamId) === teamId ? row.homeTeamScore : row.awayTeamScore),
      pointsAgainst: numeric(String(row.homeTeamId) === teamId ? row.awayTeamScore : row.homeTeamScore),
    })).sort((a,b) => date(b.date) - date(a.date)).slice(0,5);
}
function recentFromSchedule(data, teamId, start) {
  return (data?.events ?? []).flatMap(event => {
    const c = event.competitions?.[0];
    if (!c?.status?.type?.completed || date(event.date) === null || date(event.date) >= start) return [];
    const team = c.competitors?.find(t => identity(t) === teamId);
    const opponent = c.competitors?.find(t => identity(t) !== teamId);
    if (!team || !opponent) return [];
    const pointsFor = numeric(team.score?.value ?? team.score);
    const pointsAgainst = numeric(opponent.score?.value ?? opponent.score);
    if (pointsFor === null || pointsAgainst === null) return [];
    return [{ id:String(event.id), date:event.date, result:pointsFor > pointsAgainst ? 'W' : pointsFor < pointsAgainst ? 'L' : 'T',
      opponent:opponent.team?.displayName ?? null, home:team.homeAway==='home', pointsFor, pointsAgainst }];
  }).sort((a,b)=>date(b.date)-date(a.date)).slice(0,5);
}
function tally(rows) {
  return { wins:rows.filter(x=>x==='W').length, losses:rows.filter(x=>x==='L').length,
    tiesOrPushes:rows.filter(x=>x==='T'||x==='P').length, sample:rows.filter(Boolean).length };
}
function statMap(data) {
  return Object.fromEntries((data?.results?.stats?.categories ?? []).flatMap(c=>c.stats??[])
    .filter(s=>numeric(s.value)!==null).map(s=>[s.name, numeric(s.value)]));
}
const basketballStats = ['avgPoints','avgRebounds','avgOffensiveRebounds','avgAssists','avgTurnovers','threePointFieldGoalPct','fieldGoalPct'];
const footballStats = ['yardsPerGame','passingYardsPerGame','netPassingYardsPerGame','rushingYardsPerGame','totalPointsPerGame','yardsPerPassAttempt','yardsPerRushAttempt','thirdDownConvPct','turnOverDifferential'];
function relatedNews(data, teamIds) {
  // League-wide news is not automatically relevant. Only tagged matching teams, or a preview for this exact event.
  const articles = data?.news?.articles ?? [];
  return articles.filter(a => a.categories?.some(c=>teamIds.includes(String(c.teamId ?? c.team?.id ?? ''))))
    .filter(a => espnLink(a.links?.web?.href))
    .slice(0,5).map(a=>({ headline:a.headline, published:a.published ?? null, url:espnLink(a.links.web.href) }));
}
function injuryList(data, teamId) {
  const team = data?.injuries?.find(row=>identity(row)===teamId);
  if (!Array.isArray(team?.injuries)) return null;
  return team.injuries.filter(row=>row.athlete?.displayName && row.status).map(row=>({
    name:row.athlete.displayName, status:row.status, reason:row.details?.type ?? null,
    updatedAt:row.date ?? null, position:row.athlete.position?.abbreviation??null,
  }));
}
// The pregame summary's leaders are season leaders, unlike a completed game's boxscore leaders.
function seasonLeaders(summary,teamId,league) {
  const group=summary.leaders?.find(g=>identity(g)===teamId);
  const categories=['nba','ncaam'].includes(league)
    ? {pointsPerGame:'PPG',assistsPerGame:'APG',reboundsPerGame:'RPG'}
    : {passingYards:'YDS',rushingYards:'YDS',receivingYards:'YDS',sacks:'SACKS'};
  return (group?.leaders??[]).flatMap(g=>{
    const row=g.leaders?.[0], athlete=row?.athlete, value=numeric(row?.value);
    if(!Object.hasOwn(categories,g.name)||row?.mainStat?.label!==categories[g.name]||
       !athlete?.displayName||value===null||value<=0||
       (athlete.team?.id!=null&&String(athlete.team.id)!==teamId))return [];
    return [{category:g.name,name:athlete.displayName,value}];
  });
}
const defaultGet = async url => {
  const response = await fetch(url,{signal:AbortSignal.timeout(6500),headers:{Accept:'application/json'}});
  if(!response.ok) throw new Error('ESPN returned '+response.status);
  return response.json();
};
export async function matchupEvidence(gameId,{get=defaultGet,now=Date.now(),historicalATS=true}={}) {
  const match = /^(ncaam|ncaaf|nba|nfl):(\d{5,12})$/.exec(gameId);
  if(!match) throw new Error('Unsupported matchup');
  const [,league,id]=match, endpoint=root+'/'+paths[league];
  const summary = await get(endpoint+'/summary?event='+id);
  const game = summary?.header?.competitions?.[0];
  const start = date(game?.date);
  if(String(game?.id)!==id || start===null || game?.competitors?.length!==2) throw new Error('Missing or mismatched matchup');
  if(game.status?.type?.state!=='pre' || start<=now) throw new Error('Matchup report is pregame only');
  const season = numeric(summary.header?.season?.year);
  if(!season) throw new Error('Missing season');
  const provider=spreadProvider(summary);
  const optional = url => get(url).catch(()=>null);
  const teams=await Promise.all(game.competitors.map(async team=>{
    const teamId=identity(team);
    if(!/^\d+$/.test(teamId)) throw new Error('Missing team identity');
    const [profile,stats,schedule]=await Promise.all([
      optional(endpoint+'/teams/'+teamId+'?season='+season),
      optional(endpoint+'/teams/'+teamId+'/statistics?season='+season),
      optional(endpoint+'/teams/'+teamId+'/schedule?season='+season),
    ]);
    const seasonMatches = data => numeric(data?.season?.year)===season;
    // Summary recent results are preferred; schedule can supply NFL's missing lastFiveGames.
    const summaryRecent=recentFromSummary(summary,teamId,start);
    const recent=summaryRecent.length ? summaryRecent : seasonMatches(schedule) ? recentFromSchedule(schedule,teamId,start) : [];
    const covers=historicalATS && provider?.provider?.id ? await Promise.all(recent.map(async row=>{
      if(!/^\d{5,12}$/.test(row.id)) return null;
      return historicalCover(await optional(endpoint+'/summary?event='+row.id),teamId,provider.provider.id,start);
    })) : [];
    const teamStats=seasonMatches(stats)?statMap(stats):{};
    const relevant=league==='nba'||league==='ncaam'?basketballStats:footballStats;
    const profileRecord=profile?.team?.id===teamId ? profile.team.record?.items?.find(r=>r.type==='total'):null;
    const profileStats=Object.fromEntries((profileRecord?.stats??[]).map(x=>[x.name,numeric(x.value)]));
    const matchupRecord=record(team.record,'total');
    // Profile splits/points only when their overall record matches the game context.
    const consistentProfile=Boolean(matchupRecord)&&profileRecord?.summary===matchupRecord;
    const split=(prefix)=>consistentProfile&&Number.isFinite(profileStats[prefix+'Wins'])&&Number.isFinite(profileStats[prefix+'Losses'])
      ? [profileStats[prefix+'Wins'],profileStats[prefix+'Losses'],...(profileStats[prefix+'Ties']>0?[profileStats[prefix+'Ties']]:[])].join('-'):null;
    return { id:teamId,name:team.team?.displayName,shortName:team.team?.shortDisplayName??team.team?.location??team.team?.displayName,location:team.team?.location??null,mascot:team.team?.nickname??team.team?.name??null,side:team.homeAway,record:matchupRecord,
      homeRecord:record(team.record,'home')??split('home'),awayRecord:record(team.record,'road')??split('road'),
      form:tally(recent.map(r=>r.result)),recent,
      ats:covers.some(Boolean)?{...tally(covers),requested:recent.length,provider:provider.provider.name}:null,
      stats:Object.fromEntries(relevant.filter(k=>Number.isFinite(teamStats[k])).map(k=>[k,teamStats[k]])),
      pointsAgainstPerGame:consistentProfile?profileStats.avgPointsAgainst??null:null,
      daysSinceLastGame:recent.length?Math.max(0,Math.floor((start-date(recent[0].date))/86400000)):null,
      availability:injuryList(summary,teamId),
      leaders:seasonLeaders(summary,teamId,league),
      rank:Number.isInteger(team.rank)&&team.rank>=1&&team.rank<=25?team.rank:null,
    };
  }));
  const article=summary.article;
  const preview=article?.type==='Preview'&&String(article.gameId)===id&&espnLink(article.links?.web?.href)
    ? {headline:article.headline,published:article.published??null,url:espnLink(article.links.web.href)}:null;
  const primaryVenue=venueDetails(summary.gameInfo?.venue), eventVenue=venueDetails(game.venue);
  const venue=primaryVenue.name?primaryVenue:eventVenue;
  const location=venue.location??(venue.name&&venue.name===eventVenue.name?eventVenue.location:null);
  return {gameId,league,season,start:game.date,neutralSite:game.neutralSite===true,
    venue:venue.name,venueLocation:location,fetchedAt:new Date(now).toISOString(),
    teams,market:provider?{provider:provider.provider?.name,providerKey:provider.provider?.id!=null?"id:"+String(provider.provider.id):provider.provider?.name?"name:"+String(provider.provider.name):null,opening:pairedSpread(provider,'open'),openingAt:openingTimestamp(provider,now,start),current:pairedSpread(provider,'close')}:null,
    newsCandidates:relatedNews(summary,teams.map(t=>t.id)),preview,
    source:'ESPN',limitations:{missingAvailabilityIsUnknown:true,atsUsesReportedClosingSpread:true,rawStatsAreNotEfficiency:true}};
}

