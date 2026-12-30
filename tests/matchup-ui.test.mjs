import test from 'node:test';
import assert from 'node:assert/strict';
import {renderMatchupReport} from '../public/matchup-ui.js';
const report={league:'ncaaf',start:'2026-12-31T00:30Z',asOf:'2026-12-30T23:03Z',teams:[{id:'1',shortName:'Utah',side:'home',availability:null},{id:'2',shortName:'Miami',side:'away',availability:null}],market:{opening:{home:2.5},current:{home:-1.5}},editorial:[],sources:[{url:'https://example.com',headline:'Hidden source',publisher:'Example'}]};
const game={home:{id:'1',logo:'https://example.com/utah.png'},away:{id:'2',logo:'https://example.com/miami.png'},homeLine:-1.5,lockedAt:'2026-12-30'};
test('Spread displays the matching team logo; footer retains updated time but no source list',()=>{
 const html=renderMatchupReport(report,game);
 assert.match(html,/<p class="matchup-market-team"><img src="https:\/\/example.com\/utah.png" alt="">Utah<\/p>/);
 assert.match(html,/<section class="matchup-updated"><p class="matchup-meta">Updated Dec 30, /);
 assert.doesNotMatch(html,/Hidden source|<h3>Sources|ATS uses available reported closing lines|matchup-sources/);
 assert.match(renderMatchupReport(report,game,true),/Earlier cached report/);
});
test('Spread omits missing or mismatched logo, never borrows the opponent logo',()=>{
 const html=renderMatchupReport(report,{...game,home:{id:'7',logo:'https://example.com/wrong.png'}});
 assert.match(html,/<p class="matchup-market-team">Utah<\/p>/);assert.doesNotMatch(html,/wrong.png/);
});
test('Unknown values and empty player section are omitted; zero stays valid and asymmetric rows align',()=>{
 const r={...report,market:{opening:null,current:{home:-1.5}},teams:[{...report.teams[0],record:'13-0',daysSinceLastGame:0,homeRecord:null,awayRecord:null,stats:{turnOverDifferential:0}},{...report.teams[1],record:'12-2',daysSinceLastGame:4,homeRecord:'7-1',awayRecord:null,stats:{turnOverDifferential:2}}]};
 const html=renderMatchupReport(r,game);
 assert.doesNotMatch(html,/Not available|<dt>Away<\/dt>|<dt>Opening<\/dt>|<dt>Recent ATS<\/dt>|<h3>Player availability/);
 assert.equal((html.match(/<dt>Home<\/dt>/g)||[]).length,1);
 assert.match(html,/matchup-stat-empty/);assert.match(html,/<dt>Days since last game<\/dt><dd>0<\/dd>/);assert.match(html,/<dt>Turnover differential<\/dt><dd>0<\/dd>/);
});
test('College watch notes are attributed, official player statuses preserved, and blank team not listed',()=>{
 const r={...report,teams:[report.teams[0],{...report.teams[1],availability:[{name:'Player A',status:'Out'}]}],availabilityWatch:[{teamId:'1',name:'Player B',detail:'reported uncertain; status for this game unclear',publisher:'AP',headlineOnly:true}]};
 const html=renderMatchupReport(r,game);
 assert.match(html,/Player A \(Out\)/);assert.match(html,/Player B: reported uncertain.*AP · headline only/);assert.doesNotMatch(html,/No verified player-status/);
});
