import { dayOf, shiftDay, totalMarket } from './ledger.mjs';
import { bpiCutoff, bpiRank, bpiRating } from './bpi-rankings.mjs';
import { venueDetails } from './venue.mjs';
import { nbaQuality, nbaEventFlags, matchupQuality, nbaSlate } from './nba-selection.mjs';
import { dayAssist, assistLeagues } from './slate-assist.mjs';

// Keep soccer picks paused until the card is ready for the group.
export const soccerPicksEnabled = false;

export const leagues = {
  ncaaf: { path: 'football/college-football', group: 80, limit: 10 },
  ncaam: { path: 'basketball/mens-college-basketball', group: 50, limit: 10 },
  nfl: { path: 'football/nfl', limit: Infinity },
  nba: { path: 'basketball/nba', limit: 5 },
  ucl: { path: 'soccer/uefa.champions', limit: 1 },
};

const followedTeams = {
  ncaam: {
    '2633': 'Tennessee',
  },
  ncaaf: {
    '2579': 'South Carolina',
    '135': 'Minnesota',
    '275': 'Wisconsin',
  },
};

const requestedGames = new Set([
  'ncaaf:401856761', // Louisville at Kentucky · Nov 28, 2026
]);

const protectedFootballRivalries = new Set([
  '130:194',  // Ohio State / Michigan
  '2:333',    // Alabama / Auburn
  '201:251',  // Texas / Oklahoma
  '349:2426', // Army / Navy
  '30:87',    // Notre Dame / USC
  '245:251',  // Texas / Texas A&M
  '24:25',    // Cal / Stanford
  '142:2305', // Kansas / Missouri
  '57:61',    // Florida / Georgia
  '52:57',    // Florida / Florida State
  '52:2390',  // Florida State / Miami
  '145:344',  // Ole Miss / Mississippi State
  '59:61',    // Georgia / Georgia Tech
  '228:2579', // Clemson / South Carolina
  '96:97',    // Kentucky / Louisville
  '135:275',  // Minnesota / Wisconsin
  '135:2294', // Iowa / Minnesota
  '66:2294',  // Iowa / Iowa State
  '127:130',  // Michigan / Michigan State
  '84:2509',  // Indiana / Purdue
  '221:277',  // Pitt / West Virginia
  '258:259',  // Virginia / Virginia Tech
  '9:12',     // Arizona / Arizona State
  '252:254',  // BYU / Utah
  '239:2628', // Baylor / TCU
  '2305:2306', // Kansas / Kansas State
  '264:2483', // Oregon / Washington
  '264:265',  // Washington / Washington State
  '204:2483', // Oregon / Oregon State
  '26:30',    // USC / UCLA
]);

const protectedBasketballRivalries = new Set([
  '150:153',   // Duke / North Carolina
  '152:153',   // NC State / North Carolina
  '258:259',   // Virginia / Virginia Tech
  '46:183',    // Georgetown / Syracuse
  '164:2550',  // Rutgers / Seton Hall
  '84:2509',   // Indiana / Purdue
  '127:130',   // Michigan State / Michigan
  '269:275',   // Marquette / Wisconsin
  '66:2294',   // Iowa State / Iowa
  '142:356',   // Missouri / Illinois
  '96:97',     // Kentucky / Louisville
  '84:96',     // Indiana / Kentucky
  '235:2633',  // Memphis / Tennessee
  '2132:2752', // Cincinnati / Xavier
  '142:2305',  // Missouri / Kansas
  '2305:2306', // Kansas / Kansas State
  '2250:2608', // Gonzaga / Saint Mary's
  '12:26',     // Arizona / UCLA
  '252:254',   // BYU / Utah
  '166:167',   // New Mexico State / New Mexico
  '26:30',     // UCLA / USC
  '97:235',    // Louisville / Memphis
  '9:12',      // Arizona State / Arizona
  '222:2603',  // Villanova / Saint Joseph's
  '41:183',    // UConn / Syracuse
  '46:222',    // Georgetown / Villanova
  '221:277',   // Pitt / West Virginia
  '41:2599',   // UConn / St. John's
]);

const secTeams = new Set([
  '2', '8', '57', '61', '96', '99', '142', '145', '201', '238', '245', '251', '333', '344', '2579', '2633',
]);

