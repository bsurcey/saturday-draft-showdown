// Exact public market values; never infer money flow from a change in the spread.
const num=x=>typeof x==='number'&&Number.isFinite(x);
const name=t=>t?.shortName||t?.name||'the other team';
const sign=x=>x===0?'PK':(x>0?'+':'−')+Math.abs(x);
export const uncertainOpeningNote='The timing of that move is unknown, so it should not be read as a recent shift.';
export function openingTimingNote(market){
 const at=Date.parse(market?.openingAt), observed=Date.parse(market?.observedAt);
 return Number.isFinite(at)&&Number.isFinite(observed)&&at<=observed?'That opening number dates back to '+new Date(at).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/Chicago'})+', so this is not necessarily a recent shift.':uncertainOpeningNote;
}
export const noClearMarketCause='Nothing in the available information clearly explains the move.';
export function marketMove(e){
 const tracked=e.market?.tracked===true, recent=e.market?.recent;
 const opening=tracked?recent?.home:e.market?.opening?.home,current=e.market?.current?.home;
 const home=e.teams?.find(t=>t.side==='home'),away=e.teams?.find(t=>t.side==='away');
 if(!home||!num(opening)||!num(current))return null;
 const delta=current-opening, toward=delta<0?home:delta>0?away:null;
 const other=delta<0?away:delta>0?home:null;
 const initial=delta<0?opening:-opening,latest=delta<0?current:-current;
 const flip=Boolean(toward&&initial>0&&latest<0);
 const age=recent?.hours, duration=age===1?'1 hour':age+' hours';
 const lead=tracked?(!delta?name(home)+' is unchanged from '+duration+' ago at '+sign(current)+'.':
  flip?name(toward)+' was a '+initial+'-point underdog '+duration+' ago and is now a '+(-latest)+'-point favorite.':
  name(home)+' has moved from '+sign(opening)+' to '+sign(current)+' over the last '+duration+'.'):
  !delta?'The market is holding steady at '+name(home)+' '+sign(current)+'.':
  flip?name(toward)+' opened as a '+initial+'-point underdog and is now a '+(-latest)+'-point favorite.':
  name(home)+' opened '+sign(opening)+' and is now '+sign(current)+'.';
 return {opening,current,toward,other,initial,latest,lead,meaningful:!e.market?.uncertainOpening&&!!toward&&!!other&&(Math.abs(delta)>=2||flip),
  key:(tracked?[home.id,e.market.trackingProvider,recent.at,opening,current]:[home.id,opening,current,...(e.market?.uncertainOpening?['unknown-timing']:[])]).join('/')};
}
// Remove the exact legacy boilerplate from already cached reports on read.
// No cache invalidation or paid research replay is needed.
export function cleanCachedMarket(report){
 if(!Array.isArray(report?.editorial))return report;
 const generic=/My best guess is that the original price attracted money toward .{1,100}?, or that bookmakers adjusted their assessment of the matchup\. The spread alone can’t tell us which\./g;
 return {...report,editorial:report.editorial.map(row=>row.kind==='market'&&typeof row.text==='string'
  ?{...row,text:row.text.replace(generic,noClearMarketCause)
   .replace(/My best guess is that early money liked the idea of getting points with unbeaten (.{1,100}?)\./g,'$1 is unbeaten, which may help explain why the original underdog number did not hold.')
   .replace(/ That may have made the opening number more appealing to early bettors\./g,'')
   .replace(/ Early action may have helped push the spread in that direction\./g,'')
   .replace(/(?:One possible explanation is the matchup on the glass\.|I wonder if the market is putting more emphasis on possessions here\.|The shooting matchup might be part of it\.|One possible factor is how well |I wonder if the ground game is part of the story\.).*?(?= Worth noting:|$)/g,noClearMarketCause)}:row)};
}

// Cached reports can contain old opener-based copy or a different recent window.
export function refreshTrackedEditorial(report,market,fallback=null){
 const e={...report,market},move=marketMove(e);
 if(!Array.isArray(report.editorial))return e;
 const prior=report.editorial.find(r=>r.kind==='market');
 const editorial=report.editorial.filter(r=>r.kind!=='market');
 if(move){
  // Keep intact, cleaned opener-based prose for ordinary games, including old cache rows.
  if(!market.tracked&&!market.uncertainOpening&&!report.market?.tracked&&!report.market?.uncertainOpening&&prior&&marketMove(report)?.key===move.key){
   editorial.push(cleanCachedMarket({editorial:[prior]}).editorial[0]);
   return {...e,editorial};
  }
  if(!market.tracked&&!market.uncertainOpening&&fallback){
   const row=fallback(e);
   if(row)editorial.push(row);
   return {...e,editorial};
  }
  const context=prior?.marketKey===move.key&&prior.marketContext?prior.marketContext:null;
  editorial.push({kind:'market',text:move.lead+(market.uncertainOpening?' '+openingTimingNote(market):context?' '+context:move.meaningful?' '+noClearMarketCause:''),refs:context?prior.refs:['market'],...(context?{researchRefs:prior.researchRefs,marketContext:context}:{}),marketKey:move.key});
 }
 return {...e,editorial};
}
