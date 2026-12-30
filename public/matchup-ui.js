const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>Number.isFinite(x);
const display=x=>num(x)?Number(x.toFixed(1)).toString():'Not available';
const record=x=>x||'Not available';
const tally=x=>x?.sample?x.wins+'–'+x.losses+(x.tiesOrPushes?'–'+x.tiesOrPushes:''):'Not available';
const spread=x=>!num(x)?'Not available':x===0?'PK':(x>0?'+':'−')+Math.abs(x);
const safeURL=value=>{try{const u=new URL(value);return u.protocol==='https:'?u.href:null;}catch{return null;}};
const date=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const fmtDate=x=>Number.isFinite(Date.parse(x))?date.format(new Date(x)):'Unknown';
const statsList={
 basketball:[['avgPoints','Points per game'],['threePointFieldGoalPct','3-point shooting','%'],['avgOffensiveRebounds','Offensive rebounds'],['avgTurnovers','Turnovers per game']],
 football:[['totalPointsPerGame','Points per game'],['rushingYardsPerGame','Rush yards per game'],['passingYardsPerGame','Pass yards per game'],['thirdDownConvPct','Third-down conversions','%'],['turnOverDifferential','Turnover differential']],
};
function teamCard(t,game,report){
 const boardTeam=game[t.side], logo=boardTeam&&String(boardTeam.id)===String(t.id)?safeURL(boardTeam.logo):null;
 const statRows=[['Record',record(t.record)],['Last '+(t.form?.sample||5),tally(t.form)],['Home',record(t.homeRecord)],['Away',record(t.awayRecord)],['Recent ATS',tally(t.ats)+(t.ats?.sample?' ('+t.ats.sample+' games)':'')],['Days since last game',display(t.daysSinceLastGame)]];
 const statKeys=statsList[['ncaam','nba'].includes(report.league)?'basketball':'football'];
 for(const [k,label,suffix=''] of statKeys)if(num(t.stats?.[k]))statRows.push([label,display(t.stats[k])+suffix]);
 if(num(t.pointsAgainstPerGame))statRows.push(['Points allowed per game',display(t.pointsAgainstPerGame)]);
 const form=(t.recent??[]).slice(0,5).map(r=>'<span class="matchup-form-result" title="'+esc(r.opponent+' '+r.pointsFor+'–'+r.pointsAgainst)+'">'+esc(r.result)+'</span>').join('');
 return '<div class="matchup-team"><div class="matchup-team-heading">'+(logo?'<img src="'+esc(logo)+'" alt="">':'')+'<h3>'+esc(t.shortName||t.name)+'</h3></div>'
 + (form?'<div class="matchup-form" aria-label="Recent results, newest first">'+form+'</div>':'')
 + '<dl class="matchup-stat-list">'+statRows.map(([a,b])=>'<dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd>').join('')+'</dl>'
 + '</div>';
}
export function renderMatchupReport(report,game,stale=false){
 const teams=[...report.teams].sort((a,b)=>a.side==='away'?-1:b.side==='away'?1:0);
 const market=report.market, home=teams.find(t=>t.side==='home');
 const boardHome=game.home;
 const gameHomeLine=String(home?.id)===String(boardHome?.id)?game.homeLine:-game.homeLine;
 const sections={matchup:'The matchup',availability:'Player availability',motivation:'What’s at stake',market:'Line movement'};
 const availability=teams.map(t=>'<div><strong>'+esc(t.shortName||t.name)+'</strong>: '+(t.availability===null?'No verified player-status data available.':t.availability.length?t.availability.map(p=>esc(p.name+' ('+p.status+(p.reason?', '+p.reason:'')+')')).join(', '):'No players listed in the available report.')+'</div>').join('');
 const sources=(report.sources??[]).filter(s=>safeURL(s.url));
 const story=[...teams.map(t=>({label:t.shortName||t.name,note:report.editorial.find(s=>s.kind==='team-'+t.id)})),{label:'What to watch',note:report.editorial.find(s=>s.kind==='matchup')}].filter(x=>x.note);
 return '<p class="matchup-event">'+esc(teams.map(t=>t.shortName||t.name).join(report.neutralSite?' vs. ':' at '))+'</p><p class="matchup-meta">'+esc(fmtDate(report.start))+(report.venue?' · '+esc(report.venue):'')+(report.neutralSite?' · Neutral site':'')+'</p>'
 + '<section class="matchup-market"><h3>Spread</h3><p class="matchup-market-team">'+esc(home?.shortName||home?.name||'Home team')+'</p><dl class="matchup-market-grid"><div><dt>Opening</dt><dd>'+esc(spread(market?.opening?.home))+'</dd></div><div><dt>Current market</dt><dd>'+esc(spread(market?.current?.home))+'</dd></div><div><dt>'+ (game.lockedAt?'Fripp locked':'Fripp line')+'</dt><dd>'+esc(spread(num(game.homeLine)?gameHomeLine:null))+'</dd></div></dl></section>'
 + (story.length?'<section class="matchup-story"><h3>The matchup</h3>'+story.map(x=>'<p><strong class="matchup-story-label">'+esc(x.label)+'</strong>'+esc(x.note.text)+'</p>').join('')+'</section>':'')
 + '<section><h3>Team snapshot</h3><div class="matchup-teams">'+teams.map(t=>teamCard(t,game,report)).join('')+'</div></section>'
 + report.editorial.filter(s=>sections[s.kind]&&s.kind!=='availability'&&s.kind!=='matchup').map(s=>'<section><h3>'+sections[s.kind]+'</h3><p>'+esc(s.text)+'</p></section>').join('')
 + '<section><h3>Player availability</h3><div class="matchup-availability">'+availability+'</div><p class="matchup-meta">Unlisted or unavailable statuses do not confirm a player is active.</p></section>'
 + '<section class="matchup-sources"><h3>Sources</h3><p class="matchup-meta">Updated '+esc(fmtDate(report.asOf))+(stale?' · Earlier cached report':'')+' · ESPN team statistics, schedule and market data. ATS uses available reported closing lines.</p>'
 + (sources.length?'<ul>'+sources.slice(0,8).map(s=>'<li><a href="'+esc(safeURL(s.url))+'" target="_blank" rel="noopener noreferrer">'+esc(s.headline||s.publisher)+'</a><small>'+esc(s.publisher||'')+(s.strength==='headline-only'?' · Headline only':'')+'</small></li>').join('')+'</ul>':'')+'</section>';
}
