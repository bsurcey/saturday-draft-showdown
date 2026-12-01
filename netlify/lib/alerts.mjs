import { getStore } from '@netlify/blobs';
import { result, stake } from './ledger.mjs';

export const defaults = { matched: true, settled: true, starting: false, lastChance: false };
export const openAlerts = () => getStore({ name: 'fripp-alerts', consistency: 'strong' });
export const openGames = () => getStore({ name: 'fripp-points', consistency: 'strong' });
export const readGames = async store => Object.values(await store.get('games-v2', { type: 'json' }) ?? {});
export const fiveMinutes = 5 * 60_000;
export const finalWindow = 12 * 60 * 60_000;

const otherSide = side => side === 'home' ? 'away' : 'home';
const playerList = new Intl.ListFormat('en-US');

function playerNames(names) {
  return playerList.format(names.length > 3 ? [...names.slice(0, 2), (names.length - 2) + ' others'] : names);
}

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
  const basketball = game.league === 'nba' || game.league === 'ncaam';
  const start = basketball ? 'tipoff' : 'kickoff';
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

  if (opponents.length && preferences.matched && !baseline.matched.includes(game.id)
      && remaining >= -fiveMinutes && (!current || ['pre', 'live'].includes(current.state))) {
    alerts.push({
      type: 'matched',
      title: '🤝 ' + playerNames(opponents) + ' took ' + opponentTeam,
      body: 'You’re on ' + pick + ' for ' + amount + '.',
    });
  }
  if (current?.state === 'pre' && current.timeKnown && remaining > 0 && remaining <= 2 * fiveMinutes) {
    if (opponents.length && preferences.starting) {
      alerts.push({
        type: 'starting',
        title: (basketball ? '🏀' : '🏈') + ' Almost ' + start,
        body: 'You’ve got ' + amount + ' on ' + pick + ' against ' + opponentTeam + '.',
      });
    }
    const pickers = Object.keys(picks);
    if (!side && preferences.lastChance && pickers.length) {
      alerts.push({
        type: 'lastChance',
        title: '⏳ Last call for ' + game.away.name + '–' + game.home.name,
        body: playerNames(pickers) + (pickers.length === 1 ? ' is' : ' are') + ' already in. Picks lock at ' + start + '.',
      });
    }
  }
  return alerts;
}
