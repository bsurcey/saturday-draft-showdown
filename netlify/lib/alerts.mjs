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

function timeWindow(game, sunday) {
  const hour = Number(centralHour.format(new Date(game.start)));
  if (hour >= 18) return sunday ? 'night' : 'primetime';
  if (hour < (sunday ? 15 : 14)) return 'early';
  return sunday ? 'late' : 'afternoon';
}

export function pickReminderWindow(game, weekday) {
  return weekday === 0 || weekday === 6 ? timeWindow(game, weekday === 0) : 'daily';
}

const gameMinutes = { nfl: 195, ncaaf: 210, nba: 150, ncaam: 135 };
const earlyReportMinutes = { nfl: 35, ncaaf: 40, nba: 25, ncaam: 25 };
const hourMs = 60 * 60_000;

export function actionReportSlate(games, now) {
  const matched = games.filter(game => game.timeKnown && Number.isFinite(game.homeLine)
    && !['void', 'postponed'].includes(game.state)
    && Object.values(game.picks ?? {}).includes('home') && Object.values(game.picks ?? {}).includes('away'))
    .map(game => ({ ...game, startsAt: Date.parse(game.start) }))
    .sort((a, b) => a.startsAt - b.startsAt);
  const first = matched[0];
  if (!first || !['live', 'final'].includes(first.state)) return [];
  const elapsed = now - first.startsAt;
  const sendAfter = (earlyReportMinutes[first.league] ?? 35) * 60_000;
  if (elapsed < sendAfter || elapsed >= sendAfter + 2 * fiveMinutes) return [];
  const slate = matched.filter(game => ['pre', 'live', 'final'].includes(game.state));
  const last = slate.at(-1);
  const firstHour = Number(centralHour.format(new Date(first.startsAt)));
  const lastHour = Number(centralHour.format(new Date(last.startsAt)));
  return firstHour >= 11 && firstHour < 15 && lastHour >= 18
    && last.startsAt - first.startsAt >= 6 * hourMs ? slate : [];
}

function errandWindow(card, now, clock) {
  let availableSince = now;
  let longest;
  for (const game of card) {
    const gap = game.startsAt - availableSince;
    if (gap >= hourMs && (!longest || gap > longest.gap)) {
      longest = { from: availableSince, to: game.startsAt, gap };
    }
    availableSince = Math.max(availableSince, game.startsAt + (gameMinutes[game.league] ?? 210) * 60_000);
  }
  if (!longest) return 'Errands? Ambitious.';
  return longest.from === now ? 'Errands before ' + clock.format(longest.to) + '.'
    : 'Errands around ' + clock.formatRange(longest.from, longest.to) + '.';
}

export function actionReportAlert(slate, { player, timeZone }, weekday, now) {
  const card = slate.map(game => {
    const side = game.picks[player];
    return { ...game, side, amount: opposingCount(game.picks, side) * stake };
  }).filter(game => game.amount);
  if (card.length < 3) return null;

  const windows = Map.groupBy(card, game => timeWindow(game, weekday === 0));
  if (windows.size < 2) return null;
  const [heaviest] = [...windows.values()].map(games => ({
    first: games[0].startsAt,
    amount: games.reduce((total, game) => total + game.amount, 0),
  })).sort((a, b) => b.amount - a.amount);
  const remaining = card.filter(game => game.state !== 'final');
  if (!remaining.length) return null;
  const mustWatch = remaining.reduce((best, game) => game.amount > best.amount ? game : best);
  const last = remaining.at(-1);
  const zone = validTimeZone(timeZone) ?? 'America/New_York';
  const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: zone });
  const localHour = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: zone });
  const day = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: zone }).format(slate[0].startsAt);
  const team = mustWatch[mustWatch.side];
  const pick = pickLabel(team.name.length > 18 ? team.abbr ?? team.name : team.name,
    mustWatch.side === 'home' ? mustWatch.homeLine : -mustWatch.homeLine);
  const biggestBet = pick + ' ($' + mustWatch.amount + ')';
  const lastHour = Number(localHour.format(last.startsAt));
  const ending = lastHour >= 19 ? 'Bedtime TBD.' : lastHour < 16 ? 'Keep dinner.' : '';
  const football = card.every(game => game.league === 'nfl' || game.league === 'ncaaf');
  const basketball = card.every(game => game.league === 'nba' || game.league === 'ncaam');
  const emoji = football ? '🏈' : basketball ? '🏀' : '📋';
  return {
    type: 'lastChance',
    title: emoji + ' Your ' + day + ' action report',
    body: [
      'Biggest window ' + clock.format(heaviest.first) + ' ($' + heaviest.amount + ').',
      errandWindow(remaining, now, clock),
      mustWatch.state === 'live' ? biggestBet + ' is live.' : 'Don’t miss ' + biggestBet + '.',
      'Finish with ' + last[last.side].name + ' at ' + clock.format(last.startsAt) + '.',
      ending,
    ].filter(Boolean).join(' '),
  };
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
