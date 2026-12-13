import { createHash } from 'node:crypto';
import { ledgerKey } from './season.mjs';
import { getStore } from '@netlify/blobs';
import { pairAmount, result, riskFor, stake } from './ledger.mjs';

export const defaults = { matched: true, settled: true, lastChance: false, inGame: false };
export const alertDeviceKey = token => 'device/' + createHash('sha256').update(token).digest('hex');
export const openAlerts = () => getStore({ name: 'fripp-alerts', consistency: 'strong' });
export const openGames = () => getStore({ name: 'fripp-points', consistency: 'strong' });
export const readGames = async (store, now = Date.now()) => Object.values(await store.get(await ledgerKey(store,now), { type: 'json' }) ?? {});
export const fiveMinutes = 5 * 60_000;
export const finalWindow = 12 * 60 * 60_000;

const totalLabel = (game, side, line) => game.away.abbr + ' vs. ' + game.home.abbr
  + ' ' + (side === 'home' ? 'Over ' : 'Under ') + line;
const otherSide = side => side === 'home' ? 'away' : 'home';
const playerList = new Intl.ListFormat('en-US');

function pickLabel(team, line) {
  if (!Number.isFinite(line)) return team;
  if (line === 0) return team + ' PK';
  return team + ' ' + (line > 0 ? '+' : '−') + Math.abs(line);
}

