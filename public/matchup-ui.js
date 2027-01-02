const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number.isFinite(x);
const display=x=>num(x)?Number(x.toFixed(1)).toString():null;
const record=x=>typeof x==='string'&&x.trim()&&!/^(?:not available|unknown|n\/a|—)$/i.test(x.trim())?x.trim():null;
const tally=x=>x?.sample?x.wins+'–'+x.losses+(x.tiesOrPushes?'–'+x.tiesOrPushes:''):null;
const spread=x=>!num(x)?null:x===0?'PK':(x>0?'+':'−')+Math.abs(x);
const safeURL=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null;}catch{return null;}};
const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const fmtDate=x=>Number.isFinite(Date.parse(x))?date.format(new Date(x)):'Unknown';
const statsList={
 basketball:[['avgPoints','Points per game'],['threePointFieldGoalPct','3-point shooting','%'],['avgOffensiveRebounds','Offensive rebounds'],['avgTurnovers','Turnovers per game']],
 football:[['totalPointsPerGame','Points per game'],['rushingYardsPerGame','Rush yards per game'],['passingYardsPerGame','Pass yards per game'],['thirdDownConvPct','Third-down conversions','%'],['turnOverDifferential','Turnover differential']],
};
const rankNames={BPI:'Basketball Power Index',FPI:'Football Power Index',FEI:'Fremeau Efficiency Index',KenPom:'KenPom',DVOA:'Defense-adjusted Value Over Average',EPM:'Estimated Plus-Minus'};
function teamLogo(t,game){
 const boardTeam=t&&game[t.side];
 return boardTeam&&String(boardTeam.id)===String(t.id)?safeURL(boardTeam.logo):null;
}
function teamRows(t,report){
 const rows=new Map([
  ['record',['Record',record(t.record)]],['form',['Last '+(t.form?.sample||5),tally(t.form)]],
  ['home',['Home',record(t.homeRecord)]],['away',['Away',record(t.awayRecord)]],
  ['ats',['Recent ATS',t.ats?.sample?tally(t.ats)+' ('+t.ats.sample+' games)':null]]
 ]);
 // Every source is keyed for both teams, so a rank only one team has keeps its place.
 for(const m of report.powerRatings?.models??[]){
  const rank=m.teams?.find(x=>String(x.teamId)===String(t.id))?.rank;
  rows.set('rank-'+m.source,[rankNames[m.source]??m.source,Number.isInteger(rank)&&rank>0?'No. '+rank:null]);
 }
 const keys=statsList[['ncaam','nba'].includes(report.league)?'basketball':'football'];
 for(const [k,label,suffix=''] of keys)rows.set(k,[label,num(t.stats?.[k])?display(t.stats[k])+suffix:null]);
 rows.set('allowed',['Points allowed per game',display(t.pointsAgainstPerGame)]);
 return rows;
}
function teamCard(t,game,rows,visibleKeys){
 const logo=teamLogo(t,game);
 const form=(t.recent??[]).slice(0,5).map(r=>'<span class="matchup-form-result" title="'+esc(r.opponent+' '+r.pointsFor+'–'+r.pointsAgainst)+'">'+esc(r.result)+'</span>').join('');
 return '<div class="matchup-team"><div class="matchup-team-heading">'+(logo?'<img src="'+esc(logo)+'" alt="">':'')+'<h3>'+esc(t.shortName||t.name)+'</h3></div>'
 + (form?'<div class="matchup-form" aria-label="Recent results, newest first">'+form+'</div>':'')
 + (visibleKeys.length?'<dl class="matchup-stat-list">'+visibleKeys.map(k=>{
  const [label,value]=rows.get(k)??[];
  return value!=null?'<dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd>':'<dt class="matchup-stat-empty" aria-hidden="true">&nbsp;</dt><dd class="matchup-stat-empty" aria-hidden="true">&nbsp;</dd>';
 }).join('')+'</dl>':'')
 + '</div>';
}
export function renderMatchupReport(report,game,stale=false){
 const teams=[...report.teams].sort((a,b)=>a.side==='away'?-1:b.side==='away'?1:0);
 const market=report.market, home=teams.find(t=>t.side==='home');
 const boardHome=game.home;
 const gameHomeLine=String(home?.id)===String(boardHome?.id)?game.homeLine:-game.homeLine;
 const sections={matchup:'The matchup',availability:'Player availability',motivation:'What’s at stake',market:'Line movement'};
 const availability=teams.map(t=>{
  const players=(t.availability??[]).filter(p=>p.name&&record(p.status));
  const watch=(report.availabilityWatch??[]).filter(p=>p.teamId===t.id&&p.name&&p.detail&&p.publisher);
  if(!players.length&&!watch.length)return '';
  const official=players.length?': '+players.map(p=>esc(p.name+' ('+p.status+(record(p.reason)?', '+p.reason:'')+')')).join(', '):'';
  const notes=watch.map(p=>'<div>'+esc(p.name)+': '+esc(p.detail)+' <span class="matchup-meta">('+esc(p.publisher)+(p.headlineOnly?' · headline only':'')+')</span></div>').join('');
  return '<div><strong>'+esc(t.shortName||t.name)+'</strong>'+official+notes+'</div>';
 }).join('');
 const rows=teams.map(t=>teamRows(t,report));
 // A matchup feed may provide only the visitor's away record and host's home record.
 // Align those complementary splits without discarding any available record.
 if(teams.length===2&&teams[0].side==='away'&&teams[1].side==='home'
   &&rows[0].get('away')[1]!=null&&rows[0].get('home')[1]==null
   &&rows[1].get('home')[1]!=null&&rows[1].get('away')[1]==null){
  rows[0].set('home',rows[0].get('away'));
  rows.forEach(r=>r.delete('away'));
 }
 const visibleKeys=[...new Set(rows.flatMap(r=>[...r.keys()]))].filter(k=>rows.some(r=>r.get(k)?.[1]!=null));
 const marketValues=[[market?.tracked?(market?.recent?.hours===1?'1 hour ago':market?.recent?.hours+' hours ago'):'Opening',spread(market?.tracked?market?.recent?.home:market?.opening?.home)],['Market',spread(market?.current?.home)],[game.lockedAt?'Fripp locked':'Fripp line',spread(num(game.homeLine)?gameHomeLine:null)]].filter(([,v])=>v!=null);
 const marketLogo=teamLogo(home,game);
 const story=[...teams.map(t=>({label:t.shortName||t.name,note:report.editorial.find(s=>s.kind==='team-'+t.id)})),{label:'What to watch',note:report.editorial.find(s=>s.kind==='matchup')}].filter(x=>x.note);
 return '<p class="matchup-event">'+esc(teams.map(t=>t.shortName||t.name).join(report.neutralSite?' vs. ':' at '))+'</p><p class="matchup-meta">'+esc(fmtDate(report.start))+(report.venue?' · '+esc(report.venue):'')+(report.venueLocation?' · '+esc(report.venueLocation):'')+(report.neutralSite?' · Neutral site':'')+'</p>'
 + (marketValues.length?'<section class="matchup-market"><h3>Spread</h3><p class="matchup-market-team">'+(marketLogo?'<img src="'+esc(marketLogo)+'" alt="">':'')+esc(home?.shortName||home?.name||'Home team')+'</p><dl class="matchup-market-grid" style="grid-template-columns:repeat('+marketValues.length+',minmax(0,1fr))">'+marketValues.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl></section>':'')
 + (story.length?'<section class="matchup-story"><h3>The matchup</h3>'+story.map(x=>'<p><strong class="matchup-story-label">'+esc(x.label)+'</strong>'+esc(x.note.text)+'</p>').join('')+'</section>':'')
 + '<section><h3>Team snapshot</h3><div class="matchup-teams">'+teams.map((t,i)=>teamCard(t,game,rows[i],visibleKeys)).join('')+'</div></section>'
 + report.editorial.filter(s=>sections[s.kind]&&s.kind!=='availability'&&s.kind!=='matchup').map(s=>'<section><h3>'+sections[s.kind]+'</h3><p>'+esc(s.text)+'</p></section>').join('')
 + (availability?'<section><h3>Player availability</h3><div class="matchup-availability">'+availability+'</div></section>':'')
 + '<section class="matchup-updated"><p class="matchup-meta"><button type="button" class="matchup-refresh" data-matchup-refresh aria-label="Refresh the angle" title="Refresh the angle"><svg class="matchup-updated-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"></circle><path d="M12 7v5l3.5 3.5"></path></svg></button><span>Updated '+esc(fmtDate(report.asOf))+(stale?' · Earlier cached report':'')+'</span></p></section>';
}
