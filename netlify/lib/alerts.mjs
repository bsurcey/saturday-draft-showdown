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
  const amount = '$' + opponents.length * stake;
  const pick = side ? pickLabel(game[side].name, side === 'home' ? line : -line) : '';
  const pro = game.league === 'nba' || game.league === 'nfl';
  const opponentTeam = (pro ? 'the ' : '') + game[opposite].name;
  const name = game.away.name + ' at ' + game.home.name;
  const remaining = Date.parse(current?.start ?? game.start) - now;
  const alerts = [];
  const outcome = current && ['final', 'void'].includes(current.state) ? result(current, line) : null;
  if (outcome) {
    if (opponents.length && preferences.settled && !baseline.settled.includes(game.id) && remaining >= -finalWindow) {
      if (outcome === 'push') {
        const title = current.state === 'void' ? '🤷 Bet voided' : '🤷 It’s a push';
        alerts.push({ type: 'settled', title, body: 'No change to your balance from ' + name + '.' });
      } else {
        const won = outcome === side;
        alerts.push({
          type: 'settled',
          title: (won ? '💰 You won ' : '📉 You lost ') + amount,
          body: pick + (won ? ' covered against ' : ' didn’t cover against ') + opponentTeam + '.',
        });
      }
    }
    return alerts;
  }

  return alerts;
}

export function matchedPicks(entry, current, { player, enrolledAt = 0 }, now) {
  const { game, picks, pickTimes, line } = entry;
  const side = picks[player];
  if (!side || !pickTimes || Date.parse(current?.start ?? game.start) < now - 3 * fiveMinutes
    || !['pre', 'live'].includes(current?.state ?? game.state)) return [];
  const opposite = otherSide(side);
  const pick = pickLabel(game[side].name, side === 'home' ? line : -line);
  const pro = game.league === 'nba' || game.league === 'nfl';
  const opponentTeam = (pro ? 'the ' : '') + game[opposite].name;
  const matches = [];
  for (const [opponent, opponentSide] of Object.entries(picks)) {
    if (opponentSide !== opposite) continue;
    const at = Math.max(pickTimes[player] ?? 0, pickTimes[opponent] ?? 0);
    if (at > enrolledAt && at > now - finalWindow) matches.push({ opponent, at, pick, opponentTeam });
  }
  return matches;
}

export function matchedPickAlert(opponent, matches) {
  if (matches.length === 1) {
    const [{ pick, opponentTeam }] = matches;
    return { type: 'matched', title: '🤝 ' + opponent + ' took ' + opponentTeam,
      body: 'You’re on ' + pick + ' for $' + stake + '.' };
  }
  return {
    type: 'matched',
    title: '🤝 ' + opponent + ' matched ' + matches.length + ' bets',
    body: 'You’re on ' + playerList.format(matches.map(match => match.pick)) + '. $' + stake + ' each.',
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

export function dailyPickAlert(games, player, timeZone, now) {
  if (games.some(game => game.picks?.[player])) return null;
  const open = games.filter(game => game.state === 'pre'
    && game.timeKnown && Number.isFinite(game.homeLine) && Date.parse(game.start) > now);
  if (!open.length) return null;
  const first = Math.min(...open.map(game => Date.parse(game.start)));
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: validTimeZone(timeZone) ?? 'America/New_York',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'shortGeneric',
  });
  const time = formatter.format(new Date(first)).replace(/:00\b/, '').replace(/\sAM\b/, ' a.m.').replace(/\sPM\b/, ' p.m.');
  return {
    type: 'lastChance',
    title: '⏳ ' + open.length + (open.length === 1 ? ' game open' : ' games open'),
    body: 'First available game starts at ' + time + '.',
  };
}
