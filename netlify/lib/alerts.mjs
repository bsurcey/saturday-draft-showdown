import { ledgerKey } from './season.mjs';
import { getStore } from '@netlify/blobs';
import { pairAmount, result, riskFor, stake } from './ledger.mjs';

export const defaults = { matched: true, settled: true, lastChance: false, inGame: false };
export const openAlerts = () => getStore({ name: 'fripp-alerts', consistency: 'strong' });
export const openGames = () => getStore({ name: 'fripp-points', consistency: 'strong' });
export const readGames = async (store, now = Date.now()) => Object.values(await store.get(await ledgerKey(store,now), { type: 'json' }) ?? {});
export const fiveMinutes = 5 * 60_000;
export const finalWindow = 12 * 60 * 60_000;

const totalLabel = (game, side, line) => game.away.abbr + ' vs. ' + game.home.abbr
  + ' ' + (side === 'home' ? 'Over ' : 'Under ') + line;
const otherSide = side => side === 'home' ? 'away' : 'home';
const playerList = new Intl.ListFormat('en-US');
export const alertBody = (...choices) => choices.find(copy => copy && Array.from(copy).length <= 90) ?? 'Open Fripp for the details.';
export const alertTitle = (...choices) => choices.find(copy => copy && Array.from(copy).length <= 32) ?? 'Fripp update';
const shortTeam = team => team?.abbr || team?.name || 'Team';
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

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
  const team = shortTeam(game[side]);
  const otherTeam = shortTeam(game[opponent]);
  const pick = game.isTotal ? totalLabel(game, side, line) : pickLabel(team, spread);
  const position = pick + ' for $' + opponents * stake + '.';
  const alert = (kind, title, body, ttl) => ({ type: 'inGame', kind, gameId: game.eventId ?? game.id, title, body, ttl });
  if (opening) return [alert('game-start', 'Game on.', alertBody(position + ' Just ' + timing.startVerb + '.', position), 120)];

  const alerts = [];
  const hasScore = [current[side].score, current[opponent].score].every(Number.isFinite);
  const score = hasScore ? team + ' ' + current[side].score + ', ' + otherTeam + ' ' + current[opponent].score + '.' : '';
  if (overtime) alerts.push(alert('overtime', 'Bonus time.', alertBody([score, position].filter(Boolean).join(' '), position, score), 120));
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
  alerts.push(alert(halftime ? 'halftime' : 'cover-watch', halftime ? 'At the half.' : 'Cover watch.',
    alertBody(score + time + ' ' + cover, score + ' ' + cover, pick + '. ' + cover, cover), halftime ? 180 : 60));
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
    const pick = side === 'draw' ? 'Draw' : shortTeam(game[side]) + ' to win';
    const title = net > 0 ? '💰 Ticket cashed.' : net < 0 ? '📉 A tough result.' : 'All square.';
    const detail = net > 0 ? 'Won $' + net.toFixed(2) + '.' : net < 0 ? 'Lost $' + Math.abs(net).toFixed(2) + '.' : 'No change.';
    return [{ type, title, body: alertBody(pick + '. ' + detail, detail) }];
  }
  const amount = '$' + opponents.length * stake;
  if (current.state === 'void') {
    const name = shortTeam(game.away) + ' vs. ' + shortTeam(game.home);
    return [{ type, title: 'Bet voided.', body: alertBody(name + '. No change to your balance.', 'No change to your balance.') }];
  }
  if (game.isTotal) {
    const won = outcome === side;
    const detail = outcome === 'push' ? 'No change.' : (won ? 'Won ' : 'Lost ') + amount + '.';
    return [{ type, title: outcome === 'push' ? 'It’s a push.' : won ? '💰 Ticket cashed.' : '📉 Missed the total.',
      body: alertBody(totalLabel(game, side, line) + '. ' + (current.home.score + current.away.score) + ' combined. ' + detail,
        totalLabel(game, side, line) + '. ' + detail, detail) }];
  }
  const spread = side === 'home' ? line : -line;
  const pick = pickLabel(game[side].name, spread);
  const short = pickLabel(shortTeam(game[side]), spread);
  const margin = current[side].score - current[opposite].score;
  if (outcome === 'push') return [{ type, title: 'It’s a push.',
    body: alertBody(pick + '. No change to your balance.', short + '. No change.') }];
  if (outcome === side) return [{ type, title: '💰 Ticket cashed.',
    body: alertBody(pick + ' covered. You won ' + amount + '.', short + ' covered. Won ' + amount + '.') }];
  if (margin + spread === -0.5) return [{ type, title: '📉 Lost by the hook.',
    body: alertBody(pick + ' missed by 0.5. Lost ' + amount + '.', short + ' missed by 0.5. Lost ' + amount + '.') }];
  return [{ type, title: '📉 A tough result.', body: alertBody(pick + ' didn’t cover. You lost ' + amount + '.', short + ' didn’t cover. Lost ' + amount + '.') }];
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
  const count = matches.length;
  const first = matches[0];
  const risk = first?.risk !== undefined ? matches.reduce((sum, m) => sum + m.risk, 0) : count * stake;
  const dollars = '$' + (Number.isInteger(risk) ? risk : risk.toFixed(2));
  const title = alertTitle('🤝 ' + opponent + (count === 1 ? ' took the other side.' : ' is on the other side.'), '🤝 You’ve got action.');
  const summary = opponent + ' has ' + plural(count, 'opposing pick') + '. ' + dollars + ' on the line.';
  if (count === 1) {
    return { type: 'matched', title: '🤝 You’ve got action.',
      body: alertBody(opponent + ' took ' + first.opponentPick + ' against your ' + first.pick + '.', opponent + ' took ' + first.opponentPick + '. ' + dollars + ' on the line.', summary) };
  }
  return { type: 'matched', title,
    body: alertBody(summary, plural(count, 'opposing pick') + '. ' + dollars + ' on the line.') };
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