function isProtectedRivalry(game) {
  const matchup = [game.home.id, game.away.id].sort((a, b) => Number(a) - Number(b)).join(':');
  if (game.league === 'ncaaf') return protectedFootballRivalries.has(matchup);
  return game.league === 'ncaam' && protectedBasketballRivalries.has(matchup);
}

function isSecMismatch(game) {
  if (game.league !== 'ncaaf') return false;
  const homeSec = secTeams.has(game.home.id);
  const awaySec = secTeams.has(game.away.id);
  if (!homeSec && !awaySec) return false;
  if (homeSec && awaySec) return false;
  if (!Number.isFinite(game.homeLine)) return false;
  const secFavoriteMargin = homeSec ? -game.homeLine : game.homeLine;
  return secFavoriteMargin >= 24.5;
}

function shouldAddSecGame(game) {
  return game.league === 'ncaaf'
    && (secTeams.has(game.home.id) || secTeams.has(game.away.id))
    && !isSecMismatch(game);
}

function isCompetitiveRankedFootball(game) {
  return game.league === 'ncaaf'
    && (game.home.rank || game.away.rank)
    && Number.isFinite(game.homeLine)
    && Math.abs(game.homeLine) <= 10;
}

export function hasFollowedTeam(game) {
  const teams = followedTeams[game.league];
  return !!teams && (Object.hasOwn(teams, game.home.id) || Object.hasOwn(teams, game.away.id));
}

const base = 'https://site.api.espn.com/apis/site/v2/sports';
const cache = new Map();

function parseLine(value) {
  if (typeof value === 'string' && /^(pk|pick(em)?)$/i.test(value.trim())) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string' || !/^[+−-]?\d+(?:\.\d+)?$/.test(value.trim())) return null;
  return Number(value.trim().replace('−', '-'));
}

function pointSpreadForHome(entry, stage) {
  const home = parseLine(entry.pointSpread?.home?.[stage]?.line);
  const away = parseLine(entry.pointSpread?.away?.[stage]?.line);
  if (home !== null && (away === null || home === -away)) return home;
  if (home === null && away !== null) return -away;
  return null;
}

function marketSpreadForHome(entry) {
  const line = pointSpreadForHome(entry, 'close');
  if (line !== null) return line;
  const spread = parseLine(entry.spread);
  if (spread === null || spread === 0) return spread;
  if (entry.homeTeamOdds?.favorite === true) return -Math.abs(spread);
  if (entry.awayTeamOdds?.favorite === true) return Math.abs(spread);
  return null;
}

function homeSpreads(competition) {
  let availableOpening = null;
  for (const entry of competition.odds ?? []) {
    if (!entry) continue;
    const openingHomeLine = pointSpreadForHome(entry, 'open');
    const homeLine = marketSpreadForHome(entry);
    if (homeLine !== null) return { homeLine, openingHomeLine, marketProvider: entry.provider?.id != null ? "id:"+String(entry.provider.id) : entry.provider?.name ? "name:"+String(entry.provider.name) : null };
    availableOpening ??= openingHomeLine;
  }
  return { homeLine: null, openingHomeLine: availableOpening };
}

function normalizeTeam(competitor, divisionOneTeams) {
  const team = competitor.team ?? {};
  const id = String(team.id ?? competitor.id);
  const rank = Number(competitor.curatedRank?.current);
  const record = Array.isArray(competitor.records) && competitor.records.find(item =>
    item?.type === 'total' || item?.name === 'overall')?.summary;
  const logo = /^[a-z0-9:/_.-]+$/i.test(team.logo ?? '') && team.logo?.startsWith('https://a.espncdn.com/')
    ? team.logo : '';
  return {
    id,
    name: team.shortDisplayName ?? team.displayName ?? competitor.id,
    ...(team.location && { school: team.location }),
    abbr: team.abbreviation ?? team.shortDisplayName ?? competitor.id,
    logo,
    rank: rank > 0 && rank <= 25 ? rank : null,
    ...(typeof record === 'string' && /^\d+-\d+(?:-\d+)?$/.test(record) && { record }),
    score: parseLine(competitor.score),
    ...(divisionOneTeams && { divisionOne: divisionOneTeams.has(id) }),
  };
}

