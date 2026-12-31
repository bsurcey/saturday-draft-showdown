// Public venue metadata from the exact ESPN event; no location guesses.
const label=value=>typeof value==='string'&&value.trim()&&!/^(?:unknown|tbd|tba|n\/a|none|-)$/i.test(value.trim())?value.trim():null;
export function venueDetails(venue){
 const name=label(venue?.fullName);
 const city=label(venue?.address?.city),state=label(venue?.address?.state),country=label(venue?.address?.country);
 const region=state??(country&&!/^(?:US|USA|United States(?: of America)?)$/i.test(country)?country:null);
 const location=city?[city,region&&region.toLowerCase()!==city.toLowerCase()?region:null].filter(Boolean).join(', '):null;
 return {name,location};
}
export function withVenueLocation(report,game){
 // The already-fetched event scoreboard can enrich older cached reports
 // without invalidating the research cache or assigning another venue's city.
 if(!report||!game?.venueName)return report;
 if(report.venue&&report.venue.trim().toLowerCase()!==game.venueName.toLowerCase())return report;
 return {...report,venue:report.venue??game.venueName,venueLocation:game.venueLocation??report.venueLocation??null};
}