const reportStyles = {
  earlyFinish: ['The early slate.', 'Early action.', 'Your afternoon is booked.'],
  lateFinish: ['The late shift.', 'A full slate.', 'From kickoff to primetime.'],
  packed: ['Your afternoon is booked.', 'A full slate.', 'Plenty of action.'],
};

export function actionReportAlert(slate, { player, timeZone }, weekday, now) {
  const card = slate.map(game => {
    const side = game.picks[player];
    return { ...game, side, amount: opposingCount(game.picks, side) * stake };
  }).filter(game => game.amount);
  if (card.length < 3) return null;

  const windows = Map.groupBy(card, game => timeWindow(game, weekday === 0));
  if (windows.size < 2) return null;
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
  const lastHour = Number(localHour.format(last.startsAt));
  const style = lastHour < 16 ? 'earlyFinish' : lastHour >= 20 ? 'lateFinish' : 'packed';
  const football = card.every(game => game.league === 'nfl' || game.league === 'ncaaf');
  const basketball = card.every(game => game.league === 'nba' || game.league === 'ncaam');
  const emoji = football ? '🏈' : basketball ? '🏀' : '📋';
  const headlines = reportStyles[style].map(title => emoji + ' ' + title);
  const amount = remaining.reduce((sum, game) => sum + game.amount, 0);
  const overview = plural(remaining.length, 'game') + ', $' + amount + ' in action.';
  const highlight = mustWatch.state === 'live' ? pick + ' is live.' : pick + ' at ' + clockTime(mustWatch.startsAt) + '.';
  return { type: 'lastChance', title: headlines[0], body: alertBody(overview + ' ' + highlight, overview), style, headlines };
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
  const label = nightFootball ? 'Sunday Night Football' : window === 'early' ? 'Early ' + sportLabels[featured.league]
    : window === 'late' || window === 'afternoon' ? 'Afternoon ' + sportLabels[featured.league]
    : window === 'night' || window === 'primetime' ? 'Primetime ' + sportLabels[featured.league] : sportLabels[featured.league] + ' tonight';
  const minutes = Math.ceil(lead / 60_000);
  const beginsFirst = featured.games.some(game => Date.parse(game.start) === first);
  const timing = beginsFirst ? (football || soccer ? (featured.games.length === 1 ? ' kicks off in ' : ' kick off in ') : (featured.games.length === 1 ? ' tips off in ' : ' tip off in ')) + minutes + ' min.' : ' on the board.';
  const names = [...new Set(open.flatMap(game => Object.keys(game.picks ?? {})))];
  const listed = names.slice(0, 2);
  if (names.length > 2) listed.push((names.length - 2) + (names.length === 3 ? ' other' : ' others'));
  const picksCopy = names.length ? playerList.format(listed) + (names.length === 1 ? ' is in.' : ' are in.') : 'No picks yet.';
  const gameCopy = plural(featured.games.length, 'game') + timing;
  const body = alertBody(gameCopy + ' ' + picksCopy, gameCopy + ' ' + plural(names.length, 'player') + ' in.', gameCopy);
  const firstGame = open.find(game => Date.parse(game.start) === first);
  if (!firstGame) return null;
  const emoji = football ? '🏈' : soccer ? '⚽' : '🏀';
  return { type: 'lastChance', title: alertTitle(emoji + ' ' + label + '.', emoji + ' Upcoming games.'), body, gameId: (firstGame.eventId ?? firstGame.id) };
}
