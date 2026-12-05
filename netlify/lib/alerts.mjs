import { getStore } from '@netlify/blobs';
import { result, stake } from './ledger.mjs';

export const defaults = { matched: true, settled: true, lastChance: false };
export const openAlerts = () => getStore({ name: 'fripp-alerts', consistency: 'strong' });
export const openGames = () => getStore({ name: 'fripp-points', consistency: 'strong' });
export const readGames = async store => Object.values(await store.get('games-v2', { type: 'json' }) ?? {});
export const fiveMinutes = 5 * 60_000;
export const finalWindow = 12 * 60 * 60_000;

const otherSide = side => side === 'home' ? 'away' : 'home';
const playerList = new Intl.ListFormat('en-US');

function pickLabel(team, line) {
  if (!Number.isFinite(line)) return team;
  if (line === 0) return team + ' PK';
  return team + ' ' + (line > 0 ? '+' : '−') + Math.abs(line);
}

export function opposingCount(picks, side) {
  return side ? Object.values(picks).filter(pick => pick === otherSide(side)).length : 0;
}

export function enrollmentBaseline(entries, player, now) {
  return entries.reduce((baseline, { game, picks, final }) => {
    if (Date.parse(game.start) < now - finalWindow) return baseline;
    const opponents = opposingCount(picks, picks[player]);
    if (opponents) baseline.matched.push(game.id);
    if (opponents && final) baseline.settled.push(game.id);
    return baseline;
  }, { matched: [], settled: [] });
}

export function gameAlerts(entry, current, subscriber, now) {
  const { game, picks, line } = entry;
  const { player, preferences, baseline } = subscriber;
  const side = picks[player];
  const opposite = otherSide(side);
  const opponents = side ? Object.keys(picks).filter(name => picks[name] === opposite) : [];
  if (!opponents.length || !preferences.settled || baseline.settled.includes(game.id)) return [];
  const remaining = Date.parse(current?.start ?? game.start) - now;
  if (!(remaining >= -finalWindow) || !['final', 'void'].includes(current?.state)) return [];
  const outcome = result(current, line);
  if (!outcome) return [];

  const type = 'settled';
  const amount = '$' + opponents.length * stake;
  if (current.state === 'void') {
    const name = game.away.name + ' at ' + game.home.name;
    return [{ type, title: '🤷 Bet voided', body: 'No change to your balance from ' + name + '.' }];
  }

  const spread = side === 'home' ? line : -line;
  const pick = pickLabel(game[side].name, spread);
  const margin = current[side].score - current[opposite].score;
  const winner = margin > 0 ? side : opposite;
  const score = margin === 0 ? 'The game ended tied.' : game[winner].name + ' won by ' + Math.abs(margin) + '.';
  if (outcome === 'push') {
    return [{ type, title: '🤷 It’s a push',
      body: score + ' You had ' + pick + '. No change to your balance.' }];
  }
  if (outcome === side) {
    return [{ type, title: '💰 Your ticket cashed', body: pick + ' covered. You won ' + amount + '.' }];
  }
  if (margin + spread === -0.5) {
    return [{ type, title: '📉 Lost by the hook',
      body: score + ' You had ' + pick + ' and lost ' + amount + '.' }];
  }
  const pro = game.league === 'nba' || game.league === 'nfl';
  const opponentTeam = (pro ? 'the ' : '') + game[opposite].name;
  return [{ type, title: '📉 You lost ' + amount, body: pick + ' didn’t cover against ' + opponentTeam + '.' }];
}

export function matchedPicks(entry, current, { player, enrolledAt = 0 }, now) {
  const { game, picks, pickTimes, line } = entry;
  const side = picks[player];
  if (!side || !pickTimes || Date.parse(current?.start ?? game.start) < now - 3 * fiveMinutes
    || !['pre', 'live'].includes(current?.state ?? game.state)) return [];
  const opposite = otherSide(side);
  const spread = side === 'home' ? line : -line;
  const pick = pickLabel(game[side].name, spread);
  const opponentSpread = -spread;
  const opponentPick = pickLabel(game[opposite].name, opponentSpread);
  const pro = game.league === 'nba' || game.league === 'nfl';
  const opponentTeam = (pro ? 'the ' : '') + game[opposite].name;
  const matches = [];
  for (const [opponent, opponentSide] of Object.entries(picks)) {
    if (opponentSide !== opposite) continue;
    const at = Math.max(pickTimes[player] ?? 0, pickTimes[opponent] ?? 0);
    if (at > enrolledAt && at > now - finalWindow) matches.push({ opponent, at, pick, opponentTeam, opponentPick, opponentSpread });
  }
  return matches;
}