function broadcastNetworks(competition) {
  const names = [
    ...(competition.broadcasts ?? []).flatMap(broadcast => broadcast.names ?? []),
    ...(competition.geoBroadcasts ?? [])
      .filter(broadcast => broadcast.type?.shortName?.toLowerCase() !== 'radio' && String(broadcast.type?.id) !== '5')
      .map(broadcast => broadcast.media?.shortName || broadcast.media?.name),
  ];
  const unique = new Map();
  for (const name of names) {
    if (typeof name !== 'string' || !name.trim()) continue;
    const label = name.trim();
    if (!unique.has(label.toLowerCase())) unique.set(label.toLowerCase(), label);
  }
  return [...unique.values()];
}

function americanProbability(value) {
  const odds = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(odds) || odds === 0) return null;
  return odds > 0 ? 100 / (odds + 100) : -odds / (-odds + 100);
}

function soccerOutcomeRisks(competition) {
  for (const odds of competition?.odds ?? []) {
    if (!odds) continue;
    const prices = {
      home: Number(odds.homeTeamOdds?.moneyLine),
      draw: Number(odds.drawOdds?.moneyLine ?? odds.drawTeamOdds?.moneyLine),
      away: Number(odds.awayTeamOdds?.moneyLine),
    };
    const probabilities = Object.fromEntries(Object.entries(prices).map(([side, price]) =>
      [side, americanProbability(price)]));
    if (Object.values(probabilities).some(value => !Number.isFinite(value))) continue;
    const total = Object.values(probabilities).reduce((sum, value) => sum + value, 0);
    const risks = Object.fromEntries(Object.entries(probabilities).map(([side, value]) =>
      [side, Math.max(1, Math.round(value / total * 50))]));
    const largest = Object.keys(risks).sort((a, b) => probabilities[b] - probabilities[a])[0];
    risks[largest] += 50 - Object.values(risks).reduce((sum, risk) => sum + risk, 0);
    return { risks, prices, provider: odds.provider?.name ?? null };
  }
  return null;
}

async function soccerCoreOutcomeMarket(eventId, competitionId) {
  const competition = competitionId || eventId;
  const url = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/uefa.champions/events/'
    + eventId + '/competitions/' + competition + '/odds';
  return load('ucl-odds/' + eventId, url, 45_000, async data => {
    const odds = await Promise.all((data.items ?? []).map(async (item, index) => {
      if (!item?.$ref || item.provider) return item;
      const ref = item.$ref.replace(/^http:/, 'https:');
      return load('ucl-odds-provider/' + eventId + '/' + index, ref, 180_000, value => value).catch(() => null);
    }));
    return soccerOutcomeRisks({ odds: odds.filter(Boolean) });
  }).catch(() => null);
}

function gameTotal(competition) {
  for (const odds of competition.odds ?? []) {
    const value = stage => parseLine(String(odds?.total?.over?.[stage]?.line ?? '').replace(/^o/i, ''));
    const totalLine = parseLine(odds?.overUnder) ?? value('close');
    if (totalLine > 0) return { totalLine, openingTotal: value('open') };
  }
  return {};
}

const tennesseeTeamId = '2633';
const nflKickoffTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', hourCycle: 'h23',
});
const nflNightDays = new Set(['Sun', 'Mon', 'Thu']);

export function selectTotals(games) {
  const best = new Map();
  for (const game of games) {
    if (game.league === 'ncaaf' || game.league === 'ncaam') {
      game.offerTotal = Boolean(game.isCollegeFootballPlayoff)
        || [game.home.id, game.away.id].includes(tennesseeTeamId)
        || isProtectedRivalry(game)
        || [game.home, game.away].every(team => team.rank >= 1 && team.rank <= 20);
    }
    if (game.league !== 'nfl' || !game.timeKnown) continue;
    const { weekday, hour } = Object.fromEntries(nflKickoffTime.formatToParts(new Date(game.start))
      .map(({ type, value }) => [type, value]));
    const kickoffHour = Number(hour);
    game.offerTotal = nflNightDays.has(weekday) && kickoffHour >= 18;

    // Rank the marquee game in each eligible window independently of automatic totals.
    // Keep started games in the ranking so a window does not offer a second marquee total.
    if (weekday !== 'Sun' && kickoffHour < 19) continue;
    const teams = [game.away, game.home];
    const featured = game.day === '2026-12-13' && teams.map(team => team.abbr).sort().join('/') === 'CIN/KC';
    const records = teams.map(team => (team.record ?? '').split('-').map(Number));
    if (!featured && !records.every(([wins, losses]) => wins > losses)) continue;
    const key = game.day + (kickoffHour < 16 ? ':early' : kickoffHour < 19 ? ':late' : ':night');
    const score = featured ? 100 : records[0][0] + records[1][0];
    if (!best.has(key) || best.get(key).score < score) best.set(key, { game, score });
  }
  for (const { game } of best.values()) game.offerTotal = true;
  return games;
}

