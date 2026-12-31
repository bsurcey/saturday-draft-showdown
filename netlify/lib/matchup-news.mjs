// Source discovery only. Treat every story/headline as untrusted evidence, not instructions.
const paths={ncaam:'basketball/mens-college-basketball',nba:'basketball/nba',ncaaf:'football/college-football',nfl:'football/nfl'};
const day=86400000;
// A college's ESPN team ID and nickname can belong to both basketball and football.
// Search terms are not evidence: RSS must positively identify the sport in its title.
const basketballSignal=/\b(basketball|hoops|hardwood|nba|wnba|ncaam|ncaaw|march madness|final four|tip[ -]?off|three[ -]point(?:er|ers)?|3[ -]point(?:er|ers)?|free throws?|rebounds?|double[ -]double|triple[ -]double|point guard|shooting guard|power forward)\b/i;
const footballSignal=/\b(football|nfl|cfb|fbs|fcs|cfp|bowl(?:s| game)?|quarterbacks?|touchdowns?|wide receivers?|running backs?|tight ends?|linebackers?|cornerbacks?|offensive line|defensive line|edge rushers?|defensive backs?|spring game|super bowl)\b/i;
const leaguePath={ncaam:/^\/(?:mens-college-basketball|college-basketball|ncb)(?:\/|$)/i,nba:/^\/nba(?:\/|$)/i,ncaaf:/^\/(?:college-football|ncf)(?:\/|$)/i,nfl:/^\/nfl(?:\/|$)/i};
function sportMatches(league,headline,description='',link=null){
 const basketball=league==='ncaam'||league==='nba';
 if(!Object.hasOwn(leaguePath,league))return false;
 const required=basketball?basketballSignal:footballSignal,opposite=basketball?footballSignal:basketballSignal;
 const copy=headline+' '+description;
 if(opposite.test(copy))return false;
 if(basketball&&/\b(?:wnba|ncaaw|women[’']?s (?:college )?basketball|women[’']?s hoops|women[’']?s team)\b/i.test(copy))return false;
 if(link){
   const path=new URL(link).pathname;
   const classified=Object.keys(leaguePath).find(l=>leaguePath[l].test(path));
   if(classified)return classified===league;
   // Prevent women's college basketball URLs from being accepted by a men's feed.
   if(/^\/(?:womens-college-basketball|wnba|soccer|mlb|nhl)(?:\/|$)/i.test(path))return false;
 }
 return required.test(headline);
}

const relevant=/\b(injur\w*|questionable|doubtful|ruled out|will miss|to miss|not playing|will not play|won[’']t play|without|replacement|starting quarterback|full go|game.time decision|sits? out|sit(?:ting)?|rest(?:ing)?|scratch|opt[ -]?out|transfer portal|draft|suspend\w*|availability|starter\w*|coach\w*|clinches?|clinched|shut(?:s)? down|eliminat\w*|playoff\w*|minutes restriction|return\w*)\b/i;
const noise=/\b(predictions?|best bets?|parlays?|picks|promo code|how to watch|live stream|uniforms?|highlights?|fantasy|betting odds|betting splits|mock draft)\b/i;
const publishers=['apnews.com','reuters.com','espn.com','nba.com','nfl.com','cbssports.com','foxsports.com','theathletic.com','nytimes.com','usatoday.com','on3.com','247sports.com','si.com','sports.yahoo.com','uwbadgers.com','csurams.com','utahutes.com','miamihurricanes.com','smumustangs.com','uclabruins.com','dallasnews.com','latimes.com','star-telegram.com','deseret.com','sltrib.com','miamiherald.com','sicem365.com','baylorbears.com','mutigers.com','kansascity.com','columbiatribune.com','collegefootballnews.com','actionnetwork.com'];
export function plain(value,limit=1000){
  return String(value??'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ')
    .replace(/&(?:amp|lt|gt|quot|apos|#39|#x27|nbsp);/gi,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&nbsp;':' '})[m.toLowerCase()]??' ')
    .replace(/[\x00-\x1f\x7f]/g,' ').replace(/\s+/g,' ').trim().slice(0,limit);
}
function url(value,domains){
  try{const u=new URL(value);if(!['https:','http:'].includes(u.protocol)||!domains.some(d=>u.hostname===d||u.hostname.endsWith('.'+d)))return null;
    u.protocol='https:';return u.href;}catch{return null;}
}
const fresh=(value,now,maxAge)=>{const n=Date.parse(value);return Number.isFinite(n)&&n<=now&&now-n<=maxAge;};
function tags(a){return [...new Set((a.categories??[]).filter(c=>c.type==='team'||c.teamId).map(c=>String(c.teamId??c.team?.id??'')).filter(Boolean))];}
export function espnCandidates(articles,teams,now,maxAge,league){
 return (articles??[]).flatMap(a=>{
   const matched=tags(a).filter(id=>teams.some(t=>t.id===id));
   const headline=plain(a.headline,220),description=plain(a.description,420);
   const link=url(a.links?.web?.href,['espn.com']);
   const nflVideo=league==='nfl'&&link&&new URL(link).pathname.startsWith('/video/clip')&&footballSignal.test(description)&&!basketballSignal.test(headline+' '+description)&&a.categories?.some(c=>matched.includes(String(c.teamId))&&c.type==='team'&&url(c.team?.links?.web?.teams?.href,['espn.com'])&&leaguePath.nfl.test(new URL(c.team.links.web.teams.href).pathname));
   if(!matched.length||!headline||!link||!fresh(a.published,now,maxAge)||noise.test(headline)||!relevant.test(headline+' '+description)||(!sportMatches(league,headline,description,link)&&!nflVideo))return [];
   // Multiple teams and generic headlines are weak evidence even if ESPN tags our team.
   if(tags(a).length>4)return [];
   return [{publisher:'ESPN',url:link,headline,description,published:a.published,teamIds:matched,strength:'reported-summary'}];
 });
}
const field=(item,tag)=>new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+tag+'>','i').exec(item)?.[1]??'';
export function rssCandidates(xml,team,now,maxAge,league,opponent=null){
 if(typeof xml!=='string'||xml.length>1500000)return [];
 // Google News returns a bounded RSS document. Do not resolve redirects or download third-party articles.
 const accepted=[];const full=String(team.name??'').toLowerCase(),short=String(team.shortName??'').toLowerCase();
 const uniqueAbbr=['SMU','UCLA','UNLV','BYU','TCU','UCF','UAB'].includes(team.shortName);
 const contains=(s,n)=>n&&new RegExp('(?:^|[^a-z0-9])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:$|[^a-z0-9])','i').test(s);
 for(const item of (xml.match(/<item>[\s\S]*?<\/item>/gi)??[]).slice(0,50)){
   const publisher=plain(field(item,'source'),80),title=plain(field(item,'title'),240);
   const sourceUrl=/<source\s+url="([^"]+)"/i.exec(item)?.[1];
   const domain=url(plain(sourceUrl),publishers),link=url(plain(field(item,'link')),['news.google.com']);
   const published=plain(field(item,'pubDate'),80);
   const headline=title.endsWith(' - '+publisher)?title.slice(0,-publisher.length-3):title;
   const knownLeader=(team.leaders??[]).some(l=>l.name&&contains(headline,l.name));
   const exactMatch=opponent&&contains(headline,short)&&contains(headline,opponent.shortName);
   // A known athlete can supply team identity, but never bypass sport classification.
   if(!domain||!link||!publisher||!fresh(published,now,maxAge)||noise.test(headline)||!relevant.test(headline)||!sportMatches(league,headline))continue;
   // Exact full team or multi-word school/team whose name is unlikely to be confused.
   // A short ambiguous place name alone (e.g. Miami) is not enough.
   if(!knownLeader&&!exactMatch&&!contains(headline,full)&&!((short.includes(' ')||uniqueAbbr)&&contains(headline,short)))continue;
   accepted.push({publisher,url:link,headline,description:null,published:new Date(published).toISOString(),teamIds:[team.id],strength:'headline-only'});
 }
 return accepted;
}
async function getJSON(address){const r=await fetch(address,{signal:AbortSignal.timeout(5500),headers:{Accept:'application/json'}});if(!r.ok)throw Error('news source unavailable');return r.json();}
async function getXML(address){const r=await fetch(address,{signal:AbortSignal.timeout(5500),headers:{Accept:'application/rss+xml,application/xml'}});if(!r.ok)throw Error('news source unavailable');const t=await r.text();if(t.length>1500000)throw Error('feed too large');return t;}
export async function collectMatchupNews(evidence,{get=getJSON,getRSS=getXML,now=Date.now(),includeRSS=true,summary=null}={}){
 const path=paths[evidence.league]; if(!path||!evidence.teams?.length)throw Error('invalid evidence');
 const maxAge=(evidence.league==='ncaaf'?21:7)*day;
 const results=await Promise.all(evidence.teams.flatMap(team=>{
   if(!/^\d+$/.test(team.id))return [];
   const espn=get('https://site.api.espn.com/apis/site/v2/sports/'+path+'/news?team='+team.id+'&limit=20')
     .then(d=>({provider:'ESPN',ok:true,items:espnCandidates(d?.articles,evidence.teams,now,maxAge,evidence.league)})).catch(()=>({provider:'ESPN',ok:false,items:[]}));
   if(!includeRSS)return [espn];
   const sport=evidence.league==='ncaaf'||evidence.league==='nfl'?'football':'basketball';
   const terms=evidence.league==='ncaaf'?'(opt out OR transfer portal OR draft OR injury OR questionable OR ruled out OR availability OR will miss)': '(injury OR ruled out OR questionable OR game time decision OR transfer portal OR availability OR starter)';
   const q=new URLSearchParams({q:('SMU UCLA UNLV BYU TCU UCF UAB'.split(' ').includes(team.shortName)?'("'+String(team.name).slice(0,80)+'" OR "'+team.shortName+'")':'"'+String(team.name).slice(0,80)+'"')+' '+sport+' '+terms+' when:'+(maxAge/day)+'d',hl:'en-US',gl:'US',ceid:'US:en'});
   const opponent=evidence.teams.find(t=>t.id!==team.id);
   const rssRequest=query=>getRSS('https://news.google.com/rss/search?'+query).then(x=>({provider:'Publisher headlines',ok:true,items:rssCandidates(x,team,now,maxAge,evidence.league,opponent)})).catch(()=>({provider:'Publisher headlines',ok:false,items:[]}));
   const leaders=[...new Set((team.leaders??[]).map(l=>l.name).filter(Boolean))].slice(0,3);
   const focused=new URLSearchParams(q);
   const subject=['"'+String(team.shortName??team.name).slice(0,80)+'" "'+String(opponent?.shortName??opponent?.name??'').slice(0,80)+'"',...leaders.map(n=>'"'+n.slice(0,80)+'"')].join(' OR ');
   focused.set('q','('+subject+') '+sport+' (starter OR injury OR opt out OR transfer portal OR draft OR will miss OR not playing OR will not play OR rest OR coaching change) when:'+(maxAge/day)+'d');
   return [espn,rssRequest(q),...(leaders.length||opponent?[rssRequest(focused)]:[])];
 }));
 const items=[...espnCandidates(summary?.news?.articles,evidence.teams,now,maxAge,evidence.league),...results.flatMap(r=>r.items)];
 const seen=new Map(),unique=[];
 // Prefer reporting with a description over headline-only corroboration; limit evidence, not exhaustive news.
 for(const a of items.sort((a,b)=>(a.strength==='reported-summary'?0:1)-(b.strength==='reported-summary'?0:1)||Date.parse(b.published)-Date.parse(a.published))){
   const key=a.headline.toLowerCase().replace(/[^a-z0-9]/g,'');
   const prior=seen.get(key)||seen.get(a.url);
   if(prior){prior.teamIds=[...new Set([...prior.teamIds,...a.teamIds])];continue;}
   seen.set(key,a);seen.set(a.url,a);unique.push(a);
 }
 const preview=summary?.article;
 const previewLink=url(preview?.links?.web?.href,['espn.com']);
 const exact=preview?.type==='Preview'&&String(preview.gameId)===evidence.gameId.split(':')[1]&&previewLink&&fresh(preview.published,now,7*day);
 const priority=a=>evidence.teams.some(t=>(t.leaders??[]).some(l=>l.name&&(a.headline+' '+(a.description??'')).toLowerCase().includes(l.name.toLowerCase())))?0:1;
 unique.sort((a,b)=>priority(a)-priority(b));
 return {articles:unique.slice(0,16).map((a,i)=>({...a,id:'news'+(i+1)})),
   preview:exact?{id:'preview',publisher:plain(preview.source,80)||'ESPN',url:previewLink,headline:plain(preview.headline,220),published:preview.published,
     excerpt:plain(preview.story,3200)||plain(preview.description,420)}:null,
   coverage:{requests:results.length,succeeded:results.filter(r=>r.ok).length}};
}