export function matchedPickAlert(opponent, matches) {
  if (matches.length === 1) {
    const [{ pick, opponentTeam, opponentPick, opponentSpread }] = matches;
    const stakeCopy = 'You’re on ' + pick + ' for $' + stake + '.';
    if (Number.isFinite(opponentSpread) && opponentSpread !== 0) {
      const action = opponentSpread > 0 ? ' took the points' : ' laid the points';
      return { type: 'matched', title: '🤝 ' + opponent + action,
        body: opponent + ' is on ' + opponentPick + '. ' + stakeCopy };
    }
    return { type: 'matched', title: '🤝 ' + opponent + ' took ' + opponentTeam, body: stakeCopy };
  }
  const games = matches.length + ' games';
  let title = '🤝 ' + opponent + ' picked against you in ' + games;
  if (matches.every(({ opponentSpread }) => Number.isFinite(opponentSpread) && opponentSpread > 0)) {
    title = '🤝 ' + opponent + ' took the points in ' + games;
  } else if (matches.every(({ opponentSpread }) => Number.isFinite(opponentSpread) && opponentSpread < 0)) {
    title = '🤝 ' + opponent + ' laid the points in ' + games;
  }
  return {
    type: 'matched',
    title,
    body: opponent + ' is on ' + playerList.format(matches.map(match => match.opponentPick)) + '. $' + stake + ' each.',
  };
}

export function validTimeZone(value) {
  if (typeof value !== 'string' || !value || value.length > 100) return null;
  try {
    return new Intl.DateTimeFormat('en-US', { timeZone: value }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

const centralHour = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', hour: 'numeric', hourCycle: 'h23',
});
const sportLabels = { ncaaf: 'college football', ncaam: 'college hoops', nfl: 'NFL', nba: 'NBA' };

export function pickReminderWindow(game, weekday) {
  if (weekday !== 0 && weekday !== 6) return 'daily';
  const hour = Number(centralHour.format(new Date(game.start)));
  if (hour >= 18) return weekday === 0 ? 'night' : 'primetime';
  if (hour < (weekday === 6 ? 14 : 15)) return 'early';
  return weekday === 6 ? 'afternoon' : 'late';
}

function sundayNightFootball(game, window, weekday) {
  return weekday === 0 && window === 'night' && game.league === 'nfl'
    && (game.networks?.includes('NBC') || Number(centralHour.format(new Date(game.start))) >= 19);
}

function prominence(game, window, weekday) {
  if (sundayNightFootball(game, window, weekday)) return 3;
  if (game.home?.rank && game.away?.rank) return 3;
  if (game.home?.rank || game.away?.rank || game.slateScore >= 6) return 2;
  return 1;
}

export function pickReminderAlert(games, player, window, weekday, now) {
  if (games.some(game => game.picks?.[player])) return null;
  const scheduled = games.filter(game => game.timeKnown
    && (['live', 'final'].includes(game.state) || (game.state === 'pre' && Number.isFinite(game.homeLine))));
  const first = Math.min(...scheduled.map(game => Date.parse(game.start)));
  const lead = first - now;
  if (lead <= 2 * fiveMinutes || lead > 3 * fiveMinutes) return null;

  const open = scheduled.filter(game => game.state === 'pre' && Date.parse(game.start) >= first);
  if (!open.length) return null;
  const sports = [...Map.groupBy(open, game => game.league)].map(([league, games]) => ({
    league, games, prominence: Math.max(...games.map(game => prominence(game, window, weekday))),
  })).sort((a, b) => b.prominence - a.prominence || b.games.length - a.games.length
    || a.games[0].start.localeCompare(b.games[0].start) || a.league.localeCompare(b.league));
  const featured = sports[0];
  const football = featured.league === 'nfl' || featured.league === 'ncaaf';
  const nightFootball = featured.games.some(game => sundayNightFootball(game, window, weekday));
  const windowLabel = window === 'daily' ? '' : ' ' + window;
  const label = nightFootball ? 'Sunday Night Football' : 'The ' + sportLabels[featured.league] + windowLabel + ' slate';
  const minutes = Math.ceil(lead / 60_000);
  const beginsFirst = featured.games.some(game => Date.parse(game.start) === first);
  const timing = beginsFirst ? (football ? ' kicks off' : ' tips off') + ' in ' + minutes + ' min' : '';

  const names = [...new Set(open.flatMap(game => Object.keys(game.picks ?? {})))];
  const listed = names.slice(0, 3);
  if (names.length > 3) listed.push((names.length - 3) + (names.length === 4 ? ' other' : ' others'));
  const body = names.length
    ? playerList.format(listed) + (names.length === 1 ? ' is in.' : ' are in.')
    : 'Be the first to pick.';
  const firstGame = open.find(game => Date.parse(game.start) === first);
  if (!firstGame) return null;
  const emoji = football ? '🏈' : '🏀';
  return { type: 'lastChance', title: emoji + ' ' + label + timing, body, gameId: firstGame.id };
}