export function opposingCount(picks, side) {
  return side ? Object.values(picks).filter(pick => pick !== side).length : 0;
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

const gameTiming = {
  nfl: { regulationPeriods: 4, openingSeconds: 900, coverSeconds: 300, startVerb: 'kicked off' },
  ncaaf: { regulationPeriods: 4, openingSeconds: 900, coverSeconds: 300, startVerb: 'kicked off', untimedOvertime: true },
  nba: { regulationPeriods: 4, openingSeconds: 720, coverSeconds: 180, startVerb: 'tipped off' },
  ncaam: { regulationPeriods: 2, openingSeconds: 1200, coverSeconds: 180, startVerb: 'tipped off' },
};

export function inGameAlerts({ game, picks, line }, current, { player }) {
  const side = picks[player];
  const opponent = otherSide(side);
  const timing = gameTiming[game.league];
  if (!timing || current?.state !== 'live' || !['home', 'away'].includes(side)) return [];
  const opponents = Object.values(picks).filter(pick => pick === opponent).length;
  if (!opponents || !Number.isFinite(line)) return [];

  const { period, statusName } = current;
  const exactClock = Number(current.clock);
  const clock = Math.ceil(exactClock);
  const playing = statusName === 'STATUS_IN_PROGRESS' && Number.isInteger(period);
  const halftime = statusName === 'STATUS_HALFTIME';
  const overtime = playing && period > timing.regulationPeriods;
  const opening = playing && period === 1 && clock >= timing.openingSeconds - 120 && clock <= timing.openingSeconds;
  const spread = side === 'home' ? line : -line;
  const team = game[side].school ?? game[side].name;
  const otherTeam = game[opponent].school ?? game[opponent].name;
  const pick = game.isTotal ? 'You have ' + totalLabel(game, side, line) : spread === 0 ? 'You picked ' + team : 'You have ' + team
    + (spread > 0 ? ' plus ' : ' minus ') + Math.abs(spread);
  const position = pick + ' for $' + opponents * stake + '.';
  const alert = (kind, title, body, ttl) => ({ type: 'inGame', kind, gameId: game.eventId ?? game.id, title, body, ttl });
  if (opening) return [alert('game-start', 'Game start',
    team + ' and ' + otherTeam + ' just ' + timing.startVerb + '. ' + position, 120)];

  const alerts = [];
  const hasScore = [current[side].score, current[opponent].score].every(Number.isFinite);
  const score = hasScore ? team + ' ' + current[side].score + ', ' + otherTeam + ' ' + current[opponent].score + '.' : '';
  if (overtime) alerts.push(alert('overtime', 'Overtime',
    [team + ' and ' + otherTeam + ' are in overtime.', score, position].filter(Boolean).join(' '), 120));
  const combined = current.home.score + current.away.score;
  const margin = game.isTotal ? combined - line : current[side].score - current[opponent].score + spread;
  const timedWindow = clock > 0 && clock <= timing.coverSeconds;
  const coverWatch = (!game.isTotal || margin <= 0) && playing && period >= timing.regulationPeriods && Math.abs(margin) <= 3
    && (timedWindow || (overtime && timing.untimedOvertime));
  if (!hasScore || (!halftime && !coverWatch)) return alerts;

  const cover = game.isTotal ? combined + ' points combined. ' + (margin > 0 ? 'Over the total.' :
    margin === 0 ? 'A push right now.' : (Math.floor(-margin) + 1) + ' more to go over.')
    : margin === 0 ? 'You’re on a push.'
    : margin > 0 ? 'Covering by ' + (margin === 0.5 ? 'half a point' : margin + (margin === 1 ? ' point' : ' points')) + '.'
      : 'You need a ' + (Math.floor(-margin) + 1) + '-point swing to cover.';
  const roundedClock = Math.round(exactClock / 30) * 30;
  const minutes = Math.floor(roundedClock / 60);
  const roundedTime = [minutes && minutes + (minutes === 1 ? ' minute' : ' minutes'),
    roundedClock % 60 && '30 seconds'].filter(Boolean).join(' and ');
  const timeLeft = exactClock < 30 ? exactClock + (exactClock === 1 ? ' second' : ' seconds') : 'About ' + roundedTime;
  const time = halftime ? '' : overtime && timing.untimedOvertime ? ' In overtime.'
    : ' ' + timeLeft + ' left' + (overtime ? ' in overtime.' : '.');
  alerts.push(alert(halftime ? 'halftime' : 'cover-watch', halftime ? 'Halftime update' : 'Cover watch',
    score + time + ' ' + position + ' ' + cover, halftime ? 180 : 60));
  return alerts;
}

export function gameAlerts(entry, current, subscriber, now) {
  const { game, picks, line } = entry;
  const { player, preferences, baseline } = subscriber;
  const side = picks[player];
  const opposite = otherSide(side);
  const opponents = side ? Object.keys(picks).filter(name => game.league === 'ucl' ? picks[name] !== side : picks[name] === opposite) : [];
  if (!opponents.length || !preferences.settled || baseline.settled.includes(game.id)) return [];
  const remaining = Date.parse(current?.start ?? game.start) - now;
  if (!(remaining >= -finalWindow) || !['final', 'void'].includes(current?.state)) return [];
  const outcome = result(current, line);
  if (!outcome) return [];
  const type = 'settled';
  if (game.league === 'ucl') {
    const net = opponents.reduce((sum, name) => sum + pairAmount(entry, side, picks[name], outcome), 0);
    const pick = side === 'draw' ? 'Draw' : game[side].name + ' to win';
    const title = net > 0 ? '💰 Your ticket cashed' : net < 0 ? '📉 Your picks lost' : '🤷 No change';
    const detail = net > 0 ? 'You won $' + net.toFixed(2) + '.'
      : net < 0 ? 'You lost $' + Math.abs(net).toFixed(2) + '.'
        : 'No change to your balance.';
    return [{ type, title, body: 'Final score ' + current.away.score + '–' + current.home.score
      + '. You picked ' + pick + '. ' + detail }];
  }
  const amount = '$' + opponents.length * stake;
  if (current.state === 'void') {
    const name = game.away.name + ' at ' + game.home.name;
    return [{ type, title: '🤷 Bet voided', body: 'No change to your balance from ' + name + '.' }];
  }
  if (game.isTotal) {
    const won = outcome === side;
    return [{ type, title: outcome === 'push' ? '🤷 It’s a push' : won ? '💰 Your total won' : '📉 Your total lost',
      body: totalLabel(game, side, line) + '. ' + (current.home.score + current.away.score) + ' combined. '
        + (outcome === 'push' ? 'No change.' : (won ? 'You won ' : 'You lost ') + amount + '.') }];
  }
  const spread = side === 'home' ? line : -line;
  const pick = pickLabel(game[side].name, spread);
  const margin = current[side].score - current[opposite].score;
  const winner = margin > 0 ? side : opposite;
  const score = margin === 0 ? 'The game ended tied.' : game[winner].name + ' won by '
    + Math.abs(margin) + ' ' + (Math.abs(margin) === 1 ? 'point.' : 'points.');
  if (outcome === 'push') return [{ type, title: '🤷 It’s a push',
    body: score + ' You had ' + pick + '. No change to your balance.' }];
  if (outcome === side) return [{ type, title: '💰 Your ticket cashed',
    body: pick + ' covered. You won ' + amount + '.' }];
  if (margin + spread === -0.5) return [{ type, title: '📉 Lost by the hook',
    body: score + ' You had ' + pick + ' and lost ' + amount + '.' }];
  const pro = game.league === 'nba' || game.league === 'nfl';
  const opponentTeam = (pro ? 'the ' : '') + game[opposite].name;
  return [{ type, title: '📉 You lost ' + amount, body: pick + ' didn’t cover against ' + opponentTeam + '.' }];
}

export function matchedPicks(entry, current, { player, enrolledAt = 0 }, now) {
  const { game, picks, pickTimes, line } = entry;
  const side = picks[player];
  if (!side || !pickTimes || Date.parse(current?.start ?? game.start) < now - 3 * fiveMinutes
    || !['pre', 'live'].includes(current?.state ?? game.state)) return [];
  if (game.league === 'ucl') {
    const pick = side === 'draw' ? 'Draw' : game[side].name + ' to win';
    const matches = [];
    for (const [opponent, opponentSide] of Object.entries(picks)) {
      if (opponentSide === side) continue;
      const at = Math.max(pickTimes[player] ?? 0, pickTimes[opponent] ?? 0);
      if (at > enrolledAt && at > now - finalWindow) matches.push({
        opponent, at, pick,
        opponentPick: opponentSide === 'draw' ? 'Draw' : game[opponentSide].name + ' to win',
        risk: riskFor(entry, side),
      });
    }
    return matches;
  }
  const opposite = otherSide(side);
  const spread = side === 'home' ? line : -line;
  const pick = game.isTotal ? totalLabel(game, side, line) : pickLabel(game[side].name, spread);
  const opponentSpread = game.isTotal ? null : -spread;
  const opponentPick = game.isTotal ? totalLabel(game, opposite, line) : pickLabel(game[opposite].name, opponentSpread);
  const pro = game.league === 'nba' || game.league === 'nfl';
  const opponentTeam = game.isTotal ? opponentPick : (pro ? 'the ' : '') + game[opposite].name;
  const matches = [];
  for (const [opponent, opponentSide] of Object.entries(picks)) {
    if (opponentSide !== opposite) continue;
    const at = Math.max(pickTimes[player] ?? 0, pickTimes[opponent] ?? 0);
    if (at > enrolledAt && at > now - finalWindow) matches.push({ opponent, at, pick, opponentTeam, opponentPick, opponentSpread });
  }
  return matches;
}

export function matchedPickAlert(opponent, matches) {
  if (matches[0]?.risk !== undefined) {
    const [{ pick, opponentPick, risk }] = matches;
    return { type: 'matched', title: '🤝 ' + opponent + ' picked against you',
      body: opponent + ' is on ' + opponentPick + '. You picked ' + pick + ' and risk $' + risk.toFixed(2) + '.' };
  }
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
  const games = matches.length + (matches.some(m => m.opponentSpread === null) ? ' bets' : ' games');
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
const sportLabels = { ncaaf: 'college football', ncaam: 'college hoops', nfl: 'NFL', nba: 'NBA', ucl: 'soccer' };

function timeWindow(game, sunday) {
  const hour = Number(centralHour.format(new Date(game.start)));
  if (hour >= 18) return sunday ? 'night' : 'primetime';
  if (hour < (sunday ? 15 : 14)) return 'early';
  return sunday ? 'late' : 'afternoon';
}

export function pickReminderWindow(game, weekday) {
  return weekday === 0 || weekday === 6 ? timeWindow(game, weekday === 0) : 'daily';
}

const gameMinutes = { nfl: 195, ncaaf: 210, nba: 150, ncaam: 135, ucl: 120 };
const earlyReportMinutes = { nfl: 35, ncaaf: 40, nba: 25, ncaam: 25, ucl: 35 };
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

function errandWindow(card, now) {
  let availableSince = now;
  let longest;
  for (const game of card) {
    const gap = game.startsAt - availableSince;
    if (gap >= hourMs && (!longest || gap > longest.gap)) {
      longest = { from: availableSince, to: game.startsAt, gap };
    }
    availableSince = Math.max(availableSince, game.startsAt + (gameMinutes[game.league] ?? 210) * 60_000);
  }
  return longest;
}

const reportStyles = {
  earlyFinish: {
    title: 'The rare early release',
    jokes: [
      'Keep dinner. You might even make conversation.',
      'Go ahead and commit to dinner.',
      'You can say yes to plans and mean it.',
      'An evening with no scoreboard. Try to act natural.',
      'Your dinner reservation can stay a reservation.',
      'You might even watch something with a plot.',
    ],
  },
  errandBreak: {
    title: 'The errands window is real',
    jokes: [
      'Briefly become a productive member of society.',
      'You might make it to Target and back.',
      'A rare chance to buy groceries in person.',
      'A whole stretch where nobody needs to cover.',
      'This is your shot at returning that package.',
      'You can leave the house with a clear conscience.',
    ],
  },
  lateFinish: {
    title: 'The late shift',
    jokes: [
      'Bedtime was a tentative plan.',
      'Tomorrow morning can file a complaint.',
      'Sleep is still on the schedule. Technically.',
      'The alarm clock would like a word.',
      'Set the coffee maker now.',
      'Bedtime is under further review.',
    ],
  },
  packed: {
    title: 'Your afternoon is spoken for',
    jokes: [
      'The dry cleaning can stay dry another day.',
      'The grocery list is now a delivery order.',
      'The only useful trip is to the fridge.',
      'The hardware store will be there tomorrow.',
      'Put the laundry on the injury report.',
      'The couch has you down for a double shift.',
    ],
  },
};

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
  const clockTime = start => clock.format(start).replace(/^12:00 PM$/, 'noon');
  const localHour = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: zone });
  const team = mustWatch[mustWatch.side];
  const pick = mustWatch.isTotal ? totalLabel(mustWatch, mustWatch.side, mustWatch.homeLine) : pickLabel(team.name.length > 18 ? team.abbr ?? team.name : team.name,
    mustWatch.side === 'home' ? mustWatch.homeLine : -mustWatch.homeLine);
  const gap = errandWindow(remaining, now);
  const errand = gap && (gap.from === now ? 'Get the groceries in before ' + clockTime(gap.to) + '.'
    : 'You should be clear for errands around ' + clock.formatRange(gap.from, gap.to) + '.');
  const lastHour = Number(localHour.format(last.startsAt));
  const style = lastHour < 16 ? 'earlyFinish' : gap ? 'errandBreak' : lastHour >= 20 ? 'lateFinish' : 'packed';
  const { title, jokes } = reportStyles[style];
  const football = card.every(game => game.league === 'nfl' || game.league === 'ncaaf');
  const basketball = card.every(game => game.league === 'nba' || game.league === 'ncaam');
  const emoji = football ? '🏈' : basketball ? '🏀' : '📋';
  const lastTeam = last.isTotal ? totalLabel(last,last.side,last.homeLine) : last[last.side].name;
  const lastTime = clockTime(last.startsAt);
  const dollars = '$' + mustWatch.amount;
  const biggestIsLast = last === mustWatch && last.state === 'pre';
  const highlight = biggestIsLast ? 'You close with ' + pick + ' for ' + dollars + ' at ' + lastTime + '.'
    : mustWatch.state === 'live' ? pick + ' for ' + dollars + ' is live.'
      : 'Don’t miss ' + pick + ' for ' + dollars + '.';
  const finish = biggestIsLast ? ''
    : last.state === 'live' ? lastTeam + ' is live in your last game.' : 'You finish with ' + lastTeam + ' at ' + lastTime + '.';
  return {
    type: 'lastChance',
    title: emoji + ' ' + title,
    body: [
      'You’ve got $' + heaviest.amount + ' riding on the ' + clockTime(heaviest.first) + ' window.',
      highlight,
      errand,
      finish,
    ].filter(Boolean).join(' '),
    style,
    jokes,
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
  const soccer = featured.league === 'ucl';
  const nightFootball = featured.games.some(game => sundayNightFootball(game, window, weekday));
  const windowLabel = window === 'daily' ? '' : ' ' + window;
  const label = nightFootball ? 'Sunday Night Football' : 'The ' + sportLabels[featured.league] + windowLabel + ' slate';
  const minutes = Math.ceil(lead / 60_000);
  const beginsFirst = featured.games.some(game => Date.parse(game.start) === first);
  const timing = beginsFirst ? (football || soccer ? ' kicks off' : ' tips off') + ' in ' + minutes + ' min' : '';

  const names = [...new Set(open.flatMap(game => Object.keys(game.picks ?? {})))];
  const listed = names.slice(0, 3);
  if (names.length > 3) listed.push((names.length - 3) + (names.length === 4 ? ' other' : ' others'));
  const body = names.length
    ? playerList.format(listed) + (names.length === 1 ? ' is in.' : ' are in.')
    : 'Be the first to pick.';
  const firstGame = open.find(game => Date.parse(game.start) === first);
  if (!firstGame) return null;
  const emoji = football ? '🏈' : soccer ? '⚽' : '🏀';
  return { type: 'lastChance', title: emoji + ' ' + label + timing, body, gameId: (firstGame.eventId ?? firstGame.id) };
}