function gameEventName(league, competition, seasonType) {
  if (!['ncaaf', 'ncaam', 'nfl', 'nba'].includes(league)) return '';
  const headline = competition?.notes?.find(note => note.type === 'event' && note.headline)?.headline;
  if (typeof headline !== 'string') return '';
  const name = headline.replace(/\s+presented by\s+.*?(?=\s+[-–]\s+|$)/gi, '').trim();
  if (league === 'ncaaf') {
    const playoff = name.replace(/^College Football Playoff/i, 'CFP');
    return playoff.replace(/^(CFP .+?)\s+at (?:the )?(.+\bBowl.*)$/i, '$2 · $1')
      .replace(/^CFP National Championship(?: Game)?$/i, 'CFP Championship');
  }
  if (league === 'nfl') return name.replace(/ Playoffs?$/i, '').replace(/ Championship Game$/i, ' Championship');
  const parts = name.split(/\s+[-–]\s+/);
  if (league === 'ncaam') {
    if (/\bMaui Invitational\b/i.test(parts[0])) parts[0] = 'Maui Invitational';
    if (Number(seasonType) === 3 && parts.length > 1 && /^NCAA Men['’]s Basketball Championship$/i.test(parts[0])) {
      parts.shift();
    }
  }
  if (league === 'nba' && /^NBA Play-In$/i.test(parts[0])) {
    return parts.join(' · ').replace(/\b(\d+)(?:st|nd|rd|th) Place\b/gi, '$1');
  }
  return parts.join(' · ');
}

function timeoutPair(situation, league) {
  const totalByLeague = { nfl: 3, ncaaf: 3, nba: 7, ncaam: 5 };
  const total = totalByLeague[league];
  if (!total) return null;
  const read = value => {
    const candidates = [
      value?.timeouts?.current,
      value?.timeoutsRemainingCurrent,
      value?.timeoutsCurrent,
      value?.remaining,
      value,
    ];
    const remaining = candidates
      .filter(candidate => candidate !== null && candidate !== undefined
        && !(typeof candidate === 'string' && candidate.trim() === ''))
      .map(Number).find(Number.isInteger);
    if (!Number.isInteger(remaining) || remaining < 0 || remaining > total) return null;
    return { total, remaining };
  };
  const home = read(situation?.homeTimeouts);
  const away = read(situation?.awayTimeouts);
  return home && away ? { home, away } : null;
}

function summaryTimeoutPair(competition, league) {
  const total = { nfl: 3, ncaaf: 3, nba: 7, ncaam: 5 }[league];
  if (!total || !Array.isArray(competition?.competitors)) return null;
  const teams = Object.fromEntries(competition.competitors.map(team =>
    [team.homeAway, team.timeoutsUsed]));
  const remaining = used => {
    const count = used === null || used === undefined
      || (typeof used === 'string' && used.trim() === '') ? NaN : Number(used);
    return Number.isInteger(count) && count >= 0 && count <= total
      ? { total, remaining: total - count } : null;
  };
  const home = remaining(teams.home);
  const away = remaining(teams.away);
  return home && away ? { home, away } : null;
}

async function liveTimeouts(league, eventId, competition) {
  const embedded = timeoutPair(competition?.situation, league);
  if (embedded) return embedded;
  // ESPN's live scoreboard sometimes includes timeout usage on competitors even
  // when the separate situation endpoint is missing or delayed.
  const scoreboardTimeouts = summaryTimeoutPair(competition, league);
  if (scoreboardTimeouts) return scoreboardTimeouts;
  const sport = ['nfl', 'ncaaf'].includes(league) ? 'football' : 'basketball';
  const espnLeague = { nfl: 'nfl', ncaaf: 'college-football', ncaam: 'mens-college-basketball', nba: 'nba' }[league];
  const competitionId = competition?.id || eventId;
  const coreUrl = 'https://sports.core.api.espn.com/v2/sports/' + sport + '/leagues/' + espnLeague
    + '/events/' + eventId + '/competitions/' + competitionId + '/situation?lang=en&region=us';
  const core = await load('timeouts/' + league + '/' + eventId, coreUrl, 12_000,
    data => timeoutPair(data, league)).catch(() => null);
  if (core) return core;
  const summaryUrl = base + '/' + leagues[league].path + '/summary?event=' + eventId;
  return load('timeouts-summary/' + league + '/' + eventId, summaryUrl, 12_000,
    data => summaryTimeoutPair(data.header?.competitions?.[0], league)).catch(() => null);
}


// Use period-specific team fouls, never cumulative box-score personal fouls.
function basketballFouls(situation, league, period) {
  const count = side => {
    const raw = situation?.[side + 'Fouls']?.teamFoulsCurrent;
    if (raw == null || String(raw).trim() === '') return null;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 40 ? n : null;
  };
  const result = {};
  for (const side of ['home','away']) {
    const fouls = count(side);
    const opponent = count(side === 'home' ? 'away' : 'home');
    const state = String(situation?.[side + 'Fouls']?.bonusState ?? '').toLowerCase().replace(/[^a-z]/g,'');
    let bonus = '';
    if (league === 'ncaam' && (state === 'doublebonus' || opponent >= 10)) bonus = 'Double bonus';
    else if (['bonus','inbonus','singlebonus','oneandone'].includes(state)
      || (opponent !== null && (league === 'ncaam' ? opponent >= 7 : opponent >= (period > 4 ? 4 : 5)))) bonus = 'Bonus';
    if (fouls !== null || bonus) result[side] = { fouls, bonus };
  }
  return result;
}

async function liveBasketballSituation(league, eventId, competition, game) {
  const espnLeague = league === 'nba' ? 'nba' : 'mens-college-basketball';
  const url = 'https://sports.core.api.espn.com/v2/sports/basketball/leagues/' + espnLeague
    + '/events/' + eventId + '/competitions/' + (competition?.id || eventId) + '/situation?lang=en&region=us';
  const embedded = competition?.situation;
  const core = await load('basketball-situation/' + league + '/' + eventId, url, 12000, data => data).catch(() => null);
  const situation = core?.homeFouls || core?.awayFouls ? core : embedded;
  const fouls = basketballFouls(situation, league, game.period);
  for (const side of ['home','away']) if (fouls[side]) game[side].foulInfo = fouls[side];
  game.timeouts = timeoutPair(embedded, league) || summaryTimeoutPair(competition, league)
    || timeoutPair(core, league) || null;
}

function normalize(league, id, competition, status, divisionOneTeams, seasonType) {
  const home = competition?.competitors?.find(team => team.homeAway === 'home');
  const away = competition?.competitors?.find(team => team.homeAway === 'away');
  const start = competition?.date;
  if (!home || !away || !Number.isFinite(Date.parse(start)) || !/^\d+$/.test(String(id))) return null;
  const postseason = gameEventName(league, competition, seasonType);
  const isCollegeFootballPlayoff = league === 'ncaaf' && competition.notes?.some(note =>
    note.type === 'event' && /\b(?:College Football Playoff|CFP)\b/i.test(note.headline));
  const isCollegeBowl = league === 'ncaaf' && Number(seasonType) === 3 && competition.notes?.some(note =>
    note.type === 'event' && /\b(?:Bowl|Frisco Football Classic)\b/i.test(note.headline));
  const type = status?.type;
  const homeTeam = normalizeTeam(home, divisionOneTeams);
  const awayTeam = normalizeTeam(away, divisionOneTeams);
  const situation = competition?.situation;
  const possessionId = String(situation?.possession ?? '');
  const possessionTeam = ['nfl', 'ncaaf'].includes(league)
    ? [homeTeam, awayTeam].find(team => team.id === possessionId)
    : null;
  const shortDownDistance = typeof situation?.shortDownDistanceText === 'string'
    ? situation.shortDownDistanceText.trim() : '';
  const downDistance = typeof situation?.downDistanceText === 'string'
    ? situation.downDistanceText.trim() : '';
  const fieldPosition = typeof situation?.possessionText === 'string' ? situation.possessionText.trim() : '';
  const situationText = shortDownDistance
    ? [shortDownDistance, fieldPosition].filter(Boolean).join(' · ')
    : downDistance && fieldPosition
      ? downDistance.replace(/\s+at\s+.+$/i, ' · ' + fieldPosition)
      : downDistance || fieldPosition;
  let state = 'unknown';
  if (/CANCEL|FORFEIT|NO_CONTEST/.test(type?.name ?? '')) state = 'void';
  else if (/POSTPON/.test(type?.name ?? '')) state = 'postponed';
  else if (type?.state === 'post' && type.completed) state = 'final';
  else if (type?.state === 'in') state = 'live';
  else if (type?.state === 'pre') state = 'pre';
  const venue = venueDetails(competition.venue);
  return {
    id: league + ':' + id, league, start, day: dayOf(start),
    ...(venue.name && { venueName: venue.name }),
    ...(venue.location && { venueLocation: venue.location }),
    ...(postseason && { postseason }),
    slateConference: competition.conferenceCompetition === true,
    slateDivision: competition.divisionCompetition === true,
    slatePostseason: Number(seasonType) === 3,
    ...(isCollegeFootballPlayoff && { isCollegeFootballPlayoff: true }),
    ...(isCollegeBowl && { isCollegeBowl: true }),
    state, detail: type?.shortDetail ?? type?.detail ?? '',
    ...(state === 'live' && { statusName: type.name, period: status.period, clock: status.clock }),
    ...(state === 'live' && possessionTeam && {
      possession: possessionTeam.name,
      ...(situationText && { situationText }),
    }),
    ...homeSpreads(competition),
    ...(['nfl','ncaaf','ncaam'].includes(league) && gameTotal(competition)),
    ...(league === 'ucl' ? { outcomeMarket: soccerOutcomeRisks(competition) } : {}),
    home: homeTeam, away: awayTeam,
    timeKnown: competition.timeValid !== false && !/TBD|TBA/i.test(type?.detail ?? ''),
    networks: broadcastNetworks(competition),
  };
}

async function load(key, url, ttl, normalizeResponse) {
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return cached.promise;
  if (cache.size > 100) {
    for (const [oldKey, entry] of cache) if (entry.expires <= now) cache.delete(oldKey);
  }
  const entry = { expires: now + ttl };
  entry.promise = (async () => {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(6500),
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('ESPN returned ' + response.status);
    return normalizeResponse(await response.json());
  })().catch(error => {
    if (cache.get(key) === entry) cache.delete(key);
    throw error;
  });
  cache.set(key, entry);
  return entry.promise;
}

function basketballDivisionOneTeams() {
  const { path, group } = leagues.ncaam;
  const query = new URLSearchParams({ groups: String(group), limit: '500' });
  return load('ncaam/teams', base + '/' + path + '/teams?' + query, 86400000, data => {
    const teams = data.sports?.[0]?.leagues?.[0]?.teams;
    if (!Array.isArray(teams) || !teams.length) throw new Error('ESPN teams list was incomplete');
    return new Set(teams.map(({ team }) => String(team.id)));
  });
}

// One-off 2026 season championship exceptions; never broaden the regular slate.
function specialFootballFinal(game){
 if(!game||game.league!=='ncaaf')return null;
 const names=[game.home,game.away].map(t=>String(t.name).toLowerCase().replace(/[^a-z0-9]/g,''));
 const has=re=>names.some(n=>re.test(n));
 if(game.day==='2027-01-03'&&has(/cortland/)&&has(/whitewater/))return 'Division III Championship · Stagg Bowl';
 if(game.day==='2027-01-11'&&has(/montanastate/)&&has(/southdakotastate/))return 'FCS Championship';
 return null;
}

export function scoreboard(league, day, today = dayOf(Date.now())) {
  const { path, group } = leagues[league];
  const query = new URLSearchParams({ dates: day.replaceAll('-', ''), limit: '250' });
  if (group) query.set('groups', String(group));
  const nearby = day >= shiftDay(today, -1) && day <= shiftDay(today, 1);
  const ttl = nearby ? 18000 : 180000;
  const mainFeed = load(league + '/' + day, base + '/' + path + '/scoreboard?' + query,
    ttl, async data => {
      if (!Array.isArray(data.events)) throw new Error('ESPN scoreboard was incomplete');
      const divisionOneTeams = league === 'ncaam' ? await basketballDivisionOneTeams().catch(() => null) : null;
      const nbaSeason = league === 'nba' && data.events.find(event => Number.isInteger(event.season?.year))?.season.year;
      const quality = nbaSeason ? await nbaQuality(nbaSeason) : null;
      const games = await Promise.all(data.events.map(async event => {
        const competition = event.competitions?.[0];
        const game = normalize(league, event.id, competition, event.status, divisionOneTeams, event.season?.type);
        if (!game) return null;
        if (league === 'ucl' && requestedGames.has(game.id) && !game.outcomeMarket) {
          game.outcomeMarket = await soccerCoreOutcomeMarket(event.id, competition?.id);
        }
        if (game.state === 'live' && ['nfl', 'ncaaf'].includes(league)) {
          game.timeouts = await liveTimeouts(league, event.id, competition);
        } else if (game.state === 'live' && ['nba', 'ncaam'].includes(league)) {
          await liveBasketballSituation(league, event.id, competition, game);
        }
        if (league === 'nba') Object.assign(game, nbaEventFlags(event), { nbaQuality: matchupQuality(game, quality) });
        game.slateRivalry = isProtectedRivalry(game);
        return game;
      }));
      return selectTotals(games.filter(Boolean));
    });
  if (league !== 'ncaaf' || !['12', '01'].includes(day.slice(5, 7))) return mainFeed;

  // ESPN lists the Celebration Bowl in its FCS feed.
  query.set('groups', '81');
  const fcsBowls = load('fcs-bowls/' + day, base + '/' + path + '/scoreboard?' + query, ttl, async data => {
    if (!Array.isArray(data.events)) throw new Error('ESPN FCS scoreboard was incomplete');
    const games = await Promise.all(data.events.map(async event => {
      const competition = event.competitions?.[0];
      const game = normalize(league, event.id, competition, event.status, undefined, event.season?.type);
      if (game?.state === 'live') game.timeouts = await liveTimeouts(league, event.id, competition);
      return game;
    }));
    return games.filter(game => game?.isCollegeBowl);
  }).catch(() => []);
  const specialGroup=day==='2027-01-03'?'99':day==='2027-01-11'?'81':null;
  const specialFinals=specialGroup?load('special-football-final/'+day,base+'/'+path+'/scoreboard?'+new URLSearchParams({dates:day.replaceAll('-',''),limit:'250',groups:specialGroup}),ttl,async data=>{
    if(!Array.isArray(data.events))throw new Error('ESPN championship scoreboard was incomplete');
    const games=await Promise.all(data.events.map(async event=>{
      const competition=event.competitions?.[0];
      const game=normalize(league,event.id,competition,event.status,undefined,event.season?.type);
      const title=specialFootballFinal(game);
      if(!title)return null;
      if(game.state==='live')game.timeouts=await liveTimeouts(league,event.id,competition);
      return {...game,postseason:title,isCollegeBowl:true};
    }));
    return games.filter(Boolean);
  }).catch(()=>[]):Promise.resolve([]);
  return Promise.all([mainFeed,fcsBowls,specialFinals]).then(([games,bowls,finals])=>
    [...new Map([...games,...bowls,...finals].map(game=>[game.id,game])).values()]);
}

export function summary(game) {
  const id = game.id.split(':')[1];
  return load(game.id, base + '/' + leagues[game.league].path + '/summary?event=' + id,
    45000, data => {
      const event = normalize(game.league, id, data.header?.competitions?.[0], data.header?.competitions?.[0]?.status, undefined, data.header?.season?.type);
      if (event && !event.postseason && game.postseason) event.postseason = game.postseason;
      return event && game.isTotal ? totalMarket(event) : event;
    });
}

// BPI 80 Select: rank-qualified games, ordered by combined BPI rating.
function basketballSlate(group, ranks) {
  const qualified = group.filter(game => [game.home, game.away].every(team => {
    const rank = bpiRank(ranks, game, team);
    return Number.isInteger(rank) && rank >= 1 && rank <= bpiCutoff;
  }));
  const teams = game => [game.home, game.away];
  // If a rating is unavailable, compare the entire day's slate on rank
  // instead of mixing incomparable units or silently dropping qualified games.
  const useRatings = qualified.every(game => teams(game).every(team => Number.isFinite(bpiRating(ranks, game, team))));
  const score = game => teams(game).reduce((sum, team) => sum + (useRatings
    ? bpiRating(ranks, game, team) : -bpiRank(ranks, game, team)), 0);
  const picks = qualified.sort((a,b) => score(b)-score(a)
    || a.start.localeCompare(b.start) || a.id.localeCompare(b.id)).slice(0, leagues.ncaam.limit);
  const included = new Set(picks.map(game => game.id));
  return [...picks, ...group.filter(game => hasFollowedTeam(game) && !included.has(game.id))];
}

function featuredGroup(group, bpiRanks) {
  const { league } = group[0];
  if (league === 'ncaam') return basketballSlate(group, bpiRanks);
  if (league === 'ucl') return group.filter(game => requestedGames.has(game.id));
  const candidates = group.filter(game => !isSecMismatch(game) || hasFollowedTeam(game)
      || requestedGames.has(game.id) || isProtectedRivalry(game));
  const picks = candidates.sort((a, b) => {
    const rank = game => (game.away.rank ? 50 - game.away.rank : 0) + (game.home.rank ? 50 - game.home.rank : 0);
    return rank(b) - rank(a)
      || Number(b.homeLine !== null) - Number(a.homeLine !== null)
      || Math.abs(a.homeLine ?? 999) - Math.abs(b.homeLine ?? 999)
      || a.start.localeCompare(b.start);
  }).slice(0, leagues[league].limit);
  const included = new Set(picks);
  return [...picks, ...group.filter(game => !included.has(game)
    && (hasFollowedTeam(game) || requestedGames.has(game.id)
      || game.offerTotal || isProtectedRivalry(game) || shouldAddSecGame(game) || isCompetitiveRankedFootball(game)
      || game.isCollegeBowl || game.isCollegeFootballPlayoff))];
}

export function featured(games, pickedNbaByDay = new Map(),
  { includeStartedNba = false, bpiRanks } = {}) {
  const groups = [...Map.groupBy(games, game => game.league + '/' + game.day).values()];
  const other = groups.filter(group=>group[0].league!=='nba').flatMap(group=>featuredGroup(group,bpiRanks));
  const nba = groups.filter(group=>group[0].league==='nba').flatMap(group=>{
    const day=group[0].day;
    return nbaSlate(group,pickedNbaByDay.get(day)??new Set(),includeStartedNba,leagues.nba.limit);
  });
  return [...other,...nba];
}

// All surfaces use this one daily selection. Normal qualification stays pure;
// started normal games count toward the daily minimum, not a rolling quota.
export async function featuredWithAssist(games,pickedNbaByDay=new Map(),
  {includeStartedNba=false,bpiRanks,savedGames=[],blockedDays=new Set(),now=Date.now(),assistStore=null}={}){
  const ordinary=featured(games,pickedNbaByDay,{includeStartedNba:true,bpiRanks});
  const visible=ordinary.filter(g=>g.league!=='nba'||includeStartedNba||g.state==='pre');
  const days=[...Map.groupBy(games.filter(g=>assistLeagues.includes(g.league)),g=>g.day)];
  const extra=await Promise.all(days.map(([day,group])=>dayAssist({
    day,games:group,ordinary:ordinary.filter(g=>g.day===day),saved:savedGames.filter(g=>g.day===day),
    ranks:bpiRanks,now,blocked:blockedDays.has(day),store:assistStore,includeStarted:includeStartedNba,
  })));
  return [...new Map([...visible,...extra.flat()].map(g=>[g.id,g])).values()];
}
